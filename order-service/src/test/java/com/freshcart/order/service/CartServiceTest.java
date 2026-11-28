package com.freshcart.order.service;

import com.freshcart.order.client.ProductServiceClient;
import com.freshcart.order.client.dto.ProductClientResponse;
import com.freshcart.order.dto.request.AddToCartRequest;
import com.freshcart.order.dto.response.CartResponse;
import com.freshcart.order.exception.CartNotFoundException;
import com.freshcart.order.exception.ProductNotActiveException;
import com.freshcart.order.exception.ProductNotFoundException;
import com.freshcart.order.model.CartItem;
import com.freshcart.order.model.CartStatus;
import com.freshcart.order.model.ShoppingCart;
import com.freshcart.order.repository.ShoppingCartRepository;
import com.freshcart.order.service.impl.CartServiceImpl;
import feign.FeignException;
import feign.Request;
import feign.RequestTemplate;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.HashMap;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CartServiceTest {

    @Mock
    private ShoppingCartRepository cartRepository;

    @Mock
    private ProductServiceClient productServiceClient;

    @InjectMocks
    private CartServiceImpl cartService;

    private ShoppingCart cart;
    private ProductClientResponse milkProduct;

    @BeforeEach
    void setUp() {
        cart = new ShoppingCart(100L);
        cart.setId(1L);

        milkProduct = new ProductClientResponse(
                1L, "SKU-PROD-001", "Fresh Whole Milk", new BigDecimal("3.49"), true, 50
        );
    }

    @Test
    @DisplayName("getCart: Creates new active cart if not present and returns response")
    void getCart_CreatesCartWhenNotPresent() {
        when(cartRepository.findByUserIdAndStatus(100L, CartStatus.ACTIVE)).thenReturn(Optional.empty());
        when(cartRepository.save(any(ShoppingCart.class))).thenReturn(cart);

        CartResponse response = cartService.getCart(100L);

        assertNotNull(response);
        assertEquals(100L, response.getUserId());
        assertEquals("ACTIVE", response.getStatus());
        assertEquals(0, response.getItemCount());
    }

    @Test
    @DisplayName("addItem: Successfully adds new item with official product price")
    void addItem_NewItem_Success() {
        when(productServiceClient.getProductBySku("SKU-PROD-001")).thenReturn(milkProduct);
        when(cartRepository.findByUserIdAndStatus(100L, CartStatus.ACTIVE)).thenReturn(Optional.of(cart));
        when(cartRepository.save(any(ShoppingCart.class))).thenAnswer(i -> i.getArgument(0));

        AddToCartRequest request = new AddToCartRequest("SKU-PROD-001", 2);
        CartResponse response = cartService.addItem(100L, request);

        assertNotNull(response);
        assertEquals(1, response.getItems().size());
        assertEquals(2, response.getItemCount());
        assertEquals(new BigDecimal("6.98"), response.getTotalAmount());
        assertEquals("Fresh Whole Milk", response.getItems().get(0).getProductName());
    }

    @Test
    @DisplayName("addItem: Increments quantity when item already in cart")
    void addItem_ExistingItem_IncrementsQuantity() {
        CartItem existingItem = new CartItem(cart, "SKU-PROD-001", 1L, "Fresh Whole Milk", new BigDecimal("3.49"), 1);
        cart.addItem(existingItem);

        when(productServiceClient.getProductBySku("SKU-PROD-001")).thenReturn(milkProduct);
        when(cartRepository.findByUserIdAndStatus(100L, CartStatus.ACTIVE)).thenReturn(Optional.of(cart));
        when(cartRepository.save(any(ShoppingCart.class))).thenAnswer(i -> i.getArgument(0));

        AddToCartRequest request = new AddToCartRequest("SKU-PROD-001", 3);
        CartResponse response = cartService.addItem(100L, request);

        assertNotNull(response);
        assertEquals(1, response.getItems().size());
        assertEquals(4, response.getItemCount()); // 1 + 3 = 4
        assertEquals(new BigDecimal("13.96"), response.getTotalAmount());
    }

    @Test
    @DisplayName("addItem: Throws ProductNotActiveException when product is inactive")
    void addItem_InactiveProduct_ThrowsException() {
        milkProduct.setActive(false);
        when(productServiceClient.getProductBySku("SKU-PROD-001")).thenReturn(milkProduct);

        AddToCartRequest request = new AddToCartRequest("SKU-PROD-001", 1);
        assertThrows(ProductNotActiveException.class, () -> cartService.addItem(100L, request));
    }

    @Test
    @DisplayName("addItem: Throws ProductNotFoundException when product does not exist")
    void addItem_ProductNotFound_ThrowsException() {
        Request feignRequest = Request.create(Request.HttpMethod.GET, "/api/products/sku/INVALID",
                new HashMap<>(), null, StandardCharsets.UTF_8, new RequestTemplate());
        when(productServiceClient.getProductBySku("INVALID"))
                .thenThrow(new FeignException.NotFound("Not Found", feignRequest, null, null));

        AddToCartRequest request = new AddToCartRequest("INVALID", 1);
        assertThrows(ProductNotFoundException.class, () -> cartService.addItem(100L, request));
    }

    @Test
    @DisplayName("updateItemQuantity: Updates quantity and recalculates totals")
    void updateItemQuantity_Success() {
        CartItem existingItem = new CartItem(cart, "SKU-PROD-001", 1L, "Fresh Whole Milk", new BigDecimal("3.49"), 2);
        cart.addItem(existingItem);

        when(cartRepository.findByUserIdAndStatus(100L, CartStatus.ACTIVE)).thenReturn(Optional.of(cart));
        when(productServiceClient.getProductBySku("SKU-PROD-001")).thenReturn(milkProduct);
        when(cartRepository.save(any(ShoppingCart.class))).thenAnswer(i -> i.getArgument(0));

        CartResponse response = cartService.updateItemQuantity(100L, "SKU-PROD-001", 5);

        assertNotNull(response);
        assertEquals(5, response.getItemCount());
        assertEquals(new BigDecimal("17.45"), response.getTotalAmount());
    }

    @Test
    @DisplayName("updateItemQuantity: Removes item when quantity is 0")
    void updateItemQuantity_Zero_RemovesItem() {
        CartItem existingItem = new CartItem(cart, "SKU-PROD-001", 1L, "Fresh Whole Milk", new BigDecimal("3.49"), 2);
        cart.addItem(existingItem);

        when(cartRepository.findByUserIdAndStatus(100L, CartStatus.ACTIVE)).thenReturn(Optional.of(cart));
        when(cartRepository.save(any(ShoppingCart.class))).thenAnswer(i -> i.getArgument(0));

        CartResponse response = cartService.updateItemQuantity(100L, "SKU-PROD-001", 0);

        assertNotNull(response);
        assertEquals(0, response.getItems().size());
        assertEquals(0, response.getItemCount());
    }

    @Test
    @DisplayName("removeItem: Successfully removes specified SKU from cart")
    void removeItem_Success() {
        CartItem existingItem = new CartItem(cart, "SKU-PROD-001", 1L, "Fresh Whole Milk", new BigDecimal("3.49"), 2);
        cart.addItem(existingItem);

        when(cartRepository.findByUserIdAndStatus(100L, CartStatus.ACTIVE)).thenReturn(Optional.of(cart));
        when(cartRepository.save(any(ShoppingCart.class))).thenAnswer(i -> i.getArgument(0));

        CartResponse response = cartService.removeItem(100L, "SKU-PROD-001");

        assertNotNull(response);
        assertTrue(response.getItems().isEmpty());
    }

    @Test
    @DisplayName("clearCart: Clears all items in the cart")
    void clearCart_Success() {
        CartItem existingItem = new CartItem(cart, "SKU-PROD-001", 1L, "Fresh Whole Milk", new BigDecimal("3.49"), 2);
        cart.addItem(existingItem);

        when(cartRepository.findByUserIdAndStatus(100L, CartStatus.ACTIVE)).thenReturn(Optional.of(cart));

        cartService.clearCart(100L);

        assertTrue(cart.getItems().isEmpty());
        verify(cartRepository).save(cart);
    }
}
