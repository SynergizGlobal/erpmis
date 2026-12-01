package com.er.erbackend.repo;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.er.erbackend.entity.MailAttachment;

public interface MailAttachmentRepository
        extends JpaRepository<MailAttachment, Long> {

    List<MailAttachment> findByMailId(Long mailId);

	List<MailAttachment> findByMailIdOrderByIdAsc(Long id);


}