package com.freshcart.order.client.dto;

public class InventorySkuQuantity {

    private String sku;
    private Integer quantity;

    public InventorySkuQuantity() {
    }

    public InventorySkuQuantity(String sku, Integer quantity) {
        this.sku = sku;
        this.quantity = quantity;
    }

    public String getSku() {
        return sku;
    }

    public void setSku(String sku) {
        this.sku = sku;
    }

    public Integer getQuantity() {
        return quantity;
    }

    public void setQuantity(Integer quantity) {
        this.quantity = quantity;
    }
}
