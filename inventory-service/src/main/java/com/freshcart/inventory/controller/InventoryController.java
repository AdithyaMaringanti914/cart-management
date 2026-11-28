package com.freshcart.inventory.controller;

import com.freshcart.inventory.dto.*;
import com.freshcart.inventory.service.InventoryService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/inventory")
public class InventoryController {

    private final InventoryService inventoryService;

    public InventoryController(InventoryService inventoryService) {
        this.inventoryService = inventoryService;
    }

    @PostMapping
    public ResponseEntity<InventoryResponse> initializeInventory(@Valid @RequestBody InventoryRequest request) {
        InventoryResponse response = inventoryService.initializeInventory(request);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    @GetMapping("/{sku}")
    public ResponseEntity<InventoryResponse> getInventoryBySku(@PathVariable String sku) {
        InventoryResponse response = inventoryService.getInventoryBySku(sku);
        return ResponseEntity.ok(response);
    }

    @GetMapping
    public ResponseEntity<PagedResponse<InventoryResponse>> getAllInventory(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        PagedResponse<InventoryResponse> response = inventoryService.getAllInventory(page, size);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/availability")
    public ResponseEntity<AvailabilityCheckResponse> checkAvailability(@Valid @RequestBody AvailabilityCheckRequest request) {
        AvailabilityCheckResponse response = inventoryService.checkAvailability(request);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/reserve")
    public ResponseEntity<ReservationResponse> reserveStock(@Valid @RequestBody ReservationRequest request) {
        ReservationResponse response = inventoryService.reserveStock(request);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    @PostMapping("/confirm/{reservationId}")
    public ResponseEntity<ReservationResponse> confirmReservation(@PathVariable String reservationId) {
        ReservationResponse response = inventoryService.confirmReservation(reservationId);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/release/{reservationId}")
    public ResponseEntity<ReservationResponse> releaseReservation(
            @PathVariable String reservationId,
            @RequestParam(required = false, defaultValue = "Order cancelled") String reason) {
        ReservationResponse response = inventoryService.releaseReservation(reservationId, reason);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/adjust")
    public ResponseEntity<InventoryResponse> adjustStock(@Valid @RequestBody StockAdjustmentRequest request) {
        InventoryResponse response = inventoryService.adjustStock(request);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/low-stock")
    public ResponseEntity<List<InventoryResponse>> getLowStockItems() {
        List<InventoryResponse> response = inventoryService.getLowStockItems();
        return ResponseEntity.ok(response);
    }

    @GetMapping("/transactions/{sku}")
    public ResponseEntity<List<InventoryTransactionResponse>> getTransactionHistory(@PathVariable String sku) {
        List<InventoryTransactionResponse> response = inventoryService.getTransactionHistory(sku);
        return ResponseEntity.ok(response);
    }
}
