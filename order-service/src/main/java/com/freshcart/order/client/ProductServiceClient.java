package com.freshcart.order.client;

import com.freshcart.order.client.dto.ProductClientResponse;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@FeignClient(name = "product-service")
public interface ProductServiceClient {

    @GetMapping("/api/products/sku/{sku}")
    ProductClientResponse getProductBySku(@PathVariable("sku") String sku);
}
