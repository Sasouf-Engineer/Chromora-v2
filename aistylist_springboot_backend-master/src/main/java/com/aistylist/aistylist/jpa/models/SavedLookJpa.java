package com.aistylist.aistylist.jpa.models;

import jakarta.persistence.*;
import lombok.*;
import java.util.List;

@Entity
@Table(name = "saved_looks")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SavedLookJpa {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private UserJpa user;

    @Column(nullable = false)
    private String occasion;

    @Column(nullable = false)
    private String mode; // "free" or "shop"

    @Column(columnDefinition = "TEXT")
    private String generatedImageB64;

    @Column(columnDefinition = "TEXT")
    private String report;

    @Column(nullable = false)
    private long createdAt;

    // Store item IDs as comma-separated string (simple approach)
    @Column(length = 1024)
    private String itemIds;

    @PrePersist
    protected void onCreate() {
        createdAt = System.currentTimeMillis();
    }
}
