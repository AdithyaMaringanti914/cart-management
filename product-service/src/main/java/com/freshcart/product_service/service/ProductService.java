package com.freshcart.product_service.service;

import com.freshcart.product_service.dto.PagedResponse;
import com.freshcart.product_service.dto.ProductRequest;
import com.freshcart.product_service.dto.ProductResponse;

import java.util.List;

public interface ProductService {

    ProductResponse createProduct(ProductRequest request);

    ProductResponse getProductById(Long id);

    ProductResponse getProductBySku(String sku);

    PagedResponse<ProductResponse> getAllProducts(int page, int size, String sortBy, String sortDir, String category, String search, Boolean activeOnly);

    ProductResponse updateProduct(Long id, ProductRequest request);

    void deleteProduct(Long id);

    List<String> getCategories();
}
