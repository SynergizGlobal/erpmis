package com.er.erbackend.rfi.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.List;
import java.util.Optional;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class RfiLogWrappedDTO {
    private RfiDetailsLogDTO reportDetails;              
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
