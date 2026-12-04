package com.er.erbackend.repo;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.er.erbackend.entity.BoqItem;

@Repository
public interface BoqItemRepository extends JpaRepository<BoqItem, Long> {

	List<BoqItem> findByProjectIdAndContractIdAndIsActiveTrue(Long projectId, Long contractId);

	List<BoqItem> findByContractDocumentIdAndIsActiveTrue(Long contractDocumentId);

}
