import React, {
	useEffect,
	useMemo,
	useState,
} from "react";

import {
	Star,
	Paperclip,
	Filter,
	RefreshCw,
	ChevronLeft,
	Reply,
	ReplyAll,
	Forward,
	X,
	Send,
	Download
} from "lucide-react";

import { useNavigate } from "react-router-dom";

import styles from "./Important.module.css";
import { API_BASE_URL } from "../../../config.js";

export default function Starred() {
	// =========================================================
	// STATES
	// =========================================================

	const [mails, setMails] = useState([]);
	const [search, setSearch] = useState("");
	const [selectedMail, setSelectedMail] = useState(null);
	const [showPreview, setShowPreview] = useState(false);
	const [previewAttachment, setPreviewAttachment] = useState(null);
	const [previewUrl, setPreviewUrl] = useState(null);
	const [previewLoading, setPreviewLoading] = useState(false);
	const [previewError, setPreviewError] = useState("");
	const [detailsLoading, setDetailsLoading] = useState(false);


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

	const [expandedMessages, setExpandedMessages] = useState({});

	const navigate = useNavigate();

	// =========================================================
	// LOGGED-IN USER
	// =========================================================

	const getLoggedInUserId = () => {
		return (
			sessionStorage.getItem("userId") ||
			localStorage.getItem("userId") ||
			""
		);
	};

	const getLoggedInUserEmail = () => {
		return (
			sessionStorage.getItem("emailId") ||
			localStorage.getItem("emailId") ||
			sessionStorage.getItem("email") ||
			localStorage.getItem("email") ||
			""
		);
	};

	// =========================================================
	// GENERIC VALUE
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
	// BOOLEAN VALUE
	// =========================================================

	const getBooleanValue = (object, keys) => {
		const value = getValue(object, keys);

		return (
			value === true ||
			value === "true" ||
			value === 1 ||
			value === "1"
		);
	};

	const toggleMessage = (messageId) => {
		setExpandedMessages((prev) => ({
			...prev,
			[messageId]: !prev[messageId],
		}));
	};

	// =========================================================
	// EMAIL VALIDATION
	// =========================================================

	const isEmail = (value) => {
		if (!value) {
			return false;
		}

		return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
			String(value).trim()
		);
	};

	// =========================================================
	// EXTRACT EMAIL
	// =========================================================

	const extractEmail = (value) => {
		if (!value) {
			return "";
		}

		// String
		if (typeof value === "string") {
			const trimmed = value.trim();

			if (isEmail(trimmed)) {
				return trimmed;
			}

			return "";
		}

		// Array
		if (Array.isArray(value)) {
			const emails = value
				.map((item) => extractEmail(item))
				.filter(Boolean);

			return [...new Set(emails)].join(", ");
		}

		// Object
		if (typeof value === "object") {
			const email =
				value.email ||
				value.emailId ||
				value.mail ||
				value.mailId ||
				value.senderEmail ||
				value.recipientEmail ||
				value.toEmail ||
				value.fromEmail ||
				value.user?.email ||
				value.user?.emailId ||
				value.sender?.email ||
				value.sender?.emailId ||
				value.recipient?.email ||
				value.recipient?.emailId;

			if (email && isEmail(email)) {
				return String(email).trim();
			}
		}

		return "";
	};

	// =========================================================
	// EMAIL LIST
	// =========================================================

	const formatEmailList = (value) => {
		if (!value) {
			return "";
		}

		if (Array.isArray(value)) {
			return value
				.map((item) => extractEmail(item))
				.filter(Boolean)
				.join(", ");
		}

		return extractEmail(value);
	};

	// =========================================================
	// EMAIL ARRAY
	// =========================================================

	const convertEmailsToArray = (value) => {
		if (!value) {
			return [];
		}

		if (Array.isArray(value)) {
			return value
				.map((item) => extractEmail(item))
				.filter(Boolean);
		}

		return String(value)
			.split(/[;,]/)
			.map((email) => email.trim())
			.filter(Boolean)
			.filter((email) => isEmail(email));
	};

	// =========================================================
	// DATE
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
				date: String(dateValue),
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


	const formatMessageDate = (dateValue) => {
		if (!dateValue) {
			return { date: "-", time: "" };
		}

		let date;

		if (Array.isArray(dateValue)) {
			const [
				year,
				month,
				day,
				hour = 0,
				minute = 0,
				second = 0,
				nanoseconds = 0,
			] = dateValue;

			date = new Date(
				year,
				month - 1,
				day,
				hour,
				minute,
				second,
				Math.floor(nanoseconds / 1_000_000)
			);
		} else {
			date = new Date(dateValue);
		}

		if (Number.isNaN(date.getTime())) {
			return { date: "-", time: "" };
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
				hour12: true,
			}),
		};
	};

	// =========================================================
	// RESPONSE DATE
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
	// PREVIEW
	// =========================================================

	/*const getPreview = (body) => {
		if (!body) {
			return "";
		}

		const text = String(body)
			.replace(/<[^>]*>/g, " ")
			.replace(/\s+/g, " ")
			.trim();

		return text.length > 100
			? `${text.substring(0, 100)}...`
			: text;
	};
*/
	// =========================================================
	// SENDER EMAIL
	// =========================================================

	const getSenderEmail = (mail) => {
		if (!mail) {
			return "";
		}

		const directEmail =
			extractEmail(mail.senderEmail) ||
			extractEmail(mail.emailId) ||
			extractEmail(mail.fromEmail) ||
			extractEmail(mail.from);

		if (directEmail) {
			return directEmail;
		}

		const nestedSender =
			extractEmail(mail.sender) ||
			extractEmail(mail.fromUser);

		if (nestedSender) {
			return nestedSender;
		}

		const originalRecipient =
			extractEmail(mail.originalRecipient);

		if (originalRecipient) {
			return originalRecipient;
		}

		return "";
	};


	const normalizeDateValue = (value) => {
		if (!value) {
			return null;
		}

		// Spring Boot LocalDateTime:
		// [2026, 9, 2, 21, 32, 18, 592396000]
		if (Array.isArray(value)) {
			const [
				year,
				month,
				day,
				hour = 0,
				minute = 0,
				second = 0,
				nano = 0,
			] = value;

			const date = new Date(
				year,
				month - 1,
				day,
				hour,
				minute,
				second,
				Math.floor(nano / 1000000)
			);

			return Number.isNaN(date.getTime())
				? null
				: date;
		}

		const date = new Date(value);

		return Number.isNaN(date.getTime())
			? null
			: date;
	};

	const formatMailDate = (value) => {
		const date = normalizeDateValue(value);

		if (!date) {
			return "";
		}

		return date.toLocaleString("en-IN", {
			day: "2-digit",
			month: "short",
			year: "numeric",
			hour: "2-digit",
			minute: "2-digit",
		});
	};
	// =========================================================
	// NORMALIZE MAIL
	// =========================================================

	const normalizeMail = (item) => {
		const mail =
			item?.mail ||
			item?.mailEntity ||
			item?.mailData ||
			item;

		// -----------------------------------------------------
		// ID
		// -----------------------------------------------------

		const mailId =
			getValue(mail, [
				"id",
				"mailId",
				"mailID",
				"mail_id",
			]) ||
			getValue(item, [
				"mailId",
				"mailID",
				"mail_id",
				"mailIdFk",
				"mail_id_fk",
				"id",
			]);

		// -----------------------------------------------------
		// SENDER
		// -----------------------------------------------------

		const senderEmail =
			getSenderEmail(mail) ||
			getSenderEmail(item);

		const senderId =
			getValue(mail, [
				"senderId",
				"senderID",
				"sender_id",
			]) ||
			getValue(item, [
				"senderId",
				"senderID",
				"sender_id",
			]);

		const senderName =
			getValue(mail, [
				"senderName",
				"userName",
				"sender_name",
				"senderUserName",
			]) ||
			getValue(item, [
				"senderName",
				"userName",
				"sender_name",
				"senderUserName",
			]) ||
			mail.sender?.userName ||
			item.sender?.userName ||
			"";

		// -----------------------------------------------------
		// SUBJECT
		// -----------------------------------------------------

		const subject =
			getValue(mail, [
				"subject",
				"mailSubject",
				"title",
				"mail_subject",
			]) ||
			getValue(item, [
				"subject",
				"mailSubject",
				"title",
				"mail_subject",
			]) ||
			"(No Subject)";

		// -----------------------------------------------------
		// BODY
		// -----------------------------------------------------

		const body =
			getValue(mail, [
				"body",
				"content",
				"message",
				"mailBody",
				"mail_body",
			]) ||
			getValue(item, [
				"body",
				"content",
				"message",
				"mailBody",
				"mail_body",
			]) ||
			"";

		// -----------------------------------------------------
		// TO
		// -----------------------------------------------------

		let to =
			getValue(mail, [
				"to",
				"toEmails",
				"toEmail",
				"recipients",
				"recipientList",
				"mailRecipients",
			]) ||
			getValue(item, [
				"to",
				"toEmails",
				"toEmail",
				"recipients",
				"recipientList",
				"mailRecipients",
			]) ||
			[];

		to = formatEmailList(to);

		// -----------------------------------------------------
		// CC
		// -----------------------------------------------------

		let cc =
			getValue(mail, [
				"cc",
				"ccEmails",
				"ccEmail",
				"ccRecipients",
			]) ||
			getValue(item, [
				"cc",
				"ccEmails",
				"ccEmail",
				"ccRecipients",
			]) ||
			[];

		cc = formatEmailList(cc);

		// -----------------------------------------------------
		// BCC
		// -----------------------------------------------------

		let bcc =
			getValue(mail, [
				"bcc",
				"bccEmails",
				"bccEmail",
				"bccRecipients",
			]) ||
			getValue(item, [
				"bcc",
				"bccEmails",
				"bccEmail",
				"bccRecipients",
			]) ||
			[];

		bcc = formatEmailList(bcc);



		// -----------------------------------------------------
		// TAGS
		// -----------------------------------------------------

		let tags =
			getValue(mail, ["tags"]) ||
			getValue(item, ["tags"]) ||
			[];

		if (!Array.isArray(tags)) {
			tags = [];
		}

		tags = tags.map((tag) => {
			if (
				typeof tag === "string" &&
				tag.startsWith("#")
			) {
				return tag.substring(1);
			}

			if (typeof tag === "object") {
				return (
					tag.name ||
					tag.tagName ||
					tag.value ||
					""
				);
			}

			return String(tag);
		});

		// -----------------------------------------------------
		// ATTACHMENTS
		// -----------------------------------------------------

		let attachments =
			getValue(mail, [
				"attachments",
				"mailAttachments",
				"attachmentList",
			]) ||
			getValue(item, [
				"attachments",
				"mailAttachments",
				"attachmentList",
			]) ||
			[];

		if (!Array.isArray(attachments)) {
			attachments = [];
		}

		// -----------------------------------------------------
		// REPOSITORY DOCUMENTS
		// -----------------------------------------------------

		let repositoryDocumentIds =
			getValue(mail, [
				"repositoryDocumentIds",
				"repository_document_ids",
			]) ||
			getValue(item, [
				"repositoryDocumentIds",
				"repository_document_ids",
			]) ||
			[];

		if (!Array.isArray(repositoryDocumentIds)) {
			repositoryDocumentIds = [];
		}

		// -----------------------------------------------------
		// LINKED DOCUMENTS
		// -----------------------------------------------------

		let linkedDocumentIds =
			getValue(mail, [
				"linkedDocumentIds",
				"linked_document_ids",
			]) ||
			getValue(item, [
				"linkedDocumentIds",
				"linked_document_ids",
			]) ||
			[];

		if (!Array.isArray(linkedDocumentIds)) {
			linkedDocumentIds = [];
		}

		// -----------------------------------------------------
		// STARRED
		// -----------------------------------------------------

		const rawStarred =
			getValue(mail, [
				"starred",
				"isStarred",
				"important",
				"is_starred",
			]) ??
			getValue(item, [
				"starred",
				"isStarred",
				"important",
				"is_starred",
			]);

		const starred =
			rawStarred === true ||
			rawStarred === "true" ||
			rawStarred === 1 ||
			rawStarred === "1";

		// -----------------------------------------------------
		// REQUIRED RESPONSE
		// -----------------------------------------------------

		const requiredResponse =
			getBooleanValue(mail, [
				"requiredResponse",
				"requiresResponse",
				"required_response",
				"requires_response",
			]) ||
			getBooleanValue(item, [
				"requiredResponse",
				"requiresResponse",
				"required_response",
				"requires_response",
			]);

		// -----------------------------------------------------
		// DATES
		// -----------------------------------------------------

		const rawCreatedAt =
			getValue(mail, [
				"createdAt",
				"createdDate",
				"created_at",
			]) ||
			getValue(item, [
				"createdAt",
				"createdDate",
				"created_at",
			]);

		const rawSentAt =
			getValue(mail, [
				"sentAt",
				"sentDate",
				"sent_at",
			]) ||
			getValue(item, [
				"sentAt",
				"sentDate",
				"sent_at",
			]);

		const createdAt = normalizeDateValue(rawCreatedAt);
		const sentAt = normalizeDateValue(rawSentAt);

		// -----------------------------------------------------
		// RESPONSE DATE
		// -----------------------------------------------------

		const rawResponseDate =
			getValue(mail, [
				"responseDate",
				"response_date",
				"targetResponseDate",
				"target_response_date",
			]) ||
			getValue(item, [
				"responseDate",
				"response_date",
				"targetResponseDate",
				"target_response_date",
			]) ||
			"";

		const responseDate = normalizeDateValue(rawResponseDate);
		// -----------------------------------------------------
		// DEBUG STAR VALUE
		// -----------------------------------------------------

		console.log(
			"NORMALIZE MAIL STAR:",
			{
				id: mailId,
				rawStarred,
				starred,
				rawStarredType: typeof rawStarred,
				subject,
			}
		);

		// -----------------------------------------------------
		// RETURN
		// -----------------------------------------------------

		return {
			id: mailId,

			from:
				senderEmail ||
				"Unknown Sender",

			senderEmail:
				senderEmail || "",

			senderId:
				senderId || "",
			senderName: senderName || senderId || "Unknown User",


			subject:
				String(subject),

			body:
				String(body),

			preview:
				getPreview(body),

			referenceId:
				getValue(mail, [
					"referenceId",
					"referenceID",
					"reference_id",
				]) || "",

			category:
				getValue(mail, [
					"category",
					"mailCategory",
					"mail_category",
				]) || "",

			priority:
				String(
					getValue(mail, [
						"priority",
						"mailPriority",
						"mail_priority",
					]) || "NORMAL"
				).toUpperCase(),

			requiredResponse,

			responseDate,

			createdAt,

			sentAt,
			threadId:
				getValue(mail, [
					"threadId",
					"threadID",
					"thread_id",
				]) ||
				getValue(item, [
					"threadId",
					"threadID",
					"thread_id",
				]) ||
				mailId,

			parentMailId:
				getValue(mail, [
					"parentMailId",
					"parentMailID",
					"parent_mail_id",
				]) ||
				getValue(item, [
					"parentMailId",
					"parentMailID",
					"parent_mail_id",
				]),

			mailAction:
				getValue(mail, [
					"mailAction",
					"action",
					"mail_action",
				]) ||
				getValue(item, [
					"mailAction",
					"action",
					"mail_action",
				]),
			// IMPORTANT
			starred,

			important: starred,

			to,

			cc,

			bcc,

			tags,

			attachments,

			repositoryDocumentIds,

			linkedDocumentIds,

			originalMail: mail,

			originalRecipient: item,
		};
	};

	// =========================================================
	// FETCH STARRED MAILS
	// =========================================================

	const fetchStarred = async () => {
		try {
			setLoading(true);
			setError("");

			console.log(
				"========================================"
			);

			console.log(
				"FETCH STARRED MAILS"
			);

			console.log(
				"API URL:",
				`${API_BASE_URL}/api/mail/starred`
			);

			console.log(
				"LOGGED USER ID:",
				getLoggedInUserId()
			);

			console.log(
				"LOGGED USER EMAIL:",
				getLoggedInUserEmail()
			);

			console.log(
				"========================================"
			);

			const response = await fetch(
				`${API_BASE_URL}/api/mail/starred`,
				{
					method: "GET",
					credentials: "include",
					headers: {
						Accept: "application/json",
					},
				}
			);

			const responseText =
				await response.text();

			console.log(
				"========================================"
			);

			console.log(
				"STARRED API RESPONSE"
			);

			console.log(
				"HTTP STATUS:",
				response.status
			);

			console.log(
				"RAW RESPONSE:",
				responseText
			);

			console.log(
				"========================================"
			);

			if (!response.ok) {
				throw new Error(
					responseText ||
					`Failed to load starred mails (${response.status})`
				);
			}

			const data = responseText
				? JSON.parse(responseText)
				: [];

			if (!Array.isArray(data)) {
				throw new Error(
					"Starred response is not an array"
				);
			}

			// -------------------------------------------------
			// BACKEND STARRED COUNT
			// -------------------------------------------------

			console.log(
				"========================================"
			);

			console.log(
				"DATABASE/BACKEND STARRED COUNT:"
			);

			console.log(
				"TOTAL MAILS RETURNED:",
				data.length
			);

			// Log every returned mail
			data.forEach((mail, index) => {
				console.log(
					`STARRED MAIL ${index + 1}:`,
					{
						id:
							mail.id ??
							mail.mailId,

						subject:
							mail.subject,

						starred:
							mail.starred,

						isStarred:
							mail.isStarred,

						important:
							mail.important,

						starredType:
							typeof mail.starred,
					}
				);
			});

			console.log(
				"========================================"
			);

			setMails(data);

		} catch (err) {
			console.error(
				"STARRED FETCH ERROR:",
				err
			);

			setError(
				err.message ||
				"Failed to load starred mails"
			);

			setMails([]);

		} finally {
			setLoading(false);
		}
	};

	// =========================================================
	// LOAD STARRED MAILS
	// =========================================================

	useEffect(() => {
		fetchStarred();
	}, []);


	// =========================================================
	// FORMATTED MAILS
	// =========================================================

	const formattedMails = useMemo(() => {
		const result = mails.map(
			normalizeMail
		);

		console.log(
			"========================================"
		);

		console.log(
			"FORMATTED STARRED MAILS"
		);

		console.log(
			"TOTAL LOCAL MAILS:",
			result.length
		);

		result.forEach((mail, index) => {
			console.log(
				`FORMATTED MAIL ${index + 1}:`,
				{
					id: mail.id,
					subject: mail.subject,
					starred: mail.starred,
					important: mail.important,
				}
			);
		});

		console.log(
			"LOCAL STARRED COUNT:",
			result.filter(
				(mail) => mail.starred === true
			).length
		);

		console.log(
			"========================================"
		);

		return result;
	}, [mails]);
	// =========================================================
	// THREAD MAILS
	// =========================================================

	const threadedMails = useMemo(() => {
		const groups = {};

		formattedMails.forEach((mail) => {
			const threadKey = mail.threadId || mail.id;

			if (!threadKey) {
				return;
			}

			const key = String(threadKey);

			if (!groups[key]) {
				groups[key] = [];
			}

			groups[key].push(mail);
		});

		return Object.values(groups)
			.map((messages) => {

				// Oldest -> newest
				const sortedMessages = [...messages].sort((a, b) => {
					const dateA = new Date(
						a.sentAt || a.createdAt || 0
					).getTime();

					const dateB = new Date(
						b.sentAt || b.createdAt || 0
					).getTime();

					return dateA - dateB;
				});

				// Latest message in this thread
				const latest =
					sortedMessages[
					sortedMessages.length - 1
					];

				return {
					...latest,

					// Thread information
					threadId:
						latest.threadId ||
						latest.id,

					parentMailId:
						latest.parentMailId,

					messages: sortedMessages,

					messageCount:
						sortedMessages.length,

					// If ANY message in the thread is starred,
					// keep the thread starred.
					starred:
						sortedMessages.some(
							(message) =>
								Boolean(message.starred)
						),

					important:
						sortedMessages.some(
							(message) =>
								Boolean(message.important)
						),
				};
			})
			.sort((a, b) => {

				const dateA = new Date(
					a.sentAt ||
					a.createdAt ||
					0
				).getTime();

				const dateB = new Date(
					b.sentAt ||
					b.createdAt ||
					0
				).getTime();

				return dateB - dateA;
			});

	}, [formattedMails]);



	// =========================================================
	// SEARCH
	// =========================================================
	const filteredMails = useMemo(() => {

		const value = search.toLowerCase().trim();

		if (!value) {
			return threadedMails;
		}

		return threadedMails.filter((thread) => {

			return thread.messages?.some((mail) => {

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

		});

	}, [threadedMails, search]);

	// =========================================================
	// PREPARE QUOTED MAIL
	// =========================================================

	const prepareQuotedMail = (mail) => {
		if (!mail) {
			setQuotedBody("");
			setQuotedSender("");
			setQuotedDate("");
			return;
		}

		setQuotedBody(
			mail.body || ""
		);

		setQuotedSender(
			getSenderEmail(mail) ||
			"Unknown sender"
		);

		const dateValue =
			mail.sentAt ||
			mail.createdAt;

		if (dateValue) {
			const date =
				new Date(dateValue);

			setQuotedDate(
				Number.isNaN(
					date.getTime()
				)
					? String(dateValue)
					: date.toLocaleString(
						"en-IN"
					)
			);
		} else {
			setQuotedDate("");
		}
	};

	// =========================================================
	// CLOSE PREVIEW
	// =========================================================

	const closePreview = () => {
		setSelectedMail(null);
		setShowPreview(false);
		closeActionComposer();
	};

	// =========================================================
	// CLOSE ACTION COMPOSER
	// =========================================================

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

	// =========================================================
	// GET LATEST MESSAGE FROM THREAD
	// =========================================================

	const getLatestMessage = (thread) => {

		if (!thread) {
			return null;
		}

		if (
			Array.isArray(thread.messages) &&
			thread.messages.length > 0
		) {
			const sorted = [...thread.messages].sort(
				(a, b) => {

					const dateA = new Date(
						a.sentAt ||
						a.createdAt ||
						0
					).getTime();

					const dateB = new Date(
						b.sentAt ||
						b.createdAt ||
						0
					).getTime();

					return dateA - dateB;
				}
			);

			return sorted[sorted.length - 1];
		}

		return thread;
	};



	const openComposeForMailAction = async (mode) => {
		if (!selectedMail) {
			alert("Please select a mail.");
			return;
		}

		const latestMail = getLatestMessage(selectedMail);

		if (!latestMail) {
			alert("Mail details are missing.");
			return;
		}

		// ID of the latest message being replied to.
		const originalMailId =
			latestMail.id ??
			latestMail.mailId ??
			latestMail.mailID ??
			latestMail.mail_id ??
			selectedMail.id ??
			selectedMail.mailId;

		if (!originalMailId) {
			alert("Mail ID is missing.");
			return;
		}

		// All messages in the current thread.
		const allMessages = Array.isArray(selectedMail.messages)
			? selectedMail.messages
			: [];

		// Root thread ID.
		const threadId =
			latestMail.threadId ??
			latestMail.thread_id ??
			selectedMail.threadId ??
			selectedMail.thread_id ??
			originalMailId;

		// Find the original/root message.
		const rootMail =
			allMessages.find((message) =>
				String(
					message.id ??
					message.mailId ??
					message.mail_id
				) === String(threadId)
			) ||
			latestMail.originalMail ||
			selectedMail.originalMail ||
			selectedMail;

		console.log("IMPORTANT LATEST MAIL:", latestMail);
		console.log("IMPORTANT ROOT MAIL:", rootMail);

		// ---------------------------------------------------------
		// FETCH COMPLETE ROOT MAIL DETAILS
		// ---------------------------------------------------------

		let rootMailDetails = rootMail;

		try {
			const rootResponse = await fetch(
				`${API_BASE_URL}/api/mail/${threadId}`,
				{
					method: "GET",
					credentials: "include",
					headers: {
						Accept: "application/json"
					}
				}
			);

			if (rootResponse.ok) {
				const rootPayload = await rootResponse.json();

				rootMailDetails =
					rootPayload?.data ??
					rootPayload?.mail ??
					rootPayload?.mailData ??
					rootPayload;

				console.log(
					"IMPORTANT REPLY - ROOT MAIL FULL DETAILS:",
					rootMailDetails
				);
			} else {
				console.error(
					"Failed to fetch original mail details:",
					rootResponse.status
				);
			}
		} catch (error) {
			console.error(
				"Error fetching original mail details:",
				error
			);
		}

		// ---------------------------------------------------------
		// HELPER: GET FIRST NON-EMPTY VALUE
		// ---------------------------------------------------------

		const firstValue = (...values) =>
			values.find(
				(value) =>
					value !== undefined &&
					value !== null &&
					String(value).trim() !== ""
			) ?? "";

		// ---------------------------------------------------------
		// LOGGED-IN USER
		// ---------------------------------------------------------

		const currentUserId = String(getLoggedInUserId() || "")
			.trim()
			.toLowerCase();

		// ---------------------------------------------------------
		// NORMALIZE RECIPIENT USER IDS
		// ---------------------------------------------------------

		const normalizeRecipients = (value) => {
			if (!value) return [];

			const items = Array.isArray(value)
				? value
				: String(value).split(/[;,]/);

			return items
				.map((item) => {
					if (item && typeof item === "object") {
						return String(
							item.userId ??
							item.recipientUserId ??
							item.user_id ??
							item.user_id_fk ??
							item.id ??
							""
						).trim();
					}

					return String(item).trim();
				})
				.filter(Boolean);
		};

		const toUserIds = [];
		const ccUserIds = [];
		const bccUserIds = [];

		const addUnique = (list, value) => {
			const userId = String(value || "").trim();
			const normalized = userId.toLowerCase();

			if (
				userId &&
				normalized !== currentUserId &&
				!list.some(
					(existing) =>
						existing.toLowerCase() === normalized
				)
			) {
				list.push(userId);
			}
		};

		// ---------------------------------------------------------
		// SENDER OF LATEST MESSAGE
		// ---------------------------------------------------------

		const senderId = String(
			latestMail.senderId ??
			latestMail.sender_id ??
			latestMail.senderUserId ??
			latestMail.fromUserId ??
			latestMail.sender?.userId ??
			""
		).trim();

		// Reply and Reply All: send to the latest message sender.
		if (mode === "REPLY" || mode === "REPLY_ALL") {
			addUnique(toUserIds, senderId);
		}

		// ---------------------------------------------------------
		// REPLY ALL RECIPIENTS
		// ---------------------------------------------------------

		if (mode === "REPLY_ALL") {
			// Original TO recipients.
			normalizeRecipients(
				latestMail.toUserIds ??
				latestMail.toRecipients ??
				latestMail.to ??
				selectedMail.toUserIds ??
				rootMailDetails.toUserIds ??
				rootMail.toUserIds
			).forEach((userId) => {
				addUnique(toUserIds, userId);
			});

			// Original CC recipients.
			normalizeRecipients(
				latestMail.ccUserIds ??
				latestMail.ccRecipients ??
				latestMail.cc ??
				selectedMail.ccUserIds ??
				rootMailDetails.ccUserIds ??
				rootMail.ccUserIds
			).forEach((userId) => {
				if (
					!toUserIds.some(
						(existing) =>
							existing.toLowerCase() === userId.toLowerCase()
					)
				) {
					addUnique(ccUserIds, userId);
				}
			});

			// Original BCC recipients.
			normalizeRecipients(
				latestMail.bccUserIds ??
				latestMail.bccRecipients ??
				latestMail.bcc ??
				selectedMail.bccUserIds ??
				rootMailDetails.bccUserIds ??
				rootMail.bccUserIds
			).forEach((userId) => {
				const normalized = userId.toLowerCase();

				const alreadyInToOrCc =
					toUserIds.some(
						(existing) =>
							existing.toLowerCase() === normalized
					) ||
					ccUserIds.some(
						(existing) =>
							existing.toLowerCase() === normalized
					);

				if (!alreadyInToOrCc) {
					addUnique(bccUserIds, userId);
				}
			});
		}

		// ---------------------------------------------------------
		// SUBJECT
		// ---------------------------------------------------------

		const rawSubject =
			latestMail.subject ||
			selectedMail.subject ||
			"";

		const prefix = mode === "FORWARD" ? "Fwd:" : "Re:";

		const subject = rawSubject.toLowerCase().startsWith(
			prefix.toLowerCase()
		)
			? rawSubject
			: `${prefix} ${rawSubject}`.trim();

		// ---------------------------------------------------------
		// PROJECT DETAILS
		// ROOT MAIL DETAILS HAVE FIRST PRIORITY.
		// ---------------------------------------------------------

		const projectId = firstValue(
			rootMailDetails.projectId,
			rootMailDetails.project_id,
			rootMailDetails.project_id_fk,
			rootMailDetails.projectIdFk,

			rootMail.projectId,
			rootMail.project_id,
			rootMail.project_id_fk,

			latestMail.projectId,
			latestMail.project_id,
			latestMail.project_id_fk,
			latestMail.projectIdFk,

			selectedMail.projectId,
			selectedMail.project_id,
			selectedMail.project_id_fk
		);

		// ---------------------------------------------------------
		// CONTRACT ID
		// ---------------------------------------------------------

		const contractId = firstValue(
			rootMailDetails.contractId,
			rootMailDetails.contract_id,
			rootMailDetails.contract_id_fk,
			rootMailDetails.contractIdFk,
			rootMailDetails.contract?.contractId,
			rootMailDetails.contract?.contract_id,

			rootMail.contractId,
			rootMail.contract_id,
			rootMail.contract_id_fk,
			rootMail.contractIdFk,
			rootMail.contract?.contractId,
			rootMail.contract?.contract_id,

			latestMail.contractId,
			latestMail.contract_id,
			latestMail.contract_id_fk,
			latestMail.contractIdFk,
			latestMail.contract?.contractId,
			latestMail.contract?.contract_id,

			selectedMail.contractId,
			selectedMail.contract_id,
			selectedMail.contract_id_fk,
			selectedMail.contract?.contractId,
			selectedMail.contract?.contract_id
		);

		// ---------------------------------------------------------
		// CONTRACT NAME
		// ---------------------------------------------------------

		const contractName = firstValue(
			rootMailDetails.contractName,
			rootMailDetails.contract_name,
			rootMailDetails.contract?.contractName,
			rootMailDetails.contract?.contract_name,

			rootMail.contractName,
			rootMail.contract_name,
			rootMail.contract?.contractName,

			latestMail.contractName,
			latestMail.contract_name,
			latestMail.contract?.contractName,
			latestMail.contract?.contract_name,

			selectedMail.contractName,
			selectedMail.contract_name,
			selectedMail.contract?.contractName
		);

		// ---------------------------------------------------------
		// CONTRACT SHORT NAME
		// ---------------------------------------------------------

		const contractShortName = firstValue(
			rootMailDetails.contractShortName,
			rootMailDetails.contract_short_name,
			rootMailDetails.contract_shortname,
			rootMailDetails.contract?.contractShortName,
			rootMailDetails.contract?.contract_short_name,

			rootMail.contractShortName,
			rootMail.contract_short_name,
			rootMail.contract?.contractShortName,

			latestMail.contractShortName,
			latestMail.contract_short_name,
			latestMail.contract?.contractShortName,

			selectedMail.contractShortName,
			selectedMail.contract_short_name
		);

		// ---------------------------------------------------------
		// CORRESPONDENCE AND OTHER MAIL METADATA
		// ---------------------------------------------------------

		const referenceId = firstValue(
			rootMailDetails.referenceId,
			rootMailDetails.reference_id,
			rootMail.referenceId,
			latestMail.referenceId,
			selectedMail.referenceId
		);

		const correspondenceLetterNo = firstValue(
			rootMailDetails.correspondenceLetterNo,
			rootMailDetails.correspondence_letter_no,
			rootMailDetails.correspondence_letter_no_fk,

			rootMail.correspondenceLetterNo,
			rootMail.correspondence_letter_no,

			latestMail.correspondenceLetterNo,
			latestMail.correspondence_letter_no,

			selectedMail.correspondenceLetterNo,
			selectedMail.correspondence_letter_no
		);

		const category = firstValue(
			rootMailDetails.category,
			rootMail.category,
			latestMail.category,
			selectedMail.category,
			"Inspection"
		);

		const priority = firstValue(
			rootMailDetails.priority,
			rootMail.priority,
			latestMail.priority,
			selectedMail.priority,
			"NORMAL"
		);

		const requiredResponseValue = firstValue(
			rootMailDetails.requiredResponse,
			rootMailDetails.required_response,
			rootMail.requiredResponse,
			rootMail.required_response,
			latestMail.requiredResponse,
			latestMail.required_response,
			selectedMail.requiredResponse,
			selectedMail.required_response,
			false
		);

		const requiredResponse =
			requiredResponseValue === true ||
			requiredResponseValue === "true" ||
			requiredResponseValue === 1 ||
			requiredResponseValue === "1";

		const responseDate = firstValue(
			rootMailDetails.targetResponseDate,
			rootMailDetails.responseDate,
			rootMailDetails.target_response_date,
			rootMailDetails.response_date,

			rootMail.targetResponseDate,
			rootMail.responseDate,
			rootMail.target_response_date,
			rootMail.response_date,

			latestMail.targetResponseDate,
			latestMail.responseDate,
			latestMail.target_response_date,
			latestMail.response_date,

			selectedMail.targetResponseDate,
			selectedMail.responseDate,
			selectedMail.target_response_date,
			selectedMail.response_date
		);

		// ---------------------------------------------------------
		// ATTACHMENTS
		// ---------------------------------------------------------

		const originalAttachments = Array.isArray(
			latestMail.attachments
		)
			? latestMail.attachments
			: Array.isArray(rootMailDetails.attachments)
				? rootMailDetails.attachments
				: [];

		// ---------------------------------------------------------
		// DEBUG
		// ---------------------------------------------------------

		console.log("IMPORTANT COMPOSE METADATA:", {
			mode,
			originalMailId,
			threadId,
			projectId,
			contractId,
			contractName,
			contractShortName,
			referenceId,
			correspondenceLetterNo,
			category,
			priority,
			requiredResponse,
			responseDate,
			toUserIds,
			ccUserIds,
			bccUserIds,
			rootMailDetails
		});

		// ---------------------------------------------------------
		// NAVIGATE TO COMPOSE
		// ---------------------------------------------------------

		navigate("/mail/composemail", {
			state: {
				composeMode: mode,

				// Disable Project and Contract for Reply / Reply All.
				lockProjectContract:
					mode === "REPLY" || mode === "REPLY_ALL",

				// Threading information.
				originalMailId,

				parentMailId:
					mode === "FORWARD"
						? null
						: originalMailId,

				threadId:
					mode === "FORWARD"
						? null
						: threadId,

				// Recipients.
				toUserIds:
					mode === "FORWARD" ? [] : toUserIds,

				ccUserIds:
					mode === "REPLY_ALL" ? ccUserIds : [],

				bccUserIds:
					mode === "REPLY_ALL" ? bccUserIds : [],

				to:
					mode === "FORWARD"
						? ""
						: toUserIds.join(", "),

				cc:
					mode === "REPLY_ALL"
						? ccUserIds.join(", ")
						: "",

				bcc:
					mode === "REPLY_ALL"
						? bccUserIds.join(", ")
						: "",

				subject,

				body:
					mode === "FORWARD"
						? latestMail.body ||
						latestMail.content ||
						selectedMail.body ||
						""
						: "",

				// Project and Contract.
				projectId,
				contractId,
				contractName,
				contractShortName,

				// Correspondence details.
				referenceId,
				correspondenceLetterNo,
				category,
				priority,
				requiredResponse,
				responseDate,
				targetResponseDate: responseDate,

				// Original attachments.
				originalAttachments
			}
		});

		setShowPreview(false);
		setSelectedMail(null);
		setActionMode(null);
	};
	const handleReply = () => openComposeForMailAction("REPLY");

	const handleReplyAll = () => openComposeForMailAction("REPLY_ALL");

	const handleForward = () => openComposeForMailAction("FORWARD");


	// =========================================================
	// SEND ACTION
	// =========================================================

	const handleActionSend = async () => {

		const latestMail =
			getLatestMessage(selectedMail);

		if (!latestMail?.id) {
			alert("Mail ID is missing.");
			return;
		}

		if (!selectedMail?.id) {
			alert("Mail ID is missing.");
			return;
		}

		const mailId = latestMail.id;
		if (!actionTo.trim()) {
			alert(
				"Recipient email is required."
			);
			return;
		}

		if (!actionBody.trim()) {
			alert(
				"Message is required."
			);
			return;
		}

		try {
			setActionSending(true);

			const requestBody = {
				to:
					convertEmailsToArray(
						actionTo
					),

				cc:
					convertEmailsToArray(
						actionCc
					),

				bcc:
					convertEmailsToArray(
						actionBcc
					),

				subject:
					actionSubject.trim(),

				body:
					actionBody.trim(),

				parentMailId: mailId,
			};

			let endpoint = "";

			if (actionMode === "REPLY") {

				endpoint =
					`${API_BASE_URL}/api/mail/${mailId}/reply`;

			} else if (actionMode === "REPLY_ALL") {

				endpoint =
					`${API_BASE_URL}/api/mail/${mailId}/reply-all`;

			} else if (actionMode === "FORWARD") {

				endpoint =
					`${API_BASE_URL}/api/mail/${mailId}/forward`;

			} else {
				throw new Error(
					"Invalid mail action."
				);
			}

			console.log(
				"ACTION ENDPOINT:",
				endpoint
			);

			console.log(
				"ACTION REQUEST:",
				requestBody
			);

			const response =
				await fetch(
					endpoint,
					{
						method: "POST",
						credentials:
							"include",

						headers: {
							"Content-Type":
								"application/json",

							Accept:
								"application/json",
						},

						body:
							JSON.stringify(
								requestBody
							),
					}
				);

			const responseText =
				await response.text();

			console.log(
				"ACTION RESPONSE:",
				responseText
			);

			if (!response.ok) {
				throw new Error(
					responseText ||
					`Request failed (${response.status})`
				);
			}

			alert(
				actionMode ===
					"REPLY_ALL"
					? "Reply All sent successfully."
					: actionMode ===
						"FORWARD"
						? "Mail forwarded successfully."
						: "Reply sent successfully."
			);

			closeActionComposer();

			await fetchStarred();

		} catch (err) {
			console.error(
				"Action send error:",
				err
			);

			alert(
				err.message ||
				"Failed to send mail."
			);

		} finally {
			setActionSending(false);
		}
	};

	// =========================================================
	// TOGGLE STAR / UNSTAR
	// =========================================================

	const toggleStar = async (
		event,
		mail
	) => {
		if (event) {
			event.stopPropagation();
		}

		if (!mail?.id) {
			console.error(
				"STAR ERROR: Mail ID is missing",
				mail
			);

			alert(
				"Mail ID is missing."
			);

			return;
		}



		try {
			const response =
				await fetch(
					`${API_BASE_URL}/api/mail/${mail.id}/star`,
					{
						method: "PUT",
						credentials:
							"include",

						headers: {
							Accept:
								"application/json",
						},
					}
				);

			const responseText =
				await response.text();


			if (!response.ok) {
				throw new Error(
					responseText ||
					`Failed to update star (${response.status})`
				);
			}

			// -------------------------------------------------
			// BACKEND RETURNS true / false
			// -------------------------------------------------

			let starred;

			try {
				starred =
					JSON.parse(
						responseText
					);
			} catch (parseError) {
				starred =
					responseText
						.trim()
						.toLowerCase() ===
					"true";
			}

			const isStarred =
				starred === true ||
				starred === "true" ||
				starred === 1 ||
				starred === "1";


			// -------------------------------------------------
			// UNSTARRED
			// -------------------------------------------------

			if (!isStarred) {
				console.log(
					"MAIL UNSTARRED"
				);

				console.log(
					"REMOVING FROM STARRED PAGE:",
					mail.id
				);

				setMails((prev) => {
					const updated =
						prev.filter(
							(item) => {
								const normalized =
									normalizeMail(
										item
									);

								return (
									String(
										normalized.id
									) !==
									String(
										mail.id
									)
								);
							}
						);

					console.log(
						"STARRED COUNT AFTER UNSTAR:",
						updated.length
					);

					return updated;
				});

				if (
					selectedMail &&
					String(
						selectedMail.id
					) ===
					String(
						mail.id
					)
				) {
					closePreview();
				}

				return;
			}

			// -------------------------------------------------
			// STARRED TRUE
			// -------------------------------------------------



			setMails((prev) => {
				const updated =
					prev.map(
						(item) => {
							const normalized =
								normalizeMail(
									item
								);

							if (
								String(
									normalized.id
								) ===
								String(
									mail.id
								)
							) {
								return {
									...item,

									starred:
										true,

									isStarred:
										true,

									important:
										true,
								};
							}

							return item;
						}
					);

				console.log(
					"LOCAL STARRED COUNT AFTER STAR:",
					updated.filter(
						(item) =>
							getBooleanValue(
								item,
								[
									"starred",
									"isStarred",
								]
							)
					).length
				);

				return updated;
			});

			// -------------------------------------------------
			// UPDATE SELECTED MAIL
			// -------------------------------------------------

			if (
				selectedMail &&
				String(
					selectedMail.id
				) ===
				String(
					mail.id
				)
			) {
				setSelectedMail(
					(prev) =>
						prev
							? {
								...prev,

								starred:
									true,

								isStarred:
									true,

								important:
									true,
							}
							: prev
				);
			}

		} catch (error) {
			console.error(
				"TOGGLE STAR FAILED:",
				error
			);

			alert(
				error.message ||
				"Failed to update star."
			);
		}
	};

	// =========================================================
	// LOADING
	// =========================================================

	if (loading) {
		return (
			<div className={styles.container}>
				<div className={styles.loading}>
					Loading starred mails...
				</div>
			</div>
		);
	}

	// =========================================================
	// OPEN ATTACHMENT
	// =========================================================

	const openAttachment = async (file) => {
		if (!file) {
			return;
		}

		const attachmentId =
			file?.id ??
			file?.attachmentId ??
			file?.fileId;

		if (!attachmentId) {
			alert("Attachment ID is missing.");
			return;
		}

		try {
			if (previewUrl) {
				URL.revokeObjectURL(previewUrl);
			}

			setPreviewLoading(true);
			setPreviewError("");
			setPreviewAttachment(file);
			setPreviewUrl(null);

			const response = await fetch(
				`${API_BASE_URL}/api/mail/attachment/${attachmentId}`,
				{
					method: "GET",
					credentials: "include",
				}
			);

			if (!response.ok) {
				const errorText =
					await response.text();

				throw new Error(
					errorText ||
					"Unable to load attachment."
				);
			}

			const blob =
				await response.blob();

			const url =
				URL.createObjectURL(blob);

			setPreviewUrl(url);
		} catch (error) {
			console.error(
				"Attachment preview error:",
				error
			);

			setPreviewError(
				error?.message ||
				"Unable to preview attachment."
			);
		} finally {
			setPreviewLoading(false);
		}
	};


	// =========================================================
	// DOWNLOAD ATTACHMENT
	// =========================================================


	const downloadAttachment = (file) => {
		const attachmentId =
			file?.id ??
			file?.attachmentId ??
			file?.fileId;

		if (!attachmentId) {
			alert("Attachment ID is missing.");
			return;
		}

		const fileName =
			file?.fileName ||
			file?.filename ||
			file?.name ||
			"Attachment";

		const downloadUrl =
			`${API_BASE_URL}/api/mail/attachment/${attachmentId}/download`;

		const link = document.createElement("a");

		link.href = downloadUrl;
		link.download = fileName;

		document.body.appendChild(link);
		link.click();
		document.body.removeChild(link);
	};

	// =========================================================
	// CLOSE ATTACHMENT PREVIEW
	// =========================================================

	const closeAttachmentPreview = () => {
		if (previewUrl) {
			URL.revokeObjectURL(previewUrl);
		}

		setPreviewUrl(null);
		setPreviewAttachment(null);
		setPreviewLoading(false);
		setPreviewError("");
	};

	// =========================================================
	// OPEN TRASH MAIL / LOAD FULL DETAILS
	// =========================================================


	const openMail = async (mail) => {

		if (!mail) {
			return;
		}

		const mailId =
			mail?.mailId ??
			mail?.mailID ??
			mail?.mail_id ??
			mail?.id;

		if (mailId == null) {
			alert("Mail ID is missing.");
			return;
		}

		const firstNonEmpty = (...values) =>
			values.find(
				value =>
					value !== null &&
					value !== undefined &&
					String(value).trim() !== ""
			);

		const asArray = (value) =>
			Array.isArray(value) ? value : [];

		try {

			setDetailsLoading(true);
			setError("");

			// -------------------------------------------------
			// FETCH MAIL DETAILS
			// -------------------------------------------------

			const response = await fetch(
				`${API_BASE_URL}/api/mail/${mailId}`,
				{
					method: "GET",
					credentials: "include",
					headers: {
						Accept: "application/json"
					}
				}
			);

			const responseText = await response.text();

			if (!response.ok) {
				throw new Error(
					responseText ||
					`Failed to load mail details (${response.status})`
				);
			}

			const detailPayload = JSON.parse(responseText);

			const fullMail =
				detailPayload?.data ??
				detailPayload;

			// -------------------------------------------------
			// FETCH THREAD MESSAGES
			// -------------------------------------------------

			const threadResponse = await fetch(
				`${API_BASE_URL}/api/mail/${mailId}/thread`,
				{
					method: "GET",
					credentials: "include",
					headers: {
						Accept: "application/json"
					}
				}
			);

			let threadMessages = [];

			if (threadResponse.ok) {

				const threadPayload = await threadResponse.json();

				threadMessages = Array.isArray(threadPayload)
					? threadPayload
					: Array.isArray(threadPayload?.data)
						? threadPayload.data
						: Array.isArray(threadPayload?.messages)
							? threadPayload.messages
							: [];
			}

			console.log(
				"IMPORTANT THREAD API RESPONSE:",
				threadMessages
			);

			// -------------------------------------------------
			// SENDER DETAILS
			// -------------------------------------------------

			const senderId =
				firstNonEmpty(
					fullMail.senderId,
					fullMail.sender_id,
					mail.senderId,
					mail.sender_id
				) ?? "";

			const senderName =
				firstNonEmpty(
					fullMail.senderName,
					fullMail.sender_name,
					mail.senderName,
					mail.sender_name,
					fullMail.sender?.userName,
					mail.sender?.userName
				) ?? "Unknown User";

			// -------------------------------------------------
			// RECIPIENT DETAILS
			// -------------------------------------------------

			const toUserIds = asArray(
				fullMail.toUserIds ??
				mail.toUserIds
			);

			const toUserNames = asArray(
				fullMail.toUserNames ??
				mail.toUserNames
			);

			const ccUserIds = asArray(
				fullMail.ccUserIds ??
				mail.ccUserIds
			);

			const ccUserNames = asArray(
				fullMail.ccUserNames ??
				mail.ccUserNames
			);

			const bccUserIds = asArray(
				fullMail.bccUserIds ??
				mail.bccUserIds
			);

			const bccUserNames = asArray(
				fullMail.bccUserNames ??
				mail.bccUserNames
			);

			// -------------------------------------------------
			// GET ALL THREAD MESSAGES
			// -------------------------------------------------

			const rawMessages =
				threadMessages.length > 0
					? threadMessages
					: (
						Array.isArray(fullMail.messages) &&
							fullMail.messages.length > 0
							? fullMail.messages
							: [fullMail]
					);

			// -------------------------------------------------
			// FIND ORIGINAL / ROOT MAIL
			// -------------------------------------------------

			const threadId =
				fullMail.threadId ??
				fullMail.thread_id ??
				mail.threadId ??
				mail.thread_id ??
				fullMail.id ??
				mailId;


			const rootMail =
				rawMessages.find(message =>
					String(
						message.id ??
						message.mailId ??
						message.mail_id
					) === String(threadId)
				) ||
				fullMail.originalMail ||
				mail.originalMail ||
				fullMail;

			// Fetch the original mail's FULL details.
			// The thread API returns basic message information only.
			let rootMailDetails = rootMail;

			const rootMailId =
				rootMail.id ??
				rootMail.mailId ??
				rootMail.mail_id ??
				threadId;

			if (String(rootMailId) !== String(mailId)) {

				const rootResponse = await fetch(
					`${API_BASE_URL}/api/mail/${rootMailId}`,
					{
						method: "GET",
						credentials: "include",
						headers: {
							Accept: "application/json"
						}
					}
				);

				if (rootResponse.ok) {
					const rootPayload = await rootResponse.json();

					rootMailDetails =
						rootPayload?.data ??
						rootPayload;
				}
			}

			console.log(
				"IMPORTANT ORIGINAL MAIL FULL DETAILS:",
				rootMailDetails
			);


			// -------------------------------------------------
			// HELPER FOR METADATA
			// -------------------------------------------------

			const getMetadata = (...values) =>
				firstNonEmpty(...values) ?? "";

			// -------------------------------------------------
			// PROJECT
			// -------------------------------------------------

			const projectId = getMetadata(
				rootMailDetails.projectId,
				rootMailDetails.project_id,
				rootMailDetails.project_id_fk,
				rootMailDetails.projectIdFk,

				fullMail.projectId,
				fullMail.project_id,
				fullMail.project_id_fk,

				mail.projectId,
				mail.project_id,
				mail.project_id_fk
			);

			const contractId = getMetadata(
				rootMailDetails.contractId,
				rootMailDetails.contract_id,
				rootMailDetails.contract_id_fk,
				rootMailDetails.contractIdFk,

				fullMail.contractId,
				fullMail.contract_id,
				fullMail.contract_id_fk,

				mail.contractId,
				mail.contract_id,
				mail.contract_id_fk
			);

			const contractName = getMetadata(
				rootMailDetails.contractName,
				rootMailDetails.contract_name,
				rootMailDetails.contract?.contractName,

				fullMail.contractName,
				fullMail.contract_name,

				mail.contractName,
				mail.contract_name
			);

			const contractShortName = getMetadata(
				rootMailDetails.contractShortName,
				rootMailDetails.contract_short_name,

				fullMail.contractShortName,
				fullMail.contract_short_name,

				mail.contractShortName,
				mail.contract_short_name
			);

			const correspondenceLetterNo = getMetadata(
				rootMailDetails.correspondenceLetterNo,
				rootMailDetails.correspondence_letter_no,
				rootMailDetails.correspondenceNo,

				fullMail.correspondenceLetterNo,
				fullMail.correspondence_letter_no,
				fullMail.correspondenceNo,

				mail.correspondenceLetterNo,
				mail.correspondence_letter_no,
				mail.correspondenceNo
			);

			const category = getMetadata(
				rootMailDetails.category,
				rootMailDetails.mailCategory,

				fullMail.category,
				fullMail.mailCategory,

				mail.category,
				mail.mailCategory
			);

			const requiredResponse =
				rootMailDetails.requiredResponse ??
				rootMailDetails.required_response ??
				rootMailDetails.responseRequired ??
				rootMailDetails.response_required ??

				fullMail.requiredResponse ??
				fullMail.required_response ??

				mail.requiredResponse ??
				mail.required_response ??
				false;

			const responseDate = getMetadata(
				rootMailDetails.targetResponseDate,
				rootMailDetails.target_response_date,
				rootMailDetails.responseDate,
				rootMailDetails.response_date,

				fullMail.targetResponseDate,
				fullMail.target_response_date,
				fullMail.responseDate,
				fullMail.response_date,

				mail.targetResponseDate,
				mail.target_response_date,
				mail.responseDate,
				mail.response_date
			) || null;


			// -------------------------------------------------
			// NORMALIZE THREAD MESSAGES
			// -------------------------------------------------

			const messages = rawMessages.map((message) => {

				const messageSenderId =
					firstNonEmpty(
						message.senderId,
						message.sender_id,
						message.senderUserId
					) ?? "";

				const messageSenderName =
					firstNonEmpty(
						message.senderName,
						message.sender_name,
						message.sender?.userName,
						message.from,
						messageSenderId
					) ?? "Unknown User";

				const messageId = String(
					message.id ??
					message.mailId ??
					message.mail_id ??
					""
				);

				const selectedDetailId = String(
					fullMail.id ??
					fullMail.mailId ??
					mailId
				);

				const isSelectedDetail =
					messageId === selectedDetailId;

				return {

					...message,

					id:
						message.id ??
						message.mailId ??
						message.mail_id,

					senderId: messageSenderId,
					senderName: messageSenderName,

					toUserIds: asArray(
						message.toUserIds ??
						(isSelectedDetail ? toUserIds : [])
					),

					toUserNames: asArray(
						message.toUserNames ??
						(isSelectedDetail ? toUserNames : [])
					),

					ccUserIds: asArray(
						message.ccUserIds ??
						(isSelectedDetail ? ccUserIds : [])
					),

					ccUserNames: asArray(
						message.ccUserNames ??
						(isSelectedDetail ? ccUserNames : [])
					),

					bccUserIds: asArray(
						message.bccUserIds ??
						(isSelectedDetail ? bccUserIds : [])
					),

					bccUserNames: asArray(
						message.bccUserNames ??
						(isSelectedDetail ? bccUserNames : [])
					),

					correspondenceLetterNo:
						firstNonEmpty(
							message.correspondenceLetterNo,
							message.correspondence_letter_no,
							message.correspondenceNo,
							message.correspondenceNumber
						) ?? "",

					projectId:
						message.projectId ??
						message.project_id ??
						message.project_id_fk ??
						projectId,

					contractId:
						message.contractId ??
						message.contract_id ??
						message.contract_id_fk ??
						contractId,

					contractName:
						message.contractName ??
						message.contract_name ??
						contractName,

					contractShortName:
						message.contractShortName ??
						message.contract_short_name ??
						contractShortName,

					category:
						message.category ??
						message.mailCategory ??
						category,

					requiredResponse:
						message.requiredResponse ??
						message.required_response ??
						requiredResponse,

					responseDate:
						message.responseDate ??
						message.response_date ??
						message.targetResponseDate ??
						responseDate,

					targetResponseDate:
						message.targetResponseDate ??
						message.target_response_date ??
						message.responseDate ??
						responseDate
				};
			});

			// -------------------------------------------------
			// BUILD COMPLETE MAIL
			// -------------------------------------------------

			const completeMail = {

				...mail,
				...fullMail,

				id: fullMail.id ?? mailId,
				mailId: fullMail.id ?? mailId,

				subject:
					fullMail.subject ??
					mail.subject ??
					"",

				body:
					fullMail.body ??
					mail.body ??
					"",

				senderId,
				senderName,

				// Sender name only.
				from: senderName,

				toUserIds,
				toUserNames,

				ccUserIds,
				ccUserNames,

				bccUserIds,
				bccUserNames,

				referenceId:
					fullMail.referenceId ??
					mail.referenceId ??
					"",

				// Project and contract.
				projectId,
				contractId,
				contractName,
				contractShortName,

				// Correspondence.
				correspondenceLetterNo,

				// Category and priority.
				category,

				priority:
					fullMail.priority ??
					mail.priority ??
					"NORMAL",

				// Response settings.
				requiredResponse,
				responseDate,
				targetResponseDate: responseDate,

				tags: Array.isArray(fullMail.tags)
					? fullMail.tags
					: asArray(mail.tags),

				attachments: Array.isArray(fullMail.attachments)
					? fullMail.attachments
					: asArray(mail.attachments),

				repositoryDocuments:
					fullMail.repositoryDocuments ??
					mail.repositoryDocuments ??
					[],

				linkedDocuments:
					fullMail.linkedDocuments ??
					mail.linkedDocuments ??
					[],

				threadId,

				messages
			};

			console.log("IMPORTANT ROOT MAIL:", rootMail);

			console.log("IMPORTANT COMPLETE METADATA:", {
				projectId,
				contractId,
				contractName,
				contractShortName,
				correspondenceLetterNo,
				category,
				requiredResponse,
				responseDate
			});

			console.log("NORMALIZED MAIL:", completeMail);
			console.log("NORMALIZED THREAD MESSAGES:", messages);

			setSelectedMail(completeMail);
			setShowPreview(true);

		} catch (error) {

			console.error("Failed to open mail:", error);

			setError(
				error?.message ||
				"Failed to load mail details."
			);

		} finally {

			setDetailsLoading(false);
		}
	};





	// =========================================================
	// PREVIEW
	// =========================================================

	if (showPreview && selectedMail) {

		const latestMail =
			getLatestMessage(selectedMail);

		const sentDate = formatDate(
			latestMail?.sentAt ||
			latestMail?.createdAt
		);

		const threadMessages =
			Array.isArray(selectedMail.messages) &&
				selectedMail.messages.length > 0
				? selectedMail.messages
				: [selectedMail];

		return (
			<div className={styles.container}>

				{/* =====================================================
                PREVIEW HEADER
            ===================================================== */}

				<div className={styles.previewHeader}>

					<button
						className={styles.backButton}
						onClick={closePreview}
					>
						<ChevronLeft size={20} />
						Back to Starred
					</button>

					<div className={styles.previewActions}>

						{/* REPLY */}
						<button
							onClick={handleReply}
							title="Reply"
						>
							<Reply size={18} />
						</button>

						{/* REPLY ALL */}
						<button
							onClick={handleReplyAll}
							title="Reply All"
						>
							<ReplyAll size={18} />
						</button>

						{/* FORWARD */}
						<button
							onClick={handleForward}
							title="Forward"
						>
							<Forward size={18} />
						</button>

						{/* STAR */}
						<button
							onClick={(event) =>
								toggleStar(
									event,
									latestMail
								)
							}
							title={
								selectedMail.starred
									? "Remove Star"
									: "Star"
							}
						>
							<Star
								size={18}
								fill={
									selectedMail.starred
										? "#fbbf24"
										: "none"
								}
								stroke="#fbbf24"
							/>
						</button>

					</div>
				</div>

				{/* =====================================================
                MAIL DETAIL
            ===================================================== */}

				<div className={styles.mailDetail}>

					{/* =================================================
                    SUBJECT
                ================================================= */}

					<div className={styles.subjectRow}>

						<div>

							<h2>
								{latestMail?.subject ||
									selectedMail.subject ||
									"(No Subject)"}

								{threadMessages.length > 1 && (
									<span
										className={
											styles.previewThreadCount
										}
									>
										({threadMessages.length})
									</span>
								)}
							</h2>

							{latestMail?.referenceId && (
								<div
									className={
										styles.reference
									}
								>
									Reference:{" "}
									{latestMail.referenceId}
								</div>
							)}

						</div>

						<Star
							size={22}
							fill={
								selectedMail.starred
									? "#fbbf24"
									: "none"
							}
							stroke="#fbbf24"
						/>

					</div>

					{/* =====================================================
    MAIL DETAILS
===================================================== */}

					<div
						className={styles.mailDetailsSection}
						style={{
							padding: "14px 18px",
							borderBottom: "1px solid #e5e7eb",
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

							{/* REFERENCE ID */}
							<div>
								<strong>Reference ID:</strong>

								<div
									style={{
										marginTop: "3px",
										color: "#4b5563",
									}}
								>
									{selectedMail.referenceId || "-"}
								</div>
							</div>

							<div>
								<strong>Correspondence No.:</strong>
								<div
									style={{
										marginTop: "3px",
										color: "#4b5563",
									}}
								>
									{selectedMail?.correspondenceLetterNo ||
										selectedMail?.correspondenceNo ||
										selectedMail?.correspondenceNumber ||
										"-"}
								</div>
							</div>

							{/* CATEGORY */}
							<div>
								<strong>Category:</strong>

								<div
									style={{
										marginTop: "3px",
										color: "#4b5563",
									}}
								>
									{selectedMail.category || "-"}
								</div>
							</div>

							{/* PRIORITY */}
							<div>
								<strong>Priority:</strong>

								<div
									style={{
										marginTop: "3px",
										color: "#4b5563",
										fontWeight: 600,
									}}
								>
									{selectedMail.priority || "NORMAL"}
								</div>
							</div>

							{/* RESPONSE REQUIRED */}
							<div>
								<strong>Response Required:</strong>

								<div
									style={{
										marginTop: "3px",
										color: "#4b5563",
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
											marginTop: "3px",
											color: "#4b5563",
										}}
									>
										{formatResponseDate(
											selectedMail.responseDate
										) || "-"}
									</div>
								</div>
							)}

						</div>

						{/* TO */}
						<div style={{ marginTop: "12px", fontSize: "13px" }}>
							<strong>To:</strong>

							<div style={{ marginTop: "3px", color: "#4b5563" }}>
								{(selectedMail.toUserIds || []).length > 0
									? selectedMail.toUserIds.map((id, index) => (
										<div key={id}>
											{selectedMail.toUserNames?.[index] || id}
											{" ("}{id}{")"}
										</div>
									))
									: "-"}
							</div>
						</div>
						{/* CC */}
						{/* CC */}
						{(selectedMail.ccUserIds || []).length > 0 && (
							<div style={{ marginTop: "8px", fontSize: "13px" }}>
								<strong>CC:</strong>

								<div style={{ marginTop: "3px", color: "#4b5563" }}>
									{selectedMail.ccUserIds.map((id, index) => (
										<div key={id}>
											{selectedMail.ccUserNames?.[index] || id}
											{" ("}{id}{")"}
										</div>
									))}
								</div>
							</div>
						)}

						{/* BCC */}
						{(selectedMail.bccUserIds || []).length > 0 && (
							<div style={{ marginTop: "8px", fontSize: "13px" }}>
								<strong>BCC:</strong>

								<div style={{ marginTop: "3px", color: "#4b5563" }}>
									{selectedMail.bccUserIds.map((id, index) => (
										<div key={id}>
											{selectedMail.bccUserNames?.[index] || id}
											{" ("}{id}{")"}
										</div>
									))}
								</div>
							</div>
						)}
					</div>

					{/* =====================================================
											    TAGS
											===================================================== */}

					{selectedMail.tags &&
						selectedMail.tags.length > 0 && (
							<div
								className={styles.tagSection}
							>
								{selectedMail.tags.map(
									(tag, index) => (
										<span
											key={`${tag}-${index}`}
											className={
												styles.previewTag
											}
										>
											#{tag}
										</span>
									)
								)}
							</div>
						)}


					{/* =================================================
                    THREAD
                ================================================= */}

					<div
						className={
							styles.threadContainer
						}
					>

						{threadMessages.map((message, index) => {
							const messageId =
								message.mailId ||
								message.mailID ||
								message.mail_id ||
								message.id ||
								index;

							const messageDate = formatMessageDate(
								message.sentAt || message.createdAt
							);
							const senderId =
								message.senderId || "-";
							const senderName =
								message.senderName ||
								message.sender_name ||
								message.from ||
								message.sender?.userName ||
								message.sender?.userName ||
								"Unknown User";

							// Latest message is expanded by default
							const isLatest =
								index === threadMessages.length - 1;

							const isExpanded =
								expandedMessages[messageId] !== undefined
									? expandedMessages[messageId]
									: isLatest;

							return (
								<div
									key={messageId}
									className={`${styles.threadMessage} ${isExpanded
										? styles.latestMessage
										: styles.collapsedMessage
										}`}
								>
									{/* =========================================
                MESSAGE HEADER
            ========================================= */}
									<div
										className={styles.threadMessageHeader}
										onClick={() =>
											toggleMessage(messageId)
										}
									>
										<div className={styles.senderSection}>
											<div className={styles.senderAvatar}>
												{senderName.charAt(0).toUpperCase()}
											</div>

											<div>
												<div className={styles.senderName}>
													{senderName}
												</div>

												<div className={styles.messageTo}>
													User ID: {senderId}
												</div>

												{/* Show recipient when expanded */}
												{isExpanded && (
													<>
														<div className={styles.messageTo}>
															To: {(message.toUserIds || []).length > 0
																? message.toUserIds.map((id, index) => (
																	<span key={id}>
																		{index > 0 ? ", " : ""}
																		{message.toUserNames?.[index] || id} ({id})
																	</span>
																))
																: "-"}
														</div>

														{message.cc &&
															convertEmailsToArray(
																message.cc
															).length > 0 && (
																<div
																	className={
																		styles.messageTo
																	}
																>
																	CC:{" "}
																	{formatEmailList(
																		message.cc
																	)}
																</div>
															)}

														{message.bcc &&
															convertEmailsToArray(
																message.bcc
															).length > 0 && (
																<div
																	className={
																		styles.messageTo
																	}
																>
																	BCC:{" "}
																	{formatEmailList(
																		message.bcc
																	)}
																</div>
															)}
													</>
												)}
											</div>
										</div>

										<div
											className={
												styles.messageHeaderRight
											}
										>
											{message.mailAction && (
												<span
													className={
														styles.messageAction
													}
												>
													{message.mailAction}
												</span>
											)}

											<span
												className={
													styles.messageDate
												}
											>
												{messageDate.date}{" "}
												{messageDate.time}
											</span>

											<Star
												size={17}
												fill={
													message.starred
														? "#fbbf24"
														: "none"
												}
												stroke="#fbbf24"
												onClick={(event) => {
													event.stopPropagation();
													toggleStar(
														event,
														message
													);
												}}
											/>

											<span
												className={
													styles.expandIcon
												}
											>
												{isExpanded ? "⌃" : "⌄"}
											</span>
										</div>
									</div>

									{/* =========================================
							                MESSAGE BODY
							            ========================================= */}
									{isExpanded && (
										<div className={styles.threadBody}>
											<div
												dangerouslySetInnerHTML={{
													__html:
														message.body ||
														"<p></p>",
												}}
											/>
											{/* ATTACHMENTS */}
											{message.attachments?.length > 0 && (
												<div className={styles.attachmentSection}>
													<h4>Attachments</h4>

													<div className={styles.attachments}>
														{message.attachments.map((file, fileIndex) => (
															<div
																key={file.id || fileIndex}
																className={styles.attachmentCard}
																onClick={() => openAttachment(file)}
																title="Click to view"
															>
																<div className={styles.fileIcon}>
																	📄
																</div>

																<div className={styles.fileNameWrapper}>
																	<div className={styles.fileName}>
																		{file.fileName ||
																			file.name ||
																			"Attachment"}
																	</div>

																	{/* DOWNLOAD ICON */}
																	<button
																		type="button"
																		className={styles.downloadButton}
																		title="Download"
																		onClick={(event) => {
																			event.stopPropagation();
																			downloadAttachment(file);
																		}}
																	>
																		<Download size={16} />
																	</button>
																</div>
															</div>
														))}
													</div>
												</div>
											)}


										</div>
									)}
								</div>
							);
						})}

					</div>

					{/* =================================================
                    THREAD INFORMATION
                ================================================= */}

					{	/*	<div className={styles.infoGrid}>

						{latestMail?.category && (
							<div
								className={
									styles.infoItem
								}
							>
								<span>
									Category
								</span>

								<strong>
									{latestMail.category}
								</strong>
							</div>
						)}

						<div
							className={
								styles.infoItem
							}
						>
							<span>
								Priority
							</span>

							<strong>
								{latestMail?.priority ||
									selectedMail.priority ||
									"NORMAL"}
							</strong>
						</div>

						<div
							className={
								styles.infoItem
							}
						>
							<span>
								Required Response
							</span>

							<strong>
								{latestMail?.requiredResponse
									? "Yes"
									: "No"}
							</strong>
						</div>

						{latestMail?.responseDate && (
							<div
								className={
									styles.infoItem
								}
							>
								<span>
									Response Date
								</span>

								<strong>
									{formatResponseDate(
										latestMail.responseDate
									)}
								</strong>
							</div>
						)}

					</div>*/}


					{/* =================================================
                    BOTTOM ACTIONS
                ================================================= */}

					{!actionMode && (
						<div
							className={
								styles.bottomActions
							}
						>

							<button
								onClick={
									handleReply
								}
							>
								<Reply size={17} />
								Reply
							</button>

							<button
								onClick={
									handleReplyAll
								}
							>
								<ReplyAll size={17} />
								Reply All
							</button>

							<button
								onClick={
									handleForward
								}
							>
								<Forward size={17} />
								Forward
							</button>

						</div>
					)}

				</div>
			</div>
		);
	}

	// =========================================================
	// LIST VIEW
	// =========================================================

	return (
		<div className={styles.container}>

			{/* =====================================================
            HEADER
        ===================================================== */}

			<div className={styles.header}>

				<div>
					<h1>
						Starred
					</h1>

					<span>
						{filteredMails.length}{" "}
						starred{" "}
						{filteredMails.length === 1
							? "thread"
							: "threads"}
					</span>
				</div>

				<div
					className={
						styles.headerActions
					}
				>

					<button
						onClick={
							fetchStarred
						}
						title="Refresh"
					>
						<RefreshCw size={17} />
					</button>

					<button
						title="Filter"
					>
						<Filter size={17} />
					</button>

				</div>

			</div>

			{/* =====================================================
            SEARCH
        ===================================================== */}

			<div
				className={
					styles.searchBar
				}
			>

				<input
					value={search}
					onChange={(e) =>
						setSearch(
							e.target.value
						)
					}
					placeholder="Search starred mails..."
				/>

			</div>

			{/* =====================================================
            ERROR
        ===================================================== */}

			{error && (
				<div
					className={
						styles.error
					}
				>
					{error}
				</div>
			)}

			{/* =====================================================
            EMPTY
        ===================================================== */}

			{filteredMails.length === 0 ? (

				<div
					className={
						styles.empty
					}
				>

					<Star size={42} />

					<h3>
						No starred mails
					</h3>

					<p>
						Mails that you star
						will appear here.
					</p>

				</div>

			) : (

				/* =================================================
				   THREAD LIST
				================================================= */

				<div
					className={
						styles.mailList
					}
				>

					{filteredMails.map(
						(thread) => {

							const latest =
								getLatestMessage(
									thread
								);

							const date =
								formatDate(
									latest?.sentAt ||
									latest?.createdAt
								);

							const messageCount =
								thread.messages?.length ||
								thread.messageCount ||
								1;

							return (

								<div
									key={
										thread.threadId ||
										thread.id
									}
									className={
										styles.mailRow
									}
									onClick={() =>
										openMail(
											thread
										)
									}
								>

									{/* =================================
                                    STAR
                                ================================= */}

									<div
										className={
											styles.rowStar
										}
									>

										<Star
											size={17}
											fill={
												thread.starred
													? "#fbbf24"
													: "none"
											}
											stroke="#fbbf24"
											onClick={(event) =>
												toggleStar(
													event,
													latest
												)
											}
										/>

									</div>

									{/* =================================
                                    SENDER
                                ================================= */}

									<div
										className={
											styles.sender
										}
									>
										<div>
											<strong>
												{latest?.senderName || "Unknown User"}
											</strong>

											<div style={{ fontSize: "11px", color: "#6b7280" }}>
												{latest?.senderId || "-"}
											</div>
										</div>
									</div>

									{/* =================================
                                    SUBJECT + THREAD COUNT
                                ================================= */}

									<div
										className={
											styles.subject
										}
									>

										<strong>
											{latest?.subject ||
												"(No Subject)"}

											{messageCount > 1 && (
												<span
													className={
														styles.threadCount
													}
												>
													({messageCount})
												</span>
											)}
										</strong>

										<span>
											{" "}
											-{" "}
											{latest?.preview ||
												getPreview(
													latest?.body
												)}
										</span>

									</div>

									{/* =================================
                                    RIGHT SIDE
                                ================================= */}

									<div
										className={
											styles.rowRight
										}
									>

										{/* ATTACHMENT */}

										{latest?.attachments
											?.length > 0 && (
												<Paperclip
													size={15}
												/>
											)}

										{/* THREAD COUNT */}

										{messageCount > 1 && (
											<span
												className={
													styles.rowThreadCount
												}
											>
												{messageCount}
											</span>
										)}

										{/* STAR */}

										<Star
											size={16}
											fill={
												thread.starred
													? "#fbbf24"
													: "none"
											}
											stroke="#fbbf24"
										/>

										{/* DATE */}

										<span>
											{date.date}
										</span>

									</div>

								</div>
							);
						}
					)}

				</div>
			)}
			{/* =====================================================
    ATTACHMENT PREVIEW
===================================================== */}

			{previewAttachment && (
				<div className={styles.attachmentPreviewOverlay}>

					<div className={styles.attachmentPreviewContainer}>

						{/* HEADER */}
						<div className={styles.attachmentPreviewHeader}>

							<div className={styles.attachmentPreviewTitle}>
								<Paperclip size={17} />

								<span>
									{previewAttachment.fileName ||
										previewAttachment.filename ||
										previewAttachment.name ||
										"Attachment"}
								</span>
							</div>

							<div className={styles.attachmentPreviewActions}>

								{/* DOWNLOAD */}
								<button
									type="button"
									className={styles.previewActionButton}
									title="Download"
									onClick={() =>
										downloadAttachment(previewAttachment)
									}
								>
									<Download size={18} />
								</button>

								{/* CLOSE */}
								<button
									type="button"
									className={styles.previewActionButton}
									title="Close"
									onClick={closeAttachmentPreview}
								>
									<X size={19} />
								</button>

							</div>
						</div>

						{/* BODY */}
						<div className={styles.attachmentPreviewBody}>

							{previewLoading && (
								<div className={styles.attachmentPreviewLoading}>
									Loading attachment...
								</div>
							)}

							{previewError && !previewLoading && (
								<div className={styles.attachmentPreviewError}>
									{previewError}
								</div>
							)}

							{!previewLoading &&
								!previewError &&
								previewUrl && (
									<>
										{(
											previewAttachment?.fileType ||
											previewAttachment?.mimeType ||
											""
										).toLowerCase().startsWith("image/") ? (

											<img
												src={previewUrl}
												alt={
													previewAttachment.fileName ||
													"Attachment"
												}
												className={styles.attachmentPreviewImage}
											/>

										) : (

											<iframe
												src={previewUrl}
												title={
													previewAttachment.fileName ||
													"Attachment"
												}
												className={styles.attachmentPreviewFrame}
											/>

										)}
									</>
								)}

						</div>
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
