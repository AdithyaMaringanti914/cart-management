package com.freshcart.inventory.service;

import com.freshcart.inventory.dto.*;
import com.freshcart.inventory.exception.DuplicateReservationException;
import com.freshcart.inventory.exception.InsufficientStockException;
import com.freshcart.inventory.exception.InventoryNotFoundException;
import com.freshcart.inventory.exception.InvalidReservationStateException;
import com.freshcart.inventory.model.Inventory;
import com.freshcart.inventory.model.InventoryReservation;
import com.freshcart.inventory.model.InventoryTransaction;
import com.freshcart.inventory.model.ReservationStatus;
import com.freshcart.inventory.model.TransactionType;
import com.freshcart.inventory.repository.InventoryRepository;
import com.freshcart.inventory.repository.InventoryReservationRepository;
import com.freshcart.inventory.repository.InventoryTransactionRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
@Transactional
public class InventoryServiceImpl implements InventoryService {

    private final InventoryRepository inventoryRepository;
    private final InventoryReservationRepository reservationRepository;
    private final InventoryTransactionRepository transactionRepository;

    public InventoryServiceImpl(InventoryRepository inventoryRepository,
                                InventoryReservationRepository reservationRepository,
                                InventoryTransactionRepository transactionRepository) {
        this.inventoryRepository = inventoryRepository;
        this.reservationRepository = reservationRepository;
        this.transactionRepository = transactionRepository;
    }

    @Override
    public InventoryResponse initializeInventory(InventoryRequest request) {
        String normalizedSku = request.getSku().trim().toUpperCase();

        if (inventoryRepository.existsBySku(normalizedSku)) {
            throw new IllegalArgumentException("Inventory already exists for SKU: " + normalizedSku);
        }

        Inventory inventory = new Inventory(normalizedSku, request.getTotalQuantity(), request.getReorderThreshold());
        Inventory saved = inventoryRepository.save(inventory);

        InventoryTransaction tx = new InventoryTransaction(
                normalizedSku,
                TransactionType.INITIAL,
                request.getTotalQuantity(),
                saved.getAvailableQuantity(),
                saved.getReservedQuantity(),
                saved.getTotalQuantity(),
                "INIT",
                "Initial inventory setup"
        );
        transactionRepository.save(tx);

        return InventoryResponse.fromEntity(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public InventoryResponse getInventoryBySku(String sku) {
        Inventory inventory = inventoryRepository.findBySku(sku.trim().toUpperCase())
                .orElseThrow(() -> new InventoryNotFoundException(sku));
        return InventoryResponse.fromEntity(inventory);
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<InventoryResponse> getAllInventory(int page, int size) {
        Page<Inventory> inventoryPage = inventoryRepository.findAll(
                PageRequest.of(page, size, Sort.by("sku").ascending())
        );

        List<InventoryResponse> content = inventoryPage.getContent().stream()
                .map(InventoryResponse::fromEntity)
                .toList();

        return new PagedResponse<>(
                content,
                inventoryPage.getNumber(),
                inventoryPage.getSize(),
                inventoryPage.getTotalElements(),
                inventoryPage.getTotalPages(),
                inventoryPage.isLast()
        );
    }

    @Override
    @Transactional(readOnly = true)
    public AvailabilityCheckResponse checkAvailability(AvailabilityCheckRequest request) {
        List<SkuAvailabilityResponse> itemResponses = new ArrayList<>();
        boolean allAvailable = true;

        for (SkuQuantityRequest item : request.getItems()) {
            String sku = item.getSku().trim().toUpperCase();
            Optional<Inventory> opt = inventoryRepository.findBySku(sku);

            if (opt.isPresent()) {
                Inventory inv = opt.get();
                boolean hasStock = inv.getAvailableQuantity() >= item.getQuantity();
                if (!hasStock) {
                    allAvailable = false;
                }
                itemResponses.add(new SkuAvailabilityResponse(sku, item.getQuantity(), inv.getAvailableQuantity(), hasStock));
            } else {
                allAvailable = false;
                itemResponses.add(new SkuAvailabilityResponse(sku, item.getQuantity(), 0, false));
            }
        }

        return new AvailabilityCheckResponse(allAvailable, itemResponses);
    }

    @Override
    public ReservationResponse reserveStock(ReservationRequest request) {
        String reservationId = (request.getReservationId() != null && !request.getReservationId().trim().isEmpty())
                ? request.getReservationId().trim()
                : "RES-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();

        // Idempotency check: if reservation already exists
        List<InventoryReservation> existing = reservationRepository.findByReservationId(reservationId);
        if (!existing.isEmpty()) {
            boolean allPending = existing.stream().allMatch(r -> r.getStatus() == ReservationStatus.PENDING);
            if (allPending) {
                List<SkuQuantityRequest> items = existing.stream()
                        .map(r -> new SkuQuantityRequest(r.getSku(), r.getQuantity()))
                        .toList();
                return new ReservationResponse(reservationId, request.getOrderId(), ReservationStatus.PENDING, items, "Reservation already exists (idempotent return)");
            } else {
                throw new DuplicateReservationException(reservationId);
            }
        }

        // Sort items by SKU to prevent database deadlocks in concurrent multi-item reservations
        List<SkuQuantityRequest> sortedItems = request.getItems().stream()
                .sorted(Comparator.comparing(item -> item.getSku().trim().toUpperCase()))
                .toList();

        // Step 1: Validate stock for all items first
        for (SkuQuantityRequest item : sortedItems) {
            String sku = item.getSku().trim().toUpperCase();
            Inventory inventory = inventoryRepository.findBySkuWithPessimisticLock(sku)
                    .orElseThrow(() -> new InventoryNotFoundException(sku));

            if (inventory.getAvailableQuantity() < item.getQuantity()) {
                throw new InsufficientStockException(sku, item.getQuantity(), inventory.getAvailableQuantity());
            }
        }

        // Step 2: Deduct available quantity, increase reserved quantity, record transactions
        List<InventoryReservation> createdReservations = new ArrayList<>();
        for (SkuQuantityRequest item : sortedItems) {
            String sku = item.getSku().trim().toUpperCase();
            Inventory inventory = inventoryRepository.findBySkuWithPessimisticLock(sku)
                    .orElseThrow(() -> new InventoryNotFoundException(sku));

            inventory.setAvailableQuantity(inventory.getAvailableQuantity() - item.getQuantity());
            inventory.setReservedQuantity(inventory.getReservedQuantity() + item.getQuantity());
            inventoryRepository.save(inventory);

            InventoryReservation reservation = new InventoryReservation(reservationId, request.getOrderId(), sku, item.getQuantity());
            createdReservations.add(reservationRepository.save(reservation));

            InventoryTransaction tx = new InventoryTransaction(
                    sku,
                    TransactionType.RESERVATION,
                    item.getQuantity(),
                    inventory.getAvailableQuantity(),
                    inventory.getReservedQuantity(),
                    inventory.getTotalQuantity(),
                    reservationId,
                    "Reserved for order: " + request.getOrderId()
            );
            transactionRepository.save(tx);
        }

        List<SkuQuantityRequest> reservedItems = createdReservations.stream()
                .map(r -> new SkuQuantityRequest(r.getSku(), r.getQuantity()))
                .toList();

        return new ReservationResponse(reservationId, request.getOrderId(), ReservationStatus.PENDING, reservedItems, "Stock successfully reserved");
    }

    @Override
    public ReservationResponse confirmReservation(String reservationId) {
        List<InventoryReservation> reservations = reservationRepository.findByReservationId(reservationId);

        if (reservations.isEmpty()) {
            throw new InvalidReservationStateException("No reservations found for ID: " + reservationId);
        }

        // Idempotency: if already confirmed, return success without re-deducting
        boolean allConfirmed = reservations.stream().allMatch(r -> r.getStatus() == ReservationStatus.CONFIRMED);
        if (allConfirmed) {
            List<SkuQuantityRequest> items = reservations.stream()
                    .map(r -> new SkuQuantityRequest(r.getSku(), r.getQuantity()))
                    .toList();
            return new ReservationResponse(reservationId, reservations.get(0).getOrderId(), ReservationStatus.CONFIRMED, items, "Reservation was already confirmed (idempotent)");
        }

        boolean anyReleased = reservations.stream().anyMatch(r -> r.getStatus() == ReservationStatus.RELEASED);
        if (anyReleased) {
            throw new InvalidReservationStateException("Cannot confirm reservation " + reservationId + " because it was already released");
        }

        for (InventoryReservation res : reservations) {
            Inventory inventory = inventoryRepository.findBySkuWithPessimisticLock(res.getSku())
                    .orElseThrow(() -> new InventoryNotFoundException(res.getSku()));

            if (inventory.getReservedQuantity() < res.getQuantity()) {
                throw new InvalidReservationStateException("Inconsistent reserved quantity for SKU: " + res.getSku());
            }

            inventory.setReservedQuantity(inventory.getReservedQuantity() - res.getQuantity());
            inventory.setTotalQuantity(inventory.getTotalQuantity() - res.getQuantity());
            inventoryRepository.save(inventory);

            res.setStatus(ReservationStatus.CONFIRMED);
            reservationRepository.save(res);

            InventoryTransaction tx = new InventoryTransaction(
                    res.getSku(),
                    TransactionType.CONFIRMATION,
                    -res.getQuantity(),
                    inventory.getAvailableQuantity(),
                    inventory.getReservedQuantity(),
                    inventory.getTotalQuantity(),
                    reservationId,
                    "Confirmed checkout for order: " + res.getOrderId()
            );
            transactionRepository.save(tx);
        }

        List<SkuQuantityRequest> items = reservations.stream()
                .map(r -> new SkuQuantityRequest(r.getSku(), r.getQuantity()))
                .toList();

        return new ReservationResponse(reservationId, reservations.get(0).getOrderId(), ReservationStatus.CONFIRMED, items, "Reservation confirmed successfully");
    }

    @Override
    public ReservationResponse releaseReservation(String reservationId, String reason) {
        List<InventoryReservation> reservations = reservationRepository.findByReservationId(reservationId);

        if (reservations.isEmpty()) {
            throw new InvalidReservationStateException("No reservations found for ID: " + reservationId);
        }

        // Idempotency: if already released, return success without re-adding
        boolean allReleased = reservations.stream().allMatch(r -> r.getStatus() == ReservationStatus.RELEASED);
        if (allReleased) {
            List<SkuQuantityRequest> items = reservations.stream()
                    .map(r -> new SkuQuantityRequest(r.getSku(), r.getQuantity()))
                    .toList();
            return new ReservationResponse(reservationId, reservations.get(0).getOrderId(), ReservationStatus.RELEASED, items, "Reservation was already released (idempotent)");
        }

        boolean anyConfirmed = reservations.stream().anyMatch(r -> r.getStatus() == ReservationStatus.CONFIRMED);
        if (anyConfirmed) {
            throw new InvalidReservationStateException("Cannot release reservation " + reservationId + " because it was already confirmed");
        }

        for (InventoryReservation res : reservations) {
            Inventory inventory = inventoryRepository.findBySkuWithPessimisticLock(res.getSku())
                    .orElseThrow(() -> new InventoryNotFoundException(res.getSku()));

            inventory.setReservedQuantity(inventory.getReservedQuantity() - res.getQuantity());
            inventory.setAvailableQuantity(inventory.getAvailableQuantity() + res.getQuantity());
            inventoryRepository.save(inventory);

            res.setStatus(ReservationStatus.RELEASED);
            reservationRepository.save(res);

            InventoryTransaction tx = new InventoryTransaction(
                    res.getSku(),
                    TransactionType.RELEASE,
                    res.getQuantity(),
                    inventory.getAvailableQuantity(),
                    inventory.getReservedQuantity(),
                    inventory.getTotalQuantity(),
                    reservationId,
                    "Released reservation: " + (reason != null ? reason : "Order cancelled")
            );
            transactionRepository.save(tx);
        }

        List<SkuQuantityRequest> items = reservations.stream()
                .map(r -> new SkuQuantityRequest(r.getSku(), r.getQuantity()))
                .toList();

        return new ReservationResponse(reservationId, reservations.get(0).getOrderId(), ReservationStatus.RELEASED, items, "Reservation released successfully");
    }

    @Override
    public InventoryResponse adjustStock(StockAdjustmentRequest request) {
        String sku = request.getSku().trim().toUpperCase();
        Inventory inventory = inventoryRepository.findBySkuWithPessimisticLock(sku)
                .orElseThrow(() -> new InventoryNotFoundException(sku));

        int newAvailable = inventory.getAvailableQuantity() + request.getQuantityChange();
        int newTotal = inventory.getTotalQuantity() + request.getQuantityChange();

        if (newAvailable < 0 || newTotal < 0) {
            throw new InsufficientStockException(String.format(
                    "Cannot reduce stock by %d for SKU '%s': current available is %d",
                    Math.abs(request.getQuantityChange()), sku, inventory.getAvailableQuantity()
            ));
        }

        inventory.setAvailableQuantity(newAvailable);
        inventory.setTotalQuantity(newTotal);
        Inventory saved = inventoryRepository.save(inventory);

        TransactionType txType = request.getQuantityChange() >= 0
                ? TransactionType.ADJUSTMENT_RESTOCK
                : TransactionType.ADJUSTMENT_DAMAGE;

        InventoryTransaction tx = new InventoryTransaction(
                sku,
                txType,
                request.getQuantityChange(),
                saved.getAvailableQuantity(),
                saved.getReservedQuantity(),
                saved.getTotalQuantity(),
                request.getReason(),
                request.getNote()
        );
        transactionRepository.save(tx);

        return InventoryResponse.fromEntity(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<InventoryResponse> getLowStockItems() {
        return inventoryRepository.findLowStockItems().stream()
                .map(InventoryResponse::fromEntity)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<InventoryTransactionResponse> getTransactionHistory(String sku) {
        String normalizedSku = sku.trim().toUpperCase();
        return transactionRepository.findBySkuOrderByTimestampDesc(normalizedSku).stream()
                .map(InventoryTransactionResponse::fromEntity)
                .toList();
    }
}
