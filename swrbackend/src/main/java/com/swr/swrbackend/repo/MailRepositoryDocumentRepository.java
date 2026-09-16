package com.swr.swrbackend.repo;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.swr.swrbackend.entity.MailRepositoryDocument;

@Repository
public interface MailRepositoryDocumentRepository
        extends JpaRepository<MailRepositoryDocument, Long> {

    List<MailRepositoryDocument> findByMailId(Long mailId);

    boolean existsByMailIdAndDocumentId(
            Long mailId,
            Long documentId
    );

	void deleteByMailId(Long mailId);

    boolean existsByMail_IdAndDocument_Id(
            Long mailId,
            Long documentId
    );


}