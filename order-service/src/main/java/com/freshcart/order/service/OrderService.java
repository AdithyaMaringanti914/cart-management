package com.freshcart.order.service;

import com.freshcart.order.dto.request.CancelOrderRequest;
import com.freshcart.order.dto.request.CheckoutRequest;
import com.freshcart.order.dto.request.UpdateOrderStatusRequest;
import com.freshcart.order.dto.response.OrderResponse;
import com.freshcart.order.dto.response.PagedResponse;
import com.freshcart.order.model.OrderStatus;
import org.springframework.data.domain.Pageable;
import org.springframework.lang.Nullable;

public interface OrderService {

    OrderResponse checkout(Long userId, CheckoutRequest request);

    PagedResponse<OrderResponse> getUserOrders(Long userId, Pageable pageable);

    OrderResponse getOrderDetails(Long userId, boolean isAdmin, Long orderId);

    OrderResponse cancelOrder(Long userId, boolean isAdmin, Long orderId, CancelOrderRequest request);

    PagedResponse<OrderResponse> getAllOrders(@Nullable OrderStatus status, Pageable pageable);

    OrderResponse updateOrderStatus(Long orderId, UpdateOrderStatusRequest request);
}
