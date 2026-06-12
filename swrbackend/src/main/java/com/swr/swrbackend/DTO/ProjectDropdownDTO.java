package com.swr.swrbackend.DTO;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ProjectDropdownDTO {

    private String projectIdFk;

    private String projectName;
    
    private String inspectedBy;
}