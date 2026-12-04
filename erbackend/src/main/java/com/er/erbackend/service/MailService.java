package com.er.erbackend.service;

import java.io.IOException;
import java.util.List;

import org.springframework.core.io.Resource;
import org.springframework.web.multipart.MultipartFile;

import com.er.erbackend.DTO.CreateMailRequest;
import com.er.erbackend.DTO.DirectSendMailRequest;
import com.er.erbackend.DTO.InboxMailDTO;
import com.er.erbackend.DTO.MailActionRequest;
import com.er.erbackend.DTO.MailActionResponse;
import com.er.erbackend.DTO.MailDetailsDTO;
import com.er.erbackend.DTO.MailThreadMessageDTO;
import com.er.erbackend.DTO.SendMailRequest;
import com.er.erbackend.DTO.SentMailDTO;
import com.er.erbackend.DTO.StarredMailDTO;
import com.er.erbackend.DTO.TrashMailDTO;
import com.er.erbackend.entity.Mail;
import com.er.erbackend.entity.MailRecipient;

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

	void markAsUnread(Long mailId, String userId);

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

	Resource getAttachment(Long attachmentId, String userId);

	List<MailThreadMessageDTO> getThreadMessages(Long mailId);

//	String generateReferenceId(String contractShortName, String senderUserId);

	/**
	 * Format: ContractId/FromContractorCode/ToContractorCode/00001
	 *
	 * Sequence starts at 00001 for each main contract.
	 */
//	String generateReferenceId(String contractShortName, String senderUserId, String fromContractId,
//			String toContractId);

//	String generateReferenceId(String contractShortName, String senderUserId);

	String generateReferenceId(String contractShortName, String contractId, String senderUserId, String recipientUserId);

	MailActionResponse reply(
			Long mailId,
			MailActionRequest request,
			String loggedInUserId,
			List<MultipartFile> files) throws Exception;

	MailActionResponse replyAll(
			Long mailId,
			MailActionRequest request,
			String loggedInUserId,
			List<MultipartFile> files) throws Exception;

	Object getUserAndOrganizationDisplayName(String userId);

	/**
	 * Format: ContractId/FromContractorCode/ToContractorCode/00001
	 *
	 * Sequence starts at 00001 for each main contract.
	 */
//	String generateReferenceId(String contractShortName, String senderUserId, String fromContractId,
//			String toContractId, String departmentId);

//	String generateReferenceId(String loggedInUserId, List<String> toEmails);

	

}