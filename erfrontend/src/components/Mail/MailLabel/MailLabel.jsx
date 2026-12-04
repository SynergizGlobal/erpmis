// MailLabel.jsx

import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
	Mail,
	Search,
	RefreshCw,
	ArrowLeft,
	Reply,
	ReplyAll,
	Forward,
	Send,
	Star,
	Paperclip,
	Download,
	X,
	User,
	Calendar,
	Tag,
	ChevronDown,
} from "lucide-react";

import styles from "./MailLabel.module.css";
import { API_BASE_URL } from "../../../config.js";

export default function MailLabel() {
	// =====================================================
	// LABEL
	// =====================================================

	const { labelName } = useParams();
	const navigate = useNavigate();

	const label = decodeURIComponent(labelName || "")
		.replace(/^#/, "")
		.trim();

	// =====================================================
	// MAIL LIST
	// =====================================================

	const [mails, setMails] = useState([]);
	const [search, setSearch] = useState("");
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");

	// =====================================================
	// SELECTED MAIL / PREVIEW
	// =====================================================

	const [selectedMail, setSelectedMail] = useState(null);
	const [showPreview, setShowPreview] = useState(false);
	const [previewAttachment, setPreviewAttachment] = useState(null);
	const [previewUrl, setPreviewUrl] = useState(null);
	const [previewLoading, setPreviewLoading] = useState(false);
	const [previewError, setPreviewError] = useState("");

	// =====================================================
	// ACTION STATE
	// =====================================================

	const [actionMode, setActionMode] = useState(null);
	const [actionTo, setActionTo] = useState("");
	const [actionCc, setActionCc] = useState("");
	const [actionBcc, setActionBcc] = useState("");
	const [actionSubject, setActionSubject] = useState("");
	const [actionBody, setActionBody] = useState("");
	const [actionSending, setActionSending] = useState(false);

	// =====================================================
	// GET USER ID
	// =====================================================

	const getUserId = () => {
		return (
			sessionStorage.getItem("userId") ||
			localStorage.getItem("userId") ||
			sessionStorage.getItem("emailId") ||
			localStorage.getItem("emailId") ||
			""
		);
	};

	const getMailId = (mail) => {
		if (!mail) {
			return null;
		}

		return (
			mail.mailId ??
			mail.mailID ??
			mail.mail_id ??
			mail.id ??
			mail.mail?.mailId ??
			mail.mail?.id ??
			mail.mailEntity?.mailId ??
			mail.mailEntity?.id ??
			mail.mailData?.mailId ??
			mail.mailData?.id ??
			null
		);
	};

	// =====================================================
	// GET RECIPIENT ID
	// =====================================================

	const getRecipientId = (mail) => {
		if (!mail) {
			return null;
		}

		return (
			mail.recipientId ??
			mail.recipient_id ??
			mail.recipient?.id ??
			null
		);
	};

	// =====================================================
	// GET THREAD ID
	// =====================================================

	const getThreadId = (mail) => {
		if (!mail) {
			return null;
		}

		const threadId =
			mail.threadId ??
			mail.threadID ??
			mail.thread_id ??
			mail.mail?.threadId ??
			mail.mailEntity?.threadId ??
			mail.mailData?.threadId;

		if (threadId !== null && threadId !== undefined) {
			return String(threadId);
		}

		const parentMailId =
			mail.parentMailId ??
			mail.parentMailID ??
			mail.parent_mail_id ??
			mail.mail?.parentMailId ??
			mail.mailEntity?.parentMailId ??
			mail.mailData?.parentMailId;

		if (parentMailId !== null && parentMailId !== undefined) {
			return String(parentMailId);
		}

		const mailId = getMailId(mail);

		return mailId ? String(mailId) : null;
	};

	// =====================================================
	// GET SENDER EMAIL
	// =====================================================

	const getSenderEmail = (mail) => {
		return (
			mail?.senderEmail ||
			mail?.emailId ||
			mail?.fromEmail ||
			mail?.sender?.email ||
			mail?.sender?.emailId ||
			mail?.from ||
			mail?.mail?.senderEmail ||
			mail?.mail?.emailId ||
			mail?.mailEntity?.senderEmail ||
			mail?.mailEntity?.emailId ||
			mail?.mailData?.senderEmail ||
			mail?.mailData?.emailId ||
			""
		);
	};

	
	
	const resolveSenderEmail = async (mail, conversation = null) => {
		const candidates = [
			mail,
			conversation,
			...(Array.isArray(conversation?.messages)
				? conversation.messages
				: []),
		].filter(Boolean);

		// Prefer the latest message from someone other than the logged-in user.
		const loggedInUserId =
			sessionStorage.getItem("userId") ||
			localStorage.getItem("userId") ||
			"";

		const incomingMessages = [...candidates].reverse().filter(
			(message) =>
				message.senderId &&
				String(message.senderId) !== String(loggedInUserId)
		);

		const source = incomingMessages[0] || mail || conversation;

		const existingEmail = candidates
			.map((message) =>
				message.senderEmail ||
				message.sender?.emailId ||
				message.sender?.email ||
				""
			)
			.find((email) => email.includes("@"));

		if (existingEmail) return existingEmail;

		const senderId =
			source?.senderId ||
			source?.senderID ||
			source?.sender_id ||
			source?.sender?.userId ||
			source?.userId ||
			mail?.senderId ||
			conversation?.senderId;

		if (!senderId) {
			console.error("Mail data has no sender ID:", {
				mail,
				conversation,
			});
			throw new Error(
				"Sender user ID is missing from the selected mail."
			);
		}

		const response = await fetch(
			`${API_BASE_URL}/api/mail/recipients/search?q=${encodeURIComponent(senderId)}`,
			{ credentials: "include" }
		);

		if (!response.ok) {
			throw new Error(`Sender lookup failed: HTTP ${response.status}`);
		}

		const users = await response.json();

		const sender = Array.isArray(users)
			? users.find(
				(user) =>
					String(user.userId || "").toLowerCase() ===
					String(senderId).toLowerCase()
			)
			: null;

		const email = sender?.emailId || sender?.email || "";

		if (!email.includes("@")) {
			throw new Error(
				`No email address found for sender ${senderId}.`
			);
		}

		return email;
	};



	// =====================================================
	// GET TO
	// =====================================================

	const getToArray = (mail) => {
		if (!mail) {
			return [];
		}

		if (Array.isArray(mail.to)) {
			return mail.to
				.filter(Boolean)
				.map((value) => String(value).trim())
				.filter(Boolean);
		}

		if (typeof mail.to === "string") {
			return mail.to
				.split(/[;,]/)
				.map((value) => value.trim())
				.filter(Boolean);
		}

		if (Array.isArray(mail.recipients)) {
			return mail.recipients
				.filter(Boolean)
				.map((recipient) => {
					if (typeof recipient === "string") {
						return recipient;
					}

					return (
						recipient?.emailId ||
						recipient?.email ||
						recipient?.emailAddress ||
						""
					);
				})
				.filter(Boolean);
		}

		return [];
	};

	const getToDisplay = (mail) => {
		return getToArray(mail).join(", ");
	};

	// =====================================================
	// GET CC
	// =====================================================

	const getCcArray = (mail) => {
		if (!mail) {
			return [];
		}

		if (Array.isArray(mail.cc)) {
			return mail.cc
				.filter(Boolean)
				.map((value) => String(value).trim())
				.filter(Boolean);
		}

		if (typeof mail.cc === "string") {
			return mail.cc
				.split(/[;,]/)
				.map((value) => value.trim())
				.filter(Boolean);
		}

		return [];
	};

	// =====================================================
	// GET BCC
	// =====================================================

	const getBccArray = (mail) => {
		if (!mail) {
			return [];
		}

		if (Array.isArray(mail.bcc)) {
			return mail.bcc
				.filter(Boolean)
				.map((value) => String(value).trim())
				.filter(Boolean);
		}

		if (typeof mail.bcc === "string") {
			return mail.bcc
				.split(/[;,]/)
				.map((value) => value.trim())
				.filter(Boolean);
		}

		return [];
	};

	// =====================================================
	// GET SUBJECT
	// =====================================================

	const getSubject = (mail) => {
		return (
			mail?.subject ||
			mail?.mail?.subject ||
			mail?.mailEntity?.subject ||
			mail?.mailData?.subject ||
			"(No subject)"
		);
	};

	// =====================================================
	// GET BODY
	// =====================================================

	const getBody = (mail) => {
		return (
			mail?.body ||
			mail?.mail?.body ||
			mail?.mailEntity?.body ||
			mail?.mailData?.body ||
			""
		);
	};

	// =====================================================
	// GET DATE VALUE
	// =====================================================

	const getDateValue = (mail) => {
		if (!mail) {
			return null;
		}

		return (
			mail.sentAt ||
			mail.createdAt ||
			mail.updatedAt ||
			mail.mail?.sentAt ||
			mail.mail?.createdAt ||
			mail.mailEntity?.sentAt ||
			mail.mailEntity?.createdAt ||
			mail.mailData?.sentAt ||
			mail.mailData?.createdAt ||
			null
		);
	};

	// =====================================================
	// CONVERT DATE TO SORTABLE VALUE
	// =====================================================

	const getDateTimestamp = (value) => {
		if (!value) {
			return 0;
		}

		try {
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

				return new Date(
					year,
					month - 1,
					day,
					hour,
					minute,
					second,
					Math.floor(nano / 1000000)
				).getTime();
			}

			const date = new Date(value);

			if (Number.isNaN(date.getTime())) {
				return 0;
			}

			return date.getTime();
		} catch {
			return 0;
		}
	};

	// =====================================================
	// DATE FORMAT
	// =====================================================

	const formatDate = (value) => {
		if (!value) {
			return "";
		}

		try {
			let date;

			if (Array.isArray(value)) {
				const [
					year,
					month,
					day,
					hour = 0,
					minute = 0,
					second = 0,
				] = value;

				date = new Date(
					year,
					month - 1,
					day,
					hour,
					minute,
					second
				);
			} else {
				date = new Date(value);
			}

			if (Number.isNaN(date.getTime())) {
				return "";
			}

			return date.toLocaleString("en-IN", {
				day: "2-digit",
				month: "short",
				year: "numeric",
				hour: "2-digit",
				minute: "2-digit",
			});
		} catch (err) {
			console.error("DATE FORMAT ERROR:", err);
			return "";
		}
	};

	// =====================================================
	// GET TAGS
	// =====================================================

	const getTags = (mail) => {
		if (!mail) {
			return [];
		}

		let tags =
			mail.tags ??
			mail.mail?.tags ??
			mail.mailEntity?.tags ??
			mail.mailData?.tags;

		if (!Array.isArray(tags)) {
			return [];
		}

		return tags
			.filter(Boolean)
			.map((tag) =>
				String(tag)
					.replace(/^#/, "")
					.trim()
			)
			.filter(Boolean);
	};

	// =====================================================
	// GET ATTACHMENTS
	// =====================================================

	const getAttachments = (mail) => {
		if (!mail) {
			return [];
		}

		const possibleAttachments = [
			mail.attachments,
			mail.mailAttachments,
			mail.mailAttachment,
			mail.mail?.attachments,
			mail.mail?.mailAttachments,
			mail.mailEntity?.attachments,
			mail.mailEntity?.mailAttachments,
			mail.mailData?.attachments,
			mail.mailData?.mailAttachments,
		];

		for (const value of possibleAttachments) {
			if (Array.isArray(value) && value.length > 0) {
				return value;
			}
		}

		return [];
	};

	// =====================================================
	// GET READ STATUS
	// =====================================================

	const isMailRead = (mail) => {
		if (!mail) {
			return true;
		}

		if (mail.read !== undefined && mail.read !== null) {
			return Boolean(mail.read);
		}

		if (mail.isRead !== undefined && mail.isRead !== null) {
			return Boolean(mail.isRead);
		}

		if (mail.mail?.read !== undefined) {
			return Boolean(mail.mail.read);
		}

		return true;
	};

	// =====================================================
	// GET STAR STATUS
	// =====================================================

	const isMailStarred = (mail) => {
		if (!mail) {
			return false;
		}

		return Boolean(
			mail.starred ??
			mail.isStarred ??
			mail.important ??
			mail.is_starred ??
			mail.mail?.starred ??
			mail.mailEntity?.starred ??
			mail.mailData?.starred
		);
	};

	// =====================================================
	// NORMALIZE MAIL
	// =====================================================

	const normalizeMail = (mail) => {
		if (!mail) {
			return null;
		}

		const actualMailId = getMailId(mail);


		if (!actualMailId) {
			return null;
		}

		const normalized = {
			...mail,

			id: actualMailId,
			mailId: actualMailId,

			threadId: getThreadId(mail),

			senderEmail: getSenderEmail(mail),

			subject: getSubject(mail),

			body: getBody(mail),

			to: getToArray(mail),

			cc: getCcArray(mail),

			bcc: getBccArray(mail),

			tags: getTags(mail),

			attachments: getAttachments(mail),

			read: isMailRead(mail),

			starred: isMailStarred(mail),



			sentAt:
				mail.sentAt ??
				mail.mail?.sentAt ??
				mail.mailEntity?.sentAt ??
				mail.mailData?.sentAt,

			createdAt:
				mail.createdAt ??
				mail.mail?.createdAt ??
				mail.mailEntity?.createdAt ??
				mail.mailData?.createdAt,

			responseDate:
				mail.responseDate ??
				mail.targetResponseDate ??
				mail.response_date ??
				mail.target_response_date ??
				mail.mail?.responseDate ??
				mail.mail?.targetResponseDate ??
				mail.mail?.response_date ??
				mail.mail?.target_response_date ??
				mail.mailEntity?.responseDate ??
				mail.mailEntity?.targetResponseDate ??
				mail.mailEntity?.response_date ??
				mail.mailEntity?.target_response_date ??
				mail.mailData?.responseDate ??
				mail.mailData?.targetResponseDate ??
				mail.mailData?.response_date ??
				mail.mailData?.target_response_date ??
				null,
		};

		return normalized;
	};

	// =====================================================
	// DEDUPLICATE MAILS
	// =====================================================

	const uniqueMails = (mailArray) => {
		const map = new Map();

		for (const rawMail of mailArray || []) {
			const normalized = normalizeMail(rawMail);

			if (!normalized) {
				continue;
			}

			const id = String(normalized.id);

			if (!map.has(id)) {
				map.set(id, normalized);
			} else {
				// Merge additional data when same mail exists
				map.set(id, {
					...map.get(id),
					...normalized,
					senderEmail:
						normalized.senderEmail ||
						map.get(id).senderEmail,
					subject:
						normalized.subject !== "(No subject)"
							? normalized.subject
							: map.get(id).subject,
					body:
						normalized.body ||
						map.get(id).body,
					to:
						normalized.to?.length
							? normalized.to
							: map.get(id).to,
					cc:
						normalized.cc?.length
							? normalized.cc
							: map.get(id).cc,
					bcc:
						normalized.bcc?.length
							? normalized.bcc
							: map.get(id).bcc,
					tags:
						normalized.tags?.length
							? normalized.tags
							: map.get(id).tags,
					attachments:
						normalized.attachments?.length
							? normalized.attachments
							: map.get(id).attachments,
				});
			}
		}

		return Array.from(map.values());
	};

	const buildThreadedMails = (labelMails, allMails) => {
		const normalizedLabelMails = uniqueMails(labelMails);
		const normalizedAllMails = uniqueMails(allMails);

		const allById = new Map();

		normalizedAllMails.forEach((mail) => {
			allById.set(String(mail.id), mail);
		});

		// Make sure label mails are also included
		normalizedLabelMails.forEach((mail) => {
			allById.set(String(mail.id), {
				...allById.get(String(mail.id)),
				...mail,
			});
		});

		const allMessages = Array.from(allById.values());

		// Group every available message by thread
		const threadMap = new Map();

		allMessages.forEach((mail) => {
			const threadId =
				getThreadId(mail) ||
				String(getMailId(mail));

			if (!threadMap.has(threadId)) {
				threadMap.set(threadId, []);
			}

			threadMap.get(threadId).push(mail);
		});

		// Only display threads that contain at least one
		// mail belonging to the selected label
		const labelIds = new Set(
			normalizedLabelMails.map((mail) =>
				String(getMailId(mail))
			)
		);

		const result = [];

		threadMap.forEach((messages, threadId) => {
			const sortedMessages = [...messages].sort(
				(a, b) =>
					getDateTimestamp(getDateValue(a)) -
					getDateTimestamp(getDateValue(b))
			);

			const belongsToLabel = sortedMessages.some(
				(message) =>
					labelIds.has(
						String(getMailId(message))
					)
			);

			if (!belongsToLabel) {
				return;
			}

			const latest =
				sortedMessages[sortedMessages.length - 1];

			const unread = sortedMessages.some(
				(message) => !isMailRead(message)
			);

			const starred = sortedMessages.some(
				(message) => isMailStarred(message)
			);

			const labelMessage =
				normalizedLabelMails.find(
					(message) =>
						String(getMailId(message)) ===
						String(getMailId(latest))
				) ||
				normalizedLabelMails.find(
					(message) =>
						getThreadId(message) ===
						threadId
				);

			result.push({
				...latest,

				// Keep the latest mail's data
				id: getMailId(latest),
				mailId: getMailId(latest),

				threadId,

				// Full Gmail-like conversation
				messages: sortedMessages,

				messageCount: sortedMessages.length,

				unread,

				starred,

				latestMessageId: getMailId(latest),

				latestParentMailId:
					latest.parentMailId ??
					latest.parentMailID ??
					null,

				// Preserve selected label information
				labelSource: labelMessage || null,
			});
		});

		// Newest thread first
		result.sort(
			(a, b) =>
				getDateTimestamp(getDateValue(b)) -
				getDateTimestamp(getDateValue(a))
		);

		return result;
	};

	// =====================================================
	// FETCH JSON HELPER
	// =====================================================

	const fetchJson = async (url) => {
		const response = await fetch(url, {
			method: "GET",
			credentials: "include",
		});

		if (!response.ok) {
			throw new Error(
				`${response.status} ${response.statusText}`
			);
		}

		return response.json();
	};


	const fetchLabelMails = async () => {
		if (!label) {
			setMails([]);
			setLoading(false);
			return;
		}

		try {
			setLoading(true);
			setError("");

			const labelUrl =
				`${API_BASE_URL}/api/labels/label/` +
				encodeURIComponent(label);

			console.log("=================================");
			console.log("LABEL:", label);
			console.log("LABEL URL:", labelUrl);
			console.log("=================================");

			// -------------------------------------------------
			// LABEL
			// -------------------------------------------------

			const labelPromise = fetchJson(labelUrl);

			// -------------------------------------------------
			// INBOX
			// -------------------------------------------------

			const inboxPromise = fetchJson(
				`${API_BASE_URL}/api/mail/inbox`
			).catch((err) => {
				console.warn(
					"Inbox thread source unavailable:",
					err
				);

				return [];
			});

			// -------------------------------------------------
			// SENT
			// -------------------------------------------------

			const sentPromise = fetchJson(
				`${API_BASE_URL}/api/mail/sent`
			).catch((err) => {
				console.warn(
					"Sent thread source unavailable:",
					err
				);

				return [];
			});

			const [
				labelData,
				inboxData,
				sentData,
			] = await Promise.all([
				labelPromise,
				inboxPromise,
				sentPromise,
			]);

			const labelMails = Array.isArray(labelData)
				? labelData
				: [];

			const inboxMails = Array.isArray(inboxData)
				? inboxData
				: [];

			const sentMails = Array.isArray(sentData)
				? sentData
				: [];

			console.log(
				"LABEL MAILS:",
				labelMails
			);

			console.log(
				"INBOX THREAD SOURCE:",
				inboxMails
			);

			console.log(
				"SENT THREAD SOURCE:",
				sentMails
			);

			// -------------------------------------------------
			// COMBINE ALL AVAILABLE MAILS
			// -------------------------------------------------

			const allMails = [
				...labelMails,
				...inboxMails,
				...sentMails,
			];

			// -------------------------------------------------
			// BUILD THREADS
			// -------------------------------------------------

			const threaded = buildThreadedMails(
				labelMails,
				allMails
			);

			console.log(
				"THREADDED LABEL MAILS:",
				threaded
			);

			setMails(threaded);

			// -------------------------------------------------
			// If currently opened mail exists, update it too
			// -------------------------------------------------

			setSelectedMail((previous) => {
				if (!previous) {
					return previous;
				}

				const previousId = getMailId(previous);

				const updated = threaded.find(
					(mail) =>
						String(getMailId(mail)) ===
						String(previousId)
				);

				if (!updated) {
					return previous;
				}

				return updated;
			});
		} catch (err) {
			console.error(
				"LABEL MAIL FETCH ERROR:",
				err
			);

			setError(
				err.message ||
				"Failed to load mails for this label."
			);

			setMails([]);
		} finally {
			setLoading(false);
		}
	};

	// =====================================================
	// LOAD LABEL
	// =====================================================

	useEffect(() => {
		fetchLabelMails();
	}, [label]);



	const getLatestMessage = (mail) => {
		if (!mail) {
			return null;
		}

		if (
			Array.isArray(mail.messages) &&
			mail.messages.length > 0
		) {
			return mail.messages[
				mail.messages.length - 1
			];
		}

		return mail;
	};

	// =====================================================
	// MARK AS READ
	// =====================================================

	const markAsRead = async (mail) => {
		const mailId = getMailId(mail);

		if (!mailId) {
			return;
		}

		const userId = getUserId();

		if (!userId) {
			console.warn(
				"USER ID NOT FOUND FOR MARK READ"
			);
			return;
		}

		try {
			const response = await fetch(
				`${API_BASE_URL}/api/mail/${mailId}/read/${encodeURIComponent(
					userId
				)}`,
				{
					method: "PUT",
					credentials: "include",
				}
			);

			if (!response.ok) {
				console.warn(
					"MARK READ FAILED:",
					await response.text()
				);

				return;
			}

			// -------------------------------------------------
			// Update every message in same thread locally
			// -------------------------------------------------

			const threadId = getThreadId(mail);

			setMails((previous) =>
				previous.map((item) => {
					if (
						String(getThreadId(item)) !==
						String(threadId)
					) {
						return item;
					}

					return {
						...item,

						unread: false,

						read: true,

						messages: Array.isArray(
							item.messages
						)
							? item.messages.map(
								(message) => ({
									...message,
									read: true,
								})
							)
							: item.messages,
					};
				})
			);

			setSelectedMail((previous) => {
				if (!previous) {
					return previous;
				}

				if (
					String(getThreadId(previous)) !==
					String(threadId)
				) {
					return previous;
				}

				return {
					...previous,
					read: true,
					unread: false,

					messages: Array.isArray(
						previous.messages
					)
						? previous.messages.map(
							(message) => ({
								...message,
								read: true,
							})
						)
						: previous.messages,
				};
			});
		} catch (err) {
			console.error(
				"MARK READ ERROR:",
				err
			);
		}
	};

	// =====================================================
	// OPEN MAIL / THREAD
	// =====================================================

	
		const openMail = async (mail) => {
			const mailId = getMailId(mail);

			if (!mailId) {
				console.error("Mail ID not found:", mail);
				return;
			}

			// Show the selected conversation immediately.
			setSelectedMail(mail);
			setShowPreview(true);
			setActionMode(null);

			try {
				const response = await fetch(
					`${API_BASE_URL}/api/mail/${mailId}/thread`,
					{
						method: "GET",
						credentials: "include",
					}
				);

				if (!response.ok) {
					throw new Error(
						`Thread request failed: ${response.status}`
					);
				}

				const result = await response.json();

				console.log("THREAD API RESPONSE:", result);

				// Support common API response formats.
				const rawMessages = Array.isArray(result)
					? result
					: Array.isArray(result?.data)
						? result.data
						: Array.isArray(result?.messages)
							? result.messages
							: Array.isArray(result?.data?.messages)
								? result.data.messages
								: [];

				// Normalize and remove duplicate message IDs.
				const messageMap = new Map();

				rawMessages.forEach((rawMessage) => {
					const normalized = normalizeMail(rawMessage);

					if (!normalized) return;

					const id = String(getMailId(normalized));
					const existing = messageMap.get(id);

					messageMap.set(id, existing
						? {
							...existing,
							...normalized,
							body:
								getBody(normalized) ||
								getBody(existing),
							attachments:
								getAttachments(normalized).length
									? getAttachments(normalized)
									: getAttachments(existing),
						}
						: normalized
					);
				});

				let messages = Array.from(messageMap.values());

				// If the thread API did not return messages, retain the
				// selected mail rather than rendering an empty conversation.
				if (messages.length === 0) {
					const fallback = normalizeMail(mail);

					if (fallback) {
						messages = [fallback];
					}
				}

				// Oldest message first, newest message last.
				messages.sort(
					(a, b) =>
						getDateTimestamp(getDateValue(a)) -
						getDateTimestamp(getDateValue(b))
				);

				const latestMessage = messages[messages.length - 1];

				if (!latestMessage) {
					console.warn("No messages returned for thread:", mailId);
					return;
				}

				const threadId =
					getThreadId(mail) ||
					getThreadId(latestMessage) ||
					String(mailId);

				setSelectedMail({
					...mail,
					...latestMessage,
					id: getMailId(latestMessage),
					mailId: getMailId(latestMessage),
					threadId,
					messages,
					messageCount: messages.length,
				});

				console.log(
					"THREAD MESSAGES DISPLAYED:",
					messages.map((message) => ({
						id: getMailId(message),
						subject: getSubject(message),
						body: getBody(message),
						attachments: getAttachments(message),
					}))
				);

				// Mark unread messages as read.
				for (const message of messages) {
					if (!isMailRead(message)) {
						await markAsRead(message);
					}
				}
			} catch (error) {
				console.error("OPEN THREAD ERROR:", error);

				// Keep the existing preview available if the thread request
				// fails, and inspect the error in the browser console.
				setSelectedMail(mail);
			}
		};
;

	// =====================================================
	// CLOSE PREVIEW
	// =====================================================

	const closePreview = () => {
		setShowPreview(false);
		setSelectedMail(null);

		setActionMode(null);
		setActionTo("");
		setActionCc("");
		setActionBcc("");
		setActionSubject("");
		setActionBody("");
	};
	
  // =====================================================
  // REPLY / REPLY ALL / FORWARD
  // Open the dedicated Compose Mail page
  // =====================================================

	const getSenderUserId = (mail) => {
		if (!mail) return "";

		const value =
		mail.senderId ??
		mail.senderID ??
		mail.sender_id ??
		mail.sender?.userId ??
		mail.originalMail?.senderId ??
		mail.mail?.senderId ??
		"";

		return String(value).trim();
	};

	const getFirstNonEmpty = (...values) =>
		values.find(
		(value) =>
			value !== undefined &&
			value !== null &&
			String(value).trim() !== ""
		) ?? "";

	const openComposeForMailAction = (mail, mode) => {
		if (!mail) {
		alert("Mail details are unavailable.");
		return;
		}

		const latestMessage = getLatestMessage(mail);

		if (!latestMessage) {
		alert("The selected message could not be found.");
		return;
		}

		// Use the actual message ID, not the thread ID.
		const originalMailId = getMailId(latestMessage);

		if (!originalMailId) {
		alert("Original mail ID is missing.");
		return;
		}

		const senderId = getSenderUserId(latestMessage);

		const subject = getSubject(latestMessage);
		const originalBody = String(getBody(latestMessage) || "")
		.replace(/<br\s*\/?>/gi, "\n")
		.replace(/<\/(p|div|li|tr)>/gi, "\n")
		.replace(/<[^>]*>/g, "")
		.replace(/&nbsp;/gi, " ")
		.replace(/&amp;/gi, "&")
		.replace(/&lt;/gi, "<")
		.replace(/&gt;/gi, ">")
		.replace(/&quot;/gi, '"')
		.trim();

		const dateValue = getDateValue(latestMessage);
		const originalDate = formatDate(dateValue);

		const quotedBody = [
		"",
		"",
		"---------- Original Message ----------",
		`From: ${latestMessage.senderName || senderId || "Unknown sender"}`,
		`Date: ${originalDate}`,
		`Subject: ${subject}`,
		"",
		originalBody,
		].join("\n");

		const mailDataSource =
		latestMessage.mail ||
		latestMessage.mailEntity ||
		latestMessage.mailData ||
		latestMessage;

		const projectId = getFirstNonEmpty(
		mailDataSource.projectId,
		mailDataSource.project_id,
		mailDataSource.project_id_fk,
		mailDataSource.projectIdFk,
		mailDataSource.project?.project_id,
		mailDataSource.project?.projectId,
		latestMessage.projectId,
		latestMessage.project_id
		);

		const contractId = getFirstNonEmpty(
		mailDataSource.contractId,
		mailDataSource.contract_id,
		mailDataSource.contract_id_fk,
		mailDataSource.contractIdFk,
		mailDataSource.contract?.contract_id,
		mailDataSource.contract?.contractId,
		latestMessage.contractId,
		latestMessage.contract_id
		);

		const contractShortName = getFirstNonEmpty(
		mailDataSource.contractShortName,
		mailDataSource.contract_short_name,
		mailDataSource.contract_shortname,
		mailDataSource.contract?.contractShortName,
		mailDataSource.contract?.contract_short_name,
		latestMessage.contractShortName
		);

		const contractName = getFirstNonEmpty(
		mailDataSource.contractName,
		mailDataSource.contract_name,
		mailDataSource.contract?.contractName,
		mailDataSource.contract?.contract_name,
		latestMessage.contractName
		);

		const normalizedMode =
		mode === "REPLY_ALL"
			? "REPLY_ALL"
			: mode === "FORWARD"
			? "FORWARD"
			: "REPLY";

		// Replies must use internal user IDs, not email addresses.
		if (
		(normalizedMode === "REPLY" ||
			normalizedMode === "REPLY_ALL") &&
		!senderId
		) {
		console.error("Sender user ID missing from message:", latestMessage);
		alert(
			"Sender user ID is missing from this message. Check the thread API response."
		);
		return;
		}

		const composeSubject =
		normalizedMode === "REPLY" ||
		normalizedMode === "REPLY_ALL"
			? /^\s*re\s*:/i.test(subject)
			? subject
			: `Re: ${subject}`
			: /^\s*fwd\s*:/i.test(subject)
			? subject
			: `Fwd: ${subject}`;

		// Reply: address the original sender by user ID.
		// Reply All: currently includes the sender's user ID.
		// Add other recipients by user ID when the API supplies them.
		const toUserIds =
		normalizedMode === "REPLY" ||
		normalizedMode === "REPLY_ALL"
			? [senderId]
			: [];

		const state = {
		composeMode: normalizedMode,
		to: "",
		cc: "",
		bcc: "",
		toUserIds,
		ccUserIds: [],
		bccUserIds: [],
		subject: composeSubject,
		body:
			normalizedMode === "FORWARD"
			? [
				"",
				"",
				"---------- Forwarded message ----------",
				`From: ${latestMessage.senderName || senderId || "Unknown sender"}`,
				`Date: ${originalDate}`,
				`Subject: ${subject}`,
				"",
				originalBody,
				].join("\n")
			: quotedBody,
		projectId,
		contractId,
		contractShortName,
		contractName,
		originalMailId,
		threadId:
			latestMessage.threadId ??
			mail.threadId ??
			originalMailId,
		originalAttachments: getAttachments(latestMessage),
		};

		console.log("Opening Compose Mail with state:", state);

		// Navigate to the existing full-page Compose Mail component.
		navigate("/mail/composemail", { state });

		// Close the label's preview and clear the legacy inline composer.
		setShowPreview(false);
		setSelectedMail(null);
		setActionMode(null);
		setActionTo("");
		setActionCc("");
		setActionBcc("");
		setActionSubject("");
		setActionBody("");
	};

	const handleReply = () => {
		openComposeForMailAction(selectedMail, "REPLY");
	};

	const handleReplyAll = () => {
		openComposeForMailAction(selectedMail, "REPLY_ALL");
	};

	const handleForward = () => {
		openComposeForMailAction(selectedMail, "FORWARD");
	};


	// =====================================================
	// CANCEL ACTION
	// =====================================================

	const cancelAction = () => {
		setActionMode(null);
		setActionTo("");
		setActionCc("");
		setActionBcc("");
		setActionSubject("");
		setActionBody("");
	};

	// =====================================================
	// SEND REPLY / REPLY ALL / FORWARD
	// =====================================================

	const sendAction = async () => {
		if (!selectedMail) {
			return;
		}

		// -------------------------------------------------
		// VERY IMPORTANT:
		// Use latest message ID, not thread ID.
		// -------------------------------------------------

		const latestMessage =
			getLatestMessage(selectedMail);

		const mailId =
			getMailId(latestMessage);

		if (!mailId) {
			alert("Mail ID not found.");
			return;
		}

		const to = actionTo
			.split(/[;,]/)
			.map((value) => value.trim())
			.filter(Boolean);

		const cc = actionCc
			.split(/[;,]/)
			.map((value) => value.trim())
			.filter(Boolean);

		const bcc = actionBcc
			.split(/[;,]/)
			.map((value) => value.trim())
			.filter(Boolean);

		if (to.length === 0) {
			alert(
				"Please enter recipient email."
			);

			return;
		}

		try {
			setActionSending(true);

			let endpoint = "";

			if (actionMode === "reply") {
				endpoint =
					`${API_BASE_URL}/api/mail/${mailId}/reply`;
			} else if (
				actionMode === "reply-all"
			) {
				endpoint =
					`${API_BASE_URL}/api/mail/${mailId}/reply-all`;
			} else if (
				actionMode === "forward"
			) {
				endpoint =
					`${API_BASE_URL}/api/mail/${mailId}/forward`;
			} else {
				throw new Error(
					"Invalid mail action."
				);
			}

			const requestBody = {
				to,
				cc,
				bcc,

				subject: actionSubject,

				body: actionBody,

				// Backend uses this to create
				// the new message in same thread.
				parentMailId: mailId,
			};

			console.log(
				"SEND MAIL ACTION:",
				{
					endpoint,
					requestBody,
				}
			);

			const response = await fetch(
				endpoint,
				{
					method: "POST",

					headers: {
						"Content-Type":
							"application/json",
					},

					credentials: "include",

					body: JSON.stringify(
						requestBody
					),
				}
			);

			if (!response.ok) {
				const text =
					await response.text();

				throw new Error(
					text ||
					"Failed to send mail"
				);
			}

			const result =
				await response
					.json()
					.catch(() => null);

			console.log(
				"MAIL ACTION RESPONSE:",
				result
			);

			alert(
				actionMode === "forward"
					? "Mail forwarded successfully."
					: "Reply sent successfully."
			);

			cancelAction();

			// Reload so new reply appears
			// in the same thread.
			await fetchLabelMails();
		} catch (err) {
			console.error(
				"SEND ACTION ERROR:",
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

	// =====================================================
	// TOGGLE STAR
	// =====================================================

	const toggleStar = async (
		mail,
		event
	) => {
		if (event) {
			event.stopPropagation();
		}

		const mailId = getMailId(mail);

		if (!mailId) {
			return;
		}

		try {
			const response =
				await fetch(
					`${API_BASE_URL}/api/mail/${mailId}/star`,
					{
						method: "PUT",
						credentials: "include",
					}
				);

			if (!response.ok) {
				const text =
					await response.text();

				throw new Error(
					text ||
					"Failed to update star"
				);
			}

			const result =
				await response.json();

			console.log(
				"STAR RESPONSE:",
				result
			);

			const starred =
				typeof result === "boolean"
					? result
					: Boolean(
						result?.starred ??
						result?.isStarred
					);

			const threadId =
				getThreadId(mail);

			// -------------------------------------------------
			// Update list
			// -------------------------------------------------

			setMails((previous) =>
				previous.map((item) => {
					if (
						String(
							getThreadId(item)
						) !==
						String(threadId)
					) {
						return item;
					}

					return {
						...item,

						starred,

						messages:
							Array.isArray(
								item.messages
							)
								? item.messages.map(
									(
										message
									) => {
										if (
											String(
												getMailId(
													message
												)
											) ===
											String(
												mailId
											)
										) {
											return {
												...message,
												starred,
											};
										}

										return message;
									}
								)
								: item.messages,
					};
				})
			);

			// -------------------------------------------------
			// Update selected preview
			// -------------------------------------------------

			setSelectedMail((previous) => {
				if (!previous) {
					return previous;
				}

				if (
					String(
						getThreadId(
							previous
						)
					) !==
					String(threadId)
				) {
					return previous;
				}

				return {
					...previous,

					starred,

					messages:
						Array.isArray(
							previous.messages
						)
							? previous.messages.map(
								(message) => {
									if (
										String(
											getMailId(
												message
											)
										) ===
										String(
											mailId
										)
									) {
										return {
											...message,
											starred,
										};
									}

									return message;
								}
							)
							: previous.messages,
				};
			});
		} catch (err) {
			console.error(
				"STAR ERROR:",
				err
			);

			alert(
				err.message ||
				"Failed to update star."
			);
		}
	};

	// =====================================================
	// SEARCH
	//
	// Search both latest message and all messages
	// in the thread.
	// =====================================================

	const filteredMails = useMemo(() => {
		const searchText =
			search.trim().toLowerCase();

		if (!searchText) {
			return mails;
		}

		return mails.filter((mail) => {
			const messages =
				Array.isArray(mail.messages) &&
					mail.messages.length > 0
					? mail.messages
					: [mail];

			return messages.some(
				(message) => {
					const sender =
						getSenderEmail(
							message
						).toLowerCase();

					const to =
						getToDisplay(
							message
						).toLowerCase();

					const cc =
						getCcArray(
							message
						)
							.join(" ")
							.toLowerCase();

					const subject =
						getSubject(
							message
						).toLowerCase();

					const body =
						String(
							getBody(
								message
							)
						).toLowerCase();

					const tags =
						getTags(
							message
						)
							.join(" ")
							.toLowerCase();

					return (
						sender.includes(
							searchText
						) ||
						to.includes(
							searchText
						) ||
						cc.includes(
							searchText
						) ||
						subject.includes(
							searchText
						) ||
						body.includes(
							searchText
						) ||
						tags.includes(
							searchText
						)
					);
				}
			);
		});
	}, [mails, search]);

	// =====================================================
	// GET DISPLAY MESSAGE COUNT
	// =====================================================

	const getMessageCount = (mail) => {
		if (
			Array.isArray(mail?.messages)
		) {
			return mail.messages.length;
		}

		return 1;
	};

	// =====================================================
	// ATTACHMENT HELPERS
	// =====================================================

	const getAttachmentName = (file) => {
		return (
			file?.fileName ||
			file?.filename ||
			file?.name ||
			file?.originalFileName ||
			file?.originalFilename ||
			file?.storageFileName ||
			"Attachment"
		);
	};

	const getAttachmentId = (file) => {
		return (
			file?.id ||
			file?.attachmentId ||
			file?.attachment_id ||
			null
		);
	};

	const getAttachmentType = (file) => {
		return (
			file?.fileType ||
			file?.contentType ||
			file?.mimeType ||
			file?.content_type ||
			"application/octet-stream"
		);
	};

	const getAttachmentSize = (file) => {
		const size =
			file?.fileSize ??
			file?.size ??
			null;

		if (!size) {
			return "";
		}

		const bytes = Number(size);

		if (Number.isNaN(bytes)) {
			return "";
		}

		if (bytes < 1024) {
			return `${bytes} B`;
		}

		if (bytes < 1024 * 1024) {
			return `${(bytes / 1024).toFixed(1)} KB`;
		}

		if (bytes < 1024 * 1024 * 1024) {
			return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
		}

		return `${(
			bytes /
			(1024 * 1024 * 1024)
		).toFixed(1)} GB`;
	};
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


	// =====================================================
	// FORMAT DATE
	// =====================================================
	const formatMailDate = (dateValue) => {
		if (!dateValue) {
			return {
				date: "-",
				time: "",
			};
		}

		let normalizedDate = dateValue;

		// Supports LocalDate array response: [2026, 9, 23, 10, 30]
		if (Array.isArray(dateValue)) {
			const [
				year,
				month,
				day,
				hour = 0,
				minute = 0,
				second = 0,
				nano = 0,
			] = dateValue;

			normalizedDate = new Date(
				year,
				month - 1,
				day,
				hour,
				minute,
				second,
				Math.floor(nano / 1000000)
			);
		}

		const date = new Date(normalizedDate);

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
	// LOADING
	// =====================================================

	if (loading) {
		return (
			<div className={styles.container}>
				<div className={styles.loading}>
					<RefreshCw
						size={22}
						className={styles.spin}
					/>

					<span>
						Loading {label} mails...
					</span>
				</div>
			</div>
		);
	}

	// =====================================================
	// MAIN UI
	// =====================================================

	return (
		<div className={styles.container}>
			{/* =================================================
                LIST VIEW
            ================================================= */}

			{!showPreview && (
				<>
					{/* HEADER */}

					<div className={styles.header}>
						<div>
							<span
								className={
									styles.eyebrow
								}
							>
								LABEL
							</span>

							<h1>{label}</h1>

							<p>
								Mails assigned to this
								label
							</p>
						</div>

						<div
							className={
								styles.count
							}
						>
							{filteredMails.length}{" "}
							{filteredMails.length === 1
								? "mail"
								: "mails"}
						</div>
					</div>

					{/* TOOLBAR */}

					<div
						className={
							styles.toolbar
						}
					>
						<div
							className={
								styles.searchBox
							}
						>
							<Search size={18} />

							<input
								type="text"
								placeholder="Search mails..."
								value={search}
								onChange={(e) =>
									setSearch(
										e.target.value
									)
								}
							/>
						</div>

						<button
							type="button"
							className={
								styles.refreshButton
							}
							onClick={
								fetchLabelMails
							}
							title="Refresh"
						>
							<RefreshCw
								size={18}
							/>
						</button>
					</div>

					{/* ERROR */}

					{error && (
						<div
							className={
								styles.error
							}
						>
							{error}
						</div>
					)}

					{/* MAIL LIST */}

					{filteredMails.length > 0 ? (
						<div
							className={
								styles.mailList
							}
						>
							{filteredMails.map(
								(mail) => {
									const mailId =
										getMailId(
											mail
										);

									const latest =
										getLatestMessage(
											mail
										);

									const labelSource = mail?.labelSource || {};

									const sender =
										latest?.senderName ||
										latest?.sender?.fullName ||
										latest?.sender?.displayName ||
										latest?.sender?.username ||
										latest?.sender?.userName ||
										latest?.senderId ||
										latest?.senderID ||
										latest?.sender_id ||
										latest?.sender?.userId ||
										latest?.sender?.user_id ||
										mail?.senderName ||
										mail?.senderId ||
										mail?.senderID ||
										mail?.sender_id ||
										labelSource?.senderName ||
										labelSource?.senderId ||
										getSenderEmail(latest) ||
										getSenderEmail(mail) ||
										"Unknown sender";



									const subject =
										getSubject(
											latest
										);

									const to =
										getToDisplay(
											latest
										);

									const date =
										formatDate(
											getDateValue(
												latest
											)
										);

									const tags =
										getTags(
											latest
										);

									const unread =
										Boolean(
											mail.unread
										) ||
										mail.messages?.some(
											(
												message
											) =>
												!isMailRead(
													message
												)
										);

									const starred =
										isMailStarred(
											mail
										) ||
										mail.messages?.some(
											(
												message
											) =>
												isMailStarred(
													message
												)
										);

									const messageCount =
										getMessageCount(
											mail
										);

									return (
										<div
											key={
												String(
													mailId
												)
											}
											className={`
                                                ${styles.mailRow}
                                                ${unread
													? styles.unread
													: ""
												}
                                            `}
											onClick={() =>
												openMail(
													mail
												)
											}
										>
											{/* ICON */}

											<div
												className={
													styles.mailIcon
												}
											>
												<Mail
													size={
														18
													}
												/>
											</div>

											{/* MAIL INFO */}

											<div
												className={
													styles.mailInfo
												}
											>
												<strong>
													{
														sender
													}
												</strong>

												{to && (
													<small>
														To:{" "}
														{
															to
														}
													</small>
												)}

												<span>
													{
														subject
													}

													{messageCount >
														1 && (
															<span
																style={{
																	marginLeft:
																		"8px",
																	fontSize:
																		"12px",
																	opacity:
																		0.7,
																}}
															>
																(
																{
																	messageCount
																}
																)
															</span>
														)}
												</span>

												{tags.length >
													0 && (
														<div
															className={
																styles.tags
															}
														>
															{tags.map(
																(
																	tag
																) => (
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
														</div>
													)}
											</div>

											{/* DATE */}

											<div
												className={
													styles.mailDate
												}
											>
												{
													date
												}
											</div>

											{/* STATUS */}

											<div
												className={
													styles.status
												}
											>
												{unread
													? "Unread"
													: "Received"}
											</div>

											{/* STAR */}

											<button
												type="button"
												className={
													styles.starButton
												}
												onClick={(
													e
												) =>
													toggleStar(
														latest,
														e
													)
												}
												title={
													starred
														? "Unstar"
														: "Star"
												}
											>
												<Star
													size={
														18
													}
													fill={
														starred
															? "currentColor"
															: "none"
													}
												/>
											</button>
										</div>
									);
								}
							)}
						</div>
					) : (
						<div
							className={
								styles.empty
							}
						>
							<div
								className={
									styles.emptyIcon
								}
							>
								<Mail size={32} />
							</div>

							<h2>
								No mails found
							</h2>

							<p>
								There are currently no
								mails assigned to the
								"{label}" label.
							</p>
						</div>
					)}
				</>
			)}

			{/* =================================================
                MAIL DETAILS / THREAD PREVIEW
            ================================================= */}

			{showPreview &&
				selectedMail && (
					<div
						className={
							styles.preview
						}
					>
						{/* PREVIEW HEADER */}

						<div
							className={
								styles.previewTopbar
							}
						>
							<button
								type="button"
								className={
									styles.backButton
								}
								onClick={
									closePreview
								}
							>
								<ArrowLeft
									size={19}
								/>

								<span>
									Back
								</span>
							</button>

							<div
								className={
									styles.previewActions
								}
							>
								<button
									type="button"
									title={
										selectedMail.starred
											? "Unstar"
											: "Star"
									}
									onClick={(e) =>
										toggleStar(
											getLatestMessage(
												selectedMail
											),
											e
										)
									}
								>
									<Star
										size={19}
										fill={
											selectedMail.starred
												? "currentColor"
												: "none"
										}
									/>
								</button>

								<button
									type="button"
									title="Refresh"
									onClick={
										fetchLabelMails
									}
								>
									<RefreshCw
										size={18}
									/>
								</button>

								<button
									type="button"
									title="Close"
									onClick={
										closePreview
									}
								>
									<X
										size={19}
									/>
								</button>
							</div>
						</div>

						{/* SUBJECT */}

						<div
							className={
								styles.subjectSection
							}
						>
							<h1>
								{getSubject(
									getLatestMessage(
										selectedMail
									)
								)}
							</h1>


						</div>

						{/* =================================================
                            FULL CONVERSATION
                        ================================================= */}

						<div
							className={
								styles.conversationContainer
							}
						>
							{(Array.isArray(
								selectedMail.messages
							)
								? selectedMail.messages
								: [selectedMail]
							).map(
								(
									message,
									index
								) => {
									const messageId =
										getMailId(
											message
										);

									const sender =
										getSenderEmail(
											message
										) ||
										message?.senderId ||
										"Unknown sender";

									const to =
										getToArray(
											message
										);

									const cc =
										getCcArray(
											message
										);

									const bcc =
										getBccArray(
											message
										);

									const tags =
										getTags(
											message
										);

									const attachments =
										getAttachments(
											message
										);

									const messageStarred =
										isMailStarred(
											message
										);

									return (
										<div
											key={`${messageId}-${index}`}
											className={
												styles.conversationMessage
											}
										>
											{/* MESSAGE HEADER */}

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
													<User
														size={
															20
														}
													/>
												</div>

												<div
													className={
														styles.senderDetails
													}
												>
													<strong>
														{
															sender
														}
													</strong>

													<div
														className={
															styles.recipientDetails
														}
													>
														{to.length >
															0 && (
																<span>
																	To:{" "}
																	{
																		to.join(
																			", "
																		)
																	}
																</span>
															)}

														{cc.length >
															0 && (
																<span>
																	CC:{" "}
																	{
																		cc.join(
																			", "
																		)
																	}
																</span>
															)}

														{bcc.length >
															0 && (
																<span>
																	BCC:{" "}
																	{
																		bcc.join(
																			", "
																		)
																	}
																</span>
															)}
													</div>
												</div>



												<div
													className={
														styles.mailTime
													}
												>
													<Calendar
														size={
															15
														}
													/>

													{formatDate(
														getDateValue(
															message
														)
													)}

													<button
														type="button"
														style={{
															marginLeft:
																"8px",
															border:
																"none",
															background:
																"transparent",
															cursor:
																"pointer",
															padding:
																"2px",
														}}
														title={
															messageStarred
																? "Unstar"
																: "Star"
														}
														onClick={(
															e
														) =>
															toggleStar(
																message,
																e
															)
														}
													>
														<Star
															size={
																16
															}
															fill={
																messageStarred
																	? "currentColor"
																	: "none"
															}
														/>
													</button>
												</div>
											</div>

											{/* MESSAGE SUBJECT */}

											{getSubject(
												message
											) !==
												getSubject(
													getLatestMessage(
														selectedMail
													)
												) && (
													<div
														style={{
															fontWeight:
																600,
															marginBottom:
																"12px",
														}}
													>
														{
															getSubject(
																message
															)
														}
													</div>
												)}

											{/* =====================================================
    MAIL DETAILS
===================================================== */}
											<div className={styles.mailDetailsSection}>

												{/* REFERENCE ID */}
												{selectedMail.referenceId && (
													<div className={styles.mailDetailItem}>
														<strong>Reference ID:</strong>
														<span>{selectedMail.referenceId}</span>
													</div>
												)}

												{/* CATEGORY */}
												{selectedMail.category && (
													<div className={styles.mailDetailItem}>
														<strong>Category:</strong>
														<span>{selectedMail.category}</span>
													</div>
												)}

												{/* PRIORITY */}
												<div className={styles.mailDetailItem}>
													<strong>Priority:</strong>

													<span
														className={`${styles.priorityBadge} ${styles[
															`priority${String(
																selectedMail.priority || "NORMAL"
															).toUpperCase()}`
														]
															}`}
													>
														{String(selectedMail.priority || "NORMAL").toUpperCase()}
													</span>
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

											{/* =====================================================
    TAGS
===================================================== */}
											{Array.isArray(selectedMail.tags) &&
												selectedMail.tags.length > 0 && (
													<div className={styles.tagSection}>
														<Tag size={16} />

														{selectedMail.tags.map((tag, index) => (
															<span
																key={`${tag}-${index}`}
																className={styles.previewTag}
															>
																#{String(tag).replace(/^#/, "")}
															</span>
														))}
													</div>
												)}

											{/* MESSAGE BODY */}

											<div
												className={
													styles.mailBody
												}
											>
												{getBody(
													message
												)}
											</div>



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


											{/* SEPARATOR */}

											{index <
												(Array.isArray(
													selectedMail.messages
												)
													? selectedMail
														.messages
														.length
													: 1) -
												1 && (
													<div
														style={{
															borderBottom:
																"1px solid #e5e7eb",
															margin:
																"24px 0",
														}}
													/>
												)}
										</div>
									);
								}
							)}
						</div>

						{/* =================================================
                            REPLY / FORWARD ACTIONS
                        ================================================= */}

						<div
							className={
								styles.actionButtons
							}
						>
							<button
								type="button"
								onClick={
									handleReply
								}
							>
								<Reply
									size={17}
								/>

								Reply
							</button>

							<button
								type="button"
								onClick={
									handleReplyAll
								}
							>
								<ReplyAll
									size={17}
								/>

								Reply All
							</button>

							<button
								type="button"
								onClick={
									handleForward
								}
							>
								<Forward
									size={17}
								/>

								Forward
							</button>
						</div>

						{/* =================================================
                            REPLY / FORWARD COMPOSER
                        ================================================= */}

						{actionMode && (
							<div
								className={
									styles.actionComposer
								}
							>
								{/* HEADER */}

								<div
									className={
										styles.actionHeader
									}
								>
									<strong>
										{actionMode ===
											"reply"
											? "Reply"
											: actionMode ===
												"reply-all"
												? "Reply All"
												: "Forward"}
									</strong>

									<button
										type="button"
										onClick={
											cancelAction
										}
									>
										<X
											size={
												18
											}
										/>
									</button>
								</div>

								{/* TO */}

								<div
									className={
										styles.actionField
									}
								>
									<label>
										To
									</label>

									<input
										type="text"
										value={
											actionTo
										}
										onChange={(
											e
										) =>
											setActionTo(
												e.target
													.value
											)
										}
										placeholder="Recipient email"
									/>
								</div>

								{/* CC */}

								<div
									className={
										styles.actionField
									}
								>
									<label>
										CC
									</label>

									<input
										type="text"
										value={
											actionCc
										}
										onChange={(
											e
										) =>
											setActionCc(
												e.target
													.value
											)
										}
										placeholder="CC"
									/>
								</div>

								{/* BCC */}

								<div
									className={
										styles.actionField
									}
								>
									<label>
										BCC
									</label>

									<input
										type="text"
										value={
											actionBcc
										}
										onChange={(
											e
										) =>
											setActionBcc(
												e.target
													.value
											)
										}
										placeholder="BCC"
									/>
								</div>

								{/* SUBJECT */}

								<div
									className={
										styles.actionField
									}
								>
									<label>
										Subject
									</label>

									<input
										type="text"
										value={
											actionSubject
										}
										onChange={(
											e
										) =>
											setActionSubject(
												e.target
													.value
											)
										}
									/>
								</div>

								{/* BODY */}

								<textarea
									className={
										styles.actionBody
									}
									value={
										actionBody
									}
									onChange={(
										e
									) =>
										setActionBody(
											e.target
												.value
										)
									}
									placeholder={
										actionMode ===
											"forward"
											? "Add a message before forwarding..."
											: "Write your reply..."
									}
								/>

								{/* FOOTER */}

								<div
									className={
										styles.actionFooter
									}
								>
									<button
										type="button"
										className={
											styles.cancelButton
										}
										onClick={
											cancelAction
										}
									>
										Cancel
									</button>

									<button
										type="button"
										className={
											styles.sendButton
										}
										onClick={
											sendAction
										}
										disabled={
											actionSending
										}
									>
										<Send
											size={
												17
											}
										/>

										{actionSending
											? "Sending..."
											: "Send"}
									</button>
								</div>
							</div>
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
