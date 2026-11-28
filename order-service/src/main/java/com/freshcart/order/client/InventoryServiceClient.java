package com.freshcart.order.client;

import com.freshcart.order.client.dto.InventoryReservationRequest;
import com.freshcart.order.client.dto.InventoryReservationResponse;
import com.freshcart.order.client.dto.StockAdjustmentRequest;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

@FeignClient(name = "inventory-service")
public interface InventoryServiceClient {

    @PostMapping("/api/inventory/reserve")
    InventoryReservationResponse reserveStock(@RequestBody InventoryReservationRequest request);

    @PostMapping("/api/inventory/confirm/{reservationId}")
    InventoryReservationResponse confirmReservation(@PathVariable("reservationId") String reservationId);

    @PostMapping("/api/inventory/release/{reservationId}")
    InventoryReservationResponse releaseReservation(@PathVariable("reservationId") String reservationId);

    @PostMapping("/api/inventory/adjust")
    Object adjustStock(@RequestBody StockAdjustmentRequest request);
}
