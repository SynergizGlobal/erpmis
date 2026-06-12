package com.swr.swrbackend.dms.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class TestParameterDTO {
 
    private String insp_test_parameter_id;
    private String test_description;      
    private String acceptance_criteria;  
    private String unit_of_measure;      
    private String frequency;            
}