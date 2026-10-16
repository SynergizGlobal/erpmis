package com.swr.swrbackend.rfi.dto;

import java.util.ArrayList;
import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class RfiEnclosureChecklistDTO {
    private String rfiDescriptionIdFk;
    private String enclosureIdFk;
    private String rfiDescription;
    private String enclosure;
    private List<RfiChecklistItemDTO> checklist = new ArrayList<>();
}
