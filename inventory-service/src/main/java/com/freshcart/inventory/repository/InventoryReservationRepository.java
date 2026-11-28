package com.freshcart.inventory.repository;

import com.freshcart.inventory.model.InventoryReservation;
import com.freshcart.inventory.model.ReservationStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface InventoryReservationRepository extends JpaRepository<InventoryReservation, Long> {

    List<InventoryReservation> findByReservationId(String reservationId);

    Optional<InventoryReservation> findByReservationIdAndSku(String reservationId, String sku);

    List<InventoryReservation> findByOrderId(String orderId);

    List<InventoryReservation> findByOrderIdAndStatus(String orderId, ReservationStatus status);

    boolean existsByReservationIdAndStatus(String reservationId, ReservationStatus status);
}
