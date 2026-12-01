package com.er.erbackend.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.er.erbackend.entity.DocumentRepository;
import com.er.erbackend.entity.Mail;
import com.er.erbackend.entity.MailRepositoryDocument;
import com.er.erbackend.repo.DocumentRepositoryRepository;
import com.er.erbackend.repo.MailRepositoryDocumentRepository;

@Service
public class MailRepositoryDocumentService {

    @Autowired
    private DocumentRepositoryRepository documentRepository;

    @Autowired
    private MailRepositoryDocumentRepository mappingRepository;

    public void linkDocumentsToMail(
            Mail mail,
            List<Long> documentIds
    ) {

        if (documentIds == null || documentIds.isEmpty()) {
            return;
        }

        for (Long documentId : documentIds) {

            if (documentId == null) {
                continue;
            }

            /*
             * Prevent duplicate mapping
             */
            boolean alreadyExists =
                    mappingRepository.existsByMailIdAndDocumentId(
                            mail.getId(),
                            documentId
                    );

            if (alreadyExists) {
                continue;
            }

            DocumentRepository document =
                    documentRepository.findById(documentId)
                            .orElseThrow(() ->
                                    new RuntimeException(
                                        "Document not found: "
                                        + documentId
                                    )
                            );

            MailRepositoryDocument mapping =
                    new MailRepositoryDocument();

            mapping.setMail(mail);
            mapping.setDocument(document);
            mapping.setCreatedAt(LocalDateTime.now());

            mappingRepository.save(mapping);
        }
    }
}