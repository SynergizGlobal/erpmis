package com.swr.swrbackend.rfi.dto;

import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class RfiEnclosureDTO {

    private Long id;
    private String encloserName;
    private String checkListTitle;
    private String rfiCategory;

    // Used by findAllEncloserNameByAction(...) — new RfiEnclosureDTO(e.id, e.encloserName)
    public RfiEnclosureDTO(Long id, String encloserName) {
        this.id = id;
        this.encloserName = encloserName;
    }

    // Used by findByRfiCategory(...) — new RfiEnclosureDTO(e.id, e.encloserName, e.checkListTitle, e.rfiCategory)
    public RfiEnclosureDTO(Long id, String encloserName, String checkListTitle, String rfiCategory) {
        this.id = id;
        this.encloserName = encloserName;
        this.checkListTitle = checkListTitle;
        this.rfiCategory = rfiCategory;
    }
}