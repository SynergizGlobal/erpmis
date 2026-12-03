package com.er.erbackend.repo;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.er.erbackend.entity.BoqContractDocument;

@Repository
public interface BoqContractDocumentRepository extends JpaRepository<BoqContractDocument, Long> {

	boolean existsByContractIdAndFileId(String contractId, String fileId);

	List<BoqContractDocument> findByProjectIdAndContractIdAndIsActiveTrue(String projectId, String contractId);
	
    // Get all active BOQ documents
    List<BoqContractDocument> findByIsActiveTrueOrderByCreatedOnDesc();

}
