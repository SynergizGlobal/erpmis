package com.swr.swrbackend.dms.service;

import java.util.List;

import com.swr.swrbackend.dms.dto.ReferenceLetterDTO;



public interface CorrespondenceReferenceService {
	 
	 List<ReferenceLetterDTO> getReferenceLettersByCorrespondenceId(Long correspondenceId);
	 
	 
 }