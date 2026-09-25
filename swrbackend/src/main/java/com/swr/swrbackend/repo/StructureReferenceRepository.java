package com.swr.swrbackend.repo;

import com.swr.swrbackend.entity.StructureReference;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface StructureReferenceRepository extends JpaRepository<StructureReference, Long> {
    List<StructureReference> findByContractIdOrderByCreatedAtDesc(String contractId);
}
