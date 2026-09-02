package com.swr.swrbackend.repo;

import org.springframework.data.jpa.repository.JpaRepository;

import com.swr.swrbackend.entity.MailLinkedDocument;

public interface MailLinkedDocumentRepository
extends JpaRepository<MailLinkedDocument, Long> {

	void deleteByMailId(Long mailId);
}
