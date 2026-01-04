package com.autoservice.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "OrderLog")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OrderLog {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "OrderLogID")
    private Integer orderLogId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "OrderID", nullable = false)
    @JsonIgnore
    private Order order;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "MechanicID", nullable = false)
    @JsonIgnore
    private Mechanic mechanic;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ServiceID", nullable = false)
    @JsonIgnore
    private Service service;

    // Геттеры для ID для удобства работы с API
    public Integer getOrderId() {
        return order != null ? order.getOrderId() : null;
    }

    public Integer getMechanicId() {
        return mechanic != null ? mechanic.getMechanicId() : null;
    }

    public Integer getServiceId() {
        return service != null ? service.getServiceId() : null;
    }

    @com.fasterxml.jackson.annotation.JsonGetter("mechanicName")
    public String getMechanicName() {
        return mechanic != null ? mechanic.getFullName() : null;
    }

    @com.fasterxml.jackson.annotation.JsonGetter("serviceName")
    public String getServiceName() {
        return service != null ? service.getServiceName() : null;
    }


    @Column(name = "StartDate", nullable = false)
    private LocalDateTime startDate;

    @Column(name = "EndDate")
    private LocalDateTime endDate;
}
