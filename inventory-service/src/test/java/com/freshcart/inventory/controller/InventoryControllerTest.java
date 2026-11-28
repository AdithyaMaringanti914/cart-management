package com.freshcart.inventory.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.freshcart.inventory.dto.*;
import com.freshcart.inventory.exception.GlobalExceptionHandler;
import com.freshcart.inventory.exception.InsufficientStockException;
import com.freshcart.inventory.exception.InventoryNotFoundException;
import com.freshcart.inventory.model.ReservationStatus;
import com.freshcart.inventory.service.InventoryService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.util.List;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@ExtendWith(MockitoExtension.class)
class InventoryControllerTest {

    private MockMvc mockMvc;
    private ObjectMapper objectMapper;

    @Mock
    private InventoryService inventoryService;

    @InjectMocks
    private InventoryController inventoryController;

    private InventoryResponse testResponse;

    @BeforeEach
    void setUp() {
        objectMapper = new ObjectMapper();
        mockMvc = MockMvcBuilders
                .standaloneSetup(inventoryController)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();

        testResponse = new InventoryResponse();
        testResponse.setId(1L);
        testResponse.setSku("SKU-APPLES-01");
        testResponse.setAvailableQuantity(100);
        testResponse.setReservedQuantity(0);
        testResponse.setTotalQuantity(100);
        testResponse.setReorderThreshold(20);
        testResponse.setLowStock(false);
    }

    @Test
    void getInventoryBySku_Success_Returns200() throws Exception {
        when(inventoryService.getInventoryBySku("SKU-APPLES-01")).thenReturn(testResponse);

        mockMvc.perform(get("/api/inventory/SKU-APPLES-01"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sku").value("SKU-APPLES-01"))
                .andExpect(jsonPath("$.availableQuantity").value(100));
    }

    @Test
    void getInventoryBySku_NotFound_Returns404() throws Exception {
        when(inventoryService.getInventoryBySku("UNKNOWN")).thenThrow(new InventoryNotFoundException("UNKNOWN"));

        mockMvc.perform(get("/api/inventory/UNKNOWN"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    void checkAvailability_Returns200() throws Exception {
        AvailabilityCheckRequest request = new AvailabilityCheckRequest(List.of(
                new SkuQuantityRequest("SKU-APPLES-01", 5)
        ));
        AvailabilityCheckResponse response = new AvailabilityCheckResponse(true, List.of(
                new SkuAvailabilityResponse("SKU-APPLES-01", 5, 100, true)
        ));
        when(inventoryService.checkAvailability(any(AvailabilityCheckRequest.class))).thenReturn(response);

        mockMvc.perform(post("/api/inventory/availability")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.allAvailable").value(true));
    }

    @Test
    void reserveStock_Success_Returns201() throws Exception {
        ReservationRequest request = new ReservationRequest("ORD-101", List.of(
                new SkuQuantityRequest("SKU-APPLES-01", 10)
        ));
        ReservationResponse response = new ReservationResponse(
                "RES-101", "ORD-101", ReservationStatus.PENDING,
                List.of(new SkuQuantityRequest("SKU-APPLES-01", 10)),
                "Stock successfully reserved"
        );
        when(inventoryService.reserveStock(any(ReservationRequest.class))).thenReturn(response);

        mockMvc.perform(post("/api/inventory/reserve")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.reservationId").value("RES-101"));
    }

    @Test
    void reserveStock_InsufficientStock_Returns409() throws Exception {
        ReservationRequest request = new ReservationRequest("ORD-101", List.of(
                new SkuQuantityRequest("SKU-APPLES-01", 200)
        ));
        when(inventoryService.reserveStock(any(ReservationRequest.class)))
                .thenThrow(new InsufficientStockException("SKU-APPLES-01", 200, 100));

        mockMvc.perform(post("/api/inventory/reserve")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409));
    }

    @Test
    void confirmReservation_Returns200() throws Exception {
        ReservationResponse response = new ReservationResponse(
                "RES-101", "ORD-101", ReservationStatus.CONFIRMED, List.of(), "Confirmed"
        );
        when(inventoryService.confirmReservation("RES-101")).thenReturn(response);

        mockMvc.perform(post("/api/inventory/confirm/RES-101"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CONFIRMED"));
    }

    @Test
    void releaseReservation_Returns200() throws Exception {
        ReservationResponse response = new ReservationResponse(
                "RES-101", "ORD-101", ReservationStatus.RELEASED, List.of(), "Released"
        );
        when(inventoryService.releaseReservation(eq("RES-101"), anyString())).thenReturn(response);

        mockMvc.perform(post("/api/inventory/release/RES-101?reason=Cancelled"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("RELEASED"));
    }

    @Test
    void adjustStock_Returns200() throws Exception {
        StockAdjustmentRequest request = new StockAdjustmentRequest("SKU-APPLES-01", 25, "RESTOCK", "Added stock");
        when(inventoryService.adjustStock(any(StockAdjustmentRequest.class))).thenReturn(testResponse);

        mockMvc.perform(post("/api/inventory/adjust")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sku").value("SKU-APPLES-01"));
    }

    @Test
    void getLowStockItems_Returns200() throws Exception {
        when(inventoryService.getLowStockItems()).thenReturn(List.of(testResponse));

        mockMvc.perform(get("/api/inventory/low-stock"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].sku").value("SKU-APPLES-01"));
    }
}
