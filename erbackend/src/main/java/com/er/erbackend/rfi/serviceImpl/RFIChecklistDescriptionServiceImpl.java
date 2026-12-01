package com.er.erbackend.rfi.serviceImpl;

import java.util.List;

import org.springframework.stereotype.Service;

import com.er.erbackend.rfi.dto.ChecklistDTO;
import com.er.erbackend.rfi.repository.RFIChecklistDescriptionRepository;
import com.er.erbackend.rfi.service.RFIChecklistDescriptionService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class RFIChecklistDescriptionServiceImpl implements RFIChecklistDescriptionService {

	
	    private final RFIChecklistDescriptionRepository repository;
	
	
	@Override
	public List<ChecklistDTO> getChecklists(String enclosername) {
		
		// return repository.findAllWithConditionalChecklistDescription(enclosername);
		return null;
	}

	@Override
	public List<String> getUniqueOpenEnclosers() {
		
		return repository.findUniqueOpenEncloserNames();
	}

	@Override
	public List<String> getChecklistDescription(String enclosureName) {
		return repository.getChecklistDescription(enclosureName);
	}

}
