package com.er.erbackend.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.er.erbackend.DTO.Dashboard;
import com.er.erbackend.DTO.WebDocuments;
import com.er.erbackend.entity.User;
import com.er.erbackend.service.IDashboardService;
import com.er.erbackend.service.IDocumentService;

import jakarta.servlet.http.HttpSession;

@RestController
@RequestMapping("/documents")
public class DocumentsController {
	
	@Autowired
	private IDocumentService documentService;
	
	/*@GetMapping("/api/getDocumentTypes")
	List<WebDocuments> getDocumentTypes(HttpSession session) {
		return documentService.getDocumentTypes();
	}*/
}
