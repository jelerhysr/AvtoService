package com.autoservice.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serializable;

@Entity
@Table(name = "UsedParts")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UsedPart {
    @EmbeddedId
    private UsedPartId id;
    
    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("orderId")
    @JoinColumn(name = "OrderID", nullable = false)
    @JsonIgnore
    private Order order;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("partId")
    @JoinColumn(name = "PartID", nullable = false)
    @JsonIgnore
    private Part part;
    
    // Геттеры для ID для удобства работы с API
    public Integer getOrderId() {
        return order != null ? order.getOrderId() : (id != null ? id.getOrderId() : null);
    }
    
    public Integer getPartId() {
        return part != null ? part.getPartId() : (id != null ? id.getPartId() : null);
    }

    @Column(name = "Quantity", nullable = false)
    private Integer quantity;

    @Column(name = "Cost", nullable = false)
    private Double cost;

    @Embeddable
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class UsedPartId implements Serializable {
        @Column(name = "OrderID", nullable = false)
        private Integer orderId;
        
        @Column(name = "PartID", nullable = false)
        private Integer partId;
    }
}
