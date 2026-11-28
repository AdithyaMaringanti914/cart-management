package com.freshcart.order.service;

import com.freshcart.order.dto.request.AddToCartRequest;
import com.freshcart.order.dto.response.CartResponse;

public interface CartService {

    CartResponse getCart(Long userId);

    CartResponse addItem(Long userId, AddToCartRequest request);

    CartResponse updateItemQuantity(Long userId, String sku, int quantity);

    CartResponse removeItem(Long userId, String sku);

    void clearCart(Long userId);
}
