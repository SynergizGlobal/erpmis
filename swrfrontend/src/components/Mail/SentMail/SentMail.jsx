
import React, {
	useEffect,
	useMemo,
	useState,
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

	// =====================================================
	// EMAIL HELPER
	// =====================================================

	const convertEmailsToArray = (value) => {
		if (!value) {
			return [];
		}

		if (Array.isArray(value)) {
			return value
				.filter(Boolean)
				.map((email) => {
					if (typeof email === "object") {
						return (
							email.emailId ||
							email.email ||
							email.address ||
							email.userEmail ||
							""
						);
					}

					return String(email).trim();
				})
				.filter(Boolean);
		}

		return String(value)
			.split(/[;,]/)
			.map((email) => email.trim())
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

	const formatEmailList = (value) => {
		if (!value) {
			return "";
		}

		if (Array.isArray(value)) {
			return value
				.map((item) => {
					if (typeof item === "object") {
						return (
							item.emailId ||
							item.email ||
							item.address ||
							item.userEmail ||
							""
						);
					}

					return String(item);
				})
				.filter(Boolean)
				.join(", ");
		}

		return String(value);
	};

	// =====================================================
	// GET SENDER EMAIL
	// =====================================================

	const getSenderEmail = (mail) => {
    if (!mail) return "";

    const possibleValues = [
        mail.senderEmail,
        mail.emailId,
        mail.fromEmail,
        mail.from,
        mail.sender,
        mail.senderEmailId,
    ];

    for (const value of possibleValues) {
        if (typeof value === "string" && value.trim()) {
            // Handle "Name <email@example.com>" as well as plain email.
            const match = value.match(
                /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i
            );

            if (match) {
                return match[0].trim();
            }
        }

        if (value && typeof value === "object") {
            const email =
                value.senderEmail ||
                value.emailId ||
                value.email ||
                value.address;

            if (email) {
                return String(email).trim();
            }
        }
    }

    return "";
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

		const senderEmail =
			getSenderEmail(mail);

		setQuotedSender(
			senderEmail || "Unknown sender"
		);

		const dateValue =
			mail.sentAt ||
			mail.createdAt;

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

		setQuotedBody(
			mail.body || ""
		);
	};

	// =====================================================
	// CLOSE ACTION COMPOSER
	// =====================================================

	const closeActionComposer = () => {
		setActionMode(null);
		setActionMailId(null);

		setActionTo("");
		setActionCc("");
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
	// =====================================================
	// START REPLY
	// =====================================================

	const handleReply = () => {
		if (!selectedMail) {
			return;
		}

		const latestMessage =
			getLatestMessage(
				selectedMail
			);

		if (!latestMessage) {
			return;
		}

		const actualMailId =
			getActualMailId(
				latestMessage
			);

		console.log(
			"========== SENT REPLY =========="
		);

		console.log(
			"Latest message:",
			latestMessage
		);

		console.log(
			"Actual Mail ID:",
			actualMailId
		);

		console.log(
			"Thread ID:",
			latestMessage.threadId
		);

		console.log(
			"Parent Mail ID:",
			latestMessage.parentMailId
		);

		console.log(
			"================================"
		);

		if (!actualMailId) {
			alert(
				"Mail ID is missing."
			);

			return;
		}

		setActionMailId(
			actualMailId
		);

		const sender =
			getSenderEmail(
				latestMessage
			);

		setActionMode(
			"REPLY"
		);

		setActionTo(
			sender
		);

		setActionCc("");
		setActionBcc("");

		const subject =
			latestMessage.subject ||
			"";

		setActionSubject(
			subject.startsWith("Re:")
				? subject
				: `Re: ${subject}`
		);

		setActionBody("");

		prepareQuotedMail(
			latestMessage
		);
	};

	// =====================================================
	// START REPLY ALL
	// =====================================================

	const handleReplyAll = () => {
		if (!selectedMail) {
			return;
		}

		const latestMessage =
			getLatestMessage(
				selectedMail
			);

		if (!latestMessage) {
			return;
		}

		const actualMailId =
			getActualMailId(
				latestMessage
			);

		if (!actualMailId) {
			alert(
				"Mail ID is missing."
			);

			return;
		}

		setActionMailId(
			actualMailId
		);

		const sender =
			getSenderEmail(
				latestMessage
			);

		const currentUser =
			String(
				getLoggedInUser() || ""
			)
				.trim()
				.toLowerCase();

		const toEmails = [];
		const ccEmails = [];

		// ---------------------------------------------
		// SENDER
		// ---------------------------------------------

		if (
			sender &&
			sender.toLowerCase() !==
			currentUser
		) {
			toEmails.push(
				sender
			);
		}

		// ---------------------------------------------
		// ORIGINAL TO
		// ---------------------------------------------

		convertEmailsToArray(
			latestMessage.to
		).forEach((email) => {
			const normalized =
				String(email)
					.trim()
					.toLowerCase();

			if (
				normalized &&
				normalized !==
				currentUser &&
				!toEmails.some(
					(existing) =>
						existing
							.toLowerCase() ===
						normalized
				)
			) {
				toEmails.push(
					String(email).trim()
				);
			}
		});

		// ---------------------------------------------
		// ORIGINAL CC
		// ---------------------------------------------

		convertEmailsToArray(
			latestMessage.cc
		).forEach((email) => {
			const normalized =
				String(email)
					.trim()
					.toLowerCase();

			if (
				normalized &&
				normalized !==
				currentUser &&
				!ccEmails.some(
					(existing) =>
						existing
							.toLowerCase() ===
						normalized
				) &&
				!toEmails.some(
					(existing) =>
						existing
							.toLowerCase() ===
						normalized
				)
			) {
				ccEmails.push(
					String(email).trim()
				);
			}
		});

		setActionMode(
			"REPLY_ALL"
		);

		setActionTo(
			toEmails.join(", ")
		);

		setActionCc(
			ccEmails.join(", ")
		);

		setActionBcc("");

		const subject =
			latestMessage.subject ||
			"";

		setActionSubject(
			subject.startsWith("Re:")
				? subject
				: `Re: ${subject}`
		);

		setActionBody("");

		prepareQuotedMail(
			latestMessage
		);
	};

	// =====================================================
	// START FORWARD
	// =====================================================

	const handleForward = () => {
		if (!selectedMail) {
			console.error(
				"Forward: selected mail missing"
			);

			return;
		}

		const latestMessage =
			getLatestMessage(
				selectedMail
			);

		if (!latestMessage) {
			console.error(
				"Forward: latest message missing"
			);

			return;
		}

		const actualMailId =
			getActualMailId(
				latestMessage
			);

		console.log(
			"========== SENT MAIL FORWARD =========="
		);

		console.log(
			"Selected mail:",
			selectedMail
		);

		console.log(
			"Latest message:",
			latestMessage
		);

		console.log(
			"Latest ID:",
			latestMessage.id
		);

		console.log(
			"Latest mailId:",
			latestMessage.mailId
		);

		console.log(
			"Parent Mail ID:",
			latestMessage.parentMailId
		);

		console.log(
			"Thread ID:",
			latestMessage.threadId
		);

		console.log(
			"ACTUAL FORWARD SOURCE MAIL ID:",
			actualMailId
		);

		console.log(
			"========================================"
		);

		if (!actualMailId) {
			alert(
				"Mail ID is missing."
			);

			return;
		}

		setActionMailId(
			actualMailId
		);

		setActionMode(
			"FORWARD"
		);

		setActionTo("");
		setActionCc("");
		setActionBcc("");

		const subject =
			latestMessage.subject ||
			"";

		setActionSubject(
			subject.startsWith("Fwd:")
				? subject
				: `Fwd: ${subject}`
		);

		setActionBody(
			latestMessage.body || ""
		);

		prepareQuotedMail(
			latestMessage
		);
	};

	// =====================================================
	// SEND ACTION
	// =====================================================

	const handleActionSend = async () => {
		if (!selectedMail) {
			alert(
				"Please select a mail."
			);

			return;
		}

		const latestMessage =
			getLatestMessage(
				selectedMail
			);

		const mailId =
			actionMailId ||
			getActualMailId(
				latestMessage
			) ||
			getActualMailId(
				selectedMail
			);

		console.log(
			"========== SENT ACTION SEND =========="
		);

		console.log(
			"Action:",
			actionMode
		);

		console.log(
			"actionMailId:",
			actionMailId
		);

		console.log(
			"Selected Mail ID:",
			selectedMail.id
		);

		console.log(
			"Selected Mail mailId:",
			selectedMail.mailId
		);

		console.log(
			"Latest message:",
			latestMessage
		);

		console.log(
			"FINAL MAIL ID:",
			mailId
		);

		console.log(
			"======================================"
		);

		if (!mailId) {
			alert(
				"Mail ID is missing."
			);

			return;
		}

		const to =
			convertEmailsToArray(
				actionTo
			);

		const cc =
			convertEmailsToArray(
				actionCc
			);

		const bcc =
			convertEmailsToArray(
				actionBcc
			);

		if (
			actionMode === "REPLY" ||
			actionMode === "REPLY_ALL"
		) {
			if (
				to.length === 0 &&
				cc.length === 0
			) {
				alert(
					"At least one recipient is required."
				);

				return;
			}
		}

		if (
			actionMode === "FORWARD" &&
			to.length === 0
		) {
			alert(
				"Forward recipient is required."
			);

			return;
		}

		if (
			!actionBody ||
			!actionBody.trim()
		) {
			alert(
				"Message is required."
			);

			return;
		}

		setActionSending(true);

		try {
			const requestBody = {
				to,
				cc,
				bcc,
				subject:
					actionSubject.trim(),
				body:
					actionBody.trim(),
			};

			console.log(
				"========== SENT MAIL ACTION =========="
			);

			console.log(
				"MAIL ID:",
				mailId
			);

			console.log(
				"ACTION:",
				actionMode
			);

			console.log(
				"THREAD ID:",
				latestMessage?.threadId
			);

			console.log(
				"PARENT MAIL ID:",
				latestMessage?.parentMailId
			);

			console.log(
				"REQUEST:",
				requestBody
			);

			console.log(
				"======================================="
			);

			let endpoint = "";

			if (
				actionMode ===
				"REPLY"
			) {
				endpoint =
					`${API_BASE_URL}/api/mail/${mailId}/reply`;
			}

			else if (
				actionMode ===
				"REPLY_ALL"
			) {
				endpoint =
					`${API_BASE_URL}/api/mail/${mailId}/reply-all`;
			}

			else if (
				actionMode ===
				"FORWARD"
			) {
				endpoint =
					`${API_BASE_URL}/api/mail/${mailId}/forward`;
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
				"ACTION STATUS:",
				response.status
			);

			console.log(
				"ACTION RESPONSE:",
				responseText
			);

			if (!response.ok) {
				throw new Error(
					responseText ||
					`Request failed with status ${response.status}`
				);
			}

			let result = {};

			try {
				if (responseText) {
					result =
						JSON.parse(
							responseText
						);
				}
			} catch {
				console.warn(
					"Response is not JSON"
				);
			}

			const successMessage =
				result?.message ||
				(
					actionMode ===
						"REPLY_ALL"
						? "Reply All sent successfully."
						: actionMode ===
							"FORWARD"
							? "Mail forwarded successfully."
							: "Reply sent successfully."
				);

			alert(
				successMessage
			);

			closeActionComposer();

			await fetchSentMails();

		} catch (error) {
			console.error(
				"Mail action error:",
				error
			);

			alert(
				error.message ||
				"Failed to send mail."
			);

		} finally {
			setActionSending(
				false
			);
		}
	};

	// =====================================================
	// FETCH SENT MAILS
	// =====================================================

	const fetchSentMails = async () => {
		try {
			setLoading(true);
			setError("");

			const response =
				await fetch(
					`${API_BASE_URL}/api/mail/sent`,
					{
						method: "GET",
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
				"========== SENT MAIL FETCH =========="
			);

			console.log(
				"STATUS:",
				response.status
			);

			console.log(
				"RESPONSE:",
				responseText
			);

			console.log(
				"====================================="
			);

			if (!response.ok) {
				throw new Error(
					responseText ||
					`Failed to load sent mails (${response.status})`
				);
			}

			let data;

			try {
				data =
					JSON.parse(
						responseText
					);
			} catch {
				throw new Error(
					"Backend did not return valid JSON."
				);
			}

			console.log(
				"SENT MAIL DATA:",
				data
			);

			if (
				Array.isArray(data)
			) {
				setMails(data);
			} else {
				setMails([]);

				throw new Error(
					"Sent mail response is not an array."
				);
			}

		} catch (error) {
			console.error(
				"Sent mail error:",
				error
			);

			setError(
				error.message ||
				"Failed to load sent mails"
			);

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
	// FORMAT SENT MAILS
	// =====================================================

	const formattedMails =
		useMemo(() => {

			return mails.map(
				(mail, index) => {

					console.log(
						`Processing sent mail ${index}:`,
						mail
					);

					const mailObject =
						mail?.mail ||
						mail?.mailEntity ||
						mail?.mailData ||
						mail;

					// -----------------------------------------
					// ACTUAL MAIL ID
					// -----------------------------------------

					const mailId =
						getValue(
							mailObject,
							[
								"id",
								"mailId",
								"mailID",
								"mail_id",
							]
						) ||
						getValue(
							mail,
							[
								"mailId",
								"mailID",
								"mail_id",
								"id",
							]
						);

					// -----------------------------------------
					// THREAD ID
					// -----------------------------------------

					const threadId =
						getValue(
							mailObject,
							[
								"threadId",
								"threadID",
								"thread_id",
							]
						) ||
						getValue(
							mail,
							[
								"threadId",
								"threadID",
								"thread_id",
							]
						) ||
						mailId;

					// -----------------------------------------
					// PARENT MAIL ID
					// -----------------------------------------

					const parentMailId =
						getValue(
							mailObject,
							[
								"parentMailId",
								"parentMailID",
								"parent_mail_id",
							]
						) ||
						getValue(
							mail,
							[
								"parentMailId",
								"parentMailID",
								"parent_mail_id",
							]
						);

					// -----------------------------------------
					// MAIL ACTION
					// -----------------------------------------

					const mailAction =
						getValue(
							mailObject,
							[
								"mailAction",
								"action",
								"mail_action",
							]
						) ||
						getValue(
							mail,
							[
								"mailAction",
								"action",
								"mail_action",
							]
						);

					// -----------------------------------------
					// SENDER
					// -----------------------------------------

					const senderEmail =
						getSenderEmail(mailObject) ||
						getSenderEmail(mail) ||
						getLoggedInEmail();
					// -----------------------------------------
					// SUBJECT
					// -----------------------------------------

					const subject =
						getValue(
							mailObject,
							[
								"subject",
								"mailSubject",
								"title",
								"mail_subject",
							]
						) ||
						"(No Subject)";

					// -----------------------------------------
					// BODY
					// -----------------------------------------

					const body =
						getValue(
							mailObject,
							[
								"body",
								"content",
								"message",
								"mailBody",
								"mail_body",
							]
						) ||
						"";

					// -----------------------------------------
					// REFERENCE
					// -----------------------------------------

					const referenceId =
						getValue(
							mailObject,
							[
								"referenceId",
								"referenceID",
								"reference_id",
								"refId",
							]
						) ||
						"";

					// -----------------------------------------
					// CATEGORY
					// -----------------------------------------

					const category =
						getValue(
							mailObject,
							[
								"category",
								"mailCategory",
								"mail_category",
							]
						) ||
						"";

					// -----------------------------------------
					// PRIORITY
					// -----------------------------------------

					const priority =
						getValue(
							mailObject,
							[
								"priority",
								"mailPriority",
								"mail_priority",
							]
						) ||
						"NORMAL";

					// -----------------------------------------
					// CREATED AT
					// -----------------------------------------

					const createdAt =
						getValue(
							mailObject,
							[
								"createdAt",
								"createdDate",
								"created_at",
							]
						);

					// -----------------------------------------
					// SENT AT
					// -----------------------------------------

					const sentAt =
						getValue(
							mailObject,
							[
								"sentAt",
								"sentDate",
								"sent_at",
							]
						);

					// -----------------------------------------
					// TO
					// -----------------------------------------

					const to =
						getValue(
							mailObject,
							[
								"to",
								"toEmails",
								"toEmail",
								"recipients",
							]
						) ||
						getValue(
							mail,
							[
								"to",
								"toEmails",
								"toEmail",
								"recipients",
							]
						) ||
						[];

					// -----------------------------------------
					// CC
					// -----------------------------------------

					const cc =
						getValue(
							mailObject,
							[
								"cc",
								"ccEmails",
								"ccEmail",
							]
						) ||
						getValue(
							mail,
							[
								"cc",
								"ccEmails",
								"ccEmail",
							]
						) ||
						[];

					// -----------------------------------------
					// BCC
					// -----------------------------------------

					const bcc =
						getValue(
							mailObject,
							[
								"bcc",
								"bccEmails",
								"bccEmail",
							]
						) ||
						getValue(
							mail,
							[
								"bcc",
								"bccEmails",
								"bccEmail",
							]
						) ||
						[];

					// -----------------------------------------
					// ATTACHMENTS
					// -----------------------------------------

					let attachments =
						getValue(
							mailObject,
							[
								"attachments",
								"mailAttachments",
								"attachmentList",
							]
						) || [];

					if (
						!Array.isArray(
							attachments
						)
					) {
						attachments = [];
					}

					// -----------------------------------------
					// MESSAGES
					// -----------------------------------------

					let messages =
						mailObject?.messages ||
						mail?.messages ||
						[];

					if (
						!Array.isArray(
							messages
						)
					) {
						messages = [];
					}

					// -----------------------------------------
					// STARRED
					// -----------------------------------------

					const starred =
						Boolean(
							getValue(
								mailObject,
								[
									"starred",
									"isStarred",
								]
							) ||
							getValue(
								mail,
								[
									"starred",
									"isStarred",
								]
							)
						);

					// -----------------------------------------
					// IMPORTANT
					// -----------------------------------------

					const important =
						Boolean(
							getValue(
								mailObject,
								[
									"important",
									"isImportant",
								]
							) ||
							getValue(
								mail,
								[
									"important",
									"isImportant",
								]
							)
						);

					return {
						id: mailId,
						mailId: mailId,

						from:
							senderEmail,

						senderEmail:
							senderEmail,

						subject:
							String(subject),

						body:
							String(body),

						preview: getPreview(body),


						referenceId:
							String(
								referenceId
							),

						category:
							String(
								category
							),

						priority:
							String(
								priority
							).toUpperCase(),

						createdAt,
						sentAt,

						to,
						cc,
						bcc,

						attachments,

						starred,
						important,

						threadId,
						parentMailId,
						mailAction,

						messages,

						originalMail:
							mailObject,

						originalRecipient:
							mail,
					};
				}
			);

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
										formatEmailList(
											message.to
										),
										formatEmailList(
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

const openMail = async (mail) => {
    try {
        if (!mail) {
            console.error("No mail selected");
            return;
        }

        const mailId = mail.id || mail.mailId;

        if (!mailId) {
            console.error("Mail ID is missing:", mail);
            return;
        }

        console.log("Opening mail ID:", mailId);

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

        console.log("Full mail API response:", fullMail);

        // Find the corresponding mail from the sent-mail list.
        const listMail =
            (mails || []).find(
                (item) =>
                    String(item.id || item.mailId) === String(mailId)
            ) || mail;

        // Normalize sender email.
        const resolveSenderEmail = (message, fallbackMail = null) => {
            const sender =
                getSenderEmail(message) ||
                getSenderEmail(fallbackMail) ||
                "";

            return sender.trim();
        };

        // Normalize thread messages.
        let normalizedMessages = [];

        if (
            Array.isArray(fullMail.messages) &&
            fullMail.messages.length > 0
        ) {
            normalizedMessages = fullMail.messages.map((message) => {
                const messageId =
                    message.id || message.mailId;

                // Find matching message from the sent-mail list/thread.
                const matchingListMessage = (
                    listMail.messages || []
                ).find(
                    (item) =>
                        String(item.id || item.mailId) ===
                        String(messageId)
                );

                const senderEmail =
                    resolveSenderEmail(message, matchingListMessage) ||
                    resolveSenderEmail(message, listMail);

                return {
                    ...(matchingListMessage || {}),
                    ...message,
                    id: message.id || message.mailId,
                    mailId: message.mailId || message.id,
                    senderEmail,
                    from: senderEmail,
                };
            });
        } else if (
            Array.isArray(listMail.messages) &&
            listMail.messages.length > 0
        ) {
            normalizedMessages = listMail.messages.map((message) => {
                const senderEmail =
                    resolveSenderEmail(message, fullMail) ||
                    resolveSenderEmail(message, listMail);

                return {
                    ...message,
                    senderEmail,
                    from: senderEmail,
                };
            });
        } else {
            const senderEmail =
                resolveSenderEmail(fullMail, listMail) ||
                resolveSenderEmail(listMail);

            normalizedMessages = [
                {
                    ...listMail,
                    ...fullMail,
                    id: fullMail.id || fullMail.mailId || mailId,
                    mailId: fullMail.mailId || fullMail.id || mailId,
                    senderEmail,
                    from: senderEmail,
                },
            ];
        }

        // Normalize the selected mail and its thread.
        const completeMail = {
            ...listMail,
            ...fullMail,

            id: fullMail.id || fullMail.mailId || mailId,
            mailId: fullMail.mailId || fullMail.id || mailId,

            senderEmail:
                resolveSenderEmail(fullMail, listMail) ||
                resolveSenderEmail(listMail),

            from:
                resolveSenderEmail(fullMail, listMail) ||
                resolveSenderEmail(listMail),

            to: Array.isArray(fullMail.to)
                ? fullMail.to
                : listMail.to || [],

            cc: Array.isArray(fullMail.cc)
                ? fullMail.cc
                : listMail.cc || [],

            bcc: Array.isArray(fullMail.bcc)
                ? fullMail.bcc
                : listMail.bcc || [],

            attachments: Array.isArray(fullMail.attachments)
                ? fullMail.attachments
                : listMail.attachments || [],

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

        console.log("Complete selected mail:", completeMail);

        console.log(
            "Thread sender emails:",
            completeMail.messages.map((message) => ({
                id: message.id,
                senderEmail: message.senderEmail,
                from: message.from,
            }))
        );

        setSelectedMail(completeMail);
        setShowPreview(true);

        if (typeof closeActionComposer === "function") {
            closeActionComposer();
        }
    } catch (error) {
        console.error("Error opening sent mail:", error);
    }
};

	const openAttachment = async (file) => {
		const attachmentId =
			file?.id ??
			file?.attachmentId ??
			file?.fileId;

		if (!attachmentId) {
			alert("Attachment ID is missing.");
			return;
		}

		try {
			// Remove previous preview URL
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
				const errorText = await response.text();
				throw new Error(
					errorText || "Unable to load attachment"
				);
			}

			const blob = await response.blob();

			const url = URL.createObjectURL(blob);

			setPreviewUrl(url);
		} catch (error) {

			setPreviewError(
				error?.message || "Unable to preview attachment."
			);
		} finally {
			setPreviewLoading(false);
		}
	};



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

		console.log(
			"========== TOGGLE STAR =========="
		);

		console.log(
			"THREAD:",
			mail
		);

		console.log(
			"ACTUAL MAIL ID:",
			mailId
		);

		if (!mailId) {

			console.error(
				"Mail ID missing:",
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

			console.log(
				"STAR STATUS:",
				response.status
			);

			console.log(
				"STAR RESPONSE:",
				responseText
			);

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


			console.log(
				"NEW STAR VALUE:",
				starred
			);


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


			console.log(
				"================================"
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
		if (previewUrl) {
			URL.revokeObjectURL(previewUrl);
		}

		setPreviewUrl(null);
		setPreviewAttachment(null);
		setPreviewLoading(false);
		setPreviewError("");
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
							<th className={styles.actionHeader}>Action</th>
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
											{formatEmailList(thread.to)}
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
										<td>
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
										</td>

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

							{(selectedMail.messages || [selectedMail]).map(
								(message, index) => {

									const messageDate = formatDate(
										message.sentAt ||
										message.createdAt
									);

									const sender = getSenderEmail(message);

									const to =
										formatEmailList(message.to);

									const cc =
										formatEmailList(message.cc);

									const bcc =
										formatEmailList(message.bcc);

									return (
										<div
											key={
												message.id ||
												message.mailId ||
												index
											}
											className={styles.threadMessage}
										>

											{/* ================= MESSAGE HEADER ================= */}
											<div className={styles.threadMessageHeader}>

												<div className={styles.senderBlock}>

													<div className={styles.senderAvatar}>
														{sender
															? sender.charAt(0).toUpperCase()
															: "U"}
													</div>

													<div>
														<div className={styles.threadSender}>
															{sender || "Unknown sender"}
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
													<strong>From:</strong>
													<span>
														{sender || "-"}
													</span>
												</div>

												<div>
													<strong>To:</strong>
													<span>
														{to || "-"}
													</span>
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
												<div
													style={{
														marginTop: "12px",
														fontSize: "13px",
													}}
												>
													<strong>To:</strong>

													<div
														style={{
															marginTop: "3px",
															color: "#4b5563",
														}}
													>
														{formatEmailList(
															selectedMail.to
														) || "-"}
													</div>
												</div>

												{/* CC */}
												{selectedMail.cc &&
													(Array.isArray(selectedMail.cc)
														? selectedMail.cc.length > 0
														: true) && (
														<div
															style={{
																marginTop: "8px",
																fontSize: "13px",
															}}
														>
															<strong>CC:</strong>

															<div
																style={{
																	marginTop: "3px",
																	color: "#4b5563",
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
													(Array.isArray(selectedMail.bcc)
														? selectedMail.bcc.length > 0
														: true) && (
														<div
															style={{
																marginTop: "8px",
																fontSize: "13px",
															}}
														>
															<strong>BCC:</strong>

															<div
																style={{
																	marginTop: "3px",
																	color: "#4b5563",
																}}
															>
																{formatEmailList(
																	selectedMail.bcc
																)}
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



											{/* ================= BODY ================= */}
											<div
												className={styles.threadBody}
												dangerouslySetInnerHTML={{
													__html: message.body || ""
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

											{/* MESSAGE ACTIONS */}
											<div className={styles.messageActions}>


											</div>


											{/* ================= MESSAGE ACTIONS ================= */}
											{!actionMode && index ===
												(selectedMail.messages?.length || 1) - 1 && (

													<div className={styles.threadActions}>

														<button
															type="button"
															className={styles.threadActionButton}
															onClick={handleReply}
														>
															<Reply size={15} />
															Reply
														</button>

														<button
															type="button"
															className={styles.threadActionButton}
															onClick={handleReplyAll}
														>
															<ReplyAll size={15} />
															Reply All
														</button>

														<button
															type="button"
															className={styles.threadActionButton}
															onClick={handleForward}
														>
															<Forward size={15} />
															Forward
														</button>

													</div>
												)}

										</div>
									);
								}
							)}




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


									<div className={styles.composerFields}>

										<div className={styles.field}>
											<label>To</label>
											<input
												value={actionTo}
												onChange={(e) =>
													setActionTo(e.target.value)
												}
												placeholder="Recipient email"
											/>
										</div>

										<div className={styles.field}>
											<label>Cc</label>
											<input
												value={actionCc}
												onChange={(e) =>
													setActionCc(e.target.value)
												}
												placeholder="Cc"
											/>
										</div>

										<div className={styles.field}>
											<label>Bcc</label>
											<input
												value={actionBcc}
												onChange={(e) =>
													setActionBcc(e.target.value)
												}
												placeholder="Bcc"
											/>
										</div>

										<div className={styles.field}>
											<label>Subject</label>
											<input
												value={actionSubject}
												onChange={(e) =>
													setActionSubject(e.target.value)
												}
											/>
										</div>

									</div>


									<textarea
										className={styles.actionBody}
										value={actionBody}
										onChange={(e) =>
											setActionBody(e.target.value)
										}
										placeholder="Write your message..."
									/>


									<div className={styles.composerFooter}>

										<button
											type="button"
											className={styles.sendButton}
											onClick={handleActionSend}
											disabled={actionSending}
										>
											<Send size={16} />

											{actionSending
												? "Sending..."
												: "Send"}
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
