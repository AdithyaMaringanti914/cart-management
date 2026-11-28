package com.freshcart.inventory.dto;

import java.util.List;

public class AvailabilityCheckResponse {

    private boolean allAvailable;
    private List<SkuAvailabilityResponse> items;

    public AvailabilityCheckResponse() {
    }

    public AvailabilityCheckResponse(boolean allAvailable, List<SkuAvailabilityResponse> items) {
        this.allAvailable = allAvailable;
        this.items = items;
    }

    public boolean isAllAvailable() {
        return allAvailable;
    }

    public void setAllAvailable(boolean allAvailable) {
        this.allAvailable = allAvailable;
    }

    public List<SkuAvailabilityResponse> getItems() {
        return items;
    }

    public void setItems(List<SkuAvailabilityResponse> items) {
        this.items = items;
    }
}
