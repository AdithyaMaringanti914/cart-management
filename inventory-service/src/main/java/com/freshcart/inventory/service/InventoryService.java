package com.freshcart.inventory.service;

import com.freshcart.inventory.dto.*;
import java.util.List;

public interface InventoryService {

    InventoryResponse initializeInventory(InventoryRequest request);

    InventoryResponse getInventoryBySku(String sku);

    PagedResponse<InventoryResponse> getAllInventory(int page, int size);

    AvailabilityCheckResponse checkAvailability(AvailabilityCheckRequest request);

    ReservationResponse reserveStock(ReservationRequest request);

    ReservationResponse confirmReservation(String reservationId);

    ReservationResponse releaseReservation(String reservationId, String reason);

    InventoryResponse adjustStock(StockAdjustmentRequest request);

    List<InventoryResponse> getLowStockItems();

    List<InventoryTransactionResponse> getTransactionHistory(String sku);
}
