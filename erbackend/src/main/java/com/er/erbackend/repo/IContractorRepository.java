package com.er.erbackend.repo;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.er.erbackend.entity.Contractor;
import com.er.erbackend.entity.DocumentRepository;

public interface IContractorRepository {
	
    List<Contractor> getAll();
    
    Contractor getById(String id);
    
    List<String> getContractorSpecializations() throws Exception;
    
    Contractor create(Contractor c) throws Exception;
    
    Contractor update(String id, Contractor c) throws Exception;
    
    List<Contractor> getContractorsList(Contractor obj) throws Exception;
    
    Optional<String> findContractorShortCodeByUserId(String userId);

    Optional<Contractor> findByEmail(String email);
	Optional<Contractor> findByContractorId(String contractorId);

	boolean canEditEpcBillBank(String userId);
    
    
}
	

