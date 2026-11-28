package com.freshcart.product_service.config;

import com.freshcart.product_service.model.Product;
import com.freshcart.product_service.repository.ProductRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.math.BigDecimal;
import java.util.List;

@Configuration
public class DataSeeder {

    @Bean
    public CommandLineRunner seedDatabase(ProductRepository productRepository) {
        return args -> {
            if (productRepository.count() == 0) {
                List<Product> seedProducts = List.of(
                        new Product("SKU-PROD-001", "Organic Honeycrisp Apples", "Fresh, crisp and sweet organic apples sourced from local orchards.", "Produce", new BigDecimal("4.99"), 150, "kg", "https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6"),
                        new Product("SKU-PROD-002", "Whole Milk 1 Gallon", "Grade A pasteurized vitamin D whole milk.", "Dairy", new BigDecimal("3.49"), 80, "gallon", "https://images.unsplash.com/photo-1550583724-b2692b85b150"),
                        new Product("SKU-PROD-003", "Artisan Sourdough Bread", "Slow-fermented freshly baked artisan sourdough loaf.", "Bakery", new BigDecimal("4.29"), 45, "loaf", "https://images.unsplash.com/photo-1589367920969-ab8e050bbb04"),
                        new Product("SKU-PROD-004", "Hass Avocados (4 Pack)", "Ripe Hass avocados, rich in healthy fats and fiber.", "Produce", new BigDecimal("3.99"), 120, "pack", "https://images.unsplash.com/photo-1523049673857-eb18f1d7b578"),
                        new Product("SKU-PROD-005", "Greek Plain Yogurt 32oz", "All-natural non-fat plain strained Greek yogurt.", "Dairy", new BigDecimal("5.49"), 60, "tub", "https://images.unsplash.com/photo-1488477181946-6428a0291777"),
                        new Product("SKU-PROD-006", "Free-Range Large Eggs (12ct)", "Grade AA pasture-raised large brown eggs.", "Dairy", new BigDecimal("4.79"), 95, "dozen", "https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f"),
                        new Product("SKU-PROD-007", "Extra Virgin Olive Oil 750ml", "Cold-pressed authentic Mediterranean extra virgin olive oil.", "Pantry", new BigDecimal("12.99"), 40, "bottle", "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5"),
                        new Product("SKU-PROD-008", "Organic Baby Spinach 16oz", "Triple-washed organic tender baby spinach leaves.", "Produce", new BigDecimal("3.79"), 75, "box", "https://images.unsplash.com/photo-1576045057995-568f588f82fb")
                );

                productRepository.saveAll(seedProducts);
                System.out.println(">>> FreshCart: Seeded " + seedProducts.size() + " grocery catalog products into PostgreSQL database.");
            }
        };
    }
}
