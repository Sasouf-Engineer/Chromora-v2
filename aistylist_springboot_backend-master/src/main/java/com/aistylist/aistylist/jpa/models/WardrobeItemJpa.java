package com.aistylist.aistylist.jpa.models;

import jakarta.persistence.*;
import lombok.*;

// A single garment extracted from a user's own uploaded photo (or added manually later).
// This is the user's PERSONAL wardrobe — never shown to other users, never a brand catalog item.
@Entity
@Table(name = "wardrobe_items")
@NoArgsConstructor @AllArgsConstructor @Builder @Data
public class WardrobeItemJpa {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private UserJpa user;

    @Column(nullable = false, length = 32)
    private String category; // TOP, BOTTOM, DRESS, OUTERWEAR, FOOTWEAR, ACCESSORY

    @Column(nullable = false)
    private String name;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "color_hex", length = 16)
    private String colorHex;

    // Cropped real photo of the garment, base64-encoded JPEG. Kept consistent with how
    // SavedLookJpa already stores images in this app; see README note about moving to
    // object storage (S3/Cloudflare R2/etc.) if the wardrobe table grows large.
    @Column(name = "image_b64", columnDefinition = "TEXT", nullable = false)
    private String imageB64;

    @Column(name = "created_at", nullable = false)
    private long createdAt;
}
