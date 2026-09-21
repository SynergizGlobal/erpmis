package com.swr.swrbackend.repo;

import com.swr.swrbackend.entity.QualityTestMaster;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface QualityTestMasterValueRepository extends JpaRepository<QualityTestMaster, Long> {

    /** All active test configurations that apply to a given material (by material_code) or material group */
    List<QualityTestMaster> findByMaterialCodeAndActiveTrue(String materialCode);

    List<QualityTestMaster> findByMaterialGroupAndActiveTrue(String materialGroup);
}