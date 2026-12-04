
import React, {
	useEffect,
	useMemo,
	useState,
	useRef
} from "react";

import {
	Search,
	Filter,
	MoreVertical,
	Star,
	Paperclip,
	RefreshCw,
	X,
	Reply,
	ReplyAll,
	Forward,
	Send,
	Trash2,
	CheckCircle2,
	ChevronLeft,
	ChevronRight,
	Download
} from "lucide-react";
import { renderAsync } from "docx-preview";
import * as XLSX from "xlsx";

import { useNavigate } from "react-router-dom";

import styles from "./SentMail.module.css";
import { API_BASE_URL } from "../../../config.js";

export default function SentMail() {

	// =====================================================
	// MAIN STATE
	// =====================================================

	const [mails, setMails] = useState([]);
	const [search, setSearch] = useState("");
	const [selectedMail, setSelectedMail] = useState(null);
	const [showPreview, setShowPreview] = useState(false);
	const [previewAttachment, setPreviewAttachment] = useState(null);
	const [previewUrl, setPreviewUrl] = useState(null);
	const [previewLoading, setPreviewLoading] = useState(false);
	const [previewError, setPreviewError] = useState("");
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");

	// =====================================================
	// ACTION COMPOSER
	// =====================================================

	const [actionMode, setActionMode] = useState(null);
	const [actionMailId, setActionMailId] = useState(null);

	const [actionTo, setActionTo] = useState("");
	const [actionCc, setActionCc] = useState("");
	const [actionBcc, setActionBcc] = useState("");
	const [actionSubject, setActionSubject] = useState("");
	const [actionBody, setActionBody] = useState("");

	const [quotedBody, setQuotedBody] = useState("");
	const [quotedSender, setQuotedSender] = useState("");
	const [quotedDate, setQuotedDate] = useState("");

	const [actionSending, setActionSending] = useState(false);

	const [showFilter, setShowFilter] = useState(false);
	const [page, setPage] = useState(1);

	const [entriesPerPage, setEntriesPerPage] = useState(10);

	const [previewBlob, setPreviewBlob] = useState(null);
	const [excelWorkbook, setExcelWorkbook] = useState(null);
	const [activeExcelSheet, setActiveExcelSheet] = useState("");
	const [previewText, setPreviewText] = useState("");


	const docxContainerRef = useRef(null);

	const navigate = useNavigate();

	// =====================================================
	// GET LOGGED-IN USER
	// =====================================================

	const getLoggedInUser = () => {
		return (
			sessionStorage.getItem("userId") ||
			localStorage.getItem("userId") ||
			sessionStorage.getItem("emailId") ||
			localStorage.getItem("emailId") ||
			sessionStorage.getItem("email") ||
			localStorage.getItem("email") ||
			""
		);
	};

	const getLoggedInEmail = () => {
		return (
			sessionStorage.getItem("emailId") ||
			localStorage.getItem("emailId") ||
			sessionStorage.getItem("email") ||
			localStorage.getItem("email") ||
			sessionStorage.getItem("userEmail") ||
			localStorage.getItem("userEmail") ||
			""
		).trim();
	};


	const convertEmailsToArray = (value) => {
		if (!value) {
			return [];
		}

		const items = Array.isArray(value)
			? value
			: String(value).split(/[;,]/);

		return items
			.filter((item) => item != null)
			.map((item) => {
				if (typeof item === "object") {
					return String(
						item.userId ??
						item.user_id ??
						item.userName ??
						item.username ??
						item.emailId ??
						item.email ??
						item.address ??
						""
					).trim();
				}

				return String(item).trim();
			})
			.filter(Boolean);
	};


	// =====================================================
	// GET VALUE
	// =====================================================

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

	// =====================================================
	// FORMAT EMAIL LIST
	// =====================================================
	const formatUserIdList = (value) => {
		if (!value) {
			return "";
		}

		if (Array.isArray(value)) {
			return value
				.filter((userId) => userId != null && String(userId).trim())
				.map((userId) => String(userId))
				.join(", ");
		}

		return String(value);
	};

	// =====================================================
	// GET SENDER EMAIL
	// =====================================================

	const getSenderName = (mail) => {
		if (!mail) return "";

		const possibleValues = [
			mail.senderUserName,
			mail.userName,
			mail.fromUserName,
			mail.senderName,
			mail.from,
			mail.sender
		];

		for (const value of possibleValues) {
			if (typeof value === "string" && value.trim()) {
				return value.trim();
			}

			if (value && typeof value === "object") {
				const name =
					value.userName ||
					value.username ||
					value.senderUserName ||
					value.senderName;

				if (name) return String(name).trim();
			}
		}

		return "Unknown sender";
	};
	// =====================================================
	// PREPARE QUOTED MAIL
	// =====================================================

	const prepareQuotedMail = (mail) => {
		if (!mail) {
			setQuotedBody("");
			setQuotedSender("");
			setQuotedDate("");
			return;
		}

		setQuotedSender(getSenderName(mail));

		const dateValue = mail.sentAt || mail.createdAt;

		if (dateValue) {
			const date = new Date(dateValue);

			setQuotedDate(
				Number.isNaN(date.getTime())
					? String(dateValue)
					: date.toLocaleString("en-IN")
			);
		} else {
			setQuotedDate("");
		}

		setQuotedBody(mail.body || "");
	};
	// =====================================================
	// CLOSE ACTION COMPOSER
	// =====================================================

	const closeActionComposer = () => {
		setActionMode(null);
		setActionMailId(null);

		setActionTo("");
		setActionBcc("");
		setActionSubject("");
		setActionBody("");

		setQuotedBody("");
		setQuotedSender("");
		setQuotedDate("");
	};

	// =====================================================
	// CLOSE PREVIEW
	// =====================================================

	const closePreview = () => {
		setShowPreview(false);
		setSelectedMail(null);
		closeActionComposer();
	};

	// =====================================================
	// GET LATEST MESSAGE
	// =====================================================

	const getLatestMessage = (mail) => {
		if (!mail) {
			return null;
		}

		if (
			Array.isArray(mail.messages) &&
			mail.messages.length > 0
		) {
			const sorted = [...mail.messages].sort(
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

		return mail;
	};

	const getActualMailId = (mail) => {
		if (!mail) {
			return null;
		}

		const latest =
			Array.isArray(mail.messages) &&
				mail.messages.length > 0
				? [...mail.messages].sort((a, b) => {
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
				})[0]
				: mail;

		return (
			latest.mailId ||
			latest.mailID ||
			latest.mail_id ||
			latest.id ||
			null
		);
	};

	const getUserId = (user) => {
		if (typeof user === "string" || typeof user === "number") {
			return String(user).trim();
		}

		return String(
			user?.userId ??
			user?.user_id ??
			user?.user_id_fk ??
			user?.recipientUserId ??
			user?.id ??
			""
		).trim();
	};

	const uniqueUserIds = (ids = []) =>
		[...new Set(ids.map(getUserId).filter(Boolean))];

	const getUserIdsByType = (message, type) => {
		if (!message) return [];

		const normalizedType = String(type || "").toUpperCase();

		const directFields = {
			TO: [
				message.toUserIds,
				message.to_user_ids,
				message.to,
			],
			CC: [
				message.ccUserIds,
				message.cc_user_ids,
				message.cc,
			],
			BCC: [
				message.bccUserIds,
				message.bcc_user_ids,
				message.bcc,
			],
		};

		const directValues = directFields[normalizedType] || [];

		const directIds = directValues
			.filter(Array.isArray)
			.flatMap((values) => values);

		const recipients =
			message.recipients ??
			message.mailRecipients ??
			message.mailRecipientList ??
			message.recipientList ??
			[];

		const recipientIds = Array.isArray(recipients)
			? recipients
				.filter((recipient) => {
					const recipientType = String(
						recipient?.recipientType ??
						recipient?.recipient_type ??
						recipient?.type ??
						""
					).toUpperCase();

					return recipientType === normalizedType;
				})
				.map(getUserId)
			: [];

		return uniqueUserIds([
			...directIds,
			...recipientIds,
		]);
	};

	// Use real timestamps for sorting; do not sort formatted date strings.
	const getMessageTimestamp = (message) => {
		const value =
			message?.sentAt ??
			message?.sent_at ??
			message?.createdAt ??
			message?.created_at ??
			null;

		if (!value) return 0;

		// Support Java LocalDateTime arrays if your API returns them.
		if (Array.isArray(value)) {
			const [year, month, day, hour = 0, minute = 0, second = 0, nanos = 0] = value;

			return new Date(
				year,
				month - 1,
				day,
				hour,
				minute,
				second,
				Math.floor(nanos / 1000000)
			).getTime();
		}

		const timestamp = new Date(value).getTime();
		return Number.isNaN(timestamp) ? 0 : timestamp;
	};

	const sortThreadMessages = (messages = []) =>
		[...messages].sort(
			(a, b) => getMessageTimestamp(a) - getMessageTimestamp(b)
		);

	const formatSentDate = (value) => {
		const timestamp = getMessageTimestamp({ sentAt: value });

		if (!timestamp) {
			return { date: "", time: "" };
		}

		const date = new Date(timestamp);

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

	const getRootMailId = (mail) => {
		if (!mail) return null;

		const getValidId = (...values) => {
			for (const value of values) {
				if (
					value !== undefined &&
					value !== null &&
					String(value).trim() !== "" &&
					Number(value) > 0
				) {
					return Number(value);
				}
			}

			return null;
		};

		// A reply stored as a separate Mail record, if applicable,
		// must use its original parent mail ID.
		const parentMailId = getValidId(
			mail.parentMailId,
			mail.parent_mail_id,
			mail.parentMailIdFk
		);

		if (parentMailId) return parentMailId;

		// Existing conversation root ID.
		const threadId = getValidId(
			mail.threadId,
			mail.thread_id
		);

		if (threadId) return threadId;

		// Sent Mails API returns the original Mail entity ID here.
		const mailId = getValidId(
			mail.id,
			mail.mailId,
			mail.mail_id
		);

		return mailId;
	};

	const fetchThreadMessages = async (mail) => {
		const rootMailId = getRootMailId(mail);

		if (!rootMailId) {
			throw new Error("Root mail ID is missing");
		}

		const response = await fetch(
			`${API_BASE_URL}/api/mail/${rootMailId}/thread`,
			{
				method: "GET",
				credentials: "include",
				headers: {
					Accept: "application/json",
				},
			}
		);

		const result = await response.json();

		if (!response.ok || result.success === false) {
			throw new Error(
				result.message || "Failed to load conversation"
			);
		}

		const messages = Array.isArray(result.data)
			? result.data
			: [];

		return sortThreadMessages(messages);
	};


	const openSentMail = async (mail) => {
		try {
			setSelectedMail(mail);
			setShowPreview(true);

			const messages = await fetchThreadMessages(mail);

			setSelectedMail((previous) => {
				if (
					!previous ||
					String(getRootMailId(previous)) !==
					String(getRootMailId(mail))
				) {
					return previous;
				}

				return {
					...previous,
					messages,
				};
			});

		} catch (error) {
			console.error("SENT MAIL THREAD ERROR:", error);
			setError(error.message || "Unable to load conversation");
		}
	};
	// =====================================================
	// START REPLY
	// =====================================================

	const openComposeForMailAction = (mail, mode) => {
		if (!mail) return;

		const rootMailId = getRootMailId(mail);

		if (!rootMailId) {
			setError("Root mail ID is not available.");
			return;
		}

		const messages = sortThreadMessages(
			Array.isArray(mail.messages) ? mail.messages : []
		);

		const currentUserId = String(getLoggedInUser() || "").trim();

		// Get sender ID from either a thread message or root mail.
		const getMessageSenderId = (message) =>
			getUserId(
				message?.senderId ??
				message?.sender_id ??
				message?.senderUserId ??
				message?.sender_user_id ??
				message?.fromUserId ??
				message?.from_user_id
			);

		// Find the latest message received from another user.
		const incomingMessages = messages
			.filter((message) => {
				const senderId = getMessageSenderId(message);
				return senderId && senderId !== currentUserId;
			})
			.reverse();

		let original;

		if (mode === "FORWARD") {

			original = messages[messages.length - 1] || mail;

		} else if (mode === "REPLY_ALL") {

			// Reply All must use the ORIGINAL message
			// to preserve its original TO, CC and BCC recipients.
			original =
				messages.find(
					(message) =>
						String(message.action || "").toUpperCase() === "ORIGINAL"
				) ||
				messages[0] ||
				mail;

		} else {

			// Normal Reply uses the latest incoming message.
			// If nobody replied, use the original message.
			original =
				incomingMessages[0] ||
				messages.find(
					(message) =>
						String(message.action || "").toUpperCase() === "ORIGINAL"
				) ||
				mail;
		}

		if (!original) {
			setError("Original message is not available.");
			return;
		}

		const senderId = getMessageSenderId(original);

		const originalToUserIds = getUserIdsByType(original, "TO");
		const originalCcUserIds = getUserIdsByType(original, "CC");
		const originalBccUserIds = getUserIdsByType(original, "BCC");

		let toUserIds = [];
		let ccUserIds = [];
		let bccUserIds = [];

		if (mode === "REPLY") {
			if (senderId && senderId !== currentUserId) {
				// Someone else sent the message.
				toUserIds = [senderId];
			} else {
				// Current user sent the original message.
				// Reply to the original TO recipients.
				toUserIds = originalToUserIds.filter(
					(id) => id !== currentUserId
				);
			}

			if (toUserIds.length === 0) {
				setError("No recipient is available for Reply.");
				return;
			}
		}


		if (mode === "REPLY_ALL") {
			// TO: original sender + original TO recipients
			toUserIds = uniqueUserIds([
				senderId,
				...originalToUserIds,
			]).filter((id) => id !== currentUserId);

			// CC: preserve original CC recipients
			ccUserIds = originalCcUserIds.filter(
				(id) => id !== currentUserId
			);

			// BCC: preserve original BCC recipients
			bccUserIds = originalBccUserIds.filter(
				(id) => id !== currentUserId
			);

			// Avoid the same user appearing in multiple recipient fields.
			const usedIds = new Set(toUserIds);

			ccUserIds = ccUserIds.filter((id) => {
				if (usedIds.has(id)) return false;
				usedIds.add(id);
				return true;
			});

			bccUserIds = bccUserIds.filter((id) => {
				if (usedIds.has(id)) return false;
				usedIds.add(id);
				return true;
			});

			if (toUserIds.length === 0) {
				setError("No TO recipient is available for Reply All.");
				return;
			}
		}

		if (mode === "FORWARD") {
			toUserIds = [];
			ccUserIds = [];
			bccUserIds = [];
		}

		const originalSubject = original.subject || "";

		let subject = originalSubject;

		if (mode === "REPLY" || mode === "REPLY_ALL") {
			subject = /^\s*re\s*:/i.test(originalSubject)
				? originalSubject
				: `Re: ${originalSubject}`;
		} else if (mode === "FORWARD") {
			subject = /^\s*fwd\s*:/i.test(originalSubject)
				? originalSubject
				: `Fwd: ${originalSubject}`;
		}

		const sentDate = formatSentDate(
			original.sentAt ??
			original.sent_at ??
			original.createdAt ??
			original.created_at
		);

		const originalDate =
			sentDate.date && sentDate.time
				? `${sentDate.date}, ${sentDate.time}`
				: "Date unavailable";

		const originalBody = String(original.body || "")
			.replace(/<br\s*\/?>/gi, "\n")
			.replace(/<\/(p|div|li|tr)>/gi, "\n")
			.replace(/<[^>]*>/g, "")
			.replace(/&nbsp;/gi, " ")
			.replace(/&amp;/gi, "&")
			.replace(/&lt;/gi, "<")
			.replace(/&gt;/gi, ">")
			.replace(/&quot;/gi, '"')
			.trim();

		const quotedMessage = [
			"",
			"",
			"---------- Original Message ----------",
			`From: ${original.senderName ||
			original.senderUserName ||
			original.from ||
			senderId ||
			"Unknown user"}`,
			`Date: ${originalDate}`,
			`Subject: ${originalSubject}`,
			"",
			originalBody,
		].join("\n");

		// The root mail contains the editable correspondence metadata.
		const firstValue = (...values) =>
			values.find(
				(value) =>
					value !== undefined &&
					value !== null &&
					String(value).trim() !== ""
			) ?? "";

		const projectId = firstValue(
			mail.projectId,
			mail.project_id,
			mail.project_id_fk
		);

		const contractId = firstValue(
			mail.contractId,
			mail.contract_id,
			mail.contract_id_fk
		);

		const contractShortName = firstValue(
			mail.contractShortName,
			mail.contract_short_name,
			mail.contract_shortname
		);

		const contractName = firstValue(
			mail.contractName,
			mail.contract_name,
			mail.contract?.contractName,
			contractShortName
		);

		const correspondenceLetterNo = firstValue(
			mail.correspondenceLetterNo,
			mail.correspondence_letter_no
		);

		const category = firstValue(mail.category);
		const priority = firstValue(mail.priority, "NORMAL");

		const responseDate = firstValue(
			mail.targetResponseDate,
			mail.target_response_date
		);

		const requiredResponse =
			mail.requiredResponse ??
			mail.required_response ??
			false;

		console.log("SENT MAIL REPLY DEBUG:", {
			rootMailId,
			mode,
			originalMessage: original,
			originalSenderId: senderId,
			originalToUserIds,
			originalCcUserIds,
			originalBccUserIds,
			finalToUserIds: toUserIds,
			finalCcUserIds: ccUserIds,
			finalBccUserIds: bccUserIds,
			projectId,
			contractId,
			contractShortName,
			correspondenceLetterNo,
			category,
			priority,
			responseDate,
			requiredResponse,
		});



		navigate("/mail/composemail", {
			state: {
				composeMode: mode,

				toUserIds,
				ccUserIds,
				bccUserIds,

				to: "",
				cc: "",
				bcc: "",

				subject,
				body: quotedMessage,
				lockProjectContract:
					mode === "REPLY" || mode === "REPLY_ALL",
				// Root correspondence metadata
				projectId,
				contractId,
				contractShortName,
				contractName,
				correspondenceLetterNo,
				category,
				priority,
				responseDate,
				requiredResponse,

				referenceId: firstValue(mail.referenceId),

				// Always submit the root Mail ID to the backend.
				originalMailId: rootMailId,
				threadId: mail.threadId ?? mail.thread_id ?? rootMailId,

				originalAttachments: Array.isArray(original.attachments)
					? original.attachments
					: [],
			},
		});

		setShowPreview(false);
		setSelectedMail(null);
		setActionMode(null);
		setActionMailId(null);
	};

	const handleReply = (mail) => {
		openComposeForMailAction(mail, "REPLY");
	};

	const handleReplyAll = (mail) => {
		openComposeForMailAction(mail, "REPLY_ALL");
	};

	const handleForward = (mail) => {
		openComposeForMailAction(mail, "FORWARD");
	};
	// =====================================================
	// SEND ACTION
	// =====================================================

	// =====================================================
	// SEND REPLY / REPLY ALL / FORWARD
	// =====================================================
	const handleActionSend = async () => {
		if (!selectedMail) {
			alert("Please select a mail.");
			return;
		}

		const latestMessage = getLatestMessage(selectedMail);

		if (!latestMessage) {
			alert("Mail details are missing.");
			return;
		}

		const mailId =
			actionMailId ||
			getActualMailId(latestMessage) ||
			getActualMailId(selectedMail);

		if (!mailId) {
			alert("Mail ID is missing.");
			return;
		}

		// These fields must contain user IDs, not email addresses.
		const toUserIds = convertEmailsToArray(actionTo)
			.map((id) => String(id).trim())
			.filter(Boolean);

		const ccUserIds = convertEmailsToArray(actionCc)
			.map((id) => String(id).trim())
			.filter(Boolean);

		const bccUserIds = convertEmailsToArray(actionBcc)
			.map((id) => String(id).trim())
			.filter(Boolean);

		// Validate recipients
		if (
			(actionMode === "REPLY" ||
				actionMode === "REPLY_ALL") &&
			toUserIds.length === 0 &&
			ccUserIds.length === 0
		) {
			alert("At least one recipient is required.");
			return;
		}

		if (
			actionMode === "FORWARD" &&
			toUserIds.length === 0
		) {
			alert("Forward recipient is required.");
			return;
		}

		if (!actionBody || !actionBody.trim()) {
			alert("Message is required.");
			return;
		}

		if (!["REPLY", "REPLY_ALL", "FORWARD"].includes(actionMode)) {
			alert("Invalid mail action.");
			return;
		}

		setActionSending(true);

		try {
			const requestBody = {
				toUserIds,
				ccUserIds,
				bccUserIds,
				subject: actionSubject.trim(),
				body: actionBody.trim()
			};

			let endpoint;

			switch (actionMode) {
				case "REPLY":
					endpoint =
						`${API_BASE_URL}/api/mail/${mailId}/reply`;
					break;

				case "REPLY_ALL":
					endpoint =
						`${API_BASE_URL}/api/mail/${mailId}/reply-all`;
					break;

				case "FORWARD":
					endpoint =
						`${API_BASE_URL}/api/mail/${mailId}/forward`;
					break;

				default:
					throw new Error("Invalid mail action.");
			}

			const response = await fetch(endpoint, {
				method: "POST",
				credentials: "include",
				headers: {
					"Content-Type": "application/json",
					Accept: "application/json"
				},
				body: JSON.stringify(requestBody)
			});

			const responseText = await response.text();

			if (!response.ok) {
				throw new Error(
					responseText ||
					`Request failed with status ${response.status}`
				);
			}

			alert(
				actionMode === "FORWARD"
					? "Mail forwarded successfully."
					: "Reply sent successfully."
			);

			closeActionComposer();

			// Refresh the sent-mail list
			await fetchSentMails();

			// Refresh the currently selected mail details, if applicable
			if (typeof openMail === "function") {
				await openMail(mailId);
			}
		} catch (error) {
			console.error("Failed to send mail action:", error);

			alert(
				error.message || "Failed to send mail. Please try again."
			);
		} finally {
			setActionSending(false);
		}
	};

	// =====================================================
	// FETCH SENT MAILS
	// =====================================================

	const fetchSentMails = async () => {
		try {
			setLoading(true);
			setError("");

			const response = await fetch(
				`${API_BASE_URL}/api/mail/sent`,
				{
					method: "GET",
					credentials: "include",
					headers: {
						Accept: "application/json",
					},
				}
			);

			console.log("Sent mail HTTP status:", response.status);

			if (!response.ok) {
				const errorText = await response.text();
				throw new Error(
					errorText || `Request failed: ${response.status}`
				);
			}

			const data = await response.json();

			console.log("Sent mail API response:", data);

			if (!Array.isArray(data)) {
				throw new Error(
					"Expected an array from /api/mail/sent"
				);
			}

			const normalizedMails = data.map((mail) => ({
				...mail,
				senderUserId: mail.senderUserId ?? "",
				toUserIds: Array.isArray(mail.toUserIds)
					? mail.toUserIds
					: [],
				ccUserIds: Array.isArray(mail.ccUserIds)
					? mail.ccUserIds
					: [],
				bccUserIds: Array.isArray(mail.bccUserIds)
					? mail.bccUserIds
					: [],
			}));

			setMails(normalizedMails);
		} catch (err) {
			console.error("Failed to load sent mails:", err);
			setError(err.message || "Failed to load sent mails");
			setMails([]);
		} finally {
			setLoading(false);
		}
	};

	// =====================================================
	// LOAD SENT MAILS
	// =====================================================

	useEffect(() => {
		fetchSentMails();
	}, []);

	// =====================================================
	// FORMAT SENT MAILS USING USER ID AND USER NAME
	// =====================================================

	const formattedMails = useMemo(() => {
		if (!Array.isArray(mails)) {
			return [];
		}

		return mails
			.filter(Boolean)
			.map((mail) => {
				const mailObject =
					mail?.mail ||
					mail?.mailEntity ||
					mail?.mailData ||
					mail;

				// -----------------------------------------
				// ACTUAL MAIL ID
				// -----------------------------------------

				const mailId =
					getValue(mailObject, [
						"id",
						"mailId",
						"mailID",
						"mail_id",
					]) ||
					getValue(mail, [
						"mailId",
						"mailID",
						"mail_id",
						"id",
					]);

				// -----------------------------------------
				// PROJECT AND CONTRACT DETAILS
				// -----------------------------------------

				const projectId =
					getValue(mailObject, [
						"projectId",
						"project_id_fk",
						"projectIdFk",
					]) ||
					getValue(mail, [
						"projectId",
						"project_id_fk",
						"projectIdFk",
					]) ||
					"";

				const contractId =
					getValue(mailObject, [
						"contractId",
						"contract_id_fk",
						"contractIdFk",
					]) ||
					getValue(mail, [
						"contractId",
						"contract_id_fk",
						"contractIdFk",
					]) ||
					"";

				const contractName =
					getValue(mailObject, [
						"contractName",
						"contract_name",
					]) ||
					getValue(mail, [
						"contractName",
						"contract_name",
					]) ||
					"";

				const contractShortName =
					getValue(mailObject, [
						"contractShortName",
						"contract_short_name",
					]) ||
					getValue(mail, [
						"contractShortName",
						"contract_short_name",
					]) ||
					"";

				// -----------------------------------------
				// THREAD ID
				// -----------------------------------------

				const threadId =
					getValue(mailObject, [
						"threadId",
						"threadID",
						"thread_id",
					]) ||
					getValue(mail, [
						"threadId",
						"threadID",
						"thread_id",
					]) ||
					mailId;

				// -----------------------------------------
				// PARENT MAIL ID
				// -----------------------------------------

				const parentMailId =
					getValue(mailObject, [
						"parentMailId",
						"parentMailID",
						"parent_mail_id",
					]) ||
					getValue(mail, [
						"parentMailId",
						"parentMailID",
						"parent_mail_id",
					]);

				// -----------------------------------------
				// MAIL ACTION
				// -----------------------------------------

				const mailAction =
					getValue(mailObject, [
						"mailAction",
						"action",
						"mail_action",
					]) ||
					getValue(mail, [
						"mailAction",
						"action",
						"mail_action",
					]);

				// -----------------------------------------
				// SENDER USER ID
				// -----------------------------------------

				const senderUserId =
					getValue(mailObject, [
						"senderUserId",
						"senderId",
						"sender_id",
						"fromUserId",
					]) ||
					getValue(mail, [
						"senderUserId",
						"senderId",
						"sender_id",
						"fromUserId",
					]) ||
					getValue(mailObject.sender, ["userId"]) ||
					getValue(mailObject.from, ["userId"]) ||
					"";

				// -----------------------------------------
				// SENDER USER NAME
				// -----------------------------------------

				const senderUserName =
					getValue(mailObject, [
						"senderUserName",
						"userName",
						"senderName",
						"fromUserName",
					]) ||
					getValue(mail, [
						"senderUserName",
						"userName",
						"senderName",
						"fromUserName",
					]) ||
					getValue(mailObject.sender, [
						"userName",
						"username",
					]) ||
					getValue(mailObject.from, [
						"userName",
						"username",
					]) ||
					"Unknown sender";


				// -----------------------------------------
				// SUBJECT
				// -----------------------------------------

				const subject =
					getValue(mailObject, [
						"subject",
						"mailSubject",
						"title",
						"mail_subject",
					]) || "(No Subject)";

				// -----------------------------------------
				// BODY
				// -----------------------------------------

				const body =
					getValue(mailObject, [
						"body",
						"content",
						"message",
						"mailBody",
						"mail_body",
					]) || "";

				// -----------------------------------------
				// REFERENCE ID
				// -----------------------------------------

				const referenceId =
					getValue(mailObject, [
						"referenceId",
						"referenceID",
						"reference_id",
						"refId",
					]) || "";

				// -------------------------------------------------------
				// CORRESPONDENCE LETTER NO.
				// -------------------------------------------------------

				const correspondenceLetterNo =
					getValue(mail, [
						"correspondenceLetterNo",
						"correspondence_letter_no",
						"correspondenceLetterNumber",
						"correspondence_letter_number",
					]) ??
					getValue(mailObject, [
						"correspondenceLetterNo",
						"correspondence_letter_no",
						"correspondenceLetterNumber",
						"correspondence_letter_number",
					]) ??
					"";
				// -----------------------------------------
				// CATEGORY
				// -----------------------------------------

				const category =
					getValue(mailObject, [
						"category",
						"mailCategory",
						"mail_category",
					]) || "";

				// -----------------------------------------
				// PRIORITY
				// -----------------------------------------

				const priority =
					getValue(mailObject, [
						"priority",
						"mailPriority",
						"mail_priority",
					]) || "NORMAL";

				// -----------------------------------------
				// CREATED AT
				// -----------------------------------------

				const createdAt =
					getValue(mailObject, [
						"createdAt",
						"createdDate",
						"created_at",
					]);

				// -----------------------------------------
				// SENT AT
				// -----------------------------------------

				const sentAt =
					getValue(mailObject, [
						"sentAt",
						"sentDate",
						"sent_at",
					]);

				// -----------------------------------------
				// RECIPIENT USER ID EXTRACTION
				// -----------------------------------------

				const normalizeUserIds = (value) => {
					if (!value) {
						return [];
					}

					const items = Array.isArray(value)
						? value
						: [value];

					return [
						...new Set(
							items
								.filter((item) => item != null)
								.map((item) => {
									if (typeof item === "object") {
										return (
											item.userId ??
											item.recipientUserId ??
											item.user_id_fk ??
											""
										);
									}

									return String(item);
								})
								.map((id) => String(id).trim())
								.filter(Boolean)
						),
					];
				};

				// -----------------------------------------
				// TO USER IDS
				// -----------------------------------------

				const to =
					normalizeUserIds(
						getValue(mailObject, [
							"toUserIds",
							"to",
							"recipients",
						]) ??
						getValue(mail, [
							"toUserIds",
							"to",
							"recipients",
						])
					);

				// -----------------------------------------
				// CC USER IDS
				// -----------------------------------------

				const cc =
					normalizeUserIds(
						getValue(mailObject, [
							"ccUserIds",
							"cc",
						]) ??
						getValue(mail, [
							"ccUserIds",
							"cc",
						])
					);

				// -----------------------------------------
				// BCC USER IDS
				// -----------------------------------------

				const bcc =
					normalizeUserIds(
						getValue(mailObject, [
							"bccUserIds",
							"bcc",
						]) ??
						getValue(mail, [
							"bccUserIds",
							"bcc",
						])
					);

				// -----------------------------------------
				// ATTACHMENTS
				// -----------------------------------------

				let attachments =
					getValue(mailObject, [
						"attachments",
						"mailAttachments",
						"attachmentList",
					]) || [];

				if (!Array.isArray(attachments)) {
					attachments = [];
				}

				// -----------------------------------------
				// MESSAGES
				// -----------------------------------------

				// -----------------------------------------
				// MESSAGES
				// -----------------------------------------

				let messages = Array.isArray(mailObject?.messages)
					? mailObject.messages
					: Array.isArray(mail?.messages)
						? mail.messages
						: [];

				messages = messages.map((message) => ({
					...message,

					senderId: String(
						message.senderId ??
						message.sender_id ??
						""
					).trim(),

					senderName:
						message.senderName ??
						message.senderUserName ??
						"Unknown sender",

					toUserIds: normalizeUserIds(
						message.toUserIds ?? message.to_user_ids
					),

					ccUserIds: normalizeUserIds(
						message.ccUserIds ?? message.cc_user_ids
					),

					bccUserIds: normalizeUserIds(
						message.bccUserIds ?? message.bcc_user_ids
					),

					attachments: Array.isArray(message.attachments)
						? message.attachments
						: [],
				}));
				if (!Array.isArray(messages)) {
					messages = [];
				}

				// -----------------------------------------
				// STARRED
				// -----------------------------------------

				const starred = Boolean(
					getValue(mailObject, [
						"starred",
						"isStarred",
					]) ??
					getValue(mail, [
						"starred",
						"isStarred",
					]) ??
					false
				);

				// -----------------------------------------
				// IMPORTANT
				// -----------------------------------------

				const important = Boolean(
					getValue(mailObject, [
						"important",
						"isImportant",
					]) ??
					getValue(mail, [
						"important",
						"isImportant",
					]) ??
					false
				);

				// -----------------------------------------
				// RETURN NORMALIZED MAIL
				// -----------------------------------------

				return {
					id: mailId,
					mailId,

					senderUserId,
					senderUserName,
					projectId,
					contractId,
					contractName,
					contractShortName,

					// Display sender name instead of email.
					from: senderUserName,
					senderName: senderUserName,

					subject: String(subject),
					body: String(body),
					preview: getPreview(body),

					referenceId: String(referenceId),
					correspondenceLetterNo: String(correspondenceLetterNo ?? "").trim(),

					category: String(category),
					priority: String(priority).toUpperCase(),

					createdAt,
					sentAt,

					// These arrays contain user IDs.
					to,
					cc,
					bcc,


					toUserIds: to,
					ccUserIds: cc,
					bccUserIds: bcc,

					attachments,
					starred,
					important,

					threadId,
					parentMailId,
					mailAction,
					messages,

					originalMail: mailObject,
					originalRecipient: mail,
				};
			});
	}, [mails]);
	// =====================================================
	// GROUP MAILS BY THREAD
	// =====================================================

	const threadedMails =
		useMemo(() => {

			const groups = {};

			formattedMails.forEach(
				(mail) => {

					const threadKey =
						mail.threadId ||
						mail.id;

					if (!threadKey) {
						return;
					}

					if (
						!groups[
						String(
							threadKey
						)
						]
					) {
						groups[
							String(
								threadKey
							)
						] = [];
					}

					groups[
						String(
							threadKey
						)
					].push(mail);
				}
			);

			const threads =
				Object.values(
					groups
				).map(
					(messages) => {

						const sorted =
							[...messages].sort(
								(a, b) => {

									const dateA =
										new Date(
											a.sentAt ||
											a.createdAt ||
											0
										).getTime();

									const dateB =
										new Date(
											b.sentAt ||
											b.createdAt ||
											0
										).getTime();

									return (
										dateA -
										dateB
									);
								}
							);

						const latest =
							sorted[
							sorted.length - 1
							];

						return {
							id:
								latest.id,

							mailId:
								latest.mailId,
							projectId: latest.projectId,
							contractId: latest.contractId,
							contractName: latest.contractName,
							contractShortName: latest.contractShortName,

							threadId:
								latest.threadId,

							parentMailId:
								latest.parentMailId,

							subject:
								latest.subject,

							body:
								latest.body,

							preview:
								latest.preview,

							senderEmail:
								latest.senderEmail,

							from:
								latest.from,

							to:
								latest.to,

							cc:
								latest.cc,

							bcc:
								latest.bcc,

							attachments:
								latest.attachments,

							starred:
								latest.starred,

							important:
								latest.important,

							createdAt:
								latest.createdAt,

							sentAt:
								latest.sentAt,

							mailAction:
								latest.mailAction,

							messages:
								sorted,

							messageCount:
								sorted.length,
						};
					}
				);

			// Latest thread first
			threads.sort(
				(a, b) => {

					const dateA =
						new Date(
							a.sentAt ||
							a.createdAt ||
							0
						).getTime();

					const dateB =
						new Date(
							b.sentAt ||
							b.createdAt ||
							0
						).getTime();

					return (
						dateB -
						dateA
					);
				}
			);

			return threads;

		}, [formattedMails]);

	// =====================================================
	// SEARCH
	// =====================================================

	const filteredMails =
		useMemo(() => {

			const value =
				search
					.toLowerCase()
					.trim();

			if (!value) {
				return threadedMails;
			}

			return threadedMails.filter(
				(thread) => {

					const threadText =
						thread.messages
							.map(
								(message) =>
									[
										message.subject,
										message.body,
										message.referenceId,
										formatUserIdList(
											message.to
										),
										formatUserIdList(
											message.cc
										),
									]
										.filter(
											Boolean
										)
										.join(" ")
							)
							.join(" ");

					return threadText
						.toLowerCase()
						.includes(value);
				}
			);

		}, [
			threadedMails,
			search,
		]);

	// =====================================================
	// FORMAT DATE
	// =====================================================

	const formatDate = (
		dateValue
	) => {

		if (!dateValue) {
			return {
				date: "",
				time: "",
			};
		}

		const date =
			new Date(dateValue);

		if (
			Number.isNaN(
				date.getTime()
			)
		) {
			return {
				date: "",
				time: "",
			};
		}

		return {
			date:
				date.toLocaleDateString(
					"en-IN",
					{
						day: "2-digit",
						month: "short",
						year: "numeric",
					}
				),

			time:
				date.toLocaleTimeString(
					"en-IN",
					{
						hour: "2-digit",
						minute: "2-digit",
					}
				),
		};
	};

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


	// =====================================================
	// OPEN MAIL / THREAD
	// =====================================================
	// =====================================================
	// OPEN SENT MAIL — USER ID / USER NAME BASED
	// =====================================================

	const openMail = async (mail) => {
		try {
			if (!mail) {
				return;
			}

			const mailId = mail.id || mail.mailId;

			if (!mailId) {
				return;
			}

			const response = await fetch(
				`${API_BASE_URL}/api/mail/${mailId}`,
				{
					method: "GET",
					credentials: "include",
					headers: {
						Accept: "application/json",
					},
				}
			);

			if (!response.ok) {
				const errorText = await response.text();

				throw new Error(
					`Failed to fetch mail details. Status: ${response.status}. ${errorText}`
				);
			}

			const fullMail = await response.json();

			console.log("SENT MAIL RECIPIENTS:", {
				toUserIds: fullMail.toUserIds,
				to: fullMail.to,
				recipients: fullMail.recipients,
				ccUserIds: fullMail.ccUserIds,
				projectId: fullMail.projectId,
				contractId: fullMail.contractId,
				contractName: fullMail.contractName,
				contractShortName: fullMail.contractShortName
			});
			// -----------------------------------------
			// FIND MAIL IN SENT-MAIL LIST
			// -----------------------------------------

			const listMail =
				(mails || []).find(
					(item) =>
						item &&
						String(item.id || item.mailId) === String(mailId)
				) || mail;

			// -----------------------------------------
			// GET USER ID SAFELY
			// -----------------------------------------

			const resolveSenderUserId = (
				message,
				fallbackMail = null
			) => {
				const candidates = [
					message?.senderUserId,
					message?.senderId,
					message?.fromUserId,
					message?.sender?.userId,
					message?.from?.userId,
					fallbackMail?.senderUserId,
					fallbackMail?.senderId,
					fallbackMail?.fromUserId,
					fallbackMail?.sender?.userId,
					fallbackMail?.from?.userId,
				];

				const senderUserId = candidates.find(
					(value) =>
						value !== undefined &&
						value !== null &&
						String(value).trim() !== ""
				);

				return senderUserId != null
					? String(senderUserId).trim()
					: "";
			};

			// -----------------------------------------
			// GET USER NAME SAFELY
			// -----------------------------------------

			const resolveSenderUserName = (
				message,
				fallbackMail = null
			) => {
				const candidates = [
					message?.senderUserName,
					message?.senderName,
					message?.userName,
					message?.fromUserName,
					message?.sender?.userName,
					message?.sender?.username,
					message?.from?.userName,
					message?.from?.username,

					fallbackMail?.senderUserName,
					fallbackMail?.senderName,
					fallbackMail?.userName,
					fallbackMail?.fromUserName,
					fallbackMail?.sender?.userName,
					fallbackMail?.sender?.username,
					fallbackMail?.from?.userName,
					fallbackMail?.from?.username,
				];

				const senderUserName = candidates.find(
					(value) =>
						typeof value === "string" &&
						value.trim() !== ""
				);

				return senderUserName
					? senderUserName.trim()
					: "Unknown sender";
			};

			// -----------------------------------------
			// NORMALIZE THREAD MESSAGES
			// -----------------------------------------

			let normalizedMessages = [];

			if (
				Array.isArray(fullMail.messages) &&
				fullMail.messages.length > 0
			) {
				normalizedMessages = fullMail.messages
					.filter(Boolean)
					.map((message) => {
						const messageId =
							message.id || message.mailId;

						const matchingListMessage = (
							Array.isArray(listMail.messages)
								? listMail.messages
								: []
						).find(
							(item) =>
								item &&
								String(item.id || item.mailId) ===
								String(messageId)
						);

						const senderUserId =
							resolveSenderUserId(
								message,
								matchingListMessage
							) ||
							resolveSenderUserId(
								message,
								listMail
							);

						const senderUserName =
							resolveSenderUserName(
								message,
								matchingListMessage
							) !== "Unknown sender"
								? resolveSenderUserName(
									message,
									matchingListMessage
								)
								: resolveSenderUserName(
									message,
									listMail
								);

						return {
							...(matchingListMessage || {}),
							...message,

							id: message.id || message.mailId,
							mailId: message.mailId || message.id,

							senderUserId,
							senderUserName,

							// Display the name, never an email address.
							from: senderUserName,
							senderName: senderUserName,
						};
					});
			} else if (
				Array.isArray(listMail.messages) &&
				listMail.messages.length > 0
			) {
				normalizedMessages = listMail.messages
					.filter(Boolean)
					.map((message) => {
						const senderUserId =
							resolveSenderUserId(message, fullMail) ||
							resolveSenderUserId(message, listMail);

						const senderUserName =
							resolveSenderUserName(message, fullMail) !==
								"Unknown sender"
								? resolveSenderUserName(message, fullMail)
								: resolveSenderUserName(message, listMail);

						return {
							...message,
							senderUserId,
							senderUserName,
							from: senderUserName,
							senderName: senderUserName,
						};
					});
			} else {
				const senderUserId =
					resolveSenderUserId(fullMail, listMail);

				const senderUserName =
					resolveSenderUserName(fullMail, listMail);

				normalizedMessages = [
					{
						...listMail,
						...fullMail,

						id: fullMail.id || fullMail.mailId || mailId,
						mailId: fullMail.mailId || fullMail.id || mailId,

						senderUserId,
						senderUserName,
						from: senderUserName,
						senderName: senderUserName,
					},
				];
			}

			// -----------------------------------------
			// NORMALIZE RECIPIENT USER IDS
			// -----------------------------------------
			const normalizeRecipients = (value) => {
				if (!value) {
					return [];
				}

				const items = Array.isArray(value)
					? value
					: typeof value === "string"
						? value.split(/[;,]/)
						: [value];

				return items
					.filter((item) => item != null)
					.map((item) => {
						if (typeof item === "object") {
							return (
								item.userId ??
								item.recipientUserId ??
								item.user_id ??
								item.user_id_fk ??
								item.recipient_user_id ??
								""
							);
						}

						return item;
					})
					.map((userId) => String(userId).trim())
					.filter(Boolean);
			};

			// -----------------------------------------
			// NORMALIZE COMPLETE MAIL
			// -----------------------------------------

			const completeMail = {
				...listMail,
				...fullMail,

				id: fullMail.id || fullMail.mailId || mailId,
				mailId: fullMail.mailId || fullMail.id || mailId,

				senderUserId:
					resolveSenderUserId(fullMail, listMail),

				senderUserName:
					resolveSenderUserName(fullMail, listMail),

				from: resolveSenderUserName(fullMail, listMail),
				senderName: resolveSenderUserName(fullMail, listMail),

				// Preserve project and contract information for Compose Mail
				projectId:
					fullMail.projectId ??
					fullMail.project_id ??
					fullMail.project_id_fk ??
					listMail.projectId ??
					listMail.project_id ??
					listMail.project_id_fk ??
					null,

				contractId:
					fullMail.contractId ??
					fullMail.contract_id ??
					fullMail.contract_id_fk ??
					listMail.contractId ??
					listMail.contract_id ??
					listMail.contract_id_fk ??
					null,

				fromContractId:
					fullMail.fromContractId ??
					listMail.fromContractId ??
					null,

				toContractId:
					fullMail.toContractId ??
					listMail.toContractId ??
					null,

				contractShortName:
					fullMail.contractShortName ??
					fullMail.contract_short_name ??
					listMail.contractShortName ??
					listMail.contract_short_name ??
					null,

				contractName:
					fullMail.contractName ??
					fullMail.contract_name ??
					listMail.contractName ??
					listMail.contract_name ??
					null,

				// Recipients are user IDs.
				to: normalizeRecipients(
					fullMail.toUserIds ??
					fullMail.to ??
					listMail.toUserIds ??
					listMail.to
				),

				cc: normalizeRecipients(
					fullMail.ccUserIds ??
					fullMail.cc ??
					listMail.ccUserIds ??
					listMail.cc
				),

				bcc: normalizeRecipients(
					fullMail.bccUserIds ??
					fullMail.bcc ??
					listMail.bccUserIds ??
					listMail.bcc
				),

				attachments: Array.isArray(fullMail.attachments)
					? fullMail.attachments
					: Array.isArray(listMail.attachments)
						? listMail.attachments
						: [],

				repositoryDocuments: Array.isArray(
					fullMail.repositoryDocuments
				)
					? fullMail.repositoryDocuments
					: listMail.repositoryDocuments || [],

				linkedDocuments: Array.isArray(fullMail.linkedDocuments)
					? fullMail.linkedDocuments
					: listMail.linkedDocuments || [],

				tags: Array.isArray(fullMail.tags)
					? fullMail.tags
					: listMail.tags || [],

				threadId:
					fullMail.threadId ??
					listMail.threadId ??
					fullMail.id ??
					mailId,

				parentMailId:
					fullMail.parentMailId ??
					listMail.parentMailId ??
					null,

				requiredResponse:
					fullMail.requiredResponse ??
					listMail.requiredResponse ??
					false,

				responseDate:
					fullMail.targetResponseDate ??
					fullMail.responseDate ??
					listMail.targetResponseDate ??
					listMail.responseDate ??
					null,

				priority:
					fullMail.priority ||
					listMail.priority ||
					"NORMAL",

				referenceId:
					fullMail.referenceId ||
					listMail.referenceId ||
					"",

				category:
					fullMail.category ||
					listMail.category ||
					"",

				messages: normalizedMessages,
			};

			// -----------------------------------------
			// SHOW PREVIEW
			// -----------------------------------------

			setSelectedMail(completeMail);
			setShowPreview(true);

			if (typeof closeActionComposer === "function") {
				closeActionComposer();
			}
		} catch (error) {
			console.error("Error opening sent mail:", error);

			alert(
				error.message || "Unable to open mail details."
			);
		}
	};

	const openAttachment = async (file) => {
		if (!file) return;

		const attachmentId =
			file.attachmentId ??
			file.attachment_id ??
			file.id;

		if (!attachmentId) {
			setPreviewError("Attachment ID is missing.");
			setShowPreview(true);
			return;
		}

		setPreviewAttachment(file);
		setPreviewLoading(true);
		setPreviewError("");
		setPreviewBlob(null);
		setPreviewUrl(null);
		setShowPreview(true);

		try {
			const response = await fetch(
				`${API_BASE_URL}/api/mail/attachment/${attachmentId}`,
				{
					method: "GET",
					credentials: "include",
				}
			);

			if (!response.ok) {
				throw new Error(
					`Failed to load attachment (${response.status})`
				);
			}

			const blob = await response.blob();

			if (!blob || blob.size === 0) {
				throw new Error("The attachment is empty.");
			}

			const objectUrl = URL.createObjectURL(blob);

			setPreviewBlob(blob);
			setPreviewUrl(objectUrl);
		} catch (error) {
			console.error("Attachment preview error:", error);

			setPreviewError(
				error.message || "Unable to preview attachment."
			);
		} finally {
			setPreviewLoading(false);
		}
	};


	const getAttachmentExtension = (file) => {
		const fileName =
			file?.fileName ||
			file?.file_name ||
			file?.name ||
			"";

		return fileName.split(".").pop()?.toLowerCase() || "";
	};

	const getAttachmentMimeType = (file) => {
		return (
			file?.mimeType ||
			file?.mime_type ||
			file?.fileType ||
			file?.contentType ||
			""
		).toLowerCase();
	};

	const getPreviewType = (file) => {
		const extension = getAttachmentExtension(file);
		const mimeType = getAttachmentMimeType(file);

		if (extension === "pdf" || mimeType.includes("pdf")) {
			return "pdf";
		}

		if (
			["jpg", "jpeg", "png", "gif", "webp", "bmp", "svg"].includes(extension) ||
			mimeType.startsWith("image/")
		) {
			return "image";
		}

		if (extension === "mp4" || mimeType.startsWith("video/")) {
			return "video";
		}

		if (
			extension === "docx" ||
			mimeType.includes("wordprocessingml.document")
		) {
			return "docx";
		}

		if (["xls", "xlsx", "xlsm", "xlsb", "ods"].includes(extension) ||
			mimeType.includes("spreadsheet") ||
			mimeType.includes("excel")) {
			return "excel";
		}

		if (["doc", "rtf"].includes(extension)) {
			return "word";
		}

		if (["ppt", "pptx", "odp"].includes(extension)) {
			return "powerpoint";
		}

		if (["txt", "csv", "json", "xml", "log"].includes(extension)) {
			return "text";
		}

		if (["zip", "rar", "7z"].includes(extension)) {
			return "archive";
		}

		return "unsupported";
	};
	useEffect(() => {
		if (
			!showPreview ||
			!previewBlob ||
			getPreviewType(previewAttachment) !== "docx" ||
			!docxContainerRef.current
		) {
			return;
		}

		const container = docxContainerRef.current;
		let cancelled = false;

		const renderDocument = async () => {
			try {
				container.innerHTML = "";

				await renderAsync(
					previewBlob,
					container,
					container,
					{
						className: "docx-preview",
						inWrapper: true,
						ignoreWidth: false,
						ignoreHeight: false,
						ignoreFonts: false,
						breakPages: true,
						renderHeaders: true,
						renderFooters: true,
						renderFootnotes: true,
						renderEndnotes: true,
					}
				);

				if (cancelled) {
					container.innerHTML = "";
				}
			} catch (error) {
				console.error("DOCX rendering failed:", error);

				if (!cancelled) {
					setPreviewError(
						"Unable to render this Word document. Please download it to view."
					);
				}
			}
		};

		renderDocument();

		return () => {
			cancelled = true;
			container.innerHTML = "";
		};
	}, [showPreview, previewBlob, previewAttachment]);

	useEffect(() => {
		return () => {
			if (previewUrl) {
				URL.revokeObjectURL(previewUrl);
			}
		};
	}, [previewUrl]);

	useEffect(() => {
		if (
			!previewBlob ||
			getPreviewType(previewAttachment) !== "excel"
		) {
			setExcelWorkbook(null);
			setActiveExcelSheet("");
			return;
		}

		try {
			previewBlob.arrayBuffer().then((buffer) => {
				const workbook = XLSX.read(buffer, {
					type: "array",
					cellDates: true,
				});

				setExcelWorkbook(workbook);

				if (workbook.SheetNames.length > 0) {
					setActiveExcelSheet(workbook.SheetNames[0]);
				}
			}).catch((error) => {
				console.error("Excel preview error:", error);
				setPreviewError("Unable to read this Excel file.");
			});
		} catch (error) {
			console.error("Excel parsing error:", error);
			setPreviewError("Unable to preview this Excel file.");
		}
	}, [previewBlob, previewAttachment]);

	useEffect(() => {
		if (
			!previewBlob ||
			getPreviewType(previewAttachment) !== "text"
		) {
			setPreviewText("");
			return;
		}

		previewBlob.text()
			.then((text) => setPreviewText(text))
			.catch((error) => {
				console.error("Text preview error:", error);
				setPreviewError("Unable to read this text file.");
			});
	}, [previewBlob, previewAttachment]);

	// =====================================================
	// TOGGLE STAR
	// =====================================================

	const handleToggleStar = async (
		mail,
		event
	) => {

		if (event) {
			event.stopPropagation();
		}

		const mailId =
			getActualMailId(mail);


		if (!mailId) {



			alert(
				"Mail ID is missing."
			);

			return;
		}

		try {

			const response =
				await fetch(
					`${API_BASE_URL}/api/mail/${mailId}/star`,
					{
						method: "PUT",

						credentials: "include",

						headers: {
							Accept:
								"application/json"
						}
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


			// =========================================
			// PARSE BACKEND RESPONSE
			// =========================================

			let result;

			try {

				result =
					responseText
						? JSON.parse(
							responseText
						)
						: null;

			} catch {

				result =
					responseText
						.trim()
						.toLowerCase() ===
					"true";
			}


			let starred;


			if (
				typeof result ===
				"object" &&
				result !== null
			) {

				starred =
					result.starred ??
					result.isStarred ??
					false;

			} else {

				starred =
					Boolean(result);
			}

			// =========================================
			// UPDATE CURRENT THREAD UI
			// =========================================

			setMails(
				(previous) =>
					previous.map(
						(item) => {

							const itemId =
								item.id ||
								item.mailId;

							if (
								String(itemId) !==
								String(mailId)
							) {

								return item;
							}

							return {
								...item,
								starred
							};
						}
					)
			);



			// =========================================
			// UPDATE SELECTED MAIL
			// =========================================

			setSelectedMail(
				(previous) => {

					if (!previous) {
						return previous;
					}

					return {
						...previous,
						starred
					};
				}
			);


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

	const closeAttachmentPreview = () => {
		setShowPreview(false);
		setPreviewAttachment(null);
		setPreviewBlob(null);
		setPreviewUrl(null);
		setPreviewLoading(false);
		setPreviewError("");
		setExcelWorkbook(null);
		setActiveExcelSheet("");
		setPreviewText("");
	};


	const handleDeleteMail = async (mail, event) => {
		if (event) {
			event.stopPropagation();
		}

		const mailId = mail?.id;

		if (!mailId) {
			alert("Unable to delete mail. Mail ID is missing.");
			return;
		}

		const confirmed = window.confirm(
			"Move this mail to Trash?"
		);

		if (!confirmed) {
			return;
		}

		try {
			const response = await fetch(
				`${API_BASE_URL}/api/mail/${mailId}/trash`,
				{
					method: "PUT",
					credentials: "include",
					headers: {
						Accept: "application/json",
					},
				}
			);

			const responseText = await response.text();

			if (!response.ok) {
				throw new Error(
					responseText ||
					`Failed to move mail to trash (${response.status})`
				);
			}

			// Remove from Inbox immediately
			setMails((previous) =>
				previous.filter((item) => {
					const itemMail =
						item?.mail ||
						item?.mailEntity ||
						item?.mailData ||
						item;

					const itemMailId =
						itemMail?.id ||
						itemMail?.mailId ||
						item?.mailId ||
						item?.mail_id;

					return String(itemMailId) !== String(mailId);
				})
			);

			// Close preview if this mail is open
			setSelectedMail((previous) => {
				if (
					previous &&
					String(previous.id) === String(mailId)
				) {
					return null;
				}

				return previous;
			});

			setShowPreview(false);

			alert("Mail moved to Trash successfully.");

		} catch (error) {
			alert(
				error.message ||
				"Failed to move mail to Trash."
			);
		}
	};
	// =====================================================
	// LOADING
	// =====================================================

	if (loading) {
		return (
			<div
				className={
					styles.container
				}
			>
				<div
					className={
						styles.loading
					}
				>
					Loading sent mails...
				</div>
			</div>
		);
	}

	// =====================================================
	// ERROR
	// =====================================================

	if (error) {
		return (
			<div
				className={
					styles.container
				}
			>
				<div
					className={
						styles.error
					}
				>
					{error}

					<button
						onClick={
							fetchSentMails
						}
					>
						Retry
					</button>
				</div>
			</div>
		);
	}

	const totalPages = Math.max(
		1,
		Math.ceil(filteredMails.length / entriesPerPage)
	);

	const currentPage = Math.min(page, totalPages);

	const startIndex =
		(currentPage - 1) * entriesPerPage;

	const displayedMails = filteredMails.slice(
		startIndex,
		startIndex + entriesPerPage
	);

	const handleSearch = (value) => {
		setSearch(value);
		setPage(1);
	};

	const formatUserList = (value) => {
		if (value == null || value === "") return "";

		const users = Array.isArray(value)
			? value
			: typeof value === "string"
				? value.split(/[;,]/)
				: [value];

		return users
			.filter((user) => user != null)
			.map((user) => {
				if (typeof user === "object") {
					return (
						user.userName ||
						user.username ||
						user.recipientUserName ||
						user.recipientName ||
						user.name ||
						user.userId ||
						user.recipientUserId ||
						user.user_id_fk ||
						""
					);
				}

				return String(user).trim();
			})
			.map((user) => String(user).trim())
			.filter(Boolean)
			.join(", ");
	};

	// =====================================================
	// MAIN UI
	// =====================================================

	return (
		<div className={styles.pageContainer}>

			{/* ================= HEADER ================= */}

			<div className={styles.pageHeader}>

				<div>
					<h2>Sent Mail</h2>

					<span>
						{filteredMails.length} messages
					</span>
				</div>

				<div className={styles.headerActions}>

					<div className={styles.searchBox}>

						<Search size={16} />

						<input
							type="text"
							placeholder="Search sent mails..."
							value={search}
							onChange={(e) => {
								setSearch(e.target.value);
								setPage(1);
							}}
						/>

					</div>

					<button
						type="button"
						className={styles.filterButton}
						onClick={() =>
							setShowFilter((previous) => !previous)
						}
					>
						<Filter size={15} />
						Filter
					</button>

					<button
						type="button"
						onClick={fetchSentMails}
						title="Refresh"
						className="btn-2 btn-white"
					>
						<RefreshCw size={18} />
					</button>

				</div>

			</div>


			{/* ================= FILTER ================= */}

			{showFilter && (

				<div className={styles.filterPanel}>

					<button
						type="button"
						className={styles.filterOption}
						onClick={() => {
							setSearch("");
							setPage(1);
							setShowFilter(false);
						}}
					>
						All Sent Mail
					</button>

					<button
						type="button"
						className={styles.filterOption}
						onClick={() => {
							setSearch("Sent");
							setPage(1);
							setShowFilter(false);
						}}
					>
						Sent
					</button>

				</div>

			)}


			{/* ================= TABLE ================= */}

			<div className={styles.tableCard}>
				<table className={styles.mailTable}>
					<thead>
						<tr>
							<th>To</th>
							<th>Subject</th>
							<th>Date</th>
							<th>Status</th>
							{/* <th className={styles.actionHeader}>Action</th> */}
						</tr>
					</thead>
					<tbody>
						{displayedMails.length > 0 ? (
							displayedMails.map((thread) => {
								const date = formatDate(
									thread.sentAt ||
									thread.createdAt
								);
								const hasAttachment =
									Array.isArray(thread.attachments) &&
									thread.attachments.length > 0;
								return (
									<tr key={thread.threadId || thread.id}
										onClick={() => openMail(thread)}
										style={{ cursor: "pointer" }}
									>

										{/* TO */}
										<td className={styles.recipient}>
											{formatUserList(
												thread.toRecipients ||
												thread.toUsers ||
												thread.toUserIds ||
												thread.to ||
												thread.recipients
											) || "-"}
										</td>
										{/* SUBJECT */}
										<td>
											<div className={styles.subjectCell}>
												<span>{thread.subject || "(No Subject)"}</span>
												{thread.messageCount > 1 && (
													<span style={{ fontSize: "11px", opacity: 0.65 }}>
														({thread.messageCount
														}{" "}
														messages)
													</span>

												)}

												{hasAttachment && (
													<Paperclip
														size={13}
													/>
												)}

											</div>

										</td>


										{/* DATE */}

										<td>

											<div
												className={
													styles.dateCell
												}
											>

												<span>
													{date.date}
												</span>

												<small>
													{date.time}
												</small>

											</div>

										</td>


										{/* STATUS */}

										<td>

											<span
												className={
													styles.sentBadge
												}
											>

												<CheckCircle2
													size={12}
												/>

												Sent

											</span>

										</td>
										{/* ACTION */}
										{/* <td>
											<div className={styles.rowActions}>

												<button
													type="button"
													className={`${styles.iconButton} ${styles.deleteIcon}`}
													title="Move to Trash"
													onClick={(event) =>
														handleDeleteMail(thread, event)
													}
												>
													<Trash2 size={15} />
												</button>

											</div>
										</td> */}

									</tr>

								);

							})

						) : (

							<tr>

								<td
									colSpan="5"
									className={
										styles.noRecords
									}
								>
									No sent mails found
								</td>

							</tr>

						)}

					</tbody>

				</table>

			</div>


			{/* ================= FOOTER ================= */}

			<div className={styles.tableFooter}>

				<div className={styles.entriesInfo}>

					Showing{" "}

					{filteredMails.length === 0
						? 0
						: startIndex + 1}

					-

					{Math.min(
						startIndex + entriesPerPage,
						filteredMails.length
					)}

					{" "}of{" "}

					{filteredMails.length}

					{" "}entries

				</div>


				<div className={styles.pagination}>

					<button
						type="button"
						disabled={currentPage === 1}
						onClick={() =>
							setPage((previous) =>
								previous - 1
							)
						}
					>
						<ChevronLeft size={15} />
					</button>


					{Array.from(
						{
							length: totalPages
						},
						(_, index) => index + 1
					).map((number) => (

						<button
							type="button"
							key={number}
							className={
								currentPage === number
									? styles.activePage
									: ""
							}
							onClick={() =>
								setPage(number)
							}
						>
							{number}
						</button>

					))}


					<button
						type="button"
						disabled={
							currentPage === totalPages
						}
						onClick={() =>
							setPage((previous) =>
								previous + 1
							)
						}
					>
						<ChevronRight size={15} />
					</button>

				</div>

			</div>


			{/* =====================================================
			THREAD PREVIEW
		===================================================== */}

			{showPreview && selectedMail && (
				<div className={styles.previewOverlay}>
					<div className={styles.previewPanel}>

						{/* ================= PREVIEW HEADER ================= */}
						<div className={styles.previewHeader}>

							<div className={styles.previewHeaderLeft}>
								<div className={styles.previewTitle}>
									{selectedMail.subject || "(No Subject)"}
								</div>

								{selectedMail.messageCount > 1 && (
									<span className={styles.previewMessageCount}>
										{selectedMail.messageCount} messages
									</span>
								)}
							</div>

							<button
								type="button"
								className={styles.closePreview}
								onClick={closePreview}
								aria-label="Close"
								title="Close"
							>
								<X size={18} />
							</button>

						</div>


						{/* ================= THREAD ================= */}

						<div className={styles.threadContainer}>

							{/* =====================================================
        MAIL DETAILS - DISPLAY ONLY ONCE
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
										gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
										gap: "10px 20px",
										fontSize: "13px",
									}}
								>
									{/* REFERENCE ID */}
									<div>
										<strong>Reference ID:</strong>
										<div style={{ marginTop: "3px", color: "#4b5563" }}>
											{selectedMail.referenceId || "-"}
										</div>
									</div>

									{/* CORRESPONDENCE NO */}
									<div>
										<strong>Correspondence No.:</strong>
										<div style={{ marginTop: "3px", color: "#4b5563" }}>
											{selectedMail.correspondenceLetterNo ||
												selectedMail.correspondenceNo ||
												selectedMail.correspondenceNumber ||
												"-"}
										</div>
									</div>

									{/* CATEGORY */}
									<div>
										<strong>Category:</strong>
										<div style={{ marginTop: "3px", color: "#4b5563" }}>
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
										<div style={{ marginTop: "3px", color: "#4b5563" }}>
											{(
												selectedMail.requiredResponse ??
												selectedMail.required_response
											)
												? "Yes"
												: "No"}
										</div>
									</div>

									{/* TARGET RESPONSE DATE */}
									{(selectedMail.requiredResponse ??
										selectedMail.required_response) && (
											<div>
												<strong>Target Response Date:</strong>
												<div style={{ marginTop: "3px", color: "#4b5563" }}>
													{formatResponseDate(
														selectedMail.targetResponseDate ??
														selectedMail.responseDate ??
														selectedMail.target_response_date
													) || "-"}
												</div>
											</div>
										)}
								</div>

								{/* TO */}
								<div style={{ marginTop: "12px", fontSize: "13px" }}>
									<strong>To:</strong>
									<div style={{ marginTop: "3px", color: "#4b5563" }}>
										{formatUserIdList(
											selectedMail.toUserIds ??
											selectedMail.to
										) || "-"}
									</div>
								</div>

								{/* CC */}
								{(
									selectedMail.ccUserIds ??
									selectedMail.cc
								)?.length > 0 && (
										<div style={{ marginTop: "8px", fontSize: "13px" }}>
											<strong>CC:</strong>
											<div style={{ marginTop: "3px", color: "#4b5563" }}>
												{formatUserIdList(
													selectedMail.ccUserIds ??
													selectedMail.cc
												)}
											</div>
										</div>
									)}

								{/* BCC */}
								{(
									selectedMail.bccUserIds ??
									selectedMail.bcc
								)?.length > 0 && (
										<div style={{ marginTop: "8px", fontSize: "13px" }}>
											<strong>BCC:</strong>
											<div style={{ marginTop: "3px", color: "#4b5563" }}>
												{formatUserIdList(
													selectedMail.bccUserIds ??
													selectedMail.bcc
												)}
											</div>
										</div>
									)}
							</div>


							{/* =====================================================
        TAGS - DISPLAY ONLY ONCE
    ===================================================== */}

							{selectedMail.tags &&
								selectedMail.tags.length > 0 && (
									<div className={styles.tagSection}>
										{selectedMail.tags.map((tag, index) => (
											<span
												key={`${tag}-${index}`}
												className={styles.previewTag}
											>
												#{tag}
											</span>
										))}
									</div>
								)}


							{/* =====================================================
        THREAD MESSAGES
    ===================================================== */}

							{(selectedMail.messages?.length > 0
								? selectedMail.messages
								: [selectedMail]
							).map((message, index, allMessages) => {

								const messageDate = formatDate(
									message.sentAt ||
									message.sent_at ||
									message.createdAt ||
									message.created_at
								);

								const sender =
									message.senderName ||
									message.sender_name ||
									message.senderUserId ||
									message.senderId ||
									message.sender?.userName ||
									message.sender?.userId ||
									message.fromUserId ||
									message.sender ||
									message.from ||
									"Unknown sender";

								const to = formatUserList(
									message.toUserIds ??
									message.to_user_ids ??
									message.to
								);

								const cc = formatUserList(
									message.ccUserIds ??
									message.cc_user_ids ??
									message.cc
								);

								const bcc = formatUserList(
									message.bccUserIds ??
									message.bcc_user_ids ??
									message.bcc
								);

								const attachments = Array.isArray(message.attachments)
									? message.attachments
									: [];

								const isLatestMessage = index === allMessages.length - 1;

								return (
									<div
										key={
											message.id ||
											message.mailId ||
											message.mail_id ||
											index
										}
										className={styles.threadMessage}
									>

										{/* ================= MESSAGE HEADER ================= */}

										<div className={styles.threadMessageHeader}>

											<div className={styles.senderBlock}>

												<div className={styles.senderAvatar}>
													{String(sender || "U")
														.charAt(0)
														.toUpperCase()}
												</div>

												<div>
													<div className={styles.threadSender}>
														{sender}
													</div>

													<div className={styles.recipientSummary}>
														To: {to || "-"}
													</div>
												</div>

											</div>

											<div className={styles.threadDate}>
												<span>{messageDate.date}</span>
												<span>{messageDate.time}</span>
											</div>

										</div>


										{/* ================= RECIPIENT DETAILS ================= */}

										<div className={styles.threadRecipients}>

											<div>
												<strong>From:</strong>{" "}
												<span>
													{message.senderName ||
														message.sender_name ||
														message.senderUserId ||
														message.senderId ||
														message.sender?.userName ||
														message.sender?.userId ||
														message.fromUserId ||
														"-"}
												</span>
											</div>

											<div>
												<strong>To:</strong>
												<span>{to || "-"}</span>
											</div>

											{cc && (
												<div>
													<strong>Cc:</strong>
													<span>{cc}</span>
												</div>
											)}

											{bcc && (
												<div>
													<strong>Bcc:</strong>
													<span>{bcc}</span>
												</div>
											)}

										</div>


										{/* ================= SUBJECT ================= */}

										<div className={styles.threadSubject}>
											{message.subject || "(No Subject)"}
										</div>


										{/* ================= BODY ================= */}

										<div
											className={styles.threadBody}
											dangerouslySetInnerHTML={{
												__html: message.body || "",
											}}
										/>


										{/* ================= ATTACHMENTS ================= */}

										{attachments.length > 0 && (
											<div className={styles.attachmentSection}>

												<h4>Attachments</h4>

												<div className={styles.attachments}>

													{attachments.map((file, fileIndex) => (
														<div
															key={
																file.id ||
																file.attachmentId ||
																fileIndex
															}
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
																		file.file_name ||
																		file.name ||
																		"Attachment"}
																</div>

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


										{/* ================= MESSAGE ACTIONS ================= */}

										{/*
                    IMPORTANT:
                    Pass selectedMail, NOT the click event
                    and NOT the individual message.
                */}

										{!actionMode && isLatestMessage && (
											<div className={styles.threadActions}>

												<button
													type="button"
													className={styles.threadActionButton}
													onClick={() => handleReply(selectedMail)}
												>
													<Reply size={15} />
													Reply
												</button>

												<button
													type="button"
													className={styles.threadActionButton}
													onClick={() => handleReplyAll(selectedMail)}
												>
													<ReplyAll size={15} />
													Reply All
												</button>

												<button
													type="button"
													className={styles.threadActionButton}
													onClick={() => handleForward(selectedMail)}
												>
													<Forward size={15} />
													Forward
												</button>

											</div>
										)}

									</div>
								);
							})}


							{/* =====================================================
        ACTION COMPOSER
    ===================================================== */}

							{actionMode && (
								<div className={styles.actionComposer}>

									<div className={styles.actionComposerHeader}>

										<h3>
											{actionMode === "REPLY"
												? "Reply"
												: actionMode === "REPLY_ALL"
													? "Reply All"
													: "Forward"}
										</h3>

										<button
											type="button"
											className={styles.closePreview}
											onClick={closeActionComposer}
											title="Close"
										>
											<X size={17} />
										</button>

									</div>


									{/* RECIPIENT FIELDS */}

									<div className={styles.composerFields}>

										<div className={styles.field}>
											<label>To</label>
											<input
												value={actionTo}
												onChange={(e) => setActionTo(e.target.value)}
												placeholder="Enter recipient user ID(s)"
											/>
										</div>

										<div className={styles.field}>
											<label>Cc</label>
											<input
												value={actionCc}
												onChange={(e) => setActionCc(e.target.value)}
												placeholder="Cc"
											/>
										</div>

										<div className={styles.field}>
											<label>Bcc</label>
											<input
												value={actionBcc}
												onChange={(e) => setActionBcc(e.target.value)}
												placeholder="Bcc"
											/>
										</div>

										<div className={styles.field}>
											<label>Subject</label>
											<input
												value={actionSubject}
												onChange={(e) => setActionSubject(e.target.value)}
											/>
										</div>

									</div>


									{/* MESSAGE BODY */}

									<textarea
										className={styles.actionBody}
										value={actionBody}
										onChange={(e) => setActionBody(e.target.value)}
										placeholder="Write your message..."
									/>


									{/* COMPOSER FOOTER */}

									<div className={styles.composerFooter}>

										<button
											type="button"
											className={styles.sendButton}
											onClick={handleActionSend}
											disabled={actionSending}
										>
											<Send size={16} />
											{actionSending ? "Sending..." : "Send"}
										</button>

										<button
											type="button"
											className={styles.cancelButton}
											onClick={closeActionComposer}
										>
											Cancel
										</button>

									</div>

								</div>
							)}

						</div>

						{/* ================= END THREAD ================= */}
					</div>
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
									Loading attachment preview...
								</div>
							)}

							{!previewLoading && previewError && (
								<div className={styles.attachmentPreviewError}>
									{previewError}
								</div>
							)}

							{!previewLoading &&
								!previewError &&
								previewUrl &&
								previewAttachment && (
									<>
										{/* PDF Preview */}
										{getPreviewType(previewAttachment) === "pdf" && (
											<iframe
												src={previewUrl}
												title="PDF Attachment Preview"
												className={styles.attachmentPreviewFrame}
											/>
										)}

										{/* Text Preview */}
										{getPreviewType(previewAttachment) === "text" && (
											<pre className={styles.textFilePreview}>
												{previewText}
											</pre>
										)}

										{/* Excel Preview */}
										{getPreviewType(previewAttachment) === "excel" &&
											excelWorkbook && (
												<div className={styles.excelPreviewContainer}>
													{/* Sheet Tabs */}
													<div className={styles.excelSheetTabs}>
														{excelWorkbook.SheetNames.map((sheetName) => (
															<button
																key={sheetName}
																type="button"
																className={
																	activeExcelSheet === sheetName
																		? styles.excelSheetTabActive
																		: styles.excelSheetTab
																}
																onClick={() => setActiveExcelSheet(sheetName)}
															>
																{sheetName}
															</button>
														))}
													</div>

													{/* Active Sheet */}
													<div className={styles.excelSheetContent}>
														{activeExcelSheet &&
															excelWorkbook.Sheets[activeExcelSheet] && (
																<div
																	className={styles.excelTableWrapper}
																	dangerouslySetInnerHTML={{
																		__html: XLSX.utils.sheet_to_html(
																			excelWorkbook.Sheets[activeExcelSheet],
																			{
																				id: "excel-preview-table",
																			}
																		),
																	}}
																/>
															)}
													</div>
												</div>
											)}

										{/* Image Preview */}
										{getPreviewType(previewAttachment) === "image" && (
											<img
												src={previewUrl}
												alt={
													previewAttachment.fileName ||
													previewAttachment.file_name ||
													"Attachment Preview"
												}
												className={styles.attachmentPreviewImage}
											/>
										)}

										{/* Video Preview */}
										{getPreviewType(previewAttachment) === "video" && (
											<video
												src={previewUrl}
												controls
												autoPlay={false}
												className={styles.attachmentPreviewFrame}
											>
												Your browser does not support video playback.
											</video>
										)}

										{/* DOCX Preview */}
										{getPreviewType(previewAttachment) === "docx" && (
											<div className={styles.docxPreviewScroll}>
												<div
													ref={docxContainerRef}
													className={styles.docxPreviewContent}
												/>
											</div>
										)}

										{/* Unsupported Preview */}
										{getPreviewType(previewAttachment) === "unsupported" && (
											<div className={styles.attachmentUnsupportedPreview}>
												<p>
													Preview is not supported for this file type.
												</p>
												<p>
													Please download the attachment to open it.
												</p>
											</div>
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
