package com.aistylist.aistylist.jpa.models;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "outfit_ratings")
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class OutfitRatingJpa {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private UserJpa user;

    @Column(nullable = false)
    private int stars; // 1-5

    @Column(nullable = false)
    private String occasion;

    @Column(length = 2000)
    private String styleKeywords; // comma-separated from AI report

    @Column(nullable = false)
    private String mode; // "free" or "shop"

    @Column(nullable = false)
    private long createdAt;

    @PrePersist
    protected void onCreate() { createdAt = System.currentTimeMillis(); }
}
