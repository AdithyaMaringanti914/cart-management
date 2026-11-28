package com.freshcart.order.exception;

import java.io.Serial;

public class InvalidOrderStateException extends RuntimeException {

    @Serial
    private static final long serialVersionUID = 1L;

    public InvalidOrderStateException(String message) {
        super(message);
    }
}
