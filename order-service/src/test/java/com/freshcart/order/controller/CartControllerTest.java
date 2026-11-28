package com.freshcart.order.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.freshcart.order.dto.request.AddToCartRequest;
import com.freshcart.order.dto.request.UpdateCartItemRequest;
import com.freshcart.order.dto.response.CartItemResponse;
import com.freshcart.order.dto.response.CartResponse;
import com.freshcart.order.exception.GlobalExceptionHandler;
import com.freshcart.order.exception.ProductNotFoundException;
import com.freshcart.order.security.UserPrincipal;
import com.freshcart.order.service.CartService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.core.MethodParameter;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.support.WebDataBinderFactory;
import org.springframework.web.context.request.NativeWebRequest;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.method.support.ModelAndViewContainer;

import java.math.BigDecimal;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@ExtendWith(MockitoExtension.class)
class CartControllerTest {

    private MockMvc mockMvc;
    private ObjectMapper objectMapper;

    @Mock
    private CartService cartService;

    @InjectMocks
    private CartController cartController;

    private UserPrincipal principal;
    private CartResponse sampleCart;

    @BeforeEach
    void setUp() {
        principal = new UserPrincipal(100L, "customer@freshcart.com", "CUSTOMER");

        HandlerMethodArgumentResolver authPrincipalResolver = new HandlerMethodArgumentResolver() {
            @Override
            public boolean supportsParameter(MethodParameter parameter) {
                return parameter.hasParameterAnnotation(AuthenticationPrincipal.class);
            }

            @Override
            public Object resolveArgument(MethodParameter parameter, ModelAndViewContainer mavContainer,
                                          NativeWebRequest webRequest, WebDataBinderFactory binderFactory) {
                return principal;
            }
        };

        mockMvc = MockMvcBuilders.standaloneSetup(cartController)
                .setCustomArgumentResolvers(authPrincipalResolver)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();

        objectMapper = new ObjectMapper();

        CartItemResponse item = new CartItemResponse(
                1L, "SKU-PROD-001", 1L, "Fresh Whole Milk", new BigDecimal("3.49"), 2, new BigDecimal("6.98")
        );
        sampleCart = new CartResponse(1L, 100L, "ACTIVE", List.of(item), 2, new BigDecimal("6.98"));
    }

    @Test
    @DisplayName("GET /api/cart: Returns customer shopping cart")
    void getCart_Success() throws Exception {
        when(cartService.getCart(100L)).thenReturn(sampleCart);

        mockMvc.perform(get("/api/cart"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.userId").value(100))
                .andExpect(jsonPath("$.itemCount").value(2))
                .andExpect(jsonPath("$.totalAmount").value(6.98))
                .andExpect(jsonPath("$.items[0].sku").value("SKU-PROD-001"));
    }

    @Test
    @DisplayName("POST /api/cart/items: Adds item to cart")
    void addItem_Success() throws Exception {
        AddToCartRequest request = new AddToCartRequest("SKU-PROD-001", 2);
        when(cartService.addItem(eq(100L), any(AddToCartRequest.class))).thenReturn(sampleCart);

        mockMvc.perform(post("/api/cart/items")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].sku").value("SKU-PROD-001"));
    }

    @Test
    @DisplayName("POST /api/cart/items: Returns 404 when product SKU not found")
    void addItem_ProductNotFound_Returns404() throws Exception {
        AddToCartRequest request = new AddToCartRequest("UNKNOWN-SKU", 1);
        when(cartService.addItem(eq(100L), any(AddToCartRequest.class)))
                .thenThrow(new ProductNotFoundException("UNKNOWN-SKU"));

        mockMvc.perform(post("/api/cart/items")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    @DisplayName("PUT /api/cart/items/{sku}: Updates item quantity")
    void updateItemQuantity_Success() throws Exception {
        UpdateCartItemRequest request = new UpdateCartItemRequest(5);
        sampleCart.setItemCount(5);
        when(cartService.updateItemQuantity(100L, "SKU-PROD-001", 5)).thenReturn(sampleCart);

        mockMvc.perform(put("/api/cart/items/SKU-PROD-001")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.itemCount").value(5));
    }

    @Test
    @DisplayName("DELETE /api/cart/items/{sku}: Removes item from cart")
    void removeItem_Success() throws Exception {
        CartResponse emptyCart = new CartResponse(1L, 100L, "ACTIVE", java.util.Collections.emptyList(), 0, BigDecimal.ZERO);
        when(cartService.removeItem(100L, "SKU-PROD-001")).thenReturn(emptyCart);

        mockMvc.perform(delete("/api/cart/items/SKU-PROD-001"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.itemCount").value(0));
    }

    @Test
    @DisplayName("DELETE /api/cart: Clears shopping cart and returns 204")
    void clearCart_Success() throws Exception {
        mockMvc.perform(delete("/api/cart"))
                .andExpect(status().isNoContent());
    }
}
