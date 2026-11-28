package com.freshcart.inventory.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import java.util.List;

public class AvailabilityCheckRequest {

    @NotEmpty(message = "Items list cannot be empty")
    @Valid
    private List<SkuQuantityRequest> items;

    public AvailabilityCheckRequest() {
    }

    public AvailabilityCheckRequest(List<SkuQuantityRequest> items) {
        this.items = items;
    }

    public List<SkuQuantityRequest> getItems() {
        return items;
    }

    public void setItems(List<SkuQuantityRequest> items) {
        this.items = items;
    }
}
