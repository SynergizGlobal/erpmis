package com.swr.swrbackend.reference.Iservice;

import java.util.List;

import com.swr.swrbackend.reference.model.DocumentMaster;

public interface DocumentMasterService {
    List<DocumentMaster> getAllDocuments();
    DocumentMaster getDocument(Long documentId);
    DocumentMaster addDocument(DocumentMaster document);
    DocumentMaster updateDocument(DocumentMaster document);
    boolean deleteDocument(Long documentId);
}