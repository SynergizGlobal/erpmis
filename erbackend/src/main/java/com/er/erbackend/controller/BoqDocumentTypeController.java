package com.er.erbackend.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.er.erbackend.DTO.BoqDocumentTypeDTO;
import com.er.erbackend.service.BoqDocumentTypeService;

@RestController
@RequestMapping("/api/boq/document-types")
public class BoqDocumentTypeController {

	@Autowired
	BoqDocumentTypeService boqDocumentTypeService;

	@GetMapping
	public List<BoqDocumentTypeDTO> getActiveDocumentTypes() throws Exception {

		return boqDocumentTypeService.getActiveDocumentTypes();
	}
}
