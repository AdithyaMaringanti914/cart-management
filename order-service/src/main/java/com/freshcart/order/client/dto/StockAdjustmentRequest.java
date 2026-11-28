package com.freshcart.order.client.dto;

import java.io.Serial;
import java.io.Serializable;

public class StockAdjustmentRequest implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    private String sku;
    private Integer quantityChange;
    private String reason;
    private String note;

    public StockAdjustmentRequest() {
    }

    public StockAdjustmentRequest(String sku, Integer quantityChange, String reason, String note) {
        this.sku = sku;
        this.quantityChange = quantityChange;
        this.reason = reason;
        this.note = note;
    }

    public String getSku() {
        return sku;
    }

    public void setSku(String sku) {
        this.sku = sku;
    }

    public Integer getQuantityChange() {
        return quantityChange;
    }

    public void setQuantityChange(Integer quantityChange) {
        this.quantityChange = quantityChange;
    }

    public String getReason() {
        return reason;
    }

    public void setReason(String reason) {
        this.reason = reason;
    }

    public String getNote() {
        return note;
    }

    public void setNote(String note) {
        this.note = note;
    }
}
