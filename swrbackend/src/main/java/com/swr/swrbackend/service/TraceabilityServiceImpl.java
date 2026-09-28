package com.swr.swrbackend.service;

import com.swr.swrbackend.DTO.TraceabilityDTO;
import com.swr.swrbackend.entity.TestObligation;
import com.swr.swrbackend.repo.NcrObservationRepository;
import com.swr.swrbackend.repo.TestObligationRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class TraceabilityServiceImpl implements TraceabilityService {

    private final TestObligationRepository testObligationrepo;
    private final NcrObservationRepository ncrObservationrepo;

    @Override
    public TraceabilityDTO getChainForObligation(Long obligationId) {
        TestObligation obligation = testObligationrepo.findById(obligationId)
                .orElseThrow(() -> new EntityNotFoundException("Test Obligation not found: " + obligationId));

        TraceabilityDTO.TraceabilityDTOBuilder builder = TraceabilityDTO.builder()
                .generatedFrom(obligation.getGeneratedFrom() != null ? obligation.getGeneratedFrom().name() : null)
                .sourceReferenceId(obligation.getSourceReferenceId())
                .sourceKey(obligation.getSourceKey())
                .generationReason(obligation.getGenerationReason())
                .batchLotNo(obligation.getBatchLotNo())
                .materialCode(obligation.getMaterialCode())
                .materialName(obligation.getMaterialName())
                .obligationId(obligation.getId())
                .obligationCode(obligation.getObligationCode())
                .testName(obligation.getTestName())
                .contractorStatus(obligation.getContractorStatus() != null ? obligation.getContractorStatus().name() : null)
                .engineerStatus(obligation.getEngineerStatus() != null ? obligation.getEngineerStatus().name() : null)
                .testDate(obligation.getTestDate())
                .finalResult(obligation.getFinalResult())
                .submittedOn(obligation.getSubmittedOn());

        if (obligation.getNcrObservationId() != null) {
            ncrObservationrepo.findById(obligation.getNcrObservationId()).ifPresent(ncr -> {
                builder.ncrId(ncr.getId())
                        .ncrCode(ncr.getNcrCode())
                        .ncrType(ncr.getNcrType() != null ? ncr.getNcrType().name() : null)
                        .ncrSeverity(ncr.getSeverity() != null ? ncr.getSeverity().name() : null)
                        .ncrStatus(ncr.getStatus() != null ? ncr.getStatus().name() : null)
                        .ncrRaisedDate(ncr.getRaisedDate())
                        .correctiveActionTaken(ncr.getCorrectiveActionTaken())
                        .correctiveActionSubmittedOn(ncr.getSubmittedOn())
                        .verificationRemarks(ncr.getVerificationRemarks())
                        .verifiedOn(ncr.getVerifiedOn());

                if (ncr.getRetestObligationId() != null) {
                    testObligationrepo.findById(ncr.getRetestObligationId()).ifPresent(retest ->
                            builder.retestObligationId(retest.getId())
                                    .retestObligationCode(retest.getObligationCode())
                                    .retestEngineerStatus(retest.getEngineerStatus() != null ? retest.getEngineerStatus().name() : null));
                }
            });
        }

        return builder.build();
    }
}