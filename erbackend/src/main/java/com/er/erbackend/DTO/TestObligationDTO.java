package com.er.erbackend.DTO;

import com.er.erbackend.enums.ContractorStatus;
import com.er.erbackend.enums.EngineerStatus;
import com.er.erbackend.enums.TestObligationSource;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;

/** Row shape returned to the Quality Test Register grid (image: "Quality Test Register" table). */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TestObligationDTO {
    private Long id;
    private String obligationCode;

    /** Business project code (e.g. "P01") — kept alongside projectName so the controller can resolve a display name. */
    private String projectId;
    private String projectName;

    private String sectionName;

    /** Business contract code (e.g. "P05CN01") — kept alongside contractName so the controller can resolve a display name. */
    private String contractId;
    private String contractName;

    private String materialCode;
    private String materialName;
    private String testName;
    private String frequencyBasis;
    private TestObligationSource generatedFrom;
    private String obligationBasisCoverage;
    private LocalDate requiredByDate;
    private ContractorStatus contractorStatus;
    private EngineerStatus engineerStatus;
    private String batchLotNo;
    private BigDecimal quantityFrom;
    private BigDecimal quantityTo;
}