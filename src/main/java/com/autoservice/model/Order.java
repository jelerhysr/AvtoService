package com.autoservice.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "orders")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Order {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "OrderID")
    private Integer orderId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ClientID", nullable = false)
    @JsonIgnore
    private Client client;

    // Геттер для ID клиента для удобства работы с API
    @com.fasterxml.jackson.annotation.JsonGetter("clientId")
    public Integer getClientId() {
        try {
            if (client != null) {
                return client.getClientId();
            }
        } catch (org.hibernate.LazyInitializationException e) {
            // Игнорируем ошибку lazy loading - поле будет null в JSON
        }
        return null;
    }

    // Геттер для ФИО клиента для удобства работы с API
    @com.fasterxml.jackson.annotation.JsonGetter("clientName")
    public String getClientName() {
        try {
            if (client != null) {
                return client.getFullName();
            }
        } catch (org.hibernate.LazyInitializationException e) {
            // Игнорируем ошибку lazy loading - поле будет null в JSON
        }
        return null;
    }

    @Column(name = "CarBrand", nullable = false)
    private String carBrand;

    @Column(name = "TotalPrice", nullable = false)
    private Double totalPrice;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    @JsonIgnore
    @Builder.Default
    private List<OrderLog> orderLogs = new ArrayList<>();

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    @JsonIgnore
    @Builder.Default
    private List<UsedPart> usedParts = new ArrayList<>();
}
