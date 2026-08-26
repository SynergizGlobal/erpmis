package com.swr.swrbackend.repo;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.swr.swrbackend.entity.MailAttachment;

public interface MailAttachmentRepository
        extends JpaRepository<MailAttachment, Long> {

    List<MailAttachment> findByMailId(Long mailId);

	List<MailAttachment> findByMailIdOrderByIdAsc(Long id);


}