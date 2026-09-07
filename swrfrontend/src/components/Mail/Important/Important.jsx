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
} from "lucide-react";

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

	const getPreview = (body) => {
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

		const createdAt =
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

		const sentAt =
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



		// -----------------------------------------------------
		// RESPONSE DATE
		// -----------------------------------------------------

		const responseDate =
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
	// OPEN MAIL
	// =========================================================

	const openMail = (mail) => {
		console.log(
			"OPEN STARRED MAIL:",
			{
				id: mail.id,
				starred: mail.starred,
				subject: mail.subject,
			}
		);

		setSelectedMail(mail);
		setShowPreview(true);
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

	// =========================================================
	// REPLY
	// =========================================================

	const handleReply = () => {

		if (!selectedMail) {
			return;
		}

		const latestMail =
			getLatestMessage(selectedMail);

		if (!latestMail?.id) {
			alert("Mail ID is missing.");
			return;
		}

		const senderEmail =
			getSenderEmail(latestMail);

		setActionMode("REPLY");

		setActionTo(
			senderEmail || ""
		);

		setActionCc("");
		setActionBcc("");

		setActionSubject(
			latestMail.subject?.startsWith("Re:")
				? latestMail.subject
				: `Re: ${latestMail.subject || ""}`
		);

		setActionBody("");

		prepareQuotedMail(
			latestMail
		);
	};
	// =========================================================
	// REPLY ALL
	// =========================================================

	const handleReplyAll = () => {
		if (!selectedMail) {
			return;
		}


		const latestMail =
			getLatestMessage(selectedMail);

		if (!latestMail?.id) {
			alert("Mail ID is missing.");
			return;
		}

		const currentUserEmail =
			getLoggedInUserEmail()
				.trim()
				.toLowerCase();

		const senderEmail =
			getSenderEmail(
				selectedMail
			);

		const toList =
			convertEmailsToArray(
				selectedMail.to
			);

		const ccList =
			convertEmailsToArray(
				selectedMail.cc
			);

		const recipients = [
			senderEmail,
			...toList,
		].filter(Boolean);

		const uniqueTo = [
			...new Set(
				recipients
					.map((email) =>
						email.trim()
					)
					.filter(
						(email) =>
							email
								.toLowerCase() !==
							currentUserEmail
					)
			),
		];

		const uniqueCc = [
			...new Set(
				ccList
					.map((email) =>
						email.trim()
					)
					.filter(
						(email) =>
							email
								.toLowerCase() !==
							currentUserEmail
					)
			),
		];

		console.log(
			"REPLY ALL TO:",
			uniqueTo
		);

		console.log(
			"REPLY ALL CC:",
			uniqueCc
		);

		setActionMode(
			"REPLY_ALL"
		);

		setActionTo(
			uniqueTo.join(", ")
		);

		setActionCc(
			uniqueCc.join(", ")
		);

		setActionBcc("");

		setActionSubject(
			selectedMail.subject?.startsWith(
				"Re:"
			)
				? selectedMail.subject
				: `Re: ${selectedMail.subject ||
				""
				}`
		);

		setActionBody("");

		prepareQuotedMail(
			selectedMail
		);
	};

	// =========================================================
	// FORWARD
	// =========================================================

	const handleForward = () => {
		if (!selectedMail) {
			return;
		}

		const latestMail =
			getLatestMessage(selectedMail);

		if (!latestMail?.id) {
			alert("Mail ID is missing.");
			return;
		}

		setActionMode("FORWARD");

		setActionTo("");
		setActionCc("");
		setActionBcc("");

		setActionSubject(
			selectedMail.subject?.startsWith(
				"Fwd:"
			)
				? selectedMail.subject
				: `Fwd: ${selectedMail.subject ||
				""
				}`
		);

		setActionBody("");

		prepareQuotedMail(
			selectedMail
		);
	};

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

		console.log(
			"========================================"
		);

		console.log(
			"STAR CLICKED"
		);

		console.log(
			"MAIL ID:",
			mail.id
		);

		console.log(
			"CURRENT FRONTEND STARRED:",
			mail.starred
		);

		console.log(
			"CURRENT FRONTEND STARRED TYPE:",
			typeof mail.starred
		);

		console.log(
			"========================================"
		);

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

			console.log(
				"========================================"
			);

			console.log(
				"STAR API RESPONSE"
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

			console.log(
				"========================================"
			);

			console.log(
				"STAR STATUS AFTER API"
			);

			console.log(
				"MAIL ID:",
				mail.id
			);

			console.log(
				"BACKEND STARRED:",
				starred
			);

			console.log(
				"BACKEND STARRED TYPE:",
				typeof starred
			);

			console.log(
				"FINAL STARRED BOOLEAN:",
				isStarred
			);

			console.log(
				"========================================"
			);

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

			console.log(
				"MAIL IS STARRED = TRUE"
			);

			console.log(
				"UPDATING FRONTEND STATE:",
				mail.id
			);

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

                {/* =================================================
                    THREAD
                ================================================= */}

                <div
                    className={
                        styles.threadContainer
                    }
                >

                    {threadMessages.map(
                        (message, index) => {

                            const messageDate =
                                formatDate(
                                    message.sentAt ||
                                    message.createdAt
                                );

                            const sender =
                                message.senderEmail ||
                                message.from ||
                                message.senderId ||
                                "Unknown sender";

                            const isLatest =
                                index ===
                                threadMessages.length - 1;

                            return (
                                <div
                                    key={
                                        message.id ||
                                        message.mailId ||
                                        index
                                    }
                                    className={
                                        isLatest
                                            ? `${styles.threadMessage} ${styles.latestMessage}`
                                            : styles.threadMessage
                                    }
                                >

                                    {/* =================================
                                        MESSAGE HEADER
                                    ================================= */}

                                    <div
                                        className={
                                            styles.threadMessageHeader
                                        }
                                    >

                                        <div
                                            className={
                                                styles.senderSection
                                            }
                                        >

                                            <div
                                                className={
                                                    styles.senderAvatar
                                                }
                                            >
                                                {sender
                                                    .charAt(0)
                                                    .toUpperCase()}
                                            </div>

                                            <div>

                                                <div
                                                    className={
                                                        styles.senderName
                                                    }
                                                >
                                                    {sender}
                                                </div>

                                                <div
                                                    className={
                                                        styles.messageTo
                                                    }
                                                >
                                                    To:{" "}
                                                    {formatEmailList(
                                                        message.to
                                                    )}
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

                                        </div>

                                    </div>

                                    {/* =================================
                                        MESSAGE BODY
                                    ================================= */}

                                    <div
                                        className={
                                            styles.threadBody
                                        }
                                        dangerouslySetInnerHTML={{
                                            __html:
                                                message.body ||
                                                "<p></p>",
                                        }}
                                    />

                                    {/* =================================
                                        MESSAGE ATTACHMENTS
                                    ================================= */}

                                    {message.attachments?.length >
                                        0 && (
                                        <div
                                            className={
                                                styles.threadAttachments
                                            }
                                        >

                                            <div
                                                className={
                                                    styles.sectionTitle
                                                }
                                            >
                                                Attachments
                                            </div>

                                            <div
                                                className={
                                                    styles.attachments
                                                }
                                            >

                                                {message.attachments.map(
                                                    (
                                                        attachment,
                                                        attachmentIndex
                                                    ) => (
                                                        <div
                                                            key={
                                                                attachment.id ||
                                                                attachmentIndex
                                                            }
                                                            className={
                                                                styles.attachmentItem
                                                            }
                                                        >

                                                            <Paperclip
                                                                size={17}
                                                            />

                                                            <span>
                                                                {attachment.fileName ||
                                                                    attachment.filename ||
                                                                    attachment.name ||
                                                                    `Attachment ${
                                                                        attachmentIndex +
                                                                        1
                                                                    }`}
                                                            </span>

                                                        </div>
                                                    )
                                                )}

                                            </div>

                                        </div>
                                    )}

                                    {/* =================================
                                        REPOSITORY DOCUMENTS
                                    ================================= */}

                                    {message.repositoryDocumentIds
                                        ?.length > 0 && (
                                        <div
                                            className={
                                                styles.detailSection
                                            }
                                        >

                                            <div
                                                className={
                                                    styles.sectionTitle
                                                }
                                            >
                                                Repository Documents
                                            </div>

                                            <div
                                                className={
                                                    styles.documentList
                                                }
                                            >

                                                {message.repositoryDocumentIds.map(
                                                    (
                                                        id,
                                                        documentIndex
                                                    ) => (
                                                        <div
                                                            key={
                                                                documentIndex
                                                            }
                                                            className={
                                                                styles.documentItem
                                                            }
                                                        >
                                                            Document ID:{" "}
                                                            {id}
                                                        </div>
                                                    )
                                                )}

                                            </div>

                                        </div>
                                    )}

                                    {/* =================================
                                        LINKED DOCUMENTS
                                    ================================= */}

                                    {message.linkedDocumentIds
                                        ?.length > 0 && (
                                        <div
                                            className={
                                                styles.detailSection
                                            }
                                        >

                                            <div
                                                className={
                                                    styles.sectionTitle
                                                }
                                            >
                                                Linked Documents
                                            </div>

                                            <div
                                                className={
                                                    styles.documentList
                                                }
                                            >

                                                {message.linkedDocumentIds.map(
                                                    (
                                                        id,
                                                        documentIndex
                                                    ) => (
                                                        <div
                                                            key={
                                                                documentIndex
                                                            }
                                                            className={
                                                                styles.documentItem
                                                            }
                                                        >
                                                            Document ID:{" "}
                                                            {id}
                                                        </div>
                                                    )
                                                )}

                                            </div>

                                        </div>
                                    )}

                                    {/* =================================
                                        MESSAGE DIVIDER
                                    ================================= */}

                                    {index <
                                        threadMessages.length - 1 && (
                                        <div
                                            className={
                                                styles.threadDivider
                                            }
                                        />
                                    )}

                                </div>
                            );
                        }
                    )}

                </div>

                {/* =================================================
                    THREAD INFORMATION
                ================================================= */}

                <div className={styles.infoGrid}>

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

                </div>

                {/* =================================================
                    TAGS
                ================================================= */}

                {latestMail?.tags?.length > 0 && (
                    <div
                        className={
                            styles.detailSection
                        }
                    >

                        <div
                            className={
                                styles.sectionTitle
                            }
                        >
                            Tags
                        </div>

                        <div
                            className={
                                styles.tags
                            }
                        >

                            {latestMail.tags.map(
                                (
                                    tag,
                                    index
                                ) => (
                                    <span
                                        key={index}
                                        className={
                                            styles.tag
                                        }
                                    >
                                        #{tag}
                                    </span>
                                )
                            )}

                        </div>

                    </div>
                )}

                {/* =================================================
                    ACTION COMPOSER
                ================================================= */}

                {actionMode && (
                    <div
                        className={
                            styles.actionComposer
                        }
                    >

                        <div
                            className={
                                styles.actionHeader
                            }
                        >

                            <strong>
                                {actionMode ===
                                "REPLY"
                                    ? "Reply"
                                    : actionMode ===
                                      "REPLY_ALL"
                                    ? "Reply All"
                                    : "Forward"}
                            </strong>

                            <button
                                onClick={
                                    closeActionComposer
                                }
                            >
                                <X size={18} />
                            </button>

                        </div>

                        <div
                            className={
                                styles.actionFields
                            }
                        >

                            <input
                                value={actionTo}
                                onChange={(e) =>
                                    setActionTo(
                                        e.target.value
                                    )
                                }
                                placeholder="To"
                            />

                            <input
                                value={actionCc}
                                onChange={(e) =>
                                    setActionCc(
                                        e.target.value
                                    )
                                }
                                placeholder="Cc"
                            />

                            <input
                                value={actionBcc}
                                onChange={(e) =>
                                    setActionBcc(
                                        e.target.value
                                    )
                                }
                                placeholder="Bcc"
                            />

                            <input
                                value={actionSubject}
                                onChange={(e) =>
                                    setActionSubject(
                                        e.target.value
                                    )
                                }
                                placeholder="Subject"
                            />

                            <textarea
                                value={actionBody}
                                onChange={(e) =>
                                    setActionBody(
                                        e.target.value
                                    )
                                }
                                placeholder="Write your message..."
                                rows={8}
                            />

                        </div>

                        {/* QUOTED MAIL */}

                        {quotedBody && (
                            <div
                                className={
                                    styles.quotedMail
                                }
                            >

                                <div>
                                    On{" "}
                                    {quotedDate},{" "}
                                    {quotedSender} wrote:
                                </div>

                                <div
                                    className={
                                        styles.quoteContent
                                    }
                                    dangerouslySetInnerHTML={{
                                        __html:
                                            quotedBody,
                                    }}
                                />

                            </div>
                        )}

                        {/* SEND */}

                        <div
                            className={
                                styles.actionFooter
                            }
                        >

                            <button
                                className={
                                    styles.sendButton
                                }
                                onClick={
                                    handleActionSend
                                }
                                disabled={
                                    actionSending
                                }
                            >

                                <Send size={17} />

                                {actionSending
                                    ? "Sending..."
                                    : "Send"}

                            </button>

                        </div>

                    </div>
                )}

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
                                    {latest?.senderEmail ||
                                        latest?.from ||
                                        latest?.senderId ||
                                        "Unknown sender"}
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

    </div>
);


}