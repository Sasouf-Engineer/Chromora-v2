package com.aistylist.aistylist.jpa.models;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name="users")
@NoArgsConstructor @AllArgsConstructor @Builder @Data
public class UserJpa {

    @Id @GeneratedValue(strategy=GenerationType.IDENTITY)
    private long id;

    @Column(name="username", nullable=false, unique=true)
    private String username;

    @Column(name="email", nullable=false, unique=true)
    private String email;

    @Column(name="hashed_password", nullable=false)
    private String hashedPassword;

    @Column(name="is_active", nullable=false)
    private boolean isActive;

    @Column(name="role", nullable=false)
    @Builder.Default
    private String role = "USER";

    // Subscription
    @Column(name="plan", nullable=false)
    @Builder.Default
    private String plan = "FREE"; // FREE, STYLE_PLUS, PRO, PAYG

    @Column(name="plan_expires_at")
    private Long planExpiresAt;

    @Column(name="credits", nullable=false)
    @Builder.Default
    private int credits = 0;

    @Column(name="linked_brand_id")
    private Long linkedBrandId;

    // Style DNA
    @Column(name="style_dna", length=500)
    private String styleDna;

    @Column(name="style_dna_completed", nullable=false)
    @Builder.Default
    private boolean styleDnaCompleted = false;

    // Daily usage counters
    @Column(name="daily_stylist_uses", nullable=false)
    @Builder.Default
    private int dailyStylistUses = 0;

    @Column(name="daily_tryon_uses", nullable=false)
    @Builder.Default
    private int dailyTryonUses = 0;

    @Column(name="daily_model_uses", nullable=false)
    @Builder.Default
    private int dailyModelUses = 0;

    @Column(name="daily_shop_card_uses", nullable=false)
    @Builder.Default
    private int dailyShopCardUses = 0;

    @Column(name="daily_shop_image_uses", nullable=false)
    @Builder.Default
    private int dailyShopImageUses = 0;

    @Column(name="daily_rate_uses", nullable=false)
    @Builder.Default
    private int dailyRateUses = 0;

    @Column(name="daily_color_uses", nullable=false)
    @Builder.Default
    private int dailyColorUses = 0;

    @Column(name="last_usage_reset")
    private Long lastUsageReset;

    // Community publish tracking
    @Column(name="monthly_publishes", nullable=false)
    @Builder.Default
    private int monthlyPublishes = 0;

    @Column(name="last_publish_reset")
    private Long lastPublishReset;

    // Wishlist
    @Column(name="wishlist_item_ids", length=2000)
    private String wishlistItemIds;

    @Column(name="created_at", nullable=false)
    private long createdAt;

    @Column(name="updated_at", nullable=false)
    private long updatedAt;

    @PrePersist
    protected void onCreate() {
        long now = System.currentTimeMillis();
        createdAt = now; updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() { updatedAt = System.currentTimeMillis(); }
}
