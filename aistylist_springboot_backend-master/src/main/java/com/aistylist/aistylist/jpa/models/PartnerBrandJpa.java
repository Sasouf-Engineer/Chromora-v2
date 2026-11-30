package com.aistylist.aistylist.jpa.models;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name="partner_brands")
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class PartnerBrandJpa {

    @Id @GeneratedValue(strategy=GenerationType.IDENTITY)
    private Long id;

    @Column(nullable=false, unique=true)
    private String name;

    @Column
    private String logoUrl;

    @Column
    private String website;

    @Column
    private String tagline;

    @Column(nullable=false, unique=true)
    private String contactEmail;

    @Column(nullable=false)
    private String hashedPassword;

    @Column(nullable=false)
    @Enumerated(EnumType.STRING)
    @Builder.Default
    private BrandPlan plan = BrandPlan.STARTER;

    @Column(nullable=false)
    @Enumerated(EnumType.STRING)
    @Builder.Default
    private BrandStatus status = BrandStatus.PENDING;

    // Max catalog items for this plan
    @Column(nullable=false)
    @Builder.Default
    private int catalogItemLimit = 10;

    // How many user accounts are included
    @Column(nullable=false)
    @Builder.Default
    private int includedUserAccounts = 0;

    // Analytics access level: NONE, BASIC, FULL
    @Column(nullable=false)
    @Builder.Default
    private String analyticsLevel = "NONE";

    // Priority in Shop the Look: 1=STARTER(low), 2=GROWTH(normal), 3=PARTNER(top)
    @Column(nullable=false)
    @Builder.Default
    private int shopPriority = 1;

    @Column(nullable=false)
    private long createdAt;

    @Column(nullable=false)
    private long updatedAt;

    public enum BrandPlan { STARTER, GROWTH, PARTNER }
    public enum BrandStatus { PENDING, ACTIVE, SUSPENDED }

    @PrePersist
    protected void onCreate() {
        long now = System.currentTimeMillis();
        createdAt = now; updatedAt = now;
        applyPlanDefaults();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = System.currentTimeMillis();
        applyPlanDefaults();
    }

    public void applyPlanDefaults() {
        if (plan == null) return;
        switch (plan) {
            case STARTER -> {
                catalogItemLimit = 10;
                includedUserAccounts = 0;
                analyticsLevel = "NONE";
                shopPriority = 1;
            }
            case GROWTH -> {
                catalogItemLimit = 100;
                includedUserAccounts = 3;
                analyticsLevel = "BASIC";
                shopPriority = 2;
            }
            case PARTNER -> {
                catalogItemLimit = Integer.MAX_VALUE;
                includedUserAccounts = 10;
                analyticsLevel = "FULL";
                shopPriority = 3;
            }
        }
    }
}
