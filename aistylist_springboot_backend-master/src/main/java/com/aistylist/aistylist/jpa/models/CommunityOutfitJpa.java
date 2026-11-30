package com.aistylist.aistylist.jpa.models;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "community_outfits")
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class CommunityOutfitJpa {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private UserJpa user;

    @Column(nullable = false)
    private String outfitName;

    @Column(nullable = false)
    private String occasion;

    @Column(nullable = false)
    private String mode; // "free" or "shop"

    @Column(columnDefinition = "TEXT")
    private String imageB64;

    @Column(columnDefinition = "TEXT")
    private String report;

    // Comma-separated catalog item IDs if shop mode
    @Column(length = 1024)
    private String itemIds;

    @Column(nullable = false)
    @Builder.Default
    private long likes = 0;

    @Column(nullable = false)
    @Builder.Default
    private boolean active = true;

    // Contest month: format "2025-01"
    @Column(nullable = false)
    private String contestMonth;

    @Column(nullable = false)
    private long createdAt;

    @PrePersist
    protected void onCreate() { createdAt = System.currentTimeMillis(); }
}
