package com.autoservice.controller;

import com.autoservice.model.Client;
import com.autoservice.model.Mechanic;
import com.autoservice.model.Order;
import com.autoservice.model.OrderLog;
import com.autoservice.model.Part;
import com.autoservice.model.Service;
import com.autoservice.model.UsedPart;
import com.autoservice.repository.OrderLogRepository;
import com.autoservice.repository.OrderRepository;
import com.autoservice.repository.ClientRepository;
import com.autoservice.repository.MechanicRepository;
import com.autoservice.repository.PartRepository;
import com.autoservice.repository.ServiceRepository;
import com.autoservice.repository.UsedPartRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/order-logs")
public class OrderLogController {

    @Autowired
    private OrderLogRepository orderLogRepository;

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private ClientRepository clientRepository;

    @Autowired
    private MechanicRepository mechanicRepository;

    @Autowired
    private ServiceRepository serviceRepository;

    @Autowired
    private PartRepository partRepository;

    @Autowired
    private UsedPartRepository usedPartRepository;

    @GetMapping
    @Transactional(readOnly = true)
    public List<OrderLog> getAllOrderLogs() {
        List<OrderLog> orderLogs = orderLogRepository.findAll();
        // Инициализируем lazy-связанные объекты в рамках транзакции
        orderLogs.forEach(log -> {
            if (log.getOrder() != null) log.getOrder().getOrderId();
            if (log.getMechanic() != null) log.getMechanic().getMechanicId();
            if (log.getService() != null) log.getService().getServiceId();
        });
        return orderLogs;
    }

    @GetMapping("/{id}")
    @Transactional(readOnly = true)
    public ResponseEntity<OrderLog> getOrderLogById(@PathVariable Integer id) {
        Optional<OrderLog> orderLog = orderLogRepository.findById(id);
        return orderLog.map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<OrderLog> createOrderLog(@RequestBody OrderLog orderLog) {
        // Проверяем существование связанных сущностей и загружаем их
        if (orderLog.getOrder() == null || orderLog.getOrder().getOrderId() == null ||
            orderLog.getMechanic() == null || orderLog.getMechanic().getMechanicId() == null ||
            orderLog.getService() == null || orderLog.getService().getServiceId() == null) {
            return ResponseEntity.badRequest().build();
        }
        Optional<Order> orderOpt = orderRepository.findById(orderLog.getOrder().getOrderId());
        Optional<Mechanic> mechanicOpt = mechanicRepository.findById(orderLog.getMechanic().getMechanicId());
        Optional<Service> serviceOpt = serviceRepository.findById(orderLog.getService().getServiceId());
        if (orderOpt.isEmpty() || mechanicOpt.isEmpty() || serviceOpt.isEmpty()) {
            return ResponseEntity.badRequest().build();
        }
        orderLog.setOrder(orderOpt.get());
        orderLog.setMechanic(mechanicOpt.get());
        orderLog.setService(serviceOpt.get());
        OrderLog savedOrderLog = orderLogRepository.save(orderLog);
        return ResponseEntity.status(HttpStatus.CREATED).body(savedOrderLog);
    }

    @PostMapping("/from-form")
    public ResponseEntity<OrderLog> createOrderLogFromForm(@RequestBody OrderLogFormRequest request) {
        if (request.clientId == null || request.mechanicId == null || request.serviceId == null ||
            request.partId == null || request.startDate == null || request.startDate.isBlank()) {
            return ResponseEntity.badRequest().build();
        }

        Optional<Client> clientOpt = clientRepository.findById(request.clientId);
        Optional<Mechanic> mechanicOpt = mechanicRepository.findById(request.mechanicId);
        Optional<Service> serviceOpt = serviceRepository.findById(request.serviceId);
        Optional<Part> partOpt = partRepository.findById(request.partId);

        if (clientOpt.isEmpty() || mechanicOpt.isEmpty() || serviceOpt.isEmpty() || partOpt.isEmpty()) {
            return ResponseEntity.badRequest().build();
        }

        double totalPrice = serviceOpt.get().getPrice() + partOpt.get().getPrice();
        String carBrand = (request.carBrand == null || request.carBrand.isBlank())
                ? "не указано"
                : request.carBrand.trim();
        Order newOrder = Order.builder()
                .client(clientOpt.get())
                .carBrand(carBrand)
                .totalPrice(totalPrice)
                .build();
        Order savedOrder = orderRepository.save(newOrder);

        OrderLog orderLog = new OrderLog();
        orderLog.setOrder(savedOrder);
        orderLog.setMechanic(mechanicOpt.get());
        orderLog.setService(serviceOpt.get());
        orderLog.setStartDate(parseDate(request.startDate));
        orderLog.setEndDate(parseDate(request.endDate));
        OrderLog savedOrderLog = orderLogRepository.save(orderLog);

        UsedPart.UsedPartId usedPartId = new UsedPart.UsedPartId(savedOrder.getOrderId(), partOpt.get().getPartId());
        if (!usedPartRepository.existsById(usedPartId)) {
            UsedPart usedPart = new UsedPart();
            usedPart.setId(usedPartId);
            usedPart.setOrder(savedOrder);
            usedPart.setPart(partOpt.get());
            usedPart.setQuantity(1);
            usedPart.setCost(partOpt.get().getPrice());
            usedPartRepository.save(usedPart);
        }

        return ResponseEntity.status(HttpStatus.CREATED).body(savedOrderLog);
    }

    @PutMapping("/{id}")
    public ResponseEntity<OrderLog> updateOrderLog(@PathVariable Integer id, @RequestBody OrderLog orderLogDetails) {
        Optional<OrderLog> optionalOrderLog = orderLogRepository.findById(id);
        if (optionalOrderLog.isPresent()) {
            OrderLog orderLog = optionalOrderLog.get();
            if (orderLogDetails.getOrder() != null && orderLogDetails.getOrder().getOrderId() != null) {
                Optional<Order> orderOpt = orderRepository.findById(orderLogDetails.getOrder().getOrderId());
                if (orderOpt.isPresent()) {
                    orderLog.setOrder(orderOpt.get());
                }
            }
            if (orderLogDetails.getMechanic() != null && orderLogDetails.getMechanic().getMechanicId() != null) {
                Optional<Mechanic> mechanicOpt = mechanicRepository.findById(orderLogDetails.getMechanic().getMechanicId());
                if (mechanicOpt.isPresent()) {
                    orderLog.setMechanic(mechanicOpt.get());
                }
            }
            if (orderLogDetails.getService() != null && orderLogDetails.getService().getServiceId() != null) {
                Optional<Service> serviceOpt = serviceRepository.findById(orderLogDetails.getService().getServiceId());
                if (serviceOpt.isPresent()) {
                    orderLog.setService(serviceOpt.get());
                }
            }
            orderLog.setStartDate(orderLogDetails.getStartDate());
            orderLog.setEndDate(orderLogDetails.getEndDate());
            OrderLog updatedOrderLog = orderLogRepository.save(orderLog);
            return ResponseEntity.ok(updatedOrderLog);
        }
        return ResponseEntity.notFound().build();
    }

    @GetMapping("/by-order/{orderId}")
    @Transactional(readOnly = true)
    public ResponseEntity<List<OrderLog>> getOrderLogsByOrderId(@PathVariable Integer orderId) {
        List<OrderLog> orderLogs = orderLogRepository.findByOrder_OrderId(orderId);
        if (orderLogs.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        orderLogs.forEach(log -> {
            if (log.getOrder() != null) log.getOrder().getOrderId();
            if (log.getMechanic() != null) log.getMechanic().getMechanicId();
            if (log.getService() != null) log.getService().getServiceId();
        });
        return ResponseEntity.ok(orderLogs);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteOrderLog(@PathVariable Integer id) {
        if (orderLogRepository.existsById(id)) {
            orderLogRepository.deleteById(id);
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.notFound().build();
    }

    private LocalDateTime parseDate(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return LocalDate.parse(value).atStartOfDay();
    }

    public static class OrderLogFormRequest {
        public Integer clientId;
        public Integer mechanicId;
        public Integer serviceId;
        public Integer partId;
        public String carBrand;
        public String startDate;
        public String endDate;
    }
}
