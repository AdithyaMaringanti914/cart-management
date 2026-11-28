package com.freshcart.order.client.dto;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;

public class ProductClientResponse implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    private Long id;
    private String sku;
    private String name;
    private BigDecimal price;
    private Boolean active;
    private Integer stockQuantity;

    public ProductClientResponse() {
    }

    public ProductClientResponse(Long id, String sku, String name, BigDecimal price, Boolean active, Integer stockQuantity) {
        this.id = id;
        this.sku = sku;
        this.name = name;
        this.price = price;
        this.active = active;
        this.stockQuantity = stockQuantity;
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

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public BigDecimal getPrice() {
        return price;
    }

    public void setPrice(BigDecimal price) {
        this.price = price;
    }

    public Boolean getActive() {
        return active;
    }

    public void setActive(Boolean active) {
        this.active = active;
    }

    public boolean isProductActive() {
        return Boolean.TRUE.equals(this.active);
    }

    public Integer getStockQuantity() {
        return stockQuantity;
    }

    public void setStockQuantity(Integer stockQuantity) {
        this.stockQuantity = stockQuantity;
    }
}
