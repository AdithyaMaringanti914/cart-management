package com.freshcart.order.service.impl;

import com.freshcart.order.client.ProductServiceClient;
import com.freshcart.order.client.dto.ProductClientResponse;
import com.freshcart.order.dto.request.AddToCartRequest;
import com.freshcart.order.dto.response.CartItemResponse;
import com.freshcart.order.dto.response.CartResponse;
import com.freshcart.order.exception.CartNotFoundException;
import com.freshcart.order.exception.ProductNotActiveException;
import com.freshcart.order.exception.ProductNotFoundException;
import com.freshcart.order.model.CartItem;
import com.freshcart.order.model.CartStatus;
import com.freshcart.order.model.ShoppingCart;
import com.freshcart.order.repository.ShoppingCartRepository;
import com.freshcart.order.service.CartService;
import feign.FeignException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

@Service
public class CartServiceImpl implements CartService {

    private static final Logger log = LoggerFactory.getLogger(CartServiceImpl.class);

    private final ShoppingCartRepository cartRepository;
    private final ProductServiceClient productServiceClient;

    public CartServiceImpl(ShoppingCartRepository cartRepository, ProductServiceClient productServiceClient) {
        this.cartRepository = cartRepository;
        this.productServiceClient = productServiceClient;
    }

    @Override
    @Transactional
    public CartResponse getCart(Long userId) {
        ShoppingCart cart = getOrCreateCart(userId);
        revalidateCartPrices(cart);
        ShoppingCart updatedCart = cartRepository.save(cart);
        return mapToCartResponse(updatedCart);
    }

    @Override
    @Transactional
    public CartResponse addItem(Long userId, AddToCartRequest request) {
        ProductClientResponse product = fetchProductOrThrow(request.getSku());

        if (product.getActive() != null && !product.getActive()) {
            throw new ProductNotActiveException(request.getSku());
        }

        ShoppingCart cart = getOrCreateCart(userId);

        Optional<CartItem> existingItem = cart.getItems().stream()
                .filter(item -> item.getSku().equalsIgnoreCase(request.getSku()))
                .findFirst();

        if (existingItem.isPresent()) {
            CartItem item = existingItem.get();
            item.setQuantity(item.getQuantity() + request.getQuantity());
            item.setUnitPrice(product.getPrice());
            item.recalculateSubtotal();
            log.info("Updated quantity for SKU {} in cart for user {}", request.getSku(), userId);
        } else {
            CartItem newItem = new CartItem(
                    cart,
                    product.getSku(),
                    product.getId(),
                    product.getName(),
                    product.getPrice(),
                    request.getQuantity()
            );
            cart.addItem(newItem);
            log.info("Added new SKU {} to cart for user {}", request.getSku(), userId);
        }

        ShoppingCart saved = cartRepository.save(cart);
        return mapToCartResponse(saved);
    }

    @Override
    @Transactional
    public CartResponse updateItemQuantity(Long userId, String sku, int quantity) {
        ShoppingCart cart = getOrCreateCart(userId);

        CartItem item = cart.getItems().stream()
                .filter(i -> i.getSku().equalsIgnoreCase(sku))
                .findFirst()
                .orElseThrow(() -> new CartNotFoundException("Item with SKU '" + sku + "' not found in cart"));

        if (quantity <= 0) {
            cart.removeItem(item);
            log.info("Removed SKU {} from cart due to 0 quantity for user {}", sku, userId);
        } else {
            ProductClientResponse product = fetchProductOrThrow(sku);
            item.setQuantity(quantity);
            item.setUnitPrice(product.getPrice());
            item.recalculateSubtotal();
            log.info("Updated SKU {} quantity to {} for user {}", sku, quantity, userId);
        }

        ShoppingCart saved = cartRepository.save(cart);
        return mapToCartResponse(saved);
    }

    @Override
    @Transactional
    public CartResponse removeItem(Long userId, String sku) {
        ShoppingCart cart = getOrCreateCart(userId);

        CartItem item = cart.getItems().stream()
                .filter(i -> i.getSku().equalsIgnoreCase(sku))
                .findFirst()
                .orElseThrow(() -> new CartNotFoundException("Item with SKU '" + sku + "' not found in cart"));

        cart.removeItem(item);
        log.info("Removed SKU {} from cart for user {}", sku, userId);

        ShoppingCart saved = cartRepository.save(cart);
        return mapToCartResponse(saved);
    }

    @Override
    @Transactional
    public void clearCart(Long userId) {
        ShoppingCart cart = getOrCreateCart(userId);
        cart.clearItems();
        cartRepository.save(cart);
        log.info("Cleared shopping cart for user {}", userId);
    }

    private ShoppingCart getOrCreateCart(Long userId) {
        return cartRepository.findByUserIdAndStatus(userId, CartStatus.ACTIVE)
                .orElseGet(() -> {
                    ShoppingCart newCart = new ShoppingCart(userId);
                    return cartRepository.save(newCart);
                });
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

    private void revalidateCartPrices(ShoppingCart cart) {
        for (CartItem item : cart.getItems()) {
            try {
                ProductClientResponse product = productServiceClient.getProductBySku(item.getSku());
                if (product != null && product.getPrice() != null) {
                    item.setUnitPrice(product.getPrice());
                    item.setProductName(product.getName());
                    item.recalculateSubtotal();
                }
            } catch (Exception ex) {
                log.warn("Could not revalidate price for SKU {}: {}", item.getSku(), ex.getMessage());
            }
        }
    }

    private CartResponse mapToCartResponse(ShoppingCart cart) {
        List<CartItemResponse> itemResponses = cart.getItems().stream()
                .map(i -> new CartItemResponse(
                        i.getId(),
                        i.getSku(),
                        i.getProductId(),
                        i.getProductName(),
                        i.getUnitPrice(),
                        i.getQuantity(),
                        i.getSubtotal()
                ))
                .toList();

        int totalCount = cart.getItems().stream().mapToInt(CartItem::getQuantity).sum();
        BigDecimal totalAmount = cart.calculateTotal();

        return new CartResponse(
                cart.getId(),
                cart.getUserId(),
                cart.getStatus().name(),
                itemResponses,
                totalCount,
                totalAmount
        );
    }
}
