package com.freshcart.order.exception;

import java.io.Serial;

public class EmptyCartException extends RuntimeException {

    @Serial
    private static final long serialVersionUID = 1L;

    public EmptyCartException() {
        super("Cannot perform checkout: shopping cart is empty");
    }
}
