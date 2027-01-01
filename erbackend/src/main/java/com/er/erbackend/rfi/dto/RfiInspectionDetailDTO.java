package com.er.erbackend.rfi.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class RfiInspectionDetailDTO {

    private RfiDTO rfi;

    private List<DescriptionEnclosureDTO> enclosures;

    private List<MeasurementDTO> measurements;
    
    private List<MeasurementBoqDetailsDTO> measurementBoqDetails;

    private List<RfiAttachmentDTO> attachments;

    // MATERIAL category
    private List<MaterialInspectionDetailsDTO> materialDetails;

    // WORK category
    private List<WorkInspectionDetailsDTO> workDetails;

    // Checklist data grouped by RFI description + enclosure
    private List<RfiEnclosureChecklistDTO> enclosureChecklists;
}