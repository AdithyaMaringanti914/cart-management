package com.freshcart.order.service.impl;

import com.freshcart.order.client.InventoryServiceClient;
import com.freshcart.order.client.ProductServiceClient;
import com.freshcart.order.client.dto.InventoryReservationRequest;
import com.freshcart.order.client.dto.InventoryReservationResponse;
import com.freshcart.order.client.dto.InventorySkuQuantity;
import com.freshcart.order.client.dto.ProductClientResponse;
import com.freshcart.order.client.dto.StockAdjustmentRequest;
import com.freshcart.order.dto.request.CancelOrderRequest;
import com.freshcart.order.dto.request.CheckoutRequest;
import com.freshcart.order.dto.request.DeliveryAddressDto;
import com.freshcart.order.dto.request.UpdateOrderStatusRequest;
import com.freshcart.order.dto.response.OrderItemResponse;
import com.freshcart.order.dto.response.OrderResponse;
import com.freshcart.order.dto.response.PagedResponse;
import com.freshcart.order.exception.*;
import com.freshcart.order.model.*;
import com.freshcart.order.repository.OrderRepository;
import com.freshcart.order.repository.OrderStatusHistoryRepository;
import com.freshcart.order.repository.ShoppingCartRepository;
import com.freshcart.order.service.OrderService;
import feign.FeignException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.lang.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
public class OrderServiceImpl implements OrderService {

    private static final Logger log = LoggerFactory.getLogger(OrderServiceImpl.class);

    private static final BigDecimal TAX_RATE = new BigDecimal("0.05"); // 5% sales tax
    private static final BigDecimal FREE_DELIVERY_THRESHOLD = new BigDecimal("50.00");
    private static final BigDecimal STANDARD_DELIVERY_FEE = new BigDecimal("5.00");

    private final OrderRepository orderRepository;
    private final OrderStatusHistoryRepository historyRepository;
    private final ShoppingCartRepository cartRepository;
    private final ProductServiceClient productServiceClient;
    private final InventoryServiceClient inventoryServiceClient;

    public OrderServiceImpl(OrderRepository orderRepository,
                            OrderStatusHistoryRepository historyRepository,
                            ShoppingCartRepository cartRepository,
                            ProductServiceClient productServiceClient,
                            InventoryServiceClient inventoryServiceClient) {
        this.orderRepository = orderRepository;
        this.historyRepository = historyRepository;
        this.cartRepository = cartRepository;
        this.productServiceClient = productServiceClient;
        this.inventoryServiceClient = inventoryServiceClient;
    }

    @Override
    @Transactional
    public OrderResponse checkout(Long userId, CheckoutRequest request) {
        ShoppingCart cart = cartRepository.findByUserIdAndStatus(userId, CartStatus.ACTIVE)
                .orElseThrow(EmptyCartException::new);

        if (cart.getItems().isEmpty()) {
            throw new EmptyCartException();
        }

        // 1. Revalidate products, prices, and active state from Product Service
        List<CartItem> cartItems = cart.getItems();
        List<InventorySkuQuantity> reservationItems = new ArrayList<>();
        BigDecimal subtotal = BigDecimal.ZERO;

        for (CartItem item : cartItems) {
            ProductClientResponse product = fetchProductOrThrow(item.getSku());
            if (product.getActive() != null && !product.getActive()) {
                throw new ProductNotActiveException(item.getSku());
            }

            BigDecimal currentPrice = product.getPrice() != null ? product.getPrice() : item.getUnitPrice();
            item.setUnitPrice(currentPrice);
            item.setProductName(product.getName());
            item.recalculateSubtotal();

            subtotal = subtotal.add(item.getSubtotal());
            reservationItems.add(new InventorySkuQuantity(item.getSku(), item.getQuantity()));
        }

        // 2. Compute calculated amounts
        BigDecimal taxAmount = subtotal.multiply(TAX_RATE).setScale(2, RoundingMode.HALF_UP);
        BigDecimal deliveryFee = subtotal.compareTo(FREE_DELIVERY_THRESHOLD) >= 0 ? BigDecimal.ZERO : STANDARD_DELIVERY_FEE;
        BigDecimal discountAmount = BigDecimal.ZERO;
        BigDecimal totalAmount = subtotal.add(taxAmount).add(deliveryFee).subtract(discountAmount);

        // 3. Create unique order number and delivery address
        String orderNumber = "ORD-" + System.currentTimeMillis() + "-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        DeliveryAddressDto addrDto = request.getDeliveryAddress();
        DeliveryAddress deliveryAddress = new DeliveryAddress(
                addrDto.getLine1(),
                addrDto.getCity(),
                addrDto.getState(),
                addrDto.getPostalCode(),
                addrDto.getPhone()
        );

        Order order = new Order(
                orderNumber,
                userId,
                subtotal,
                taxAmount,
                deliveryFee,
                discountAmount,
                totalAmount,
                deliveryAddress
        );

        // 4. Create order items snapshots
        for (CartItem ci : cartItems) {
            OrderItem orderItem = new OrderItem(
                    order,
                    ci.getProductId(),
                    ci.getSku(),
                    ci.getProductName(),
                    ci.getUnitPrice(),
                    ci.getQuantity()
            );
            order.addItem(orderItem);
        }

        // 5. Persist initial order in PENDING status
        Order savedOrder = orderRepository.save(order);
        recordHistory(savedOrder.getId(), null, OrderStatus.PENDING, "Order created; initiating inventory reservation");

        // 6. SAGA STEP 1: Reserve Inventory
        String reservationId = null;
        try {
            log.info("Requesting inventory reservation for order: {}", orderNumber);
            InventoryReservationRequest reserveReq = new InventoryReservationRequest(orderNumber, reservationItems);
            InventoryReservationResponse reserveRes = inventoryServiceClient.reserveStock(reserveReq);
            reservationId = reserveRes.getReservationId();
            savedOrder.setReservationId(reservationId);
            orderRepository.save(savedOrder);
            log.info("Stock reserved with ID: {} for order: {}", reservationId, orderNumber);
        } catch (Exception ex) {
            log.error("Inventory reservation failed for order {}: {}", orderNumber, ex.getMessage());
            savedOrder.setStatus(OrderStatus.FAILED);
            orderRepository.save(savedOrder);
            recordHistory(savedOrder.getId(), OrderStatus.PENDING, OrderStatus.FAILED, "Reservation failed: " + ex.getMessage());
            throw new InsufficientStockException("Checkout failed: unable to reserve required stock in inventory. " + ex.getMessage());
        }

        // 7. SAGA STEP 2: Confirm Inventory Reservation
        try {
            log.info("Confirming inventory reservation: {} for order: {}", reservationId, orderNumber);
            inventoryServiceClient.confirmReservation(reservationId);
            savedOrder.setStatus(OrderStatus.CONFIRMED);
            orderRepository.save(savedOrder);
            recordHistory(savedOrder.getId(), OrderStatus.PENDING, OrderStatus.CONFIRMED, "Stock reservation confirmed; order placed");

            // 8. Clear customer shopping cart upon checkout completion
            cart.clearItems();
            cartRepository.save(cart);
            log.info("Order {} successfully confirmed and cart cleared for user {}", orderNumber, userId);
        } catch (Exception ex) {
            log.error("Inventory confirmation failed for order {}, rolling back reservation {}: {}",
                    orderNumber, reservationId, ex.getMessage());
            // Compensating action: Release reserved inventory
            try {
                inventoryServiceClient.releaseReservation(reservationId);
                log.info("Compensating action: successfully released reservation {}", reservationId);
            } catch (Exception releaseEx) {
                log.error("Failed to release reservation {} during rollback: {}", reservationId, releaseEx.getMessage());
            }

            savedOrder.setStatus(OrderStatus.FAILED);
            orderRepository.save(savedOrder);
            recordHistory(savedOrder.getId(), OrderStatus.PENDING, OrderStatus.FAILED, "Confirmation failed; reservation released");
            throw new ServiceUnavailableException("Checkout confirmation failed. Reserved stock has been released. Please try again.");
        }

        return mapToOrderResponse(savedOrder);
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<OrderResponse> getUserOrders(Long userId, Pageable pageable) {
        Page<Order> page = orderRepository.findByUserId(userId, pageable);
        List<OrderResponse> content = page.getContent().stream()
                .map(this::mapToOrderResponse)
                .toList();

        return new PagedResponse<>(
                content,
                page.getNumber(),
                page.getSize(),
                page.getTotalElements(),
                page.getTotalPages(),
                page.isLast()
        );
    }

    @Override
    @Transactional(readOnly = true)
    public OrderResponse getOrderDetails(Long userId, boolean isAdmin, Long orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new OrderNotFoundException(orderId));

        if (!isAdmin && !order.getUserId().equals(userId)) {
            log.warn("Unauthorized access: User {} tried to view Order {}", userId, orderId);
            throw new UnauthorizedAccessException("You do not have permission to view this order");
        }

        return mapToOrderResponse(order);
    }

    @Override
    @Transactional
    public OrderResponse cancelOrder(Long userId, boolean isAdmin, Long orderId, CancelOrderRequest request) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new OrderNotFoundException(orderId));

        if (!isAdmin && !order.getUserId().equals(userId)) {
            log.warn("Unauthorized cancellation: User {} tried to cancel Order {}", userId, orderId);
            throw new UnauthorizedAccessException("You do not have permission to cancel this order");
        }

        if (!order.getStatus().isCancellable()) {
            throw new InvalidOrderStateException("Order with status '" + order.getStatus() + "' cannot be cancelled");
        }

        // Compensating action: Restore inventory
        restoreStockIfCommitted(order, request != null && request.getReason() != null ? request.getReason() : "Cancelled by user");

        OrderStatus fromStatus = order.getStatus();
        String reason = (request != null && request.getReason() != null) ? request.getReason() : "Cancelled by user";

        order.setStatus(OrderStatus.CANCELLED);
        order.setCancelledAt(OffsetDateTime.now(ZoneOffset.UTC));
        order.setCancellationReason(reason);

        Order saved = orderRepository.save(order);
        recordHistory(saved.getId(), fromStatus, OrderStatus.CANCELLED, reason);
        log.info("Order {} successfully cancelled", order.getOrderNumber());

        return mapToOrderResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<OrderResponse> getAllOrders(@Nullable OrderStatus status, Pageable pageable) {
        Page<Order> page = status != null ?
                orderRepository.findByStatus(status, pageable) :
                orderRepository.findAll(pageable);

        List<OrderResponse> content = page.getContent().stream()
                .map(this::mapToOrderResponse)
                .toList();

        return new PagedResponse<>(
                content,
                page.getNumber(),
                page.getSize(),
                page.getTotalElements(),
                page.getTotalPages(),
                page.isLast()
        );
    }

    @Override
    @Transactional
    public OrderResponse updateOrderStatus(Long orderId, UpdateOrderStatusRequest request) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new OrderNotFoundException(orderId));

        OrderStatus newStatus = request.getStatus();
        if (!order.getStatus().canTransitionTo(newStatus)) {
            throw new InvalidOrderStateException("Cannot transition order from '" + order.getStatus() + "' to '" + newStatus + "'");
        }

        // If transitioning to CANCELLED via admin, restore inventory compensation
        if (newStatus == OrderStatus.CANCELLED) {
            String cancelReason = request.getReason() != null ? request.getReason() : "Cancelled by admin";
            restoreStockIfCommitted(order, cancelReason);
            order.setCancelledAt(OffsetDateTime.now(ZoneOffset.UTC));
            order.setCancellationReason(cancelReason);
        }

        OrderStatus fromStatus = order.getStatus();
        order.setStatus(newStatus);

        Order saved = orderRepository.save(order);
        recordHistory(saved.getId(), fromStatus, newStatus, request.getReason());
        log.info("Admin updated order {} status from {} to {}", order.getOrderNumber(), fromStatus, newStatus);

        return mapToOrderResponse(saved);
    }

    private void restoreStockIfCommitted(Order order, String reason) {
        if (order.getStatus() == OrderStatus.CONFIRMED ||
            order.getStatus() == OrderStatus.PROCESSING ||
            order.getStatus() == OrderStatus.READY_FOR_DELIVERY) {
            for (OrderItem item : order.getItems()) {
                try {
                    log.info("Restoring stock for cancelled order {}: SKU {}, qty {}",
                            order.getOrderNumber(), item.getSku(), item.getQuantity());
                    inventoryServiceClient.adjustStock(new StockAdjustmentRequest(
                            item.getSku(),
                            item.getQuantity(),
                            "RESTOCK",
                            "Restocked from cancelled order " + order.getOrderNumber() + ": " + reason
                    ));
                } catch (Exception ex) {
                    log.error("Failed to restore stock for SKU {} during order cancellation: {}", item.getSku(), ex.getMessage());
                }
            }
        }
        if (order.getReservationId() != null) {
            try {
                log.info("Releasing stock reservation for order: {}, reservationId: {}", order.getOrderNumber(), order.getReservationId());
                inventoryServiceClient.releaseReservation(order.getReservationId());
            } catch (Exception ex) {
                log.warn("Could not release inventory reservation for order {}: {}", order.getOrderNumber(), ex.getMessage());
            }
        }
    }

    private ProductClientResponse fetchProductOrThrow(String sku) {
        try {
            ProductClientResponse response = productServiceClient.getProductBySku(sku);
            if (response == null) {
                throw new ProductNotFoundException(sku);
            }
            return response;
        } catch (FeignException.NotFound ex) {
            throw new ProductNotFoundException(sku);
        }
    }

    private void recordHistory(Long orderId, OrderStatus from, OrderStatus to, String reason) {
        String safeReason = reason;
        if (safeReason != null && safeReason.length() > 250) {
            safeReason = safeReason.substring(0, 247) + "...";
        }
        OrderStatusHistory history = new OrderStatusHistory(orderId, from, to, safeReason);
        historyRepository.save(history);
    }

    private OrderResponse mapToOrderResponse(Order order) {
        List<OrderItemResponse> itemResponses = order.getItems().stream()
                .map(i -> new OrderItemResponse(
                        i.getId(),
                        i.getProductId(),
                        i.getSku(),
                        i.getProductName(),
                        i.getUnitPrice(),
                        i.getQuantity(),
                        i.getSubtotal()
                ))
                .toList();

        return new OrderResponse(
                order.getId(),
                order.getOrderNumber(),
                order.getUserId(),
                order.getSubtotal(),
                order.getTaxAmount(),
                order.getDeliveryFee(),
                order.getDiscountAmount(),
                order.getTotalAmount(),
                order.getStatus(),
                order.getReservationId(),
                order.getDeliveryAddress(),
                itemResponses,
                order.getCreatedAt(),
                order.getUpdatedAt(),
                order.getCancelledAt(),
                order.getCancellationReason()
        );
    }
}
