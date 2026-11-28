package com.freshcart.inventory.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import java.util.List;

public class ReservationRequest {

    @NotBlank(message = "Order ID is required")
    private String orderId;

    private String reservationId; // optional; auto-generated if not provided

    @NotEmpty(message = "Items list cannot be empty")
    @Valid
    private List<SkuQuantityRequest> items;

    public ReservationRequest() {
    }

    public ReservationRequest(String orderId, List<SkuQuantityRequest> items) {
        this.orderId = orderId;
        this.items = items;
    }

    public String getOrderId() {
        return orderId;
    }

    public void setOrderId(String orderId) {
        this.orderId = orderId;
    }

    public String getReservationId() {
        return reservationId;
    }

    public void setReservationId(String reservationId) {
        this.reservationId = reservationId;
    }

    public List<SkuQuantityRequest> getItems() {
        return items;
    }

    public void setItems(List<SkuQuantityRequest> items) {
        this.items = items;
    }
}
