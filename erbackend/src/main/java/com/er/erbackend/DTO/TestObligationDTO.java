package com.er.erbackend.DTO;

import com.er.erbackend.enums.ContractorStatus;
import com.er.erbackend.enums.EngineerStatus;
import com.er.erbackend.enums.TestObligationSource;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TestObligationDTO {
    private Long id;
    private String obligationCode;

    private String projectId;
    private String projectName;

    private String sectionName;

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

    private java.util.List<String> assignedContractors;
    private java.util.List<String> assignedEngineers;
    private Boolean canAssignContractor;
    private Boolean canAssignEngineer;
    private Boolean canEdit;
}