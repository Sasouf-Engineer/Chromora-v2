package com.aistylist.aistylist.jpa.repoes;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.aistylist.aistylist.jpa.models.ValidationCodeJpa;
public interface ValidationCodeJpaRepo extends JpaRepository<ValidationCodeJpa, Long> {
    // Delete all validation codes that have expired
    void deleteByEmailAndCode(String email ,String code);


    Optional<ValidationCodeJpa> findByEmailAndCode(String email, String code);
    
}
