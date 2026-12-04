package com.er.erbackend.DTO;

import com.er.erbackend.enums.NcrStatus;
import com.er.erbackend.enums.NcrType;
import com.er.erbackend.enums.Severity;
import lombok.*;

import java.time.LocalDate;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NcrObservationDTO {
    private Long id;
    private String ncrCode;
    private NcrType ncrType;
    private Severity severity;
    private String description;
    private String location;
    private Long testObligationId;
    private String sourceType;
    private NcrStatus status;
    private boolean overdue;
    private LocalDate raisedDate;
    private LocalDate targetClosureDate;

    private String projectId;
    private Long sectionId;
    private String contractId;
    private String materialReceiptId;

    private String responsibleContractorId;
}