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
@Table(name="validation_codes")
@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class ValidationCodeJpa {
    @Id
    @GeneratedValue(strategy=GenerationType.IDENTITY)
    private Long id;


    private String email;
    private String code;
    private long createdAt;
    





    @PrePersist
    protected void onCreate(){
        long now = System.currentTimeMillis();
        createdAt = now;

        //random 6 digit code
        code = String.valueOf((int)(Math.random() * 900000) + 100000);

    }
}
