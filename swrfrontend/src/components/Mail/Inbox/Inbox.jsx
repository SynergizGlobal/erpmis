import React, { useEffect, useMemo, useState } from "react";

import {
	Star,
	Paperclip,
	MoreVertical,
	Filter,
	RefreshCw,
	ChevronLeft,
	ChevronRight,
	MailOpen,
	Trash2,
} from "lucide-react";

import { X } from "lucide-react";

import styles from "./Inbox.module.css";
import { API_BASE_URL } from "../../../config.js";

export default function Inbox() {
	const [mails, setMails] = useState([]);
	const [search, setSearch] = useState("");
	const [selectedMail, setSelectedMail] = useState(null);
	const [showPreview, setShowPreview] = useState(false);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [actionMode, setActionMode] = useState(null);

	const [actionTo, setActionTo] = useState("");
	const [actionCc, setActionCc] = useState("");
	const [actionBcc, setActionBcc] = useState("");

	const [actionSubject, setActionSubject] = useState("");
	const [actionBody, setActionBody] = useState("");

	const [quotedBody, setQuotedBody] = useState("");
	const [quotedSender, setQuotedSender] = useState("");
	const [quotedDate, setQuotedDate] = useState("");

	const [actionSending, setActionSending] = useState(false);

	// =========================================================
	// GET LOGGED-IN USER
	// =========================================================

	const getLoggedInUser = () => {
		return (
			sessionStorage.getItem("userId") ||
			localStorage.getItem("userId") ||
			sessionStorage.getItem("emailId") ||
			localStorage.getItem("emailId")
		);
	};

	const getSenderEmail = (mail) => {
		if (!mail) {
			return "";
		}

		return (
			mail.emailId ||
			mail.senderEmail ||
			mail.fromEmail ||
			mail.sender?.email ||
			mail.sender?.emailId ||
			mail.from ||
			""
		);
	};
	const prepareQuotedMail = (mail) => {
		if (!mail) {
			setQuotedBody("");
			setQuotedSender("");
			setQuotedDate("");
			return;
		}

		const senderEmail = getSenderEmail(mail);

		setQuotedSender(senderEmail || mail.from || "Unknown sender");

		const dateValue = mail.sentAt || mail.createdAt;

		if (dateValue) {
			const date = new Date(dateValue);

			setQuotedDate(
				isNaN(date.getTime())
					? String(dateValue)
					: date.toLocaleString("en-IN")
			);
		} else {
			setQuotedDate("");
		}

		setQuotedBody(mail.body || "");
	};
	// =========================================================
	// TOGGLE STAR
	// =========================================================


	const handleToggleImportant = async (mail, event) => {

		event.stopPropagation();

		if (!mail?.id) {
			console.error(
				"Mail ID missing:",
				mail
			);
			return;
		}

		try {

			const response = await fetch(
				`${API_BASE_URL}/api/mail/${mail.id}/star`,
				{
					method: "PUT",
					credentials: "include",
					headers: {
						Accept: "application/json",
					},
				}
			);

			const responseText =
				await response.text();

			console.log(
				"================================="
			);

			console.log(
				"STAR MAIL ID:",
				mail.id
			);

			console.log(
				"STAR STATUS:",
				response.status
			);

			console.log(
				"STAR RESPONSE:",
				responseText
			);

			console.log(
				"================================="
			);

			if (!response.ok) {

				throw new Error(
					responseText ||
					`Failed to update star (${response.status})`
				);
			}

			let starred;

			try {

				starred =
					JSON.parse(responseText);

			} catch (error) {

				starred =
					String(responseText)
						.trim()
						.toLowerCase() === "true";
			}

			if (
				typeof starred === "object" &&
				starred !== null
			) {

				starred =
					starred.starred ??
					starred.isStarred ??
					false;
			}

			starred = Boolean(starred);

			console.log(
				"FINAL STARRED VALUE:",
				starred
			);

			// =====================================================
			// UPDATE MAIL LIST
			// =====================================================

			setMails(previous =>
				previous.map(item => {

					const itemMail =
						item?.mail ||
						item?.mailEntity ||
						item?.mailData ||
						item;

					const itemMailId =
						getValue(
							itemMail,
							[
								"id",
								"mailId",
								"mailID",
								"mail_id",
							]
						) ||
						getValue(
							item,
							[
								"mailId",
								"mailID",
								"mail_id",
								"mailIdFk",
								"mail_id_fk",
								"id",
							]
						);

					if (
						String(itemMailId) ===
						String(mail.id)
					) {

						return {
							...item,
							starred,

							...(item?.mail
								? {
									mail: {
										...item.mail,
										starred,
									},
								}
								: {}),
						};
					}

					return item;
				})
			);

			// =====================================================
			// UPDATE SELECTED MAIL
			// =====================================================

			setSelectedMail(previous => {

				if (!previous) {
					return previous;
				}

				if (
					String(previous.id) ===
					String(mail.id)
				) {

					return {
						...previous,
						starred,
					};
				}

				return previous;
			});

		} catch (error) {

			console.error(
				"Toggle star error:",
				error
			);

			alert(
				error.message ||
				"Failed to update star status."
			);
		}
	};
	const closeActionComposer = () => {
		setActionMode(null);

		setActionTo("");
		setActionCc("");
		setActionBcc("");
		setActionSubject("");
		setActionBody("");

		setQuotedBody("");
		setQuotedSender("");
		setQuotedDate("");
	};

	const convertEmailsToArray = (value) => {
		if (!value) {
			return [];
		}

		if (Array.isArray(value)) {
			return value.filter(Boolean);
		}

		return String(value)
			.split(/[;,]/)
			.map((email) => email.trim())
			.filter(Boolean);
	};

	const handleActionSend = async () => {
		if (!selectedMail) {
			alert("Please select a mail.");
			return;
		}

		if (!actionTo.trim()) {
			alert("Recipient email is required.");
			return;
		}

		if (!actionBody.trim()) {
			alert("Message is required.");
			return;
		}

		setActionSending(true);

		try {
			const to = convertEmailsToArray(actionTo);
			const cc = convertEmailsToArray(actionCc);
			const bcc = convertEmailsToArray(actionBcc);

			const requestBody = {
				to: to,
				cc: cc,
				bcc: bcc,
				subject: actionSubject.trim(),
				body: actionBody.trim(),
			};

			console.log(
				"ACTION MAIL ID:",
				selectedMail.id
			);

			console.log(
				"REPLY REQUEST:",
				requestBody
			);

			// =====================================================
			// REPLY
			// =====================================================

			let endpoint;

			if (actionMode === "REPLY") {
				endpoint =
					`${API_BASE_URL}/api/mail/${selectedMail.id}/reply`;
			}

			// =====================================================
			// REPLY ALL
			// =====================================================

			else if (actionMode === "REPLY_ALL") {
				endpoint =
					`${API_BASE_URL}/api/mail/${selectedMail.id}/reply-all`;
			}

			// =====================================================
			// FORWARD
			// =====================================================

			else if (actionMode === "FORWARD") {
				endpoint =
					`${API_BASE_URL}/api/mail/${selectedMail.id}/forward`;
			}

			else {
				throw new Error(
					"Invalid mail action."
				);
			}

			console.log(
				"ACTION ENDPOINT:",
				endpoint
			);

			const response = await fetch(
				endpoint,
				{
					method: "POST",

					headers: {
						"Content-Type": "application/json",
					},

					// IMPORTANT:
					// Send JSESSIONID to Spring Boot
					credentials: "include",

					body: JSON.stringify(
						requestBody
					),
				}
			);

			const responseText =
				await response.text();

			console.log(
				"REPLY STATUS:",
				response.status
			);

			console.log(
				"REPLY RESPONSE:",
				responseText
			);

			if (!response.ok) {
				throw new Error(
					responseText ||
					`Request failed with status ${response.status}`
				);
			}

			alert(
				actionMode === "REPLY_ALL"
					? "Reply All sent successfully."
					: actionMode === "FORWARD"
						? "Mail forwarded successfully."
						: "Reply sent successfully."
			);

			closeActionComposer();

			await fetchInbox();

		} catch (error) {

			console.error(
				"Reply error:",
				error
			);

			alert(
				error.message ||
				"Failed to send mail."
			);

		} finally {
			setActionSending(false);
		}
	};

	// =========================================================
	// FETCH INBOX
	// =========================================================

	const fetchInbox = async () => {
		try {
			setLoading(true);
			setError("");

			const response = await fetch(
				`${API_BASE_URL}/api/mail/inbox`,
				{
					method: "GET",
					credentials: "include",
					headers: {
						Accept: "application/json",
					},
				}
			);

			const responseText = await response.text();

			console.log("=================================");
			console.log("INBOX STATUS:", response.status);
			console.log("INBOX RAW RESPONSE:");
			console.log(responseText);
			console.log("=================================");

			if (!response.ok) {
				throw new Error(
					responseText ||
					`Failed to load inbox (${response.status})`
				);
			}

			let data;

			try {
				data = JSON.parse(responseText);
			} catch (jsonError) {
				throw new Error(
					"Backend did not return valid JSON"
				);
			}

			console.log("=================================");
			console.log("INBOX PARSED DATA:");
			console.log(data);

			if (Array.isArray(data) && data.length > 0) {
				console.log("FIRST INBOX RECORD:");
				console.log(data[0]);

				console.log("FIRST INBOX RECORD KEYS:");
				console.log(Object.keys(data[0]));

				if (data[0].mail) {
					console.log("NESTED MAIL:");
					console.log(data[0].mail);

					console.log("NESTED MAIL KEYS:");
					console.log(Object.keys(data[0].mail));
				}
			}

			console.log("=================================");

			if (Array.isArray(data)) {
				setMails(data);
			} else {
				setMails([]);
				throw new Error(
					"Inbox response is not an array"
				);
			}
		} catch (err) {
			console.error("Inbox error:", err);

			setError(
				err.message || "Failed to load inbox"
			);

			setMails([]);
		} finally {
			setLoading(false);
		}
	};

	// =========================================================
	// LOAD INBOX
	// =========================================================

	useEffect(() => {
		fetchInbox();
	}, []);

	// =========================================================
	// GET VALUE FROM OBJECT
	// =========================================================

	const getValue = (object, keys) => {
		if (!object) {
			return null;
		}

		for (const key of keys) {
			const value = object[key];

			if (
				value !== undefined &&
				value !== null &&
				String(value).trim() !== ""
			) {
				return value;
			}
		}

		return null;
	};

	// =========================================================
	// GET BOOLEAN VALUE
	// =========================================================

	const getBooleanValue = (object, keys) => {
		if (!object) {
			return false;
		}
		for (const key of keys) {
			const value = object[key];
			if (value === true || value === "true" || value === 1 || value === "1"
			) {
				return true;
			}
			if (value === false || value === "false" || value === 0 || value === "0"
			) {
				return false;
			}
		}
		return false;
	};

	// =========================================================
	// CONVERT BACKEND DATA
	// =========================================================

	const formattedMails = useMemo(() => {
		return mails.map((recipient, index) => {
			console.log(
				`Processing inbox record ${index}:`,
				recipient
			);

			// -------------------------------------------------------
			// MAIL OBJECT
			// -------------------------------------------------------

			const mail =
				recipient?.mail ||
				recipient?.mailEntity ||
				recipient?.mailData ||
				recipient;

			console.log("MAIL OBJECT:", mail);

			// -------------------------------------------------------
			// MAIL ID
			// -------------------------------------------------------

			const mailId =
				getValue(mail, [
					"id",
					"mailId",
					"mailID",
					"mail_id",
				]) ||
				getValue(recipient, [
					"mailId",
					"mailID",
					"mail_id",
					"mailIdFk",
					"mail_id_fk",
					"id",
				]);

			// -------------------------------------------------------
			// SENDER ID
			// -------------------------------------------------------

			const senderId =
				getValue(mail, [
					"senderId",
					"senderID",
					"sender_id",
				]) ||
				getValue(recipient, [
					"senderId",
					"senderID",
					"sender_id",
				]);

			// -------------------------------------------------------
			// SENDER EMAIL
			// -------------------------------------------------------

			const senderEmail =
				getValue(mail, [
					"senderEmail",
					"sender_email",
					"fromEmail",
					"from_email",
				]) ||
				getValue(recipient, [
					"senderEmail",
					"sender_email",
					"fromEmail",
					"from_email",
				]);

			const sender =
				senderEmail ||
				senderId ||
				"Unknown Sender";

			// -------------------------------------------------------
			// SUBJECT
			// -------------------------------------------------------

			const subject =
				getValue(mail, [
					"subject",
					"mailSubject",
					"title",
					"mail_subject",
				]) ||
				getValue(recipient, [
					"subject",
					"mailSubject",
					"title",
					"mail_subject",
				]) ||
				"(No Subject)";

			// -------------------------------------------------------
			// BODY
			// -------------------------------------------------------

			const body =
				getValue(mail, [
					"body",
					"content",
					"message",
					"mailBody",
					"mail_body",
				]) ||
				getValue(recipient, [
					"body",
					"content",
					"message",
					"mailBody",
					"mail_body",
				]) ||
				"";

			// -------------------------------------------------------
			// REFERENCE ID
			// -------------------------------------------------------

			const referenceId =
				getValue(mail, [
					"referenceId",
					"referenceID",
					"reference_id",
					"refId",
					"mailReferenceId",
				]) ||
				getValue(recipient, [
					"referenceId",
					"referenceID",
					"reference_id",
					"refId",
					"mailReferenceId",
				]) ||
				"";

			// -------------------------------------------------------
			// CATEGORY
			// -------------------------------------------------------

			const category =
				getValue(mail, [
					"category",
					"mailCategory",
					"mail_category",
				]) ||
				getValue(recipient, [
					"category",
					"mailCategory",
					"mail_category",
				]) ||
				"";

			// -------------------------------------------------------
			// PRIORITY
			// -------------------------------------------------------

			const priority =
				getValue(mail, [
					"priority",
					"mailPriority",
					"mail_priority",
				]) ||
				getValue(recipient, [
					"priority",
					"mailPriority",
					"mail_priority",
				]) ||
				"NORMAL";

			// -------------------------------------------------------
			// REQUIRED RESPONSE
			// -------------------------------------------------------

			const requiredResponse =
				getBooleanValue(mail, [
					"requiredResponse",
					"requiresResponse",
					"required_response",
					"requires_response",
				]) ||
				getBooleanValue(recipient, [
					"requiredResponse",
					"requiresResponse",
					"required_response",
					"requires_response",
				]);

			// -------------------------------------------------------
			// RESPONSE DATE
			// -------------------------------------------------------

			const responseDate =
				getValue(mail, [
					"responseDate",
					"response_date",
					"targetResponseDate",
					"target_response_date",
				]) ||
				getValue(recipient, [
					"responseDate",
					"response_date",
					"targetResponseDate",
					"target_response_date",
				]) ||
				"";

			// -------------------------------------------------------
			// CREATED DATE
			// -------------------------------------------------------

			const createdAt =
				getValue(mail, [
					"createdAt",
					"createdDate",
					"created_on",
					"created_at",
				]) ||
				getValue(recipient, [
					"createdAt",
					"createdDate",
					"created_on",
					"created_at",
				]);

			// -------------------------------------------------------
			// SENT DATE
			// -------------------------------------------------------

			const sentAt =
				getValue(mail, [
					"sentAt",
					"sentDate",
					"sent_on",
					"sent_at",
				]) ||
				getValue(recipient, [
					"sentAt",
					"sentDate",
					"sent_on",
					"sent_at",
				]);

			// -------------------------------------------------------
			// READ
			// -------------------------------------------------------

			const readValue =
				getValue(recipient, [
					"read",
					"isRead",
					"readStatus",
					"read_status",
				]) ??
				getValue(mail, [
					"read",
					"isRead",
					"readStatus",
					"read_status",
				]);

			const unread =
				readValue === false ||
				readValue === "false" ||
				readValue === 0 ||
				readValue === "0";

			// -------------------------------------------------------
			// STARRED
			// -------------------------------------------------------

			const starred =
				getBooleanValue(recipient, [
					"starred",
					"isStarred",
				]) ||
				getBooleanValue(mail, [
					"starred",
					"isStarred",
				]);
			// -------------------------------------------------------
			// EMAIL
			// -------------------------------------------------------

			const emailId =
				getValue(mail, [
					"senderEmail",
					"senderEmailId",
					"emailId",
					"email",
					"fromEmail",
				]) ||
				getValue(recipient, [
					"senderEmail",
					"senderEmailId",
					"emailId",
					"email",
					"fromEmail",
				]) ||
				"";

			// -------------------------------------------------------
			// TO
			// -------------------------------------------------------

			const to =
				getValue(mail, [
					"to",
					"toEmails",
					"toEmail",
					"recipients",
				]) ||
				getValue(recipient, [
					"to",
					"toEmails",
					"toEmail",
					"recipients",
				]) ||
				[];

			// -------------------------------------------------------
			// CC
			// -------------------------------------------------------

			const cc =
				getValue(mail, [
					"cc",
					"ccEmails",
					"ccEmail",
				]) ||
				getValue(recipient, [
					"cc",
					"ccEmails",
					"ccEmail",
				]) ||
				[];

			// -------------------------------------------------------
			// BCC
			// -------------------------------------------------------

			const bcc =
				getValue(mail, [
					"bcc",
					"bccEmails",
					"bccEmail",
				]) ||
				getValue(recipient, [
					"bcc",
					"bccEmails",
					"bccEmail",
				]) ||
				[];

			// -------------------------------------------------------
			// ACKNOWLEDGED
			// -------------------------------------------------------

			const acknowledged =
				getBooleanValue(recipient, [
					"acknowledged",
					"isAcknowledged",
				]) ||
				getBooleanValue(mail, [
					"acknowledged",
					"isAcknowledged",
				]);

			// -------------------------------------------------------
			// REPLIED
			// -------------------------------------------------------

			const replied =
				getBooleanValue(recipient, [
					"replied",
					"isReplied",
				]) ||
				getBooleanValue(mail, [
					"replied",
					"isReplied",
				]);

			// -------------------------------------------------------
			// STATUS
			// -------------------------------------------------------

			let status = "Open";

			if (acknowledged) {
				status = "Acknowledged";
			} else if (replied) {
				status = "Replied";
			}

			// -------------------------------------------------------
			// ATTACHMENT
			// -------------------------------------------------------

			const attachment =
				getBooleanValue(mail, [
					"attachment",
					"hasAttachment",
					"hasAttachments",
				]) ||
				getBooleanValue(recipient, [
					"attachment",
					"hasAttachment",
					"hasAttachments",
				]);

			// -------------------------------------------------------
			// ATTACHMENTS ARRAY
			// -------------------------------------------------------

			let attachments =
				getValue(mail, [
					"attachments",
					"mailAttachments",
					"attachmentList",
				]) ||
				getValue(recipient, [
					"attachments",
					"mailAttachments",
					"attachmentList",
				]) ||
				[];

			if (!Array.isArray(attachments)) {
				attachments = [];
			}

			// -------------------------------------------------------
			// REPOSITORY DOCUMENT IDS
			// -------------------------------------------------------

			let repositoryDocumentIds =
				getValue(mail, [
					"repositoryDocumentIds",
					"repository_document_ids",
				]) ||
				getValue(recipient, [
					"repositoryDocumentIds",
					"repository_document_ids",
				]) ||
				[];

			if (!Array.isArray(repositoryDocumentIds)) {
				repositoryDocumentIds = [];
			}

			// -------------------------------------------------------
			// LINKED DOCUMENT IDS
			// -------------------------------------------------------

			let linkedDocumentIds =
				getValue(mail, [
					"linkedDocumentIds",
					"linked_document_ids",
				]) ||
				getValue(recipient, [
					"linkedDocumentIds",
					"linked_document_ids",
				]) ||
				[];

			if (!Array.isArray(linkedDocumentIds)) {
				linkedDocumentIds = [];
			}

			// -------------------------------------------------------
			// USER ID
			// -------------------------------------------------------

			const recipientUserId =
				getValue(recipient, [
					"userId",
					"userID",
					"user_id",
					"userIdFk",
					"user_id_fk",
				]) ||
				getValue(mail, [
					"userId",
					"userID",
					"user_id",
				]);

			// -------------------------------------------------------
			// RECIPIENT TYPE
			// -------------------------------------------------------

			const recipientType =
				getValue(recipient, [
					"recipientType",
					"recipient_type",
					"type",
				]) ||
				"";

			// -------------------------------------------------------
			// TAGS
			// -------------------------------------------------------

			let tags =
				getValue(mail, ["tags"]) ||
				getValue(recipient, ["tags"]) ||
				[];

			if (!Array.isArray(tags)) {
				tags = [];
			}

			// -------------------------------------------------------
			// NORMALIZE TAGS
			// -------------------------------------------------------

			tags = tags.map((tag) => {
				if (
					typeof tag === "string" &&
					tag.startsWith("#")
				) {
					return tag.substring(1);
				}

				return String(tag);
			});

			// -------------------------------------------------------
			// FINAL OBJECT
			// -------------------------------------------------------

			const result = {
				id: mailId,
				from: String(sender),
				senderEmail: senderEmail || "",
				senderId: senderId || "",
				subject: String(subject),
				body: String(body),
				preview: getPreview(body),
				referenceId: String(referenceId),
				category: String(category),
				priority: String(priority).toUpperCase(),
				requiredResponse,
				responseDate,
				createdAt,
				sentAt,
				unread,
				starred,
				attachment,
				attachments,
				status,
				acknowledged,
				replied,
				recipientType,
				emailId: String(emailId),
				userId: recipientUserId || "",
				to,
				cc,
				bcc,

				tags,

				repositoryDocumentIds,

				linkedDocumentIds,

				originalRecipient: recipient,

				originalMail: mail,
			};

			return result;
		});
	}, [mails]);

	// =========================================================
	// SEARCH
	// =========================================================

	const filteredMails = useMemo(() => {
		const value = search.toLowerCase().trim();

		if (!value) {
			return formattedMails;
		}

		return formattedMails.filter((mail) => {
			return (
				mail.from
					?.toLowerCase()
					.includes(value) ||
				mail.subject
					?.toLowerCase()
					.includes(value) ||
				mail.preview
					?.toLowerCase()
					.includes(value) ||
				mail.referenceId
					?.toLowerCase()
					.includes(value) ||
				mail.category
					?.toLowerCase()
					.includes(value) ||
				mail.priority
					?.toLowerCase()
					.includes(value) ||
				mail.tags?.some((tag) =>
					tag
						.toLowerCase()
						.includes(value)
				)
			);
		});
	}, [formattedMails, search]);

	// =========================================================
	// COUNTS
	// =========================================================

	const totalMails = formattedMails.length;

	const unreadMails = formattedMails.filter(
		(mail) => mail.unread
	).length;

	// =========================================================
	// OPEN MAIL
	// =========================================================

	const openMail = async (mail) => {
		setSelectedMail(mail);
		setShowPreview(true);

		if (mail.unread) {
			await markAsRead(mail);
		}
	};

	// =========================================================
	// MARK AS READ
	// =========================================================

	const markAsRead = async (mail) => {
		try {
			const userId = getLoggedInUser();

			if (!userId || !mail.id) {
				console.warn(
					"Cannot mark mail as read. User ID or Mail ID missing.",
					{
						userId,
						mailId: mail.id,
					}
				);

				return;
			}

			const response = await fetch(
				`${API_BASE_URL}/api/mail/${mail.id}/read/${encodeURIComponent(
					userId
				)}`,
				{
					method: "PUT",
					credentials: "include",
				}
			);

			if (!response.ok) {
				console.error(
					"Failed to mark mail as read:",
					response.status
				);

				return;
			}

			setMails((previous) => {
				return previous.map((recipient) => {
					const recipientMailId =
						getValue(recipient, [
							"mailId",
							"mailID",
							"mail_id",
							"id",
						]) ||
						getValue(recipient?.mail, [
							"id",
							"mailId",
						]);

					if (
						String(recipientMailId) ===
						String(mail.id)
					) {
						return {
							...recipient,
							read: true,
						};
					}

					return recipient;
				});
			});

			setSelectedMail((previous) => {
				if (!previous) {
					return previous;
				}

				return {
					...previous,
					unread: false,
				};
			});
		} catch (err) {
			console.error(
				"Mark as read error:",
				err
			);
		}
	};


	// =========================================================
	// FORWARD
	// =========================================================
	const handleForward = async () => {
		if (!selectedMail?.id) {
			console.error("Mail ID missing");
			return;
		}

		try {
			const request = {
				to: [],
				cc: [],
				bcc: [],
				subject: selectedMail.subject?.startsWith("Fwd:")
					? selectedMail.subject
					: `Fwd: ${selectedMail.subject || ""}`,

				body: selectedMail.body || "",
				parentMailId: selectedMail.id,
			};

			console.log("FORWARD REQUEST:", request);

			const response = await fetch(
				`${API_BASE_URL}/api/mail/${selectedMail.id}/forward`,
				{
					method: "POST",
					credentials: "include",
					headers: {
						"Content-Type": "application/json",
						Accept: "application/json",
					},
					body: JSON.stringify(request),
				}
			);

			const responseText = await response.text();

			console.log(
				"FORWARD STATUS:",
				response.status
			);

			console.log(
				"FORWARD RESPONSE:",
				responseText
			);

			if (!response.ok) {
				throw new Error(
					responseText ||
					`Forward failed (${response.status})`
				);
			}

			const data = responseText
				? JSON.parse(responseText)
				: null;

			console.log("FORWARD SUCCESS:", data);
		} catch (error) {
			console.error("Forward error:", error);
			alert(error.message || "Failed to forward");
		}
	};

	// =========================================================
	// FORMAT DATE
	// =========================================================

	const formatDate = (dateValue) => {
		if (!dateValue) {
			return {
				date: "",
				time: "",
			};
		}

		const date = new Date(dateValue);

		if (Number.isNaN(date.getTime())) {
			return {
				date: "",
				time: "",
			};
		}

		return {
			date: date.toLocaleDateString("en-IN", {
				day: "2-digit",
				month: "short",
				year: "numeric",
			}),

			time: date.toLocaleTimeString("en-IN", {
				hour: "2-digit",
				minute: "2-digit",
			}),
		};
	};

	// =========================================================
	// FORMAT EMAIL LIST
	// =========================================================

	const formatEmailList = (value) => {
		if (!value) {
			return "";
		}

		if (Array.isArray(value)) {
			return value.join(", ");
		}

		return String(value);
	};

	// =========================================================
	// FORMAT RESPONSE DATE
	// =========================================================

	const formatResponseDate = (dateValue) => {
		if (!dateValue) {
			return "";
		}

		const date = new Date(dateValue);

		if (Number.isNaN(date.getTime())) {
			return String(dateValue);
		}

		return date.toLocaleDateString("en-IN", {
			day: "2-digit",
			month: "short",
			year: "numeric",
		});
	};

	// =========================================================
	// LOADING
	// =========================================================

	if (loading) {
		return (
			<div className={styles.container}>
				<div
					style={{
						padding: "40px",
						textAlign: "center",
						width: "100%",
					}}
				>
					Loading inbox...
				</div>
			</div>
		);
	}

	// =========================================================
	// ERROR
	// =========================================================

	if (error) {
		return (
			<div className={styles.container}>
				<div
					style={{
						padding: "40px",
						textAlign: "center",
						width: "100%",
						color: "red",
					}}
				>
					<p>{error}</p>

					<button
						onClick={fetchInbox}
						style={{
							padding: "8px 16px",
							cursor: "pointer",
						}}
					>
						Retry
					</button>
				</div>
			</div>
		);
	}


	const handleReply = (mail) => {
		if (!mail) {
			return;
		}

		setActionMode("REPLY");

		// Reply goes to original sender
		setActionTo(getSenderEmail(mail));

		// Reply normally does not automatically include CC/BCC
		setActionCc("");
		setActionBcc("");

		const subject = mail.subject || "";

		setActionSubject(
			subject.toLowerCase().startsWith("re:")
				? subject
				: `Re: ${subject}`
		);

		setActionBody("");

		prepareQuotedMail(mail);
	};

	const handleReplyAll = (mail) => {
		if (!mail) {
			return;
		}

		setActionMode("REPLY_ALL");

		const senderEmail = getSenderEmail(mail);

		// Original sender
		const toEmails = [];

		if (senderEmail) {
			toEmails.push(senderEmail);
		}

		// Existing TO recipients
		const originalTo = convertEmailsToArray(mail.to);

		originalTo.forEach((email) => {
			if (
				email &&
				!toEmails.some(
					(existing) =>
						existing.toLowerCase() === email.toLowerCase()
				)
			) {
				toEmails.push(email);
			}
		});

		setActionTo(toEmails.join(", "));

		// Existing CC
		setActionCc(
			convertEmailsToArray(mail.cc).join(", ")
		);

		// Existing BCC
		setActionBcc(
			convertEmailsToArray(mail.bcc).join(", ")
		);

		const subject = mail.subject || "";

		setActionSubject(
			subject.toLowerCase().startsWith("re:")
				? subject
				: `Re: ${subject}`
		);

		setActionBody("");

		prepareQuotedMail(mail);
	};
	// =========================================================
	// UI
	// =========================================================

	return (
		<div className={styles.container}>
			{/* =====================================================
				LEFT MAIL LIST
			====================================================== */}

			<div
				className={
					showPreview
						? styles.mailListPanel
						: `${styles.mailListPanel} ${styles.fullWidth}`
				}
			>
				{/* TOOLBAR */}

				<div className={styles.toolbar}>
					<div className={styles.toolbarLeft}>
						<button
							className={styles.toolButton}
							onClick={fetchInbox}
							title="Refresh"
						>
							<RefreshCw size={17} />
						</button>

						<button
							className={styles.toolButton}
							title="Mark as read"
							onClick={() => {
								if (selectedMail) {
									markAsRead(
										selectedMail
									);
								}
							}}
						>
							<MailOpen size={17} />
						</button>

						<button
							className={styles.toolButton}
							title="Delete"
						>
							<Trash2 size={17} />
						</button>
					</div>

					<div className={styles.toolbarRight}>
						<button
							className={styles.toolButton}
							title="Filter"
						>
							<Filter size={17} />
						</button>
					</div>
				</div>

				{/* HEADER */}

				<div
					style={{
						display: "flex",
						alignItems: "center",
						justifyContent: "space-between",
						padding: "14px 18px",
						borderBottom:
							"1px solid #e5e7eb",
					}}
				>
					<div
						style={{
							display: "flex",
							alignItems: "center",
							gap: "10px",
						}}
					>
						<h3
							style={{
								margin: 0,
								fontSize: "18px",
								fontWeight: 600,
							}}
						>
							Inbox
						</h3>

						<span
							style={{
								minWidth: "28px",
								height: "28px",
								padding: "0 8px",
								borderRadius: "14px",
								background: "#e8f0fe",
								color: "#2563eb",
								display: "flex",
								alignItems: "center",
								justifyContent:
									"center",
								fontSize: "13px",
								fontWeight: 600,
							}}
						>
							{totalMails}
						</span>
					</div>

					<div
						style={{
							fontSize: "13px",
							color: "#6b7280",
						}}
					>
						{unreadMails} unread
					</div>
				</div>

				{/* SEARCH */}

				<div
					style={{
						padding: "10px 16px",
						borderBottom:
							"1px solid #e5e7eb",
					}}
				>
					<input
						type="text"
						placeholder="Search mail..."
						value={search}
						onChange={(e) =>
							setSearch(
								e.target.value
							)
						}
						style={{
							width: "100%",
							padding: "10px 12px",
							border:
								"1px solid #d1d5db",
							borderRadius: "6px",
							outline: "none",
							boxSizing: "border-box",
						}}
					/>
				</div>

				{/* MAIL LIST */}

				<div className={styles.mailList}>
					{filteredMails.length === 0 ? (
						<div
							style={{
								padding: "40px",
								textAlign: "center",
								color: "#6b7280",
							}}
						>
							No mails found
						</div>
					) : (
						filteredMails.map((mail) => {
							const dateInfo =
								formatDate(
									mail.sentAt ||
									mail.createdAt
								);

							return (
								<div
									key={mail.id}
									className={`${styles.mailRow} ${selectedMail?.id ===
										mail.id
										? styles.activeRow
										: ""
										}`}
									onClick={() =>
										openMail(
											mail
										)
									}
								>
									{/* TOP */}

									<div
										className={
											styles.mailTop
										}
									>
										<div
											className={
												styles.mailSender
											}
										>
											{mail.unread && (
												<span
													className={
														styles.unreadDot
													}
												/>
											)}

											<strong>
												{
													mail.from
												}
											</strong>
										</div>

										<div
											className={
												styles.mailTime
											}
										>
											{
												dateInfo.time
											}
										</div>
									</div>

									{/* SUBJECT */}

									<div
										className={
											styles.mailSubjectRow
										}
									>
										<span
											className={
												styles.mailId
											}
										>
											{mail.referenceId ||
												`#MAIL-${mail.id}`}
										</span>

										<span
											className={
												styles.mailSubject
											}
										>
											{
												mail.subject
											}
										</span>
									</div>

									{/* PREVIEW */}

									<div
										className={
											styles.mailPreview
										}
									>
										{mail.preview ||
											"No message content"}
									</div>

									{/* BOTTOM */}

									<div
										className={
											styles.mailBottom
										}
									>
										<div
											className={
												styles.tags
											}
										>
											{mail.tags?.map(
												(tag) => (
													<span
														key={
															tag
														}
														className={
															styles.tag
														}
													>
														#
														{
															tag
														}
													</span>
												)
											)}

											{mail.category && (
												<span
													className={
														styles.tag
													}
												>
													{
														mail.category
													}
												</span>
											)}

											{mail.priority && (
												<span
													className={
														styles.tag
													}
												>
													{
														mail.priority
													}
												</span>
											)}

											{mail.status && (
												<span
													className={
														styles.tag
													}
												>
													{
														mail.status
													}
												</span>
											)}
										</div>

										<div className={styles.rightIcons}>

											{(mail.attachment ||
												mail.attachments?.length > 0) && (
													<Paperclip size={15} />
												)}

											<Star
												size={16}
												fill={
													mail.starred
														? "#fbbf24"
														: "none"
												}
												strokeWidth={2}
												className={
													mail.starred
														? styles.starActive
														: styles.star
												}
												onClick={(event) =>
													handleToggleImportant(mail, event)
												}
											/>

										</div>
									</div>
								</div>
							);
						})
					)}
				</div>
			</div>

			{/* =====================================================
				RIGHT PREVIEW
			====================================================== */}

			{showPreview && selectedMail && (
				<div
					className={
						styles.mailPreviewPanel
					}
				>
					{/* HEADER */}

					<div
						className={
							styles.previewHeader
						}
					>
						<div>
							<h2
								className={
									styles.previewSubject
								}
							>
								{
									selectedMail.subject
								}
							</h2>

							<div
								className={
									styles.mailInfo
								}
							>
								<span
									className={
										styles.mailId
									}
								>
									{selectedMail.referenceId ||
										`MAIL-${selectedMail.id}`}
								</span>

								<span
									className={
										styles.mailDate
									}
								>
									{
										formatDate(
											selectedMail.sentAt ||
											selectedMail.createdAt
										).date
									}

									{" • "}

									{
										formatDate(
											selectedMail.sentAt ||
											selectedMail.createdAt
										).time
									}
								</span>
							</div>
						</div>

						<div
							className={
								styles.previewButtons
							}
						>
							<button
								className={
									styles.moreBtn
								}
							>
								<MoreVertical
									size={18}
								/>
							</button>

							<button
								className={
									styles.closePreview
								}
								onClick={() => {
									setShowPreview(
										false
									);

									setSelectedMail(
										null
									);
								}}
							>
								<X size={18} />
							</button>
						</div>
					</div>

					{/* SENDER */}

					<div
						className={
							styles.senderCard
						}
					>
						<div
							className={
								styles.avatar
							}
						>
							{selectedMail.from
								? selectedMail.from
									.charAt(
										0
									)
									.toUpperCase()
								: "U"}
						</div>

						<div
							className={
								styles.senderDetails
							}
						>
							<h4>
								{
									selectedMail.from
								}
							</h4>

							<span>
								{selectedMail.emailId ||
									"Email not available"}
							</span>

							<small>
								To : You
							</small>
						</div>
					</div>

					{/* =================================================
						MAIL DETAILS
					================================================= */}

					<div
						style={{
							padding: "14px 18px",
							borderBottom:
								"1px solid #e5e7eb",
							background: "#fafafa",
						}}
					>
						<div
							style={{
								display: "grid",
								gridTemplateColumns:
									"repeat(2, minmax(0, 1fr))",
								gap: "10px 20px",
								fontSize: "13px",
							}}
						>
							{/* REFERENCE */}

							<div>
								<strong>
									Reference ID:
								</strong>

								<div
									style={{
										marginTop:
											"3px",
										color:
											"#4b5563",
									}}
								>
									{selectedMail.referenceId ||
										"-"}
								</div>
							</div>

							{/* CATEGORY */}

							<div>
								<strong>
									Category:
								</strong>

								<div
									style={{
										marginTop:
											"3px",
										color:
											"#4b5563",
									}}
								>
									{selectedMail.category ||
										"-"}
								</div>
							</div>

							{/* PRIORITY */}

							<div>
								<strong>
									Priority:
								</strong>

								<div
									style={{
										marginTop:
											"3px",
										color:
											"#4b5563",
										fontWeight: 600,
									}}
								>
									{selectedMail.priority ||
										"NORMAL"}
								</div>
							</div>

							{/* RESPONSE REQUIRED */}

							<div>
								<strong>
									Response Required:
								</strong>

								<div
									style={{
										marginTop:
											"3px",
										color:
											"#4b5563",
									}}
								>
									{selectedMail.requiredResponse
										? "Yes"
										: "No"}
								</div>
							</div>

							{/* RESPONSE DATE */}

							{selectedMail.requiredResponse && (
								<div>
									<strong>
										Target Response Date:
									</strong>

									<div
										style={{
											marginTop:
												"3px",
											color:
												"#4b5563",
										}}
									>
										{formatResponseDate(
											selectedMail.responseDate
										) ||
											"-"}
									</div>
								</div>
							)}

							{/* RECIPIENT TYPE */}

							<div>
								<strong>
									Recipient Type:
								</strong>

								<div
									style={{
										marginTop:
											"3px",
										color:
											"#4b5563",
									}}
								>
									{selectedMail.recipientType ||
										"-"}
								</div>
							</div>
						</div>

						{/* TO */}

						<div
							style={{
								marginTop: "12px",
								fontSize: "13px",
							}}
						>
							<strong>To:</strong>

							<div
								style={{
									marginTop:
										"3px",
									color:
										"#4b5563",
								}}
							>
								{formatEmailList(
									selectedMail.to
								) || "-"}
							</div>
						</div>

						{/* CC */}

						{selectedMail.cc &&
							(Array.isArray(
								selectedMail.cc
							)
								? selectedMail.cc
									.length >
								0
								: true) && (
								<div
									style={{
										marginTop:
											"8px",
										fontSize:
											"13px",
									}}
								>
									<strong>
										CC:
									</strong>

									<div
										style={{
											marginTop:
												"3px",
											color:
												"#4b5563",
										}}
									>
										{formatEmailList(
											selectedMail.cc
										)}
									</div>
								</div>
							)}

						{/* BCC */}

						{selectedMail.bcc &&
							(Array.isArray(
								selectedMail.bcc
							)
								? selectedMail.bcc
									.length >
								0
								: true) && (
								<div
									style={{
										marginTop:
											"8px",
										fontSize:
											"13px",
									}}
								>
									<strong>
										BCC:
									</strong>

									<div
										style={{
											marginTop:
												"3px",
											color:
												"#4b5563",
										}}
									>
										{formatEmailList(
											selectedMail.bcc
										)}
									</div>
								</div>
							)}
					</div>

					{/* TAGS */}

					<div
						className={
							styles.tagSection
						}
					>
						{selectedMail.tags?.map(
							(tag) => (
								<span
									key={tag}
									className={
										styles.previewTag
									}
								>
									#{tag}
								</span>
							)
						)}

						{selectedMail.status && (
							<span
								className={
									styles.statusTag
								}
							>
								{
									selectedMail.status
								}
							</span>
						)}
					</div>

					{/* BODY */}

					<div
						className={
							styles.mailBody
						}
					>
						{selectedMail.body ? (
							<div
								dangerouslySetInnerHTML={{
									__html:
										selectedMail.body,
								}}
							/>
						) : (
							<p>
								No message content.
							</p>
						)}
					</div>

					{/* ATTACHMENTS */}

					{(selectedMail.attachment ||
						selectedMail.attachments
							?.length > 0) && (
							<div
								className={
									styles.attachmentSection
								}
							>
								<h4>
									Attachments
								</h4>

								<div
									className={
										styles.attachments
									}
								>
									{selectedMail
										.attachments
										?.length >
										0 ? (
										selectedMail.attachments.map(
											(
												file,
												index
											) => (
												<div
													className={
														styles.attachmentCard
													}
													key={
														file.id ||
														index
													}
												>
													<div
														className={
															styles.fileIcon
														}
													>
														📄
													</div>

													<div>
														<div
															className={
																styles.fileName
															}
														>
															{file.fileName ||
																file.name ||
																"Attachment"}
														</div>
													</div>
												</div>
											)
										)
									) : (
										<div
											className={
												styles.attachmentCard
											}
										>
											<div
												className={
													styles.fileIcon
												}
											>
												📄
											</div>

											<div>
												<div
													className={
														styles.fileName
													}
												>
													Attachment
												</div>
											</div>
										</div>
									)}
								</div>
							</div>
						)}

					{/* REPOSITORY DOCUMENTS */}

					{selectedMail
						.repositoryDocumentIds
						?.length > 0 && (
							<div
								style={{
									padding:
										"12px 18px",
									borderTop:
										"1px solid #e5e7eb",
								}}
							>
								<strong
									style={{
										fontSize:
											"13px",
									}}
								>
									Repository Documents
								</strong>

								<div
									style={{
										marginTop:
											"6px",
										fontSize:
											"13px",
										color:
											"#4b5563",
									}}
								>
									{selectedMail.repositoryDocumentIds.join(
										", "
									)}
								</div>
							</div>
						)}

					{/* LINKED DOCUMENTS */}

					{selectedMail
						.linkedDocumentIds
						?.length > 0 && (
							<div
								style={{
									padding:
										"12px 18px",
									borderTop:
										"1px solid #e5e7eb",
								}}
							>
								<strong
									style={{
										fontSize:
											"13px",
									}}
								>
									Linked Documents
								</strong>

								<div
									style={{
										marginTop:
											"6px",
										fontSize:
											"13px",
										color:
											"#4b5563",
									}}
								>
									{selectedMail.linkedDocumentIds.join(
										", "
									)}
								</div>
							</div>
						)}

					{/* ACTIONS */}

					<div className={styles.bottomActions}>
						<button
							className={styles.primaryBtn}
							onClick={handleReply}
						>
							Reply
						</button>

						<button
							className={styles.secondaryBtn}
							onClick={handleReplyAll}
						>
							Reply All
						</button>

						<button
							className={styles.secondaryBtn}
							onClick={handleForward}
						>
							Forward
						</button>
					</div>

					{	/*<div className={styles.bottomActions}>

    <button
        type="button"
        onClick={() => openReply(selectedMail)}
    >
        Reply
    </button>

    <button
        type="button"
        onClick={() => openReplyAll(selectedMail)}
    >
        Reply All
    </button>

    <button
        type="button"
        onClick={() => openForward(selectedMail)}
    >
        Forward
    </button>

</div>
*/}
					{/* =========================================================
    ACTION COMPOSER
========================================================= */}

					{actionMode && (
						<div className={styles.actionComposer}>
							{/* HEADER */}
							<div className={styles.actionComposerHeader}>
								<div>
									<h3>
										{actionMode === "REPLY"
											? "Reply"
											: actionMode === "REPLY_ALL"
												? "Reply All"
												: "Forward"}
									</h3>
								</div>

								<button
									type="button"
									className={styles.closeActionButton}
									onClick={closeActionComposer}
								>
									<X size={18} />
								</button>
							</div>

							{/* TO */}
							<div className={styles.actionField}>
								<label htmlFor="action-to">To</label>

								<input
									id="action-to"
									type="text"
									value={actionTo || ""}
									onChange={(e) => setActionTo(e.target.value)}
									placeholder="Enter recipient email"
								/>
							</div>

							{/* CC */}
							<div className={styles.actionField}>
								<label htmlFor="action-cc">CC</label>

								<input
									id="action-cc"
									type="text"
									value={actionCc || ""}
									onChange={(e) => setActionCc(e.target.value)}
									placeholder="Enter CC email addresses"
								/>
							</div>

							{/* BCC */}
							<div className={styles.actionField}>
								<label htmlFor="action-bcc">BCC</label>

								<input
									id="action-bcc"
									type="text"
									value={actionBcc || ""}
									onChange={(e) => setActionBcc(e.target.value)}
									placeholder="Enter BCC email addresses"
								/>
							</div>

							{/* SUBJECT */}
							<div className={styles.actionField}>
								<label htmlFor="action-subject">Subject</label>

								<input
									id="action-subject"
									type="text"
									value={actionSubject || ""}
									onChange={(e) =>
										setActionSubject(e.target.value)
									}
									placeholder="Subject"
								/>
							</div>

							{/* BODY */}
							<div className={styles.actionField}>
								<label htmlFor="action-body">Message</label>

								<textarea
									id="action-body"
									value={actionBody || ""}
									onChange={(e) =>
										setActionBody(e.target.value)
									}
									placeholder="Write your reply..."
									rows={10}
								/>
							</div>

							{/* QUOTED ORIGINAL */}
							{quotedBody && (
								<div className={styles.quotedMail}>
									<div className={styles.quotedHeader}>
										On {quotedDate}, {quotedSender} wrote:
									</div>

									<div
										className={styles.quotedBody}
										dangerouslySetInnerHTML={{
											__html: quotedBody,
										}}
									/>
								</div>
							)}

							{/* FOOTER */}
							<div className={styles.actionComposerFooter}>
								<button
									type="button"
									className={styles.cancelActionButton}
									onClick={closeActionComposer}
									disabled={actionSending}
								>
									Cancel
								</button>

								<button
									type="button"
									className={styles.sendActionButton}
									onClick={handleActionSend}
									disabled={actionSending}
								>
									{actionSending
										? "Sending..."
										: actionMode === "REPLY_ALL"
											? "Send Reply All"
											: actionMode === "FORWARD"
												? "Send Forward"
												: "Send Reply"}
								</button>
							</div>
						</div>
					)}

					{/* PAGINATION */}

					<div
						className={
							styles.pagination
						}
					>
						<button
							className={
								styles.pageBtn
							}
						>
							<ChevronLeft
								size={18}
							/>
						</button>

						<span>
							{filteredMails.length ===
								0
								? "0"
								: `1 - ${filteredMails.length}`}{" "}
							of {totalMails}
						</span>

						<button
							className={
								styles.pageBtn
							}
						>
							<ChevronRight
								size={18}
							/>
						</button>
					</div>
				</div>
			)}
		</div>
	);
}

// =========================================================
// GET BODY PREVIEW
// =========================================================

function getPreview(body) {
	if (!body) {
		return "";
	}

	if (typeof body !== "string") {
		return String(body);
	}

	const temp = document.createElement("div");

	temp.innerHTML = body;

	const text =
		temp.textContent ||
		temp.innerText ||
		"";

	const cleanText = text
		.replace(/\s+/g, " ")
		.trim();

	return cleanText.length > 120
		? `${cleanText.substring(0, 120)}...`
		: cleanText;
}