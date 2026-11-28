package com.freshcart.inventory.dto;

import com.freshcart.inventory.model.InventoryTransaction;
import com.freshcart.inventory.model.TransactionType;
import java.time.LocalDateTime;

public class InventoryTransactionResponse {

    private Long id;
    private String sku;
    private TransactionType transactionType;
    private Integer quantityChange;
    private Integer availableAfter;
    private Integer reservedAfter;
    private Integer totalAfter;
    private String referenceId;
    private String notes;
    private LocalDateTime timestamp;

    public InventoryTransactionResponse() {
    }

    public static InventoryTransactionResponse fromEntity(InventoryTransaction tx) {
        InventoryTransactionResponse res = new InventoryTransactionResponse();
        res.setId(tx.getId());
        res.setSku(tx.getSku());
        res.setTransactionType(tx.getTransactionType());
        res.setQuantityChange(tx.getQuantityChange());
        res.setAvailableAfter(tx.getAvailableAfter());
        res.setReservedAfter(tx.getReservedAfter());
        res.setTotalAfter(tx.getTotalAfter());
        res.setReferenceId(tx.getReferenceId());
        res.setNotes(tx.getNotes());
        res.setTimestamp(tx.getTimestamp());
        return res;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getSku() {
        return sku;
    }

    public void setSku(String sku) {
        this.sku = sku;
    }

    public TransactionType getTransactionType() {
        return transactionType;
    }

    public void setTransactionType(TransactionType transactionType) {
        this.transactionType = transactionType;
    }

    public Integer getQuantityChange() {
        return quantityChange;
    }

    public void setQuantityChange(Integer quantityChange) {
        this.quantityChange = quantityChange;
    }

    public Integer getAvailableAfter() {
        return availableAfter;
    }

    public void setAvailableAfter(Integer availableAfter) {
        this.availableAfter = availableAfter;
    }

    public Integer getReservedAfter() {
        return reservedAfter;
    }

    public void setReservedAfter(Integer reservedAfter) {
        this.reservedAfter = reservedAfter;
    }

    public Integer getTotalAfter() {
        return totalAfter;
    }

    public void setTotalAfter(Integer totalAfter) {
        this.totalAfter = totalAfter;
    }

    public String getReferenceId() {
        return referenceId;
    }

    public void setReferenceId(String referenceId) {
        this.referenceId = referenceId;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }

    public LocalDateTime getTimestamp() {
        return timestamp;
    }

    public void setTimestamp(LocalDateTime timestamp) {
        this.timestamp = timestamp;
    }
}
