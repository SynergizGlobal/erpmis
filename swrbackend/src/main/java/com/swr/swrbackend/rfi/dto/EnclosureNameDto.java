package com.swr.swrbackend.rfi.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import com.swr.swrbackend.rfi.constants.RfiCategory;


@Data
@NoArgsConstructor
@AllArgsConstructor
public class EnclosureNameDto {

    private Long id;
    private String encloserName;
    private String action;
    private RfiCategory rfiCategory;

    public EnclosureNameDto(Long id, String encloserName) {
        this.id = id;
        this.encloserName = encloserName;
    }
}