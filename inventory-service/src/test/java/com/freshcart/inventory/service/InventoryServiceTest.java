package com.freshcart.inventory.service;

import com.freshcart.inventory.dto.*;
import com.freshcart.inventory.exception.InsufficientStockException;
import com.freshcart.inventory.exception.InventoryNotFoundException;
import com.freshcart.inventory.model.*;
import com.freshcart.inventory.repository.InventoryRepository;
import com.freshcart.inventory.repository.InventoryReservationRepository;
import com.freshcart.inventory.repository.InventoryTransactionRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class InventoryServiceTest {

    @Mock
    private InventoryRepository inventoryRepository;

    @Mock
    private InventoryReservationRepository reservationRepository;

    @Mock
    private InventoryTransactionRepository transactionRepository;

    @InjectMocks
    private InventoryServiceImpl inventoryService;

    private Inventory testInventory;

    @BeforeEach
    void setUp() {
        testInventory = new Inventory("SKU-APPLES-01", 100, 20);
        testInventory.setId(1L);
    }

    @Test
    void initializeInventory_Success() {
        when(inventoryRepository.existsBySku("SKU-APPLES-01")).thenReturn(false);
        when(inventoryRepository.save(any(Inventory.class))).thenReturn(testInventory);

        InventoryRequest request = new InventoryRequest("SKU-APPLES-01", 100, 20);
        InventoryResponse response = inventoryService.initializeInventory(request);

        assertNotNull(response);
        assertEquals("SKU-APPLES-01", response.getSku());
        assertEquals(100, response.getAvailableQuantity());
        verify(transactionRepository).save(any(InventoryTransaction.class));
    }

    @Test
    void initializeInventory_DuplicateSku_ThrowsException() {
        when(inventoryRepository.existsBySku("SKU-APPLES-01")).thenReturn(true);

        InventoryRequest request = new InventoryRequest("SKU-APPLES-01", 100, 20);
        assertThrows(IllegalArgumentException.class, () -> inventoryService.initializeInventory(request));
    }

    @Test
    void getInventoryBySku_Success() {
        when(inventoryRepository.findBySku("SKU-APPLES-01")).thenReturn(Optional.of(testInventory));

        InventoryResponse response = inventoryService.getInventoryBySku("SKU-APPLES-01");

        assertNotNull(response);
        assertEquals(100, response.getAvailableQuantity());
    }

    @Test
    void getInventoryBySku_NotFound_ThrowsException() {
        when(inventoryRepository.findBySku("UNKNOWN")).thenReturn(Optional.empty());

        assertThrows(InventoryNotFoundException.class, () -> inventoryService.getInventoryBySku("UNKNOWN"));
    }

    @Test
    void checkAvailability_AllAvailable() {
        when(inventoryRepository.findBySku("SKU-APPLES-01")).thenReturn(Optional.of(testInventory));

        AvailabilityCheckRequest request = new AvailabilityCheckRequest(List.of(
                new SkuQuantityRequest("SKU-APPLES-01", 10)
        ));

        AvailabilityCheckResponse response = inventoryService.checkAvailability(request);

        assertTrue(response.isAllAvailable());
        assertEquals(1, response.getItems().size());
        assertTrue(response.getItems().get(0).isInStock());
    }

    @Test
    void checkAvailability_InsufficientStock() {
        when(inventoryRepository.findBySku("SKU-APPLES-01")).thenReturn(Optional.of(testInventory));

        AvailabilityCheckRequest request = new AvailabilityCheckRequest(List.of(
                new SkuQuantityRequest("SKU-APPLES-01", 150) // only 100 available
        ));

        AvailabilityCheckResponse response = inventoryService.checkAvailability(request);

        assertFalse(response.isAllAvailable());
        assertFalse(response.getItems().get(0).isInStock());
    }

    @Test
    void reserveStock_Success() {
        when(reservationRepository.findByReservationId(anyString())).thenReturn(new ArrayList<>());
        when(inventoryRepository.findBySkuWithPessimisticLock("SKU-APPLES-01")).thenReturn(Optional.of(testInventory));
        when(inventoryRepository.save(any(Inventory.class))).thenReturn(testInventory);
        when(reservationRepository.save(any(InventoryReservation.class))).thenAnswer(i -> i.getArgument(0));

        ReservationRequest request = new ReservationRequest("ORD-1001", List.of(
                new SkuQuantityRequest("SKU-APPLES-01", 20)
        ));

        ReservationResponse response = inventoryService.reserveStock(request);

        assertNotNull(response);
        assertEquals(ReservationStatus.PENDING, response.getStatus());
        assertEquals(80, testInventory.getAvailableQuantity());
        assertEquals(20, testInventory.getReservedQuantity());
        verify(transactionRepository).save(any(InventoryTransaction.class));
    }

    @Test
    void reserveStock_InsufficientStock_ThrowsException() {
        when(reservationRepository.findByReservationId(anyString())).thenReturn(new ArrayList<>());
        when(inventoryRepository.findBySkuWithPessimisticLock("SKU-APPLES-01")).thenReturn(Optional.of(testInventory));

        ReservationRequest request = new ReservationRequest("ORD-1001", List.of(
                new SkuQuantityRequest("SKU-APPLES-01", 200) // requesting 200, only 100 available
        ));

        assertThrows(InsufficientStockException.class, () -> inventoryService.reserveStock(request));
        verify(reservationRepository, never()).save(any(InventoryReservation.class));
    }

    @Test
    void confirmReservation_Success() {
        testInventory.setAvailableQuantity(80);
        testInventory.setReservedQuantity(20);

        InventoryReservation reservation = new InventoryReservation("RES-001", "ORD-1001", "SKU-APPLES-01", 20);
        when(reservationRepository.findByReservationId("RES-001")).thenReturn(List.of(reservation));
        when(inventoryRepository.findBySkuWithPessimisticLock("SKU-APPLES-01")).thenReturn(Optional.of(testInventory));

        ReservationResponse response = inventoryService.confirmReservation("RES-001");

        assertNotNull(response);
        assertEquals(ReservationStatus.CONFIRMED, response.getStatus());
        assertEquals(0, testInventory.getReservedQuantity());
        assertEquals(80, testInventory.getTotalQuantity()); // total deducted by 20
        verify(transactionRepository).save(any(InventoryTransaction.class));
    }

    @Test
    void releaseReservation_Success() {
        testInventory.setAvailableQuantity(80);
        testInventory.setReservedQuantity(20);

        InventoryReservation reservation = new InventoryReservation("RES-001", "ORD-1001", "SKU-APPLES-01", 20);
        when(reservationRepository.findByReservationId("RES-001")).thenReturn(List.of(reservation));
        when(inventoryRepository.findBySkuWithPessimisticLock("SKU-APPLES-01")).thenReturn(Optional.of(testInventory));

        ReservationResponse response = inventoryService.releaseReservation("RES-001", "Customer cancelled");

        assertNotNull(response);
        assertEquals(ReservationStatus.RELEASED, response.getStatus());
        assertEquals(100, testInventory.getAvailableQuantity()); // restored back to available
        assertEquals(0, testInventory.getReservedQuantity());
        verify(transactionRepository).save(any(InventoryTransaction.class));
    }

    @Test
    void adjustStock_Restock_Success() {
        when(inventoryRepository.findBySkuWithPessimisticLock("SKU-APPLES-01")).thenReturn(Optional.of(testInventory));
        when(inventoryRepository.save(any(Inventory.class))).thenReturn(testInventory);

        StockAdjustmentRequest request = new StockAdjustmentRequest("SKU-APPLES-01", 50, "RESTOCK", "Shipment received");
        InventoryResponse response = inventoryService.adjustStock(request);

        assertNotNull(response);
        assertEquals(150, testInventory.getAvailableQuantity());
        assertEquals(150, testInventory.getTotalQuantity());
    }

    @Test
    void adjustStock_NegativeExcessive_ThrowsException() {
        when(inventoryRepository.findBySkuWithPessimisticLock("SKU-APPLES-01")).thenReturn(Optional.of(testInventory));

        StockAdjustmentRequest request = new StockAdjustmentRequest("SKU-APPLES-01", -150, "DAMAGE", "Spoiled batch");
        assertThrows(InsufficientStockException.class, () -> inventoryService.adjustStock(request));
    }

    @Test
    void getLowStockItems_ReturnsMatching() {
        Inventory lowStockItem = new Inventory("SKU-SPINACH", 5, 20);
        when(inventoryRepository.findLowStockItems()).thenReturn(List.of(lowStockItem));

        List<InventoryResponse> lowStock = inventoryService.getLowStockItems();

        assertEquals(1, lowStock.size());
        assertEquals("SKU-SPINACH", lowStock.get(0).getSku());
    }
}
