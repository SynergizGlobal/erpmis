package com.swr.swrbackend.service;

import com.swr.swrbackend.DTO.QualityTestMasterRequest;
import com.swr.swrbackend.entity.QualityTestMaster;
import com.swr.swrbackend.enums.FrequencyBasis;
import com.swr.swrbackend.repo.QualityTestMasterValueRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class QualityTestMasterAdminServiceImpl implements QualityTestMasterAdminService {

    private final QualityTestMasterValueRepository qualityTestMasterrepo;

    @Override
    public List<QualityTestMaster> list() {
        return qualityTestMasterrepo.findAll();
    }

    @Override
    public QualityTestMaster getById(Long id) {
        return qualityTestMasterrepo.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Quality Test Master not found: " + id));
    }

    @Override
    @Transactional
    public QualityTestMaster create(QualityTestMasterRequest request) {
        QualityTestMaster master = QualityTestMaster.builder()
                .testCode(request.getTestCode())
                .testName(request.getTestName())
                .testCategory(request.getTestCategory())
                .testMethodStandard(request.getTestMethodStandard())
                .applicableLevel(request.getApplicableLevel())
                .materialCode(request.getMaterialCode())
                .materialGroup(request.getMaterialGroup())
                .frequencyBasis(FrequencyBasis.valueOf(request.getFrequencyBasis().toUpperCase()))
                .frequencyQuantity(request.getFrequencyQuantity())
                .frequencyUnit(request.getFrequencyUnit())
                .periodDays(request.getPeriodDays())
                .acceptanceCriteria(request.getAcceptanceCriteria())
                .autoGenerate(request.getAutoGenerate() != null ? request.getAutoGenerate() : true)
                .mandatoryAttachments(request.getMandatoryAttachments())
                .active(request.getActive() != null ? request.getActive() : true)
                .build();
        return qualityTestMasterrepo.save(master);
    }

    @Override
    @Transactional
    public QualityTestMaster update(Long id, QualityTestMasterRequest request) {
        QualityTestMaster master = getById(id);
        master.setTestCode(request.getTestCode());
        master.setTestName(request.getTestName());
        master.setTestCategory(request.getTestCategory());
        master.setTestMethodStandard(request.getTestMethodStandard());
        master.setApplicableLevel(request.getApplicableLevel());
        master.setMaterialCode(request.getMaterialCode());
        master.setMaterialGroup(request.getMaterialGroup());
        master.setFrequencyBasis(FrequencyBasis.valueOf(request.getFrequencyBasis().toUpperCase()));
        master.setFrequencyQuantity(request.getFrequencyQuantity());
        master.setFrequencyUnit(request.getFrequencyUnit());
        master.setPeriodDays(request.getPeriodDays());
        master.setAcceptanceCriteria(request.getAcceptanceCriteria());
        if (request.getAutoGenerate() != null) master.setAutoGenerate(request.getAutoGenerate());
        master.setMandatoryAttachments(request.getMandatoryAttachments());
        if (request.getActive() != null) master.setActive(request.getActive());
        return qualityTestMasterrepo.save(master);
    }

    @Override
    @Transactional
    public void setActive(Long id, boolean active) {
        QualityTestMaster master = getById(id);
        master.setActive(active);
        qualityTestMasterrepo.save(master);
    }

    @Override
    @Transactional
    public void delete(Long id) {
        try {
            qualityTestMasterrepo.deleteById(id);
        } catch (org.springframework.dao.DataIntegrityViolationException e) {
            // Test obligations already reference this row (quality_test_master_id
            // is a required FK on test_obligation) — can't hard-delete without
            // breaking that history. Deactivating is the safe alternative.
            throw new IllegalArgumentException(
                    "This test has already been used to generate one or more test obligations and can't be deleted. "
                            + "Deactivate it instead to stop it from being used going forward.");
        }
    }
}