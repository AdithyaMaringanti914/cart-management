package com.freshcart.order.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.freshcart.order.dto.request.CancelOrderRequest;
import com.freshcart.order.dto.request.CheckoutRequest;
import com.freshcart.order.dto.request.DeliveryAddressDto;
import com.freshcart.order.dto.response.OrderItemResponse;
import com.freshcart.order.dto.response.OrderResponse;
import com.freshcart.order.dto.response.PagedResponse;
import com.freshcart.order.exception.EmptyCartException;
import com.freshcart.order.exception.GlobalExceptionHandler;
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
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@ExtendWith(MockitoExtension.class)
class OrderControllerTest {

    private MockMvc mockMvc;
    private ObjectMapper objectMapper;

    @Mock
    private OrderService orderService;

    @InjectMocks
    private OrderController orderController;

    private UserPrincipal customerPrincipal;
    private OrderResponse sampleOrder;

    @BeforeEach
    void setUp() {
        customerPrincipal = new UserPrincipal(100L, "customer@freshcart.com", "CUSTOMER");

        HandlerMethodArgumentResolver authPrincipalResolver = new HandlerMethodArgumentResolver() {
            @Override
            public boolean supportsParameter(MethodParameter parameter) {
                return parameter.hasParameterAnnotation(AuthenticationPrincipal.class);
            }

            @Override
            public Object resolveArgument(MethodParameter parameter, ModelAndViewContainer mavContainer,
                                          NativeWebRequest webRequest, WebDataBinderFactory binderFactory) {
                return customerPrincipal;
            }
        };

        mockMvc = MockMvcBuilders.standaloneSetup(orderController)
                .setCustomArgumentResolvers(authPrincipalResolver, new PageableHandlerMethodArgumentResolver())
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();

        objectMapper = new ObjectMapper();

        DeliveryAddress addr = new DeliveryAddress("123 Main St", "Hyderabad", "Telangana", "500001", "9999999999");
        OrderItemResponse item = new OrderItemResponse(1L, 1L, "SKU-PROD-001", "Fresh Milk", new BigDecimal("3.49"), 2, new BigDecimal("6.98"));
        sampleOrder = new OrderResponse(
                10L, "ORD-12345", 100L, new BigDecimal("6.98"), new BigDecimal("0.35"),
                new BigDecimal("5.00"), BigDecimal.ZERO, new BigDecimal("12.33"),
                OrderStatus.CONFIRMED, "RES-12345", addr, List.of(item),
                OffsetDateTime.now(ZoneOffset.UTC), OffsetDateTime.now(ZoneOffset.UTC), null, null
        );
    }

    @Test
    @DisplayName("POST /api/orders/checkout: Returns 201 Created and confirmed order")
    void checkout_Success() throws Exception {
        DeliveryAddressDto addrDto = new DeliveryAddressDto("123 Main St", "Hyderabad", "Telangana", "500001", "9999999999");
        CheckoutRequest request = new CheckoutRequest(addrDto);

        when(orderService.checkout(eq(100L), any(CheckoutRequest.class))).thenReturn(sampleOrder);

        mockMvc.perform(post("/api/orders/checkout")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.orderNumber").value("ORD-12345"))
                .andExpect(jsonPath("$.status").value("CONFIRMED"))
                .andExpect(jsonPath("$.totalAmount").value(12.33));
    }

    @Test
    @DisplayName("POST /api/orders/checkout: Returns 400 Bad Request when cart is empty")
    void checkout_EmptyCart_Returns400() throws Exception {
        DeliveryAddressDto addrDto = new DeliveryAddressDto("123 Main St", "Hyderabad", "Telangana", "500001", "9999999999");
        CheckoutRequest request = new CheckoutRequest(addrDto);

        when(orderService.checkout(eq(100L), any(CheckoutRequest.class))).thenThrow(new EmptyCartException());

        mockMvc.perform(post("/api/orders/checkout")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value("Cannot perform checkout: shopping cart is empty"));
    }

    @Test
    @DisplayName("GET /api/orders: Returns paginated user orders")
    void getUserOrders_Success() throws Exception {
        PagedResponse<OrderResponse> pagedResponse = new PagedResponse<>(
                List.of(sampleOrder), 0, 10, 1, 1, true
        );

        when(orderService.getUserOrders(eq(100L), any(Pageable.class))).thenReturn(pagedResponse);

        mockMvc.perform(get("/api/orders?page=0&size=10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].orderNumber").value("ORD-12345"));
    }

    @Test
    @DisplayName("GET /api/orders/{orderId}: Returns order details")
    void getOrderDetails_Success() throws Exception {
        when(orderService.getOrderDetails(100L, false, 10L)).thenReturn(sampleOrder);

        mockMvc.perform(get("/api/orders/10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(10))
                .andExpect(jsonPath("$.status").value("CONFIRMED"));
    }

    @Test
    @DisplayName("POST /api/orders/{orderId}/cancel: Cancels eligible order")
    void cancelOrder_Success() throws Exception {
        sampleOrder.setStatus(OrderStatus.CANCELLED);
        sampleOrder.setCancellationReason("Changed mind");

        when(orderService.cancelOrder(eq(100L), eq(false), eq(10L), any())).thenReturn(sampleOrder);

        mockMvc.perform(post("/api/orders/10/cancel")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CancelOrderRequest("Changed mind"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"))
                .andExpect(jsonPath("$.cancellationReason").value("Changed mind"));
    }
}
