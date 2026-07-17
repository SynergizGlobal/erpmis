package com.swr.swrbackend.rfi.dto;

import java.util.List;
import lombok.Data;

@Data
public class ChecklistResponseDTO {

    private String gradeOfConcrete;
    private String rfiDescription;
    private String enclosureName;

    private List<ChecklistItemsDTO> checklistItems;
}