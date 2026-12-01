package com.er.erbackend.rfi.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class ProjectFilterDto {

    private String projectId;

    private String projectName;
}