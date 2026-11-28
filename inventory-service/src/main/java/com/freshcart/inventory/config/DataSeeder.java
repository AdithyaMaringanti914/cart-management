package com.freshcart.inventory.config;

import com.freshcart.inventory.dto.InventoryRequest;
import com.freshcart.inventory.repository.InventoryRepository;
import com.freshcart.inventory.service.InventoryService;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

@Configuration
public class DataSeeder {

    @Bean
    public CommandLineRunner seedInventory(InventoryRepository inventoryRepository, InventoryService inventoryService) {
        return args -> {
            if (inventoryRepository.count() == 0) {
                List<InventoryRequest> seedItems = List.of(
                        new InventoryRequest("SKU-PROD-001", 150, 30), // Honeycrisp Apples
                        new InventoryRequest("SKU-PROD-002", 80, 20),  // Whole Milk
                        new InventoryRequest("SKU-PROD-003", 45, 15),  // Sourdough Bread
                        new InventoryRequest("SKU-PROD-004", 120, 25), // Avocados
                        new InventoryRequest("SKU-PROD-005", 60, 15),  // Greek Yogurt
                        new InventoryRequest("SKU-PROD-006", 95, 20),  // Eggs
                        new InventoryRequest("SKU-PROD-007", 40, 10),  // Olive Oil
                        new InventoryRequest("SKU-PROD-008", 15, 20)   // Spinach (Stock: 15 <= Threshold 20: low stock trigger)
                );

                for (InventoryRequest item : seedItems) {
                    inventoryService.initializeInventory(item);
                }

                System.out.println(">>> FreshCart: Seeded " + seedItems.size() + " inventory items into freshcart_inventory_db.");
            }
        };
    }
}
