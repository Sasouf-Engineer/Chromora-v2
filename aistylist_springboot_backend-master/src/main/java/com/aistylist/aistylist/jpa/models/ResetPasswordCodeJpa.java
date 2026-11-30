package com.aistylist.aistylist.jpa.models;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name="reset_password_codes")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ResetPasswordCodeJpa {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private long id;

    private String email;
    private String code;
    private long createdAt;
    private long expiresAt;






    @PrePersist
    protected void onCreate(){
        long now = System.currentTimeMillis();
        createdAt = now;
        expiresAt = now + 15 * 60 * 1000; // 15 minutes from creation

        //random 6 digit code
        code = String.valueOf((int)(Math.random() * 900000) + 100000);

    }
    
}
