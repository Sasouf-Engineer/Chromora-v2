package com.aistylist.aistylist.jpa.repoes;

import com.aistylist.aistylist.jpa.models.CatalogItemJpa;
import com.aistylist.aistylist.jpa.models.CatalogItemJpa.ItemCategory;
import com.aistylist.aistylist.jpa.models.CatalogItemJpa.StockStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface CatalogItemJpaRepo extends JpaRepository<CatalogItemJpa, Long> {
    List<CatalogItemJpa> findByBrandId(Long brandId);
    List<CatalogItemJpa> findByBrandIdAndCategory(Long brandId, ItemCategory category);
    List<CatalogItemJpa> findByActiveTrue();
    List<CatalogItemJpa> findByActiveTrueAndStockStatusNot(StockStatus stockStatus);
    List<CatalogItemJpa> findByActiveTrueAndCategory(ItemCategory category);
    List<CatalogItemJpa> findByActiveTrueAndCategoryAndStockStatusNot(ItemCategory category, StockStatus stockStatus);
    List<CatalogItemJpa> findByBrandIdAndActiveTrue(Long brandId);
}
