package com.swr.swrbackend.rfi.service;

import java.util.List;

import com.swr.swrbackend.rfi.dto.ChecklistDTO;

public interface RFIChecklistDescriptionService{
	
	public List<String> getUniqueOpenEnclosers();

	public List<String> getChecklistDescription(String enclosureName);
	 public List<ChecklistDTO> getChecklists(String enclosername);
}
