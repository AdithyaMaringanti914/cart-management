package com.freshcart.order.client.dto;

public class InventoryReservationResponse {

    private String reservationId;
    private String orderId;
    private String status;
    private String message;

    public InventoryReservationResponse() {
    }

    public InventoryReservationResponse(String reservationId, String orderId, String status, String message) {
        this.reservationId = reservationId;
        this.orderId = orderId;
        this.status = status;
        this.message = message;
    }

    public String getReservationId() {
        return reservationId;
    }

    public void setReservationId(String reservationId) {
        this.reservationId = reservationId;
    }

    public String getOrderId() {
        return orderId;
    }

    public void setOrderId(String orderId) {
        this.orderId = orderId;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }
}
