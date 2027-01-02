package com.er.erbackend.rfi.dto;

import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class RfiDetailsDTO {
    private RfiReportDTO reportDetails;              
    private List<ChecklistsDTO> checklistItems;  
    private List<EnclosureDTO> enclosures;
    private List<MeasurementDTO> measurementDetails;
    private List<MeasurementBoqDetailsDTO> measurementBoqDetails;
    // MATERIAL category
    private List<MaterialInspectionDetailsDTO> materialDetails;

    // WORK category
    private List<WorkInspectionDetailsDTO> workDetails;
    
    // Completed validation history for website and mobile app
    private List<RfiValidationHistoryDTO> validationList;
}
