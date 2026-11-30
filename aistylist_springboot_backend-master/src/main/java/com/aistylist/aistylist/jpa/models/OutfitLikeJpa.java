package com.aistylist.aistylist.jpa.models;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "outfit_likes", uniqueConstraints = {
    @UniqueConstraint(columnNames = {"user_id", "outfit_id"})
})
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class OutfitLikeJpa {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private UserJpa user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "outfit_id", nullable = false)
    private CommunityOutfitJpa outfit;

    @Column(nullable = false)
    private long createdAt;

    @PrePersist
    protected void onCreate() { createdAt = System.currentTimeMillis(); }
}
