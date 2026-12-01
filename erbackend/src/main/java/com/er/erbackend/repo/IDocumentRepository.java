package com.er.erbackend.repo;

import java.util.List;

import com.er.erbackend.DTO.WebDocuments;

public interface IDocumentRepository {

	List<WebDocuments> getDocumentTypes();

}
