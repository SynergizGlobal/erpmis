package com.swr.swrbackend.reference.IMPLservice;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.swr.swrbackend.reference.IMPLdao.DocumentMasterRepository;
import com.swr.swrbackend.reference.Iservice.DocumentMasterService;
import com.swr.swrbackend.reference.model.DocumentMaster;

@Service
public class DocumentMasterServiceImpl implements DocumentMasterService {

    @Autowired
    private DocumentMasterRepository documentMasterRepository;

    @Override
    public List<DocumentMaster> getAllDocuments() {
        return documentMasterRepository.findAll();
    }

    @Override
    public DocumentMaster getDocument(Long documentId) {
        if (documentId == null) {
            throw new IllegalArgumentException("Document ID must not be null");
        }
        return documentMasterRepository.findById(documentId);
    }

    @Override
    public DocumentMaster addDocument(DocumentMaster document) {
        if (document.getDocumentName() == null || document.getDocumentName().trim().isEmpty()) {
            throw new IllegalArgumentException("Document name is required");
        }
        return documentMasterRepository.save(document);
    }

    @Override
    public DocumentMaster updateDocument(DocumentMaster document) {
        if (document.getDocumentName() == null || document.getDocumentName().trim().isEmpty()) {
            throw new IllegalArgumentException("Document name is required");
        }
        return documentMasterRepository.update(document);
    }

    @Override
    public boolean deleteDocument(Long documentId) {
        if (documentId == null) {
            throw new IllegalArgumentException("Document ID must not be null");
        }
        return documentMasterRepository.deleteById(documentId);
    }
}