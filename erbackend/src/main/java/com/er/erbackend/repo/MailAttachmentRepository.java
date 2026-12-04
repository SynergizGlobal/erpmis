package com.er.erbackend.repo;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.er.erbackend.entity.MailAttachment;

public interface MailAttachmentRepository
        extends JpaRepository<MailAttachment, Long> {

    List<MailAttachment> findByMailId(Long mailId);

	List<MailAttachment> findByMailIdOrderByIdAsc(Long id);

    @Query("""
        SELECT a
        FROM MailAttachment a
        JOIN Mail m ON m.id = a.mailId
        WHERE m.senderId = :userId
        AND a.attachmentType = 'LOCAL'
        AND COALESCE(m.draft, false) = false
        AND COALESCE(m.deleted, false) = false
        ORDER BY a.id DESC
        """)
    List<MailAttachment> findOutgoingAttachments(
            @Param("userId") String userId);


    @Query("""
        SELECT DISTINCT a
        FROM MailAttachment a
        JOIN Mail m ON m.id = a.mailId
        JOIN MailRecipient r ON r.mailId = m.id
        WHERE r.userId = :userId
        AND a.attachmentType = 'LOCAL'
        AND COALESCE(r.deleted, false) = false
        AND COALESCE(m.draft, false) = false
        AND COALESCE(m.deleted, false) = false
        ORDER BY a.id DESC
        """)
    List<MailAttachment> findIncomingAttachments(
            @Param("userId") String userId);

            
        @Query("""
            SELECT a, m.referenceId
            FROM MailAttachment a
            JOIN Mail m ON m.id = a.mailId
            WHERE m.senderId = :userId
            AND a.attachmentType = 'LOCAL'
            AND COALESCE(m.draft, false) = false
            AND COALESCE(m.deleted, false) = false
            ORDER BY a.id DESC
            """)
        List<Object[]> findOutgoingAttachmentsWithReference(
                @Param("userId") String userId);


        @Query("""
            SELECT DISTINCT a, m.referenceId
            FROM MailAttachment a
            JOIN Mail m ON m.id = a.mailId
            JOIN MailRecipient r ON r.mailId = m.id
            WHERE r.userId = :userId
            AND a.attachmentType = 'LOCAL'
            AND COALESCE(r.deleted, false) = false
            AND COALESCE(m.draft, false) = false
            AND COALESCE(m.deleted, false) = false
            ORDER BY a.id DESC
            """)
        List<Object[]> findIncomingAttachmentsWithReference(
                @Param("userId") String userId);

		List<MailAttachment> findByThreadMessageId(Long id);

		List<MailAttachment> findByThreadMessageIdOrderByIdAsc(Long id);



}