package com.er.erbackend.service;

import com.er.erbackend.DTO.QualityTestMasterRequest;
import com.er.erbackend.entity.QualityTestMaster;

import java.util.List;

public interface QualityTestMasterAdminService {

    List<QualityTestMaster> list();

    QualityTestMaster getById(Long id);

    QualityTestMaster create(QualityTestMasterRequest request);

    QualityTestMaster update(Long id, QualityTestMasterRequest request);

    void setActive(Long id, boolean active);

    void delete(Long id);
}