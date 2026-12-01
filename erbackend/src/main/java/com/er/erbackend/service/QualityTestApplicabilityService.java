package com.er.erbackend.service;

import com.er.erbackend.DTO.QualityTestApplicabilityRequest;
import com.er.erbackend.entity.QualityTestApplicability;

import java.util.List;

public interface QualityTestApplicabilityService {

    List<QualityTestApplicability> list();

    List<QualityTestApplicability> listByContract(String contractId);

    QualityTestApplicability getById(Long id);

    QualityTestApplicability create(QualityTestApplicabilityRequest request);

    QualityTestApplicability update(Long id, QualityTestApplicabilityRequest request);

    void setActive(Long id, boolean active);

    void delete(Long id);
}
