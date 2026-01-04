package com.autoservice.repository;

import com.autoservice.model.OrderLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface OrderLogRepository extends JpaRepository<OrderLog, Integer> {
    List<OrderLog> findByOrder_OrderId(Integer orderId);
}

