package com.er.erbackend.dms.service;

import java.util.List;

import com.er.erbackend.dms.dto.ReferenceLetterDTO;



public interface CorrespondenceReferenceService {
	 
	 List<ReferenceLetterDTO> getReferenceLettersByCorrespondenceId(Long correspondenceId);
	 
	 
 }