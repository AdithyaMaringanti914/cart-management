package com.freshcart.inventory.exception;

public class DuplicateReservationException extends RuntimeException {

    public DuplicateReservationException(String reservationId) {
        super("Reservation with ID '" + reservationId + "' already exists");
    }
}
