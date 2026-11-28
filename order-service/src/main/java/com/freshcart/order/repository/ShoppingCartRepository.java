package com.freshcart.order.repository;

import com.freshcart.order.model.CartStatus;
import com.freshcart.order.model.ShoppingCart;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface ShoppingCartRepository extends JpaRepository<ShoppingCart, Long> {

    Optional<ShoppingCart> findByUserIdAndStatus(Long userId, CartStatus status);

    Optional<ShoppingCart> findByUserId(Long userId);
}
