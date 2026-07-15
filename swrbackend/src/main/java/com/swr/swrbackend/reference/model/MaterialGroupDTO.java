package com.swr.swrbackend.reference.model;

import com.fasterxml.jackson.annotation.JsonProperty;

public class MaterialGroupDTO {

    @JsonProperty("item_id_fk")
    private Long itemIdFk;

    @JsonProperty("item")
    private String item;

    @JsonProperty("material")
    private String material; // comma-joined materials for this item

    public MaterialGroupDTO() {
    }

    public MaterialGroupDTO(Long itemIdFk, String item, String material) {
        this.itemIdFk = itemIdFk;
        this.item = item;
        this.material = material;
    }

    public Long getItemIdFk() {
        return itemIdFk;
    }

    public void setItemIdFk(Long itemIdFk) {
        this.itemIdFk = itemIdFk;
    }

    public String getItem() {
        return item;
    }

    public void setItem(String item) {
        this.item = item;
    }

    public String getMaterial() {
        return material;
    }

    public void setMaterial(String material) {
        this.material = material;
    }
}
