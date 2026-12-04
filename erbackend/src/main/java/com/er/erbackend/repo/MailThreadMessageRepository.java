package com.er.erbackend.repo;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.er.erbackend.entity.MailThreadMessage;

public interface MailThreadMessageRepository
        extends JpaRepository<MailThreadMessage, Long> {

    List<MailThreadMessage> findByMailIdOrderBySentAtAsc(Long mailId);

    List<MailThreadMessage> findByThreadIdOrderBySentAtAsc(Long threadId);
}
