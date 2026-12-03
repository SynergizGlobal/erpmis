package com.er.erbackend.service;

import java.util.ArrayList;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.er.erbackend.DTO.BoqDocumentTypeDTO;
import com.er.erbackend.entity.BoqDocumentType;
import com.er.erbackend.repo.BoqDocumentTypeRepository;

@Service
public class BoqDocumentTypeServiceImpl implements BoqDocumentTypeService {

	@Autowired
	BoqDocumentTypeRepository boqDocumentTypeRepository;

	@Override
	public List<BoqDocumentTypeDTO> getActiveDocumentTypes() throws Exception {

		List<BoqDocumentType> documentTypes = boqDocumentTypeRepository.findByIsActiveTrue();

		List<BoqDocumentTypeDTO> responseList = new ArrayList<>();

		for (BoqDocumentType documentType : documentTypes) {

			BoqDocumentTypeDTO dto = new BoqDocumentTypeDTO();

			dto.setId(documentType.getId());
			dto.setTypeCode(documentType.getTypeCode());
			dto.setTypeName(documentType.getTypeName());
			dto.setDescription(documentType.getDescription());

			responseList.add(dto);
		}

		return responseList;
	}
}
