package com.autoservice.controller;

import com.autoservice.model.Mechanic;
import com.autoservice.repository.MechanicRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/mechanics")
public class MechanicController {

    @Autowired
    private MechanicRepository mechanicRepository;

    @GetMapping
    @Transactional(readOnly = true)
    public List<Mechanic> getAllMechanics() {
        return mechanicRepository.findAll();
    }

    @GetMapping("/{id}")
    @Transactional(readOnly = true)
    public ResponseEntity<Mechanic> getMechanicById(@PathVariable Integer id) {
        Optional<Mechanic> mechanic = mechanicRepository.findById(id);
        return mechanic.map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<Mechanic> createMechanic(@RequestBody Mechanic mechanic) {
        Mechanic savedMechanic = mechanicRepository.save(mechanic);
        return ResponseEntity.status(HttpStatus.CREATED).body(savedMechanic);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Mechanic> updateMechanic(@PathVariable Integer id, @RequestBody Mechanic mechanicDetails) {
        Optional<Mechanic> optionalMechanic = mechanicRepository.findById(id);
        if (optionalMechanic.isPresent()) {
            Mechanic mechanic = optionalMechanic.get();
            mechanic.setFullName(mechanicDetails.getFullName());
            mechanic.setPhone(mechanicDetails.getPhone());
            mechanic.setSpecialization(mechanicDetails.getSpecialization());
            Mechanic updatedMechanic = mechanicRepository.save(mechanic);
            return ResponseEntity.ok(updatedMechanic);
        }
        return ResponseEntity.notFound().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteMechanic(@PathVariable Integer id) {
        if (mechanicRepository.existsById(id)) {
            mechanicRepository.deleteById(id);
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.notFound().build();
    }
}

