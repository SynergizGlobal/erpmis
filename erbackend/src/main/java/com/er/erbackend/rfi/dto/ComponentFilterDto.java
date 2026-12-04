package com.er.erbackend.rfi.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class ComponentFilterDto {

    private String componentId;
    private String componentName;
    
}
