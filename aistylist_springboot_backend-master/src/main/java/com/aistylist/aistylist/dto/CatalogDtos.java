package com.aistylist.aistylist.dto;

import com.aistylist.aistylist.jpa.models.CatalogItemJpa.ItemCategory;
import com.aistylist.aistylist.jpa.models.CatalogItemJpa.StockStatus;
import com.aistylist.aistylist.jpa.models.PartnerBrandJpa.BrandPlan;
import com.aistylist.aistylist.jpa.models.PartnerBrandJpa.BrandStatus;
import lombok.Data;

public class CatalogDtos {

    @Data
    public static class CreateBrandRequest {
        private String name;
        private String logoUrl;
        private String website;
        private String contactEmail;
        private String password;
        private BrandPlan plan;
    }

    @Data
    public static class UpdateBrandRequest {
        private String name;
        private String logoUrl;
        private String website;
        private BrandPlan plan;
        private BrandStatus status;
    }

    @Data
    public static class BrandLoginRequest {
        private String contactEmail;
        private String password;
    }

    @Data
    public static class CreateItemRequest {
        private Long brandId;
        private String name;
        private ItemCategory category;
        private String color;
        private double price;
        private String buyUrl;
        private String imageUrl;
        private StockStatus stockStatus;
        private Integer stockCount;
    }

    @Data
    public static class UpdateItemRequest {
        private String name;
        private ItemCategory category;
        private String color;
        private double price;
        private String buyUrl;
        private String imageUrl;
        private StockStatus stockStatus;
        private Integer stockCount;
        private boolean active;
    }

    @Data
    public static class ShopAiStylistRequest {
        private String image_b64;
        private String occasion;
        private boolean shopMode;
        private Long brandId;
         // null = all brands
    }

    @Data
    public static class RecordClickRequest {
        private Long itemId;
    }

    @Data
    public static class SaveLookRequest {
        private String occasion;
        private String mode;
        private String generatedImageB64;
        private String report;
        private java.util.List<Long> itemIds;
    }
}
