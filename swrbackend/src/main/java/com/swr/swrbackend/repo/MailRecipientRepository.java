package com.swr.swrbackend.repo;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.swr.swrbackend.DTO.RecipientType;
import com.swr.swrbackend.entity.DocumentRepository;
import com.swr.swrbackend.entity.Mail;
import com.swr.swrbackend.entity.MailRecipient;

@Repository
public interface MailRecipientRepository extends JpaRepository<MailRecipient, Long> {

	List<MailRecipient> findByUserIdOrderByMailIdDesc(String userId);

	List<MailRecipient> findByUserIdAndReadFalse(String userId);

	List<MailRecipient> findByMailId(Long mailId);

	List<MailRecipient> findByEmailIdOrderByMailIdDesc(String userId);

	void deleteByMailId(Long mailId);

	Optional<MailRecipient> findByMailIdAndUserId(Long mailId, String userId);

	boolean existsByMailIdAndUserId(Long mailId, String userId);

	List<MailRecipient> findByUserIdAndStarredTrue(String userId);

	  @Query("""
		        SELECT r
		        FROM MailRecipient r
		        WHERE r.userId = :userId
		        AND r.starred = true
		    """)
		    List<MailRecipient> findStarredMails(
		            @Param("userId") String userId
		    );

	  @Query("""
		        SELECT r
		        FROM MailRecipient r
		        WHERE r.userId = :userId
		        AND r.starred = true
		    """)
		    List<MailRecipient> findStarredRecipients(
		            @Param("userId") String userId
		    );

	List<MailRecipient> findAllByMailId(Long id);

	@Query("""
	        SELECT r
	        FROM MailRecipient r
	        WHERE r.userId = :userId
	          AND r.deleted = true
	    """)
	    List<MailRecipient> findDeletedRecipients(
	            @Param("userId") String userId
	    );

	boolean existsByMailIdAndEmailIdIgnoreCaseAndRecipientType(Long mailId, String emailId, RecipientType type);
}