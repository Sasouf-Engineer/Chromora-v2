package com.aistylist.aistylist.jpa.repoes;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.aistylist.aistylist.jpa.models.UserJpa;

public interface UserJpaRepo extends JpaRepository<UserJpa, Long> {

    // Get users by credentials
    Optional<UserJpa> findByUsername(String username);
    Optional<UserJpa> findById(long id);
    Optional<UserJpa> findByEmail(String email);

    // Delete users
    void deleteById(long id);
    void deleteByUsername(String username);
    void deleteByEmail(String email);

    // Existence checks
    boolean existsById(long id);
    boolean existsByUsername(String username);
    boolean existsByEmail(String email);

    // List non-active users
    List<UserJpa> findByIsActive(boolean isActive);

    // Brand team management
    long countByLinkedBrandId(Long linkedBrandId);
    List<UserJpa> findByLinkedBrandId(Long linkedBrandId);
}
