package com.er.erbackend.repo;

import org.springframework.data.jpa.repository.JpaRepository;

import com.er.erbackend.entity.MailLinkedDocument;

public interface MailLinkedDocumentRepository
extends JpaRepository<MailLinkedDocument, Long> {

	void deleteByMailId(Long mailId);
}
