package com.er.erbackend.rfi.service;

import java.util.List;

import com.er.erbackend.rfi.dto.ChecklistDTO;

public interface RFIChecklistDescriptionService{
	
	public List<String> getUniqueOpenEnclosers();

	public List<String> getChecklistDescription(String enclosureName);
	 public List<ChecklistDTO> getChecklists(String enclosername);
}
