package com.swr.swrbackend.rfi.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class RfiListRfiCategoryBased {

    private Long id;

    private String rfiId;

    private String rfiCategory;

    private String projectName;

    private String item;

    private String material;

    private String location;

    private String batchLotNo;

    private String structure;

    private String structureType;

    private String element;

    private String nameOfRepresentative;

    private String assignedPersonClient;

    private String contractName;

    private String dateOfSubmission;

    private String dateOfInspection;

    private String timeOfInspection;

    private String contractorSubmittedOn;

    private String rfiStatus;
}