package com.er.erbackend.repo;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.er.erbackend.entity.BoqDocumentType;



@Repository
public interface BoqDocumentTypeRepository extends JpaRepository<BoqDocumentType, Long> {
	List<BoqDocumentType> findByIsActiveTrue();
}
