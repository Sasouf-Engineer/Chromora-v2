package com.aistylist.aistylist.jpa.models;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "catalog_items")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CatalogItemJpa {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "brand_id", nullable = false)
    private PartnerBrandJpa brand;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    @Enumerated(EnumType.STRING)
    private ItemCategory category;

    @Column(length = 64)
    private String color;

    @Column(nullable = false)
    private double price;

    @Column(nullable = false, length = 1024)
    private String buyUrl;

    @Column(length = 1024)
    private String imageUrl;

    @Column(nullable = false)
    @Enumerated(EnumType.STRING)
    @Builder.Default
    private StockStatus stockStatus = StockStatus.IN_STOCK;

    @Column
    private Integer stockCount;

    @Column(nullable = false)
    @Builder.Default
    private boolean active = true;

    @Column(nullable = false)
    @Builder.Default
    private long timesFeatures = 0;

    @Column(nullable = false)
    @Builder.Default
    private long buyClicks = 0;

    @Column(nullable = false)
    private long createdAt;

    @Column(nullable = false)
    private long updatedAt;

    public enum ItemCategory { TOP, BOTTOM, FOOTWEAR, ACCESSORY }
    public enum StockStatus { IN_STOCK, LOW_STOCK, OUT_OF_STOCK }

    @PrePersist
    protected void onCreate() {
        long now = System.currentTimeMillis();
        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = System.currentTimeMillis();
    }
}
