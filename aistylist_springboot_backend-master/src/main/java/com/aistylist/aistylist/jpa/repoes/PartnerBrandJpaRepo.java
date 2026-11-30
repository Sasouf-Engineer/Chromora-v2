package com.aistylist.aistylist.jpa.repoes;

import com.aistylist.aistylist.jpa.models.PartnerBrandJpa;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface PartnerBrandJpaRepo extends JpaRepository<PartnerBrandJpa, Long> {
    Optional<PartnerBrandJpa> findByContactEmail(String contactEmail);
    boolean existsByContactEmail(String contactEmail);
    boolean existsByName(String name);
}
