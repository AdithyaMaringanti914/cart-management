package com.freshcart.inventory.repository;

import com.freshcart.inventory.model.Inventory;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface InventoryRepository extends JpaRepository<Inventory, Long> {

    Optional<Inventory> findBySku(String sku);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT i FROM Inventory i WHERE i.sku = :sku")
    Optional<Inventory> findBySkuWithPessimisticLock(@Param("sku") String sku);

    boolean existsBySku(String sku);

    List<Inventory> findBySkuIn(Collection<String> skus);

    @Query("SELECT i FROM Inventory i WHERE i.availableQuantity <= i.reorderThreshold ORDER BY i.availableQuantity ASC")
    List<Inventory> findLowStockItems();

    Page<Inventory> findAll(Pageable pageable);
}
