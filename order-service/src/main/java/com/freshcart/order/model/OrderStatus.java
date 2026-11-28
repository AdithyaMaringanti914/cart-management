package com.freshcart.order.model;

public enum OrderStatus {
    PENDING,
    CONFIRMED,
    PROCESSING,
    READY_FOR_DELIVERY,
    OUT_FOR_DELIVERY,
    DELIVERED,
    CANCELLED,
    FAILED;

    public boolean canTransitionTo(OrderStatus next) {
        if (this == next) return true;
        return switch (this) {
            case PENDING -> next == CONFIRMED || next == CANCELLED || next == FAILED;
            case CONFIRMED -> next == PROCESSING || next == CANCELLED;
            case PROCESSING -> next == READY_FOR_DELIVERY || next == CANCELLED;
            case READY_FOR_DELIVERY -> next == OUT_FOR_DELIVERY || next == CANCELLED;
            case OUT_FOR_DELIVERY -> next == DELIVERED || next == CANCELLED;
            case DELIVERED, CANCELLED, FAILED -> false; // Terminal states
        };
    }

    public boolean isCancellable() {
        return this == PENDING || this == CONFIRMED || this == PROCESSING || this == READY_FOR_DELIVERY;
    }
}
