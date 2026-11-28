package com.freshcart.order.exception;

import java.io.Serial;

public class ProductNotActiveException extends RuntimeException {

    @Serial
    private static final long serialVersionUID = 1L;

    public ProductNotActiveException(String sku) {
        super("Product with SKU '" + sku + "' is currently inactive and not available for purchase");
    }
}
