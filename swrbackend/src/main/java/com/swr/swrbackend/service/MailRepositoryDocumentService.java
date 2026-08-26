package com.swr.swrbackend.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.swr.swrbackend.entity.DocumentRepository;
import com.swr.swrbackend.entity.Mail;
import com.swr.swrbackend.entity.MailRepositoryDocument;
import com.swr.swrbackend.repo.DocumentRepositoryRepository;
import com.swr.swrbackend.repo.MailRepositoryDocumentRepository;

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