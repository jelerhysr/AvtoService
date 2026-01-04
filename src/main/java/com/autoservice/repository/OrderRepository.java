package com.autoservice.repository;

import com.autoservice.model.Order;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface OrderRepository extends JpaRepository<Order, Integer> {
    Optional<Order> findTopByClient_ClientIdOrderByOrderIdDesc(Integer clientId);
}

