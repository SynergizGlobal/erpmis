package com.swr.swrbackend.repo;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.swr.swrbackend.entity.MailRecipient;

@Repository
public interface MailRecipientRepository extends JpaRepository<MailRecipient, Long> {

	List<MailRecipient> findByUserIdOrderByMailIdDesc(String userId);

	List<MailRecipient> findByUserIdAndReadFalse(String userId);

	List<MailRecipient> findByMailId(Long mailId);

	List<MailRecipient> findByEmailIdOrderByMailIdDesc(String userId);

	void deleteByMailId(Long mailId);


}
