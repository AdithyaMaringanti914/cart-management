package com.freshcart.inventory.dto;

import com.freshcart.inventory.model.ReservationStatus;
import java.time.LocalDateTime;
import java.util.List;

public class ReservationResponse {

    private String reservationId;
    private String orderId;
    private ReservationStatus status;
    private List<SkuQuantityRequest> items;
    private LocalDateTime timestamp;
    private String message;

    public ReservationResponse() {
    }

    public ReservationResponse(String reservationId, String orderId, ReservationStatus status, List<SkuQuantityRequest> items, String message) {
        this.reservationId = reservationId;
        this.orderId = orderId;
        this.status = status;
        this.items = items;
        this.message = message;
        this.timestamp = LocalDateTime.now();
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

    public ReservationStatus getStatus() {
        return status;
    }

    public void setStatus(ReservationStatus status) {
        this.status = status;
    }

    public List<SkuQuantityRequest> getItems() {
        return items;
    }

    public void setItems(List<SkuQuantityRequest> items) {
        this.items = items;
    }

    public LocalDateTime getTimestamp() {
        return timestamp;
    }

    public void setTimestamp(LocalDateTime timestamp) {
        this.timestamp = timestamp;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }
}
