package com.swr.swrbackend.service;

import com.swr.swrbackend.DTO.QualityTestApplicabilityRequest;
import com.swr.swrbackend.entity.QualityTestApplicability;
import com.swr.swrbackend.repo.QualityTestApplicabilityRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class QualityTestApplicabilityServiceImpl implements QualityTestApplicabilityService {

    private final QualityTestApplicabilityRepository repo;

    @Override
    public List<QualityTestApplicability> list() {
        return repo.findAll();
    }

    @Override
    public List<QualityTestApplicability> listByContract(String contractId) {
        return repo.findByContractId(contractId);
    }

    @Override
    public QualityTestApplicability getById(Long id) {
        return repo.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Quality Test Applicability not found: " + id));
    }

    @Override
    @Transactional
    public QualityTestApplicability create(QualityTestApplicabilityRequest request) {
        QualityTestApplicability row = QualityTestApplicability.builder()
                .projectId(request.getProjectId())
                .sectionId(request.getSectionId())
                .contractId(request.getContractId())
                .qualityTestMasterId(request.getQualityTestMasterId())
                .applicableScope(request.getApplicableScope())
                .scopeQuantity(request.getScopeQuantity())
                .scopeUnit(request.getScopeUnit())
                .frequencyOverrideValue(request.getFrequencyOverrideValue())
                .frequencyOverrideUnit(request.getFrequencyOverrideUnit())
                .active(request.getActive() != null ? request.getActive() : true)
                .build();
        return repo.save(row);
    }

    @Override
    @Transactional
    public QualityTestApplicability update(Long id, QualityTestApplicabilityRequest request) {
        QualityTestApplicability row = getById(id);
        row.setProjectId(request.getProjectId());
        row.setSectionId(request.getSectionId());
        row.setContractId(request.getContractId());
        row.setQualityTestMasterId(request.getQualityTestMasterId());
        row.setApplicableScope(request.getApplicableScope());
        row.setScopeQuantity(request.getScopeQuantity());
        row.setScopeUnit(request.getScopeUnit());
        row.setFrequencyOverrideValue(request.getFrequencyOverrideValue());
        row.setFrequencyOverrideUnit(request.getFrequencyOverrideUnit());
        if (request.getActive() != null) row.setActive(request.getActive());
        return repo.save(row);
    }

    @Override
    @Transactional
    public void setActive(Long id, boolean active) {
        QualityTestApplicability row = getById(id);
        row.setActive(active);
        repo.save(row);
    }

    @Override
    @Transactional
    public void delete(Long id) {
        repo.deleteById(id);
    }
}
