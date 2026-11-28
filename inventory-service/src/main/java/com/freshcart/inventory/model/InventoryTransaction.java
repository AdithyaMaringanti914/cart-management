package com.freshcart.inventory.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "inventory_transactions", indexes = {
    @Index(name = "idx_tx_sku", columnList = "sku"),
    @Index(name = "idx_tx_timestamp", columnList = "timestamp")
})
public class InventoryTransaction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 50)
    private String sku;

    @Enumerated(EnumType.STRING)
    @Column(name = "transaction_type", nullable = false, length = 30)
    private TransactionType transactionType;

    @Column(name = "quantity_change", nullable = false)
    private Integer quantityChange;

    @Column(name = "available_after", nullable = false)
    private Integer availableAfter;

    @Column(name = "reserved_after", nullable = false)
    private Integer reservedAfter;

    @Column(name = "total_after", nullable = false)
    private Integer totalAfter;

    @Column(name = "reference_id", length = 100)
    private String referenceId;

    @Column(length = 255)
    private String notes;

    @Column(nullable = false)
    private LocalDateTime timestamp;

    public InventoryTransaction() {
    }

    public InventoryTransaction(String sku, TransactionType transactionType, Integer quantityChange,
                                Integer availableAfter, Integer reservedAfter, Integer totalAfter,
                                String referenceId, String notes) {
        this.sku = sku;
        this.transactionType = transactionType;
        this.quantityChange = quantityChange;
        this.availableAfter = availableAfter;
        this.reservedAfter = reservedAfter;
        this.totalAfter = totalAfter;
        this.referenceId = referenceId;
        this.notes = notes;
        this.timestamp = LocalDateTime.now();
    }

    @PrePersist
    protected void onCreate() {
        if (this.timestamp == null) {
            this.timestamp = LocalDateTime.now();
        }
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
