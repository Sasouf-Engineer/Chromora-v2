package com.aistylist.aistylist.jpa.repoes;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.aistylist.aistylist.jpa.models.ResetPasswordCodeJpa;
public interface ResetPasswordCodeJpaRepo extends JpaRepository<ResetPasswordCodeJpa, Long> {
    void deleteByExpiresAtLessThan(long timeStamp);


    Optional<ResetPasswordCodeJpa> findByEmail(String email);
    Optional<ResetPasswordCodeJpa> findByCode(String code);
    Optional<ResetPasswordCodeJpa> findByEmailAndCode(String email, String code);
    void deleteByEmailAndCode(String email, String code);
    
}
