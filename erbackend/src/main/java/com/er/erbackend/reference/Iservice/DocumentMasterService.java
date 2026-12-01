package com.er.erbackend.reference.Iservice;

import java.util.List;

import com.er.erbackend.reference.model.DocumentMaster;

public interface DocumentMasterService {
    List<DocumentMaster> getAllDocuments();
    DocumentMaster getDocument(Long documentId);
    DocumentMaster addDocument(DocumentMaster document);
    DocumentMaster updateDocument(DocumentMaster document);
    boolean deleteDocument(Long documentId);
}