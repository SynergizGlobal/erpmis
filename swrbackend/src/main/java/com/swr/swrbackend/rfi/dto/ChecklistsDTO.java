package com.swr.swrbackend.rfi.dto;

import java.util.List;

import lombok.Data;

@Data
public class ChecklistsDTO {

    private String rfiDescription;
    private String enclosureName;
    private String gradeOfConcrete;
    private List<ChecklistItemDTO> checklist;
}
