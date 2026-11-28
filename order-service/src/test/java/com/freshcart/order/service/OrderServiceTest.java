package com.freshcart.order.service;

import com.freshcart.order.client.InventoryServiceClient;
import com.freshcart.order.client.ProductServiceClient;
import com.freshcart.order.client.dto.InventoryReservationRequest;
import com.freshcart.order.client.dto.InventoryReservationResponse;
import com.freshcart.order.client.dto.ProductClientResponse;
import com.freshcart.order.dto.request.CancelOrderRequest;
import com.freshcart.order.dto.request.CheckoutRequest;
import com.freshcart.order.dto.request.DeliveryAddressDto;
import com.freshcart.order.dto.request.UpdateOrderStatusRequest;
import com.freshcart.order.dto.response.OrderResponse;
import com.freshcart.order.exception.EmptyCartException;
import com.freshcart.order.exception.InsufficientStockException;
import com.freshcart.order.exception.InvalidOrderStateException;
import com.freshcart.order.exception.UnauthorizedAccessException;
import com.freshcart.order.model.*;
import com.freshcart.order.repository.OrderRepository;
import com.freshcart.order.repository.OrderStatusHistoryRepository;
import com.freshcart.order.repository.ShoppingCartRepository;
import com.freshcart.order.service.impl.OrderServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class OrderServiceTest {

    @Mock
    private OrderRepository orderRepository;

    @Mock
    private OrderStatusHistoryRepository historyRepository;

    @Mock
    private ShoppingCartRepository cartRepository;

    @Mock
    private ProductServiceClient productServiceClient;

    @Mock
    private InventoryServiceClient inventoryServiceClient;

    @InjectMocks
    private OrderServiceImpl orderService;

    private ShoppingCart cart;
    private ProductClientResponse milkProduct;
    private CheckoutRequest checkoutRequest;

    @BeforeEach
    void setUp() {
        cart = new ShoppingCart(100L);
        cart.setId(1L);
        CartItem item = new CartItem(cart, "SKU-PROD-001", 1L, "Fresh Whole Milk", new BigDecimal("3.49"), 2);
        cart.addItem(item);

        milkProduct = new ProductClientResponse(
                1L, "SKU-PROD-001", "Fresh Whole Milk", new BigDecimal("3.49"), true, 50
        );

        DeliveryAddressDto addr = new DeliveryAddressDto("123 Main St", "Hyderabad", "Telangana", "500001", "9999999999");
        checkoutRequest = new CheckoutRequest(addr);
    }

    @Test
    @DisplayName("checkout: Saga happy path reserves stock, confirms stock, clears cart, and returns CONFIRMED order")
    void checkout_Success() {
        when(cartRepository.findByUserIdAndStatus(100L, CartStatus.ACTIVE)).thenReturn(Optional.of(cart));
        when(productServiceClient.getProductBySku("SKU-PROD-001")).thenReturn(milkProduct);
        when(orderRepository.save(any(Order.class))).thenAnswer(i -> {
            Order o = i.getArgument(0);
            o.setId(10L);
            return o;
        });

        InventoryReservationResponse reserveResponse = new InventoryReservationResponse(
                "RES-12345", "ORD-123", "PENDING", "Reserved"
        );
        when(inventoryServiceClient.reserveStock(any(InventoryReservationRequest.class))).thenReturn(reserveResponse);

        InventoryReservationResponse confirmResponse = new InventoryReservationResponse(
                "RES-12345", "ORD-123", "CONFIRMED", "Confirmed"
        );
        when(inventoryServiceClient.confirmReservation("RES-12345")).thenReturn(confirmResponse);

        OrderResponse response = orderService.checkout(100L, checkoutRequest);

        assertNotNull(response);
        assertEquals(OrderStatus.CONFIRMED, response.getStatus());
        assertEquals("RES-12345", response.getReservationId());
        assertEquals(new BigDecimal("6.98"), response.getSubtotal());
        // Tax 5% of 6.98 = 0.35, Delivery fee = 5.00, Total = 12.33
        assertEquals(new BigDecimal("0.35"), response.getTaxAmount());
        assertEquals(new BigDecimal("5.00"), response.getDeliveryFee());
        assertEquals(new BigDecimal("12.33"), response.getTotalAmount());

        // Verify cart is cleared
        assertTrue(cart.getItems().isEmpty());
        verify(cartRepository).save(cart);
    }

    @Test
    @DisplayName("checkout: Throws EmptyCartException when cart has no items")
    void checkout_EmptyCart_ThrowsException() {
        cart.clearItems();
        when(cartRepository.findByUserIdAndStatus(100L, CartStatus.ACTIVE)).thenReturn(Optional.of(cart));

        assertThrows(EmptyCartException.class, () -> orderService.checkout(100L, checkoutRequest));
        verify(orderRepository, never()).save(any());
    }

    @Test
    @DisplayName("checkout: Saga fails when inventory reservation fails, sets order to FAILED")
    void checkout_InventoryReservationFails_SetsOrderFailed() {
        when(cartRepository.findByUserIdAndStatus(100L, CartStatus.ACTIVE)).thenReturn(Optional.of(cart));
        when(productServiceClient.getProductBySku("SKU-PROD-001")).thenReturn(milkProduct);
        when(orderRepository.save(any(Order.class))).thenAnswer(i -> {
            Order o = i.getArgument(0);
            o.setId(10L);
            return o;
        });

        when(inventoryServiceClient.reserveStock(any())).thenThrow(new RuntimeException("Insufficient stock"));

        assertThrows(InsufficientStockException.class, () -> orderService.checkout(100L, checkoutRequest));

        // Order should be marked FAILED and cart should NOT be cleared
        verify(orderRepository, atLeastOnce()).save(argThat(o -> o.getStatus() == OrderStatus.FAILED));
        assertFalse(cart.getItems().isEmpty());
    }

    @Test
    @DisplayName("cancelOrder: Successfully cancels order and triggers compensating stock release")
    void cancelOrder_Success() {
        DeliveryAddress addr = new DeliveryAddress("123 Main St", "Hyderabad", "Telangana", "500001", "9999999999");
        Order order = new Order("ORD-123", 100L, new BigDecimal("6.98"), BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, new BigDecimal("6.98"), addr);
        order.setId(10L);
        order.setStatus(OrderStatus.CONFIRMED);
        order.setReservationId("RES-12345");

        when(orderRepository.findById(10L)).thenReturn(Optional.of(order));
        when(orderRepository.save(any(Order.class))).thenAnswer(i -> i.getArgument(0));

        OrderResponse response = orderService.cancelOrder(100L, false, 10L, new CancelOrderRequest("Changed my mind"));

        assertNotNull(response);
        assertEquals(OrderStatus.CANCELLED, response.getStatus());
        assertEquals("Changed my mind", response.getCancellationReason());

        // Verify inventory release call was made
        verify(inventoryServiceClient).releaseReservation("RES-12345");
    }

    @Test
    @DisplayName("cancelOrder: Throws UnauthorizedAccessException when different user attempts cancel")
    void cancelOrder_UnauthorizedUser_ThrowsException() {
        DeliveryAddress addr = new DeliveryAddress("123 Main St", "Hyderabad", "Telangana", "500001", "9999999999");
        Order order = new Order("ORD-123", 100L, new BigDecimal("6.98"), BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, new BigDecimal("6.98"), addr);
        order.setId(10L);

        when(orderRepository.findById(10L)).thenReturn(Optional.of(order));

        assertThrows(UnauthorizedAccessException.class, () ->
                orderService.cancelOrder(999L, false, 10L, new CancelOrderRequest("hack")));
    }

    @Test
    @DisplayName("cancelOrder: Throws InvalidOrderStateException when order is DELIVERED")
    void cancelOrder_DeliveredOrder_ThrowsException() {
        DeliveryAddress addr = new DeliveryAddress("123 Main St", "Hyderabad", "Telangana", "500001", "9999999999");
        Order order = new Order("ORD-123", 100L, new BigDecimal("6.98"), BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, new BigDecimal("6.98"), addr);
        order.setId(10L);
        order.setStatus(OrderStatus.DELIVERED);

        when(orderRepository.findById(10L)).thenReturn(Optional.of(order));

        assertThrows(InvalidOrderStateException.class, () ->
                orderService.cancelOrder(100L, false, 10L, new CancelOrderRequest("late cancel")));
    }

    @Test
    @DisplayName("updateOrderStatus: Admin updates valid state transition")
    void updateOrderStatus_ValidTransition_Success() {
        DeliveryAddress addr = new DeliveryAddress("123 Main St", "Hyderabad", "Telangana", "500001", "9999999999");
        Order order = new Order("ORD-123", 100L, new BigDecimal("6.98"), BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, new BigDecimal("6.98"), addr);
        order.setId(10L);
        order.setStatus(OrderStatus.CONFIRMED);

        when(orderRepository.findById(10L)).thenReturn(Optional.of(order));
        when(orderRepository.save(any(Order.class))).thenAnswer(i -> i.getArgument(0));

        UpdateOrderStatusRequest req = new UpdateOrderStatusRequest(OrderStatus.PROCESSING, "Packing items");
        OrderResponse response = orderService.updateOrderStatus(10L, req);

        assertNotNull(response);
        assertEquals(OrderStatus.PROCESSING, response.getStatus());
    }

    @Test
    @DisplayName("updateOrderStatus: Admin cannot make invalid transition (e.g. DELIVERED to PROCESSING)")
    void updateOrderStatus_InvalidTransition_ThrowsException() {
        DeliveryAddress addr = new DeliveryAddress("123 Main St", "Hyderabad", "Telangana", "500001", "9999999999");
        Order order = new Order("ORD-123", 100L, new BigDecimal("6.98"), BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, new BigDecimal("6.98"), addr);
        order.setId(10L);
        order.setStatus(OrderStatus.DELIVERED);

        when(orderRepository.findById(10L)).thenReturn(Optional.of(order));

        UpdateOrderStatusRequest req = new UpdateOrderStatusRequest(OrderStatus.PROCESSING, "Re-process");
        assertThrows(InvalidOrderStateException.class, () -> orderService.updateOrderStatus(10L, req));
    }
}
