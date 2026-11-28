package com.freshcart.product_service.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.freshcart.product_service.dto.PagedResponse;
import com.freshcart.product_service.dto.ProductRequest;
import com.freshcart.product_service.dto.ProductResponse;
import com.freshcart.product_service.exception.GlobalExceptionHandler;
import com.freshcart.product_service.exception.ProductNotFoundException;
import com.freshcart.product_service.service.ProductService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.math.BigDecimal;
import java.util.List;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@ExtendWith(MockitoExtension.class)
class ProductControllerTest {

    private MockMvc mockMvc;

    private ObjectMapper objectMapper;

    @Mock
    private ProductService productService;

    @InjectMocks
    private ProductController productController;

    private ProductResponse testResponse;
    private ProductRequest testRequest;

    @BeforeEach
    void setUp() {
        objectMapper = new ObjectMapper();
        mockMvc = MockMvcBuilders
                .standaloneSetup(productController)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();

        testResponse = new ProductResponse();
        testResponse.setId(1L);
        testResponse.setSku("SKU-TEST-001");
        testResponse.setName("Test Organic Apple");
        testResponse.setDescription("Crisp sweet apple");
        testResponse.setCategory("Produce");
        testResponse.setPrice(new BigDecimal("2.99"));
        testResponse.setStockQuantity(100);
        testResponse.setUnit("kg");
        testResponse.setActive(true);

        testRequest = new ProductRequest(
                "SKU-TEST-001",
                "Test Organic Apple",
                "Crisp sweet apple",
                "Produce",
                new BigDecimal("2.99"),
                100,
                "kg",
                "http://image.url",
                true
        );
    }

    @Test
    void getAllProducts_Returns200() throws Exception {
        PagedResponse<ProductResponse> pagedResponse = new PagedResponse<>(
                List.of(testResponse), 0, 10, 1, 1, true
        );
        when(productService.getAllProducts(anyInt(), anyInt(), anyString(), anyString(), any(), any(), any()))
                .thenReturn(pagedResponse);

        mockMvc.perform(get("/api/products"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].name").value("Test Organic Apple"))
                .andExpect(jsonPath("$.content[0].sku").value("SKU-TEST-001"));
    }

    @Test
    void getProductById_Returns200() throws Exception {
        when(productService.getProductById(1L)).thenReturn(testResponse);

        mockMvc.perform(get("/api/products/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.name").value("Test Organic Apple"));
    }

    @Test
    void getProductById_NotFound_Returns404() throws Exception {
        when(productService.getProductById(999L)).thenThrow(new ProductNotFoundException(999L));

        mockMvc.perform(get("/api/products/999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    void createProduct_Returns201() throws Exception {
        when(productService.createProduct(any(ProductRequest.class))).thenReturn(testResponse);

        mockMvc.perform(post("/api/products")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(testRequest)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.sku").value("SKU-TEST-001"))
                .andExpect(jsonPath("$.name").value("Test Organic Apple"));
    }

    @Test
    void updateProduct_Returns200() throws Exception {
        when(productService.updateProduct(eq(1L), any(ProductRequest.class))).thenReturn(testResponse);

        mockMvc.perform(put("/api/products/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(testRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Test Organic Apple"));
    }

    @Test
    void deleteProduct_Returns204() throws Exception {
        doNothing().when(productService).deleteProduct(1L);

        mockMvc.perform(delete("/api/products/1"))
                .andExpect(status().isNoContent());
    }
}
