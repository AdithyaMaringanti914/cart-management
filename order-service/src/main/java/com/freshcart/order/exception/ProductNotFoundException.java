package com.freshcart.order.exception;

import java.io.Serial;

public class ProductNotFoundException extends RuntimeException {

    @Serial
    private static final long serialVersionUID = 1L;

    public ProductNotFoundException(String sku) {
        super("Product not found with SKU: " + sku);
    }
}
