package com.freshcart.order.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.freshcart.order.dto.request.UpdateOrderStatusRequest;
import com.freshcart.order.dto.response.OrderResponse;
import com.freshcart.order.dto.response.PagedResponse;
import com.freshcart.order.exception.GlobalExceptionHandler;
import com.freshcart.order.exception.InvalidOrderStateException;
import com.freshcart.order.model.DeliveryAddress;
import com.freshcart.order.model.OrderStatus;
import com.freshcart.order.security.UserPrincipal;
import com.freshcart.order.service.OrderService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.core.MethodParameter;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableHandlerMethodArgumentResolver;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.support.WebDataBinderFactory;
import org.springframework.web.context.request.NativeWebRequest;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.method.support.ModelAndViewContainer;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.Collections;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@ExtendWith(MockitoExtension.class)
class AdminOrderControllerTest {

    private MockMvc mockMvc;
    private ObjectMapper objectMapper;

    @Mock
    private OrderService orderService;

    @InjectMocks
    private AdminOrderController adminOrderController;

    private UserPrincipal adminPrincipal;
    private OrderResponse sampleOrder;

    @BeforeEach
    void setUp() {
        adminPrincipal = new UserPrincipal(1L, "admin@freshcart.com", "ADMIN");

        HandlerMethodArgumentResolver authPrincipalResolver = new HandlerMethodArgumentResolver() {
            @Override
            public boolean supportsParameter(MethodParameter parameter) {
                return parameter.hasParameterAnnotation(AuthenticationPrincipal.class);
            }

            @Override
            public Object resolveArgument(MethodParameter parameter, ModelAndViewContainer mavContainer,
                                          NativeWebRequest webRequest, WebDataBinderFactory binderFactory) {
                return adminPrincipal;
            }
        };

        mockMvc = MockMvcBuilders.standaloneSetup(adminOrderController)
                .setCustomArgumentResolvers(authPrincipalResolver, new PageableHandlerMethodArgumentResolver())
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();

        objectMapper = new ObjectMapper();

        DeliveryAddress addr = new DeliveryAddress("123 Main St", "Hyderabad", "Telangana", "500001", "9999999999");
        sampleOrder = new OrderResponse(
                10L, "ORD-12345", 100L, new BigDecimal("6.98"), new BigDecimal("0.35"),
                new BigDecimal("5.00"), BigDecimal.ZERO, new BigDecimal("12.33"),
                OrderStatus.PROCESSING, "RES-12345", addr, Collections.emptyList(),
                OffsetDateTime.now(ZoneOffset.UTC), OffsetDateTime.now(ZoneOffset.UTC), null, null
        );
    }

    @Test
    @DisplayName("GET /api/admin/orders: Returns paginated orders for admin")
    void getAllOrders_Success() throws Exception {
        PagedResponse<OrderResponse> pagedResponse = new PagedResponse<>(
                List.of(sampleOrder), 0, 10, 1, 1, true
        );

        when(orderService.getAllOrders(eq(null), any(Pageable.class))).thenReturn(pagedResponse);

        mockMvc.perform(get("/api/admin/orders?page=0&size=10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].orderNumber").value("ORD-12345"));
    }

    @Test
    @DisplayName("PUT /api/admin/orders/{orderId}/status: Admin transitions order status")
    void updateOrderStatus_Success() throws Exception {
        UpdateOrderStatusRequest request = new UpdateOrderStatusRequest(OrderStatus.READY_FOR_DELIVERY, "Ready for pickup");
        sampleOrder.setStatus(OrderStatus.READY_FOR_DELIVERY);

        when(orderService.updateOrderStatus(eq(10L), any(UpdateOrderStatusRequest.class))).thenReturn(sampleOrder);

        mockMvc.perform(put("/api/admin/orders/10/status")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("READY_FOR_DELIVERY"));
    }

    @Test
    @DisplayName("PUT /api/admin/orders/{orderId}/status: Returns 400 on invalid status transition")
    void updateOrderStatus_InvalidTransition_Returns400() throws Exception {
        UpdateOrderStatusRequest request = new UpdateOrderStatusRequest(OrderStatus.PROCESSING, "Invalid jump");

        when(orderService.updateOrderStatus(eq(10L), any(UpdateOrderStatusRequest.class)))
                .thenThrow(new InvalidOrderStateException("Cannot transition from DELIVERED to PROCESSING"));

        mockMvc.perform(put("/api/admin/orders/10/status")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value("Cannot transition from DELIVERED to PROCESSING"));
    }
}
