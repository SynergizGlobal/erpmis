package com.swr.swrbackend.rfi.dto;

import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class RfiEnclosureDTO {

    private Long id;
    private String encloserName;
    private String rfiCategory;

    public RfiEnclosureDTO(Long id, String encloserName) {
        this.id = id;
        this.encloserName = encloserName;
    }
    public RfiEnclosureDTO(Long id, String encloserName, String rfiCategory) {
        this.id = id;
        this.encloserName = encloserName;
        this.rfiCategory = rfiCategory;
    }
    public RfiEnclosureDTO(Long id, String encloserName, String checkListTitle, String rfiCategory) {
        this.id = id;
        this.encloserName = encloserName;
        this.rfiCategory = rfiCategory;
    }
}