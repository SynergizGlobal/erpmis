package com.er.erbackend.service;

import java.util.List;

import com.er.erbackend.DTO.BoqDocumentTypeDTO;


public interface BoqDocumentTypeService {

	List<BoqDocumentTypeDTO> getActiveDocumentTypes() throws Exception;

}
