package com.freshcart.order.client.dto;

import java.util.List;

public class InventoryReservationRequest {

    private String orderId;
    private List<InventorySkuQuantity> items;

    public InventoryReservationRequest() {
    }

    public InventoryReservationRequest(String orderId, List<InventorySkuQuantity> items) {
        this.orderId = orderId;
        this.items = items;
    }

    public String getOrderId() {
        return orderId;
    }

    public void setOrderId(String orderId) {
        this.orderId = orderId;
    }

    public List<InventorySkuQuantity> getItems() {
        return items;
    }

    public void setItems(List<InventorySkuQuantity> items) {
        this.items = items;
    }
}
