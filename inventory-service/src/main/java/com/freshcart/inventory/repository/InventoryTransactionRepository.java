package com.freshcart.inventory.repository;

import com.freshcart.inventory.model.InventoryTransaction;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface InventoryTransactionRepository extends JpaRepository<InventoryTransaction, Long> {

    List<InventoryTransaction> findBySkuOrderByTimestampDesc(String sku);

    Page<InventoryTransaction> findBySkuOrderByTimestampDesc(String sku, Pageable pageable);
}
