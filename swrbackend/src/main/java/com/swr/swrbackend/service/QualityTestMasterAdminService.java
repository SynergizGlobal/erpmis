package com.swr.swrbackend.service;

import com.swr.swrbackend.DTO.QualityTestMasterRequest;
import com.swr.swrbackend.entity.QualityTestMaster;

import java.util.List;

public interface QualityTestMasterAdminService {

    List<QualityTestMaster> list();

    QualityTestMaster getById(Long id);

    QualityTestMaster create(QualityTestMasterRequest request);

    QualityTestMaster update(Long id, QualityTestMasterRequest request);

    void setActive(Long id, boolean active);

    void delete(Long id);
}