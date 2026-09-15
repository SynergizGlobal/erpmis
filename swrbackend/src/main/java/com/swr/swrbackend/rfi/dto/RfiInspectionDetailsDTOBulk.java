package com.swr.swrbackend.rfi.dto;

import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class RfiInspectionDetailsDTOBulk {

    private RfiDTO rfi;

    private List<DescriptionEnclosureDTO> enclosures;

    private List<MeasurementDTO> measurements;

    private List<RfiAttachmentDTO> attachments;

    private List<MaterialInspectionDetailsDTO> materialDetails;

    private List<WorkInspectionDetailsDTO> workDetails;
}