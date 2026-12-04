package com.er.erbackend.repo;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.er.erbackend.entity.MailThreadRecipient;

public interface MailThreadRecipientRepository
        extends JpaRepository<MailThreadRecipient, Long> {

    List<MailThreadRecipient> findByThreadMessageId(Long threadMessageId);
}
