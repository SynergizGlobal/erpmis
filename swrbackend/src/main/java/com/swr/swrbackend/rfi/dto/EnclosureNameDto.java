package com.swr.swrbackend.rfi.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import com.swr.swrbackend.rfi.constants.RfiType;


@Data
@NoArgsConstructor
@AllArgsConstructor
public class EnclosureNameDto {

    private Long id;
    private String encloserName;
    private String action;
    private RfiType rfiType;

    public EnclosureNameDto(Long id, String encloserName) {
        this.id = id;
        this.encloserName = encloserName;
    }
}