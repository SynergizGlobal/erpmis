package com.swr.swrbackend.DTO;

import com.swr.swrbackend.enums.NcrStatus;
import com.swr.swrbackend.enums.NcrType;
import com.swr.swrbackend.enums.Severity;
import lombok.*;

import java.time.LocalDate;

/** Row shape for the NCR / Observation register grid. */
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

    /** Business user code (e.g. "PMIS_CO_001") — NOT a numeric id. */
    private String responsibleContractorId;
}