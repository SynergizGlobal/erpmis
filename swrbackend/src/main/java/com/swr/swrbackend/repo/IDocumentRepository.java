package com.swr.swrbackend.repo;

import java.util.List;

import com.swr.swrbackend.DTO.WebDocuments;

public interface IDocumentRepository {

	List<WebDocuments> getDocumentTypes();

}
