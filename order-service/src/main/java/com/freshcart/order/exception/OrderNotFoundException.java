package com.freshcart.order.exception;

import java.io.Serial;

public class OrderNotFoundException extends RuntimeException {

    @Serial
    private static final long serialVersionUID = 1L;

    public OrderNotFoundException(Long id) {
        super("Order not found with ID: " + id);
    }

    public OrderNotFoundException(String message) {
        super(message);
    }
}
