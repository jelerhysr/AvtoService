package com.autoservice.controller;

import com.autoservice.model.Order;
import com.autoservice.model.Part;
import com.autoservice.model.UsedPart;
import com.autoservice.repository.UsedPartRepository;
import com.autoservice.repository.OrderRepository;
import com.autoservice.repository.PartRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/used-parts")
public class UsedPartController {

    @Autowired
    private UsedPartRepository usedPartRepository;

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private PartRepository partRepository;

    @GetMapping
    @Transactional(readOnly = true)
    public List<UsedPart> getAllUsedParts() {
        List<UsedPart> usedParts = usedPartRepository.findAll();
        // Инициализируем lazy-связанные объекты в рамках транзакции
        usedParts.forEach(up -> {
            if (up.getOrder() != null) up.getOrder().getOrderId();
            if (up.getPart() != null) up.getPart().getPartId();
        });
        return usedParts;
    }

    @GetMapping("/order/{orderId}/part/{partId}")
    @Transactional(readOnly = true)
    public ResponseEntity<UsedPart> getUsedPartById(
            @PathVariable Integer orderId,
            @PathVariable Integer partId) {
        UsedPart.UsedPartId id = new UsedPart.UsedPartId(orderId, partId);
        Optional<UsedPart> usedPart = usedPartRepository.findById(id);
        return usedPart.map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<UsedPart> createUsedPart(@RequestBody UsedPart usedPart) {
        // Проверяем существование заказа и детали и загружаем их
        if (usedPart.getOrder() == null || usedPart.getOrder().getOrderId() == null ||
            usedPart.getPart() == null || usedPart.getPart().getPartId() == null) {
            return ResponseEntity.badRequest().build();
        }
        Integer orderId = usedPart.getOrder().getOrderId();
        Integer partId = usedPart.getPart().getPartId();
        Optional<Order> orderOpt = orderRepository.findById(orderId);
        Optional<Part> partOpt = partRepository.findById(partId);
        if (orderOpt.isEmpty() || partOpt.isEmpty()) {
            return ResponseEntity.badRequest().build();
        }
        // Устанавливаем ID и entity references
        usedPart.setId(new UsedPart.UsedPartId(orderId, partId));
        usedPart.setOrder(orderOpt.get());
        usedPart.setPart(partOpt.get());
        UsedPart savedUsedPart = usedPartRepository.save(usedPart);
        return ResponseEntity.status(HttpStatus.CREATED).body(savedUsedPart);
    }

    @PutMapping("/order/{orderId}/part/{partId}")
    public ResponseEntity<UsedPart> updateUsedPart(
            @PathVariable Integer orderId,
            @PathVariable Integer partId,
            @RequestBody UsedPart usedPartDetails) {
        UsedPart.UsedPartId id = new UsedPart.UsedPartId(orderId, partId);
        Optional<UsedPart> optionalUsedPart = usedPartRepository.findById(id);
        if (optionalUsedPart.isPresent()) {
            UsedPart usedPart = optionalUsedPart.get();
            usedPart.setQuantity(usedPartDetails.getQuantity());
            usedPart.setCost(usedPartDetails.getCost());
            UsedPart updatedUsedPart = usedPartRepository.save(usedPart);
            return ResponseEntity.ok(updatedUsedPart);
        }
        return ResponseEntity.notFound().build();
    }

    @DeleteMapping("/order/{orderId}/part/{partId}")
    public ResponseEntity<Void> deleteUsedPart(
            @PathVariable Integer orderId,
            @PathVariable Integer partId) {
        UsedPart.UsedPartId id = new UsedPart.UsedPartId(orderId, partId);
        if (usedPartRepository.existsById(id)) {
            usedPartRepository.deleteById(id);
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.notFound().build();
    }
}

