package com.swr.swrbackend.DTO;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class QualityInspectionFilterDTO {

    private String project_id_fk;

    private String section_id_fk;

    private String contract_id_fk;

    private String structure_type_fk;

    private String structure;

    
}