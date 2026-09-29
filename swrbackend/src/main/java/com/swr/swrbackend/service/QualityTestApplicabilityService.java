package com.swr.swrbackend.service;

import com.swr.swrbackend.DTO.QualityTestApplicabilityRequest;
import com.swr.swrbackend.entity.QualityTestApplicability;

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
