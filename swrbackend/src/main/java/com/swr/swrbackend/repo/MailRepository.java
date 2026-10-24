package com.swr.swrbackend.repo;

import java.util.List;
import java.util.Optional;
import java.util.Set;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.swr.swrbackend.DTO.MailStatus;
import com.swr.swrbackend.entity.DocumentRepository;
import com.swr.swrbackend.entity.Mail;

@Repository
public interface MailRepository  extends JpaRepository<Mail, Long> {
	
	 List<Mail> findBySenderIdAndStatusOrderByCreatedAtDesc(
	            String senderId,
	            MailStatus status
	    );

	    List<Mail> findBySenderIdOrderByCreatedAtDesc(
	            String senderId
	    );

		Optional<Mail> findByIdAndDeletedFalse(Long mailId);

		@Query("""
			    SELECT m
			    FROM Mail m
			    WHERE m.senderId = :userId
			      AND m.starred = true
			      AND m.draft = false
			      AND m.deleted = false
			    ORDER BY m.sentAt DESC
			""")
			List<Mail> findStarredSentMails(@Param("userId") String userId);

		 @Query("""
			        SELECT m
			        FROM Mail m
			        WHERE m.senderId = :userId
			          AND m.deleted = true
			        ORDER BY m.sentAt DESC
			    """)
			    List<Mail> findDeletedSentMails(
			            @Param("userId") String userId
			    );

			    /*
			     * Find deleted mail belonging to sender.
			     */
			    @Query("""
			        SELECT m
			        FROM Mail m
			        WHERE m.id = :mailId
			          AND m.senderId = :userId
			          AND m.deleted = true
			    """)
			    java.util.Optional<Mail> findDeletedSentMail(
			            @Param("mailId") Long mailId,
			            @Param("userId") String userId
			    );

				Optional<Mail> findByIdAndDeletedTrue(Long mailId);

				@Query("""
					    SELECT m
					    FROM Mail m
					    WHERE m.threadId IN :threadIds
					       OR m.id IN :threadIds
					    ORDER BY m.createdAt ASC
					""")
					List<Mail> findAllMessagesByThreadIds(
					        @Param("threadIds") Set<Long> threadIds
					);

				List<Mail> findByThreadIdOrderByCreatedAtAsc(Long threadId);

				List<String> findByReferenceIdStartingWith(String prefix);

				long countByContractShortName(String contractShortName);	
				

}
