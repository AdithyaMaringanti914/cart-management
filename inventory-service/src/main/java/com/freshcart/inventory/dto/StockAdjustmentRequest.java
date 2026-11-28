package com.freshcart.inventory.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public class StockAdjustmentRequest {

    @NotBlank(message = "SKU is required")
    private String sku;

    @NotNull(message = "Quantity change is required")
    private Integer quantityChange; // can be positive (restock) or negative (damaged/loss)

    @NotBlank(message = "Reason is required (e.g. RESTOCK, DAMAGE, AUDIT_CORRECTION)")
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
