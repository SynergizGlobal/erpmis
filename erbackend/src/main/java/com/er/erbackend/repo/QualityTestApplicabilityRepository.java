package com.er.erbackend.repo;

import com.er.erbackend.entity.QualityTestApplicability;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface QualityTestApplicabilityRepository extends JpaRepository<QualityTestApplicability, Long> {

    Optional<QualityTestApplicability> findByContractIdAndQualityTestMasterIdAndActiveTrue(
            String contractId, Long qualityTestMasterId);

    List<QualityTestApplicability> findByContractId(String contractId);
}
