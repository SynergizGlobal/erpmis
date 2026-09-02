package com.swr.swrbackend.controller;

import com.swr.swrbackend.entity.DocumentRepository;
import com.swr.swrbackend.repo.DocumentRepositoryRepository;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/documents")
public class DocumentRepositoryController {

	@Autowired
	private DocumentRepositoryRepository repository;

	@GetMapping("/repository")
	public ResponseEntity<List<DocumentRepository>> getRepositoryDocuments() {

		return ResponseEntity.ok(repository.findAll());
	}
}