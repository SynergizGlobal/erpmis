
package com.er.erbackend.rfi.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class RfiInspectionDetailsDTO {

    private RfiDTO rfi;

    private List<DescriptionEnclosureDTO> enclosures;

    private List<MeasurementDTO> measurements;
    
    private List<MeasurementBoqDetailsDTO> measurementBoqDetails;

    private List<RfiAttachmentDTO> attachments;

    // MATERIAL category
    private List<MaterialInspectionDetailsDTO> materialDetails;

    // WORK category
    private List<WorkInspectionDetailsDTO> workDetails;

    // Completed validation history for website and mobile app
    private List<RfiValidationHistoryDTO> validationList;
}
