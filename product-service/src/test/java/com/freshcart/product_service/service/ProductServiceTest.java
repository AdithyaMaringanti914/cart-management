package com.freshcart.product_service.service;

import com.freshcart.product_service.dto.PagedResponse;
import com.freshcart.product_service.dto.ProductRequest;
import com.freshcart.product_service.dto.ProductResponse;
import com.freshcart.product_service.exception.DuplicateSkuException;
import com.freshcart.product_service.exception.ProductNotFoundException;
import com.freshcart.product_service.model.Product;
import com.freshcart.product_service.repository.ProductRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.ArgumentMatchers;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ProductServiceTest {

    @Mock
    private ProductRepository productRepository;

    @InjectMocks
    private ProductServiceImpl productService;

    private Product testProduct;
    private ProductRequest testRequest;

    @BeforeEach
    void setUp() {
        testProduct = new Product("SKU-TEST-001", "Test Apple", "Crisp organic apple", "Produce", new BigDecimal("3.99"), 50, "kg", "http://image.url");
        testProduct.setId(1L);

        testRequest = new ProductRequest("SKU-TEST-001", "Test Apple", "Crisp organic apple", "Produce", new BigDecimal("3.99"), 50, "kg", "http://image.url", true);
    }

    @Test
    void createProduct_Success() {
        when(productRepository.existsBySku("SKU-TEST-001")).thenReturn(false);
        when(productRepository.save(any(Product.class))).thenReturn(testProduct);

        ProductResponse response = productService.createProduct(testRequest);

        assertNotNull(response);
        assertEquals("SKU-TEST-001", response.getSku());
        assertEquals("Test Apple", response.getName());
        verify(productRepository).save(any(Product.class));
    }

    @Test
    void createProduct_DuplicateSku_ThrowsException() {
        when(productRepository.existsBySku("SKU-TEST-001")).thenReturn(true);

        assertThrows(DuplicateSkuException.class, () -> productService.createProduct(testRequest));
        verify(productRepository, never()).save(any(Product.class));
    }

    @Test
    void getProductById_Success() {
        when(productRepository.findById(1L)).thenReturn(Optional.of(testProduct));

        ProductResponse response = productService.getProductById(1L);

        assertNotNull(response);
        assertEquals(1L, response.getId());
        assertEquals("Test Apple", response.getName());
    }

    @Test
    void getProductById_NotFound_ThrowsException() {
        when(productRepository.findById(999L)).thenReturn(Optional.empty());

        assertThrows(ProductNotFoundException.class, () -> productService.getProductById(999L));
    }

    @Test
    void getProductBySku_Success() {
        when(productRepository.findBySku("SKU-TEST-001")).thenReturn(Optional.of(testProduct));

        ProductResponse response = productService.getProductBySku("SKU-TEST-001");

        assertNotNull(response);
        assertEquals("SKU-TEST-001", response.getSku());
    }

    @Test
    void getAllProducts_Success() {
        Page<Product> page = new PageImpl<>(List.of(testProduct));
        when(productRepository.findAll(ArgumentMatchers.<Specification<Product>>any(), any(Pageable.class))).thenReturn(page);

        PagedResponse<ProductResponse> response = productService.getAllProducts(0, 10, "id", "asc", null, null, null);

        assertNotNull(response);
        assertEquals(1, response.getContent().size());
        assertEquals("Test Apple", response.getContent().get(0).getName());
    }

    @Test
    void updateProduct_Success() {
        when(productRepository.findById(1L)).thenReturn(Optional.of(testProduct));
        when(productRepository.existsBySkuAndIdNot(eq("SKU-TEST-001"), eq(1L))).thenReturn(false);
        when(productRepository.save(any(Product.class))).thenReturn(testProduct);

        ProductResponse response = productService.updateProduct(1L, testRequest);

        assertNotNull(response);
        assertEquals("Test Apple", response.getName());
        verify(productRepository).save(any(Product.class));
    }

    @Test
    void deleteProduct_Success() {
        when(productRepository.findById(1L)).thenReturn(Optional.of(testProduct));
        doNothing().when(productRepository).delete(testProduct);

        assertDoesNotThrow(() -> productService.deleteProduct(1L));
        verify(productRepository).delete(testProduct);
    }
}
