package com.swr.swrbackend.repo;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.swr.swrbackend.DTO.MailStatus;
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
	

}
