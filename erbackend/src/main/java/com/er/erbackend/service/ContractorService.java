package com.er.erbackend.service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.er.erbackend.DTO.User;
import com.er.erbackend.entity.Contractor;

import com.er.erbackend.repo.IContractorRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ContractorService {

    private final IContractorRepository repo;

    public List<Contractor> getAll() {
        return repo.getAll();            
    }

    public Contractor getById(String id) {
        return repo.getById(id);       
    }

    public Contractor create(Contractor c) throws Exception {
        return repo.create(c);           
    }

    public Contractor update(String id, Contractor c) throws Exception {
        return repo.update(id, c);        
    }

    public List<Contractor> getContractorsList(Contractor obj) throws Exception {
        return repo.getContractorsList(obj);
    }
    
	public List<String> getContractorSpecializations() throws Exception {
	    return repo.getContractorSpecializations();
	}
}
