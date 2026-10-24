package com.swr.swrbackend.service;

import java.io.IOException;
import java.util.List;

import org.springframework.core.io.Resource;
import org.springframework.web.multipart.MultipartFile;

import com.swr.swrbackend.DTO.CreateMailRequest;
import com.swr.swrbackend.DTO.DirectSendMailRequest;
import com.swr.swrbackend.DTO.InboxMailDTO;
import com.swr.swrbackend.DTO.MailActionRequest;
import com.swr.swrbackend.DTO.MailActionResponse;
import com.swr.swrbackend.DTO.MailDetailsDTO;
import com.swr.swrbackend.DTO.SendMailRequest;
import com.swr.swrbackend.DTO.SentMailDTO;
import com.swr.swrbackend.DTO.StarredMailDTO;
import com.swr.swrbackend.DTO.TrashMailDTO;
import com.swr.swrbackend.entity.Mail;
import com.swr.swrbackend.entity.MailRecipient;

public interface MailService {

	List<Mail> getDrafts(String userId);

	void sendMail(Long mailId, SendMailRequest request, List<MultipartFile> files, String loggedInUserId);

	List<SentMailDTO> getSentMails(String userId);

	List<InboxMailDTO> getInbox(String userId);

	MailActionResponse reply(Long mailId, MailActionRequest request, String loggedInUserId) throws Exception;

	MailActionResponse replyAll(Long mailId, MailActionRequest request, String loggedInUserId) throws Exception;

	MailActionResponse forward(Long mailId, MailActionRequest request, String loggedInUserId) throws Exception;

	MailActionResponse performMailAction(Long mailId, MailActionRequest request, String loggedInUserId) throws Exception;

//	List<?> getInbox(String loggedInUserId);

	void markAsRead(Long mailId, String userId);

//	void sendDirectMail(DirectSendMailRequest request, String loggedInUserId);

	void sendDirectMail(DirectSendMailRequest request, List<MultipartFile> files, String loggedInUserId);

//	String generateReferenceId();

	Mail saveDraft(CreateMailRequest request, List<MultipartFile> files, String userId) throws IOException;

	Mail updateDraft(Long mailId, CreateMailRequest request, List<MultipartFile> files, String userId)
			throws IOException;

//	MailDetailsDTO getMailById(Long mailId);

	Mail getMailById(Long mailId);

	MailDetailsDTO getMailDetailsById(Long mailId);

	boolean toggleStar(Long mailId, String userId);

	List<StarredMailDTO> getStarredMails(String userId);

	void moveToTrash(Long mailId, String userId);

	List<TrashMailDTO> getTrashMails(String userId);

	void restoreFromTrash(Long mailId, String userId);

	void permanentlyDeleteMail(Long mailId, String userId);

	Mail sendDraft(Long mailId, CreateMailRequest request, List<MultipartFile> files, String userId) throws Exception;

	List<InboxMailDTO> getMailsByLabel(String labelName, String userId);

	Resource getAttachment(Long attachmentId);

	List<Mail> getThreadMessages(Long mailId);

//	String generateReferenceId(String contractShortName, String senderUserId);

	/**
	 * Format: ContractId/FromContractorCode/ToContractorCode/00001
	 *
	 * Sequence starts at 00001 for each main contract.
	 */
//	String generateReferenceId(String contractShortName, String senderUserId, String fromContractId,
//			String toContractId);

	String generateReferenceId(String contractShortName, String senderUserId);

	/**
	 * Format: ContractId/FromContractorCode/ToContractorCode/00001
	 *
	 * Sequence starts at 00001 for each main contract.
	 */
//	String generateReferenceId(String contractShortName, String senderUserId, String fromContractId,
//			String toContractId, String departmentId);

//	String generateReferenceId(String loggedInUserId, List<String> toEmails);

	

}