package com.autoservice.controller;

import com.autoservice.model.Client;
import com.autoservice.model.Order;
import com.autoservice.repository.OrderRepository;
import com.autoservice.repository.ClientRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private ClientRepository clientRepository;

    @GetMapping
    @Transactional(readOnly = true)
    public List<Order> getAllOrders() {
        List<Order> orders = orderRepository.findAll();
        // Инициализируем lazy-связанные объекты в рамках транзакции
        orders.forEach(order -> {
            if (order.getClient() != null) {
                order.getClient().getClientId(); // Инициализируем lazy объект
            }
        });
        return orders;
    }

    @GetMapping("/{id}")
    @Transactional(readOnly = true)
    public ResponseEntity<Order> getOrderById(@PathVariable Integer id) {
        Optional<Order> order = orderRepository.findById(id);
        return order.map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<Order> createOrder(@RequestBody OrderRequest orderRequest) {
        // Проверяем существование клиента и загружаем его
        if (orderRequest.getClientId() == null) {
            return ResponseEntity.badRequest().build();
        }
        Optional<Client> clientOpt = clientRepository.findById(orderRequest.getClientId());
        if (clientOpt.isEmpty()) {
            return ResponseEntity.badRequest().build();
        }
        
        Order order = Order.builder()
                .client(clientOpt.get())
                .carBrand(orderRequest.getCarBrand())
                .totalPrice(orderRequest.getTotalPrice())
                .build();
        
        Order savedOrder = orderRepository.save(order);
        return ResponseEntity.status(HttpStatus.CREATED).body(savedOrder);
    }
    
    // Внутренний класс для запроса создания заказа
    public static class OrderRequest {
        private Integer clientId;
        private String carBrand;
        private Double totalPrice;
        
        public Integer getClientId() {
            return clientId;
        }
        
        public void setClientId(Integer clientId) {
            this.clientId = clientId;
        }
        
        public String getCarBrand() {
            return carBrand;
        }
        
        public void setCarBrand(String carBrand) {
            this.carBrand = carBrand;
        }
        
        public Double getTotalPrice() {
            return totalPrice;
        }
        
        public void setTotalPrice(Double totalPrice) {
            this.totalPrice = totalPrice;
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<Order> updateOrder(@PathVariable Integer id, @RequestBody Order orderDetails) {
        Optional<Order> optionalOrder = orderRepository.findById(id);
        if (optionalOrder.isPresent()) {
            Order order = optionalOrder.get();
            if (orderDetails.getClient() != null && orderDetails.getClient().getClientId() != null) {
                Optional<Client> clientOpt = clientRepository.findById(orderDetails.getClient().getClientId());
                if (clientOpt.isPresent()) {
                    order.setClient(clientOpt.get());
                }
            }
            order.setCarBrand(orderDetails.getCarBrand());
            order.setTotalPrice(orderDetails.getTotalPrice());
            Order updatedOrder = orderRepository.save(order);
            return ResponseEntity.ok(updatedOrder);
        }
        return ResponseEntity.notFound().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteOrder(@PathVariable Integer id) {
        if (orderRepository.existsById(id)) {
            orderRepository.deleteById(id);
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.notFound().build();
    }
}

