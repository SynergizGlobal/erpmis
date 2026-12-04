import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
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
	Download,

} from "lucide-react";

import { X } from "lucide-react";

import styles from "./Inbox.module.css";
import { API_BASE_URL } from "../../../config.js";

export default function Inbox() {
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
	const [actionMode, setActionMode] = useState(null);
	const [message, setMessage] = useState("");


	const [actionTo, setActionTo] = useState("");
	const [actionCc, setActionCc] = useState("");
	const [actionBcc, setActionBcc] = useState("");

	const [actionSubject, setActionSubject] = useState("");
	const [actionBody, setActionBody] = useState("");

	const [quotedBody, setQuotedBody] = useState("");
	const [quotedSender, setQuotedSender] = useState("");
	const [quotedDate, setQuotedDate] = useState("");

	const [actionSending, setActionSending] = useState(false);

	const [actionMailId, setActionMailId] = useState(null);

	const [selectedMailIds, setSelectedMailIds] = useState([]);
	const [showBulkMenu, setShowBulkMenu] = useState(false);
	const [showLabelMenu, setShowLabelMenu] = useState(false);
	const [selectedLabel, setSelectedLabel] = useState(null);
	const [labels, setLabels] = useState([]);

	const [threadMessages, setThreadMessages] = useState([]);

	const [currentPage, setCurrentPage] = useState(1);
	const itemsPerPage = 20;

	const navigate = useNavigate();
	const location = useLocation();

	const fetchLabels = async () => {
		try {
			const response = await fetch(
				`${API_BASE_URL}/api/labels`
			);

			if (!response.ok) {
				throw new Error("Failed to load labels");
			}

			const data = await response.json();

			setLabels(Array.isArray(data) ? data : []);
		} catch (error) {
			console.error("Failed to fetch labels:", error);
			setLabels([]);
		}
	};

	useEffect(() => {
		fetchLabels();
	}, []);

	// =========================================================
	// GET LOGGED-IN USER
	// =========================================================

	const getLoggedInUser = () => {
		return (
			sessionStorage.getItem("userId") ||
			localStorage.getItem("userId") ||
			""
		).trim();
	};

	const getEmailValue = (value) => {
		if (typeof value !== "string") return "";

		const match = value.match(
			/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i
		);

		return match ? match[0].trim() : "";
	};

	const getSenderEmail = (mail) => {
		if (!mail) return "";

		const candidates = [
			mail.senderEmail,
			mail.sender_email,
			mail.senderEmailId,
			mail.sender_email_id,
			mail.fromEmail,
			mail.from_email,
			mail.emailId,
			mail.emailAddress,
			mail.email,
			mail.from,
			mail.sender?.email,
			mail.sender?.emailId,
			mail.sender?.emailAddress,
			mail.sender?.email_id,
			mail.originalMail?.senderEmail,
			mail.originalMail?.fromEmail,
			mail.originalMail?.emailId,
			mail.originalMail?.email,
			mail.originalMail?.from,
			mail.originalMail?.sender?.email,
			mail.originalRecipient?.senderEmail,
			mail.originalRecipient?.fromEmail,
		];

		const currentUserEmail = String(
			sessionStorage.getItem("emailId") ||
			localStorage.getItem("emailId") ||
			""
		).trim().toLowerCase();

		for (const candidate of candidates) {
			const email = getEmailValue(candidate);

			if (
				email &&
				email.toLowerCase() !== currentUserEmail
			) {
				return email;
			}
		}

		return "";
	};

	const getSenderDisplay = (mail) => {
		if (!mail) return "Unknown sender";

		const sender = mail.sender || mail.originalMail?.sender || {};

		const username =
			mail.senderName ||
			mail.senderUsername ||
			mail.senderUserName ||
			sender.fullName ||
			sender.displayName ||
			sender.username ||
			sender.userName ||
			"";

		const userId =
			mail.senderId ??
			mail.senderID ??
			mail.sender_id ??
			mail.originalMail?.senderId ??
			mail.originalMail?.senderID ??
			mail.originalMail?.sender_id ??
			sender.userId ??
			sender.user_id ??
			"";

		if (username && userId) {
			return `${username} (${userId})`;
		}

		if (username) return username;
		if (userId) return String(userId);

		return getSenderEmail(mail) || "Unknown sender";
	};


	useEffect(() => {
		setCurrentPage(1);
	}, [search]);


	const getSenderDisplayName = (mail) => {
		if (!mail) return "Unknown sender";

		const name =
			mail.senderName ||
			mail.sender?.fullName ||
			mail.sender?.displayName ||
			mail.sender?.username ||
			mail.sender?.userName ||
			"";

		const id =
			mail.senderId ||
			mail.originalMail?.senderId ||
			mail.originalMail?.senderID ||
			mail.originalMail?.sender_id ||
			"";

		if (name && id) {
			return `${name} (${id})`;
		}

		return name || id || getSenderEmail(mail) || "Unknown sender";
	};


	const openAttachment = async (file) => {
		const attachmentId =
			file?.id ??
			file?.attachmentId ??
			file?.fileId;

		if (attachmentId == null) {
			setPreviewAttachment(file);
			setPreviewUrl(null);
			setPreviewError("Attachment ID is missing.");
			setPreviewLoading(false);
			return;
		}

		if (previewUrl) {
			URL.revokeObjectURL(previewUrl);
		}

		setPreviewAttachment(file);
		setPreviewUrl(null);
		setPreviewError("");
		setPreviewLoading(true);

		try {
			const response = await fetch(
				`${API_BASE_URL}/api/mail/attachment/${attachmentId}`,
				{
					method: "GET",
					credentials: "include",
					headers: {
						Accept: "*/*",
					},
				}
			);

			if (!response.ok) {
				const errorText = await response.text();
				throw new Error(
					errorText || `Unable to load attachment (${response.status})`
				);
			}

			const blob = await response.blob();
			const url = URL.createObjectURL(blob);

			setPreviewUrl(url);
		} catch (err) {
			setPreviewError(
				err.message || "Unable to preview attachment."
			);
		} finally {
			setPreviewLoading(false);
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

	const handleBulkDelete = async () => {
		if (selectedMailIds.length === 0) return;

		const confirmed = window.confirm(
			`Move ${selectedMailIds.length} selected mail${selectedMailIds.length > 1 ? "s" : ""
			} to Trash?`
		);

		if (!confirmed) return;

		const selectedMails = filteredMails.filter((mail) =>
			selectedMailIds.some(
				(id) => String(id) === String(mail.id)
			)
		);

		for (const mail of selectedMails) {
			await handleDeleteMail(mail);
		}

		clearSelection();
	};

	// =========================================================
	// MAIL SELECTION
	// =========================================================

	const toggleMailSelection = (mailId, event) => {
		event.stopPropagation();

		setSelectedMailIds((previous) => {
			const id = String(mailId);

			if (previous.some((item) => String(item) === id)) {
				return previous.filter(
					(item) => String(item) !== id
				);
			}

			return [...previous, mailId];
		});
	};


	const isMailSelected = (mailId) => {
		return selectedMailIds.some(
			(id) => String(id) === String(mailId)
		);
	};


	const toggleSelectAll = (event) => {
		event.stopPropagation();

		if (
			selectedMailIds.length === filteredMails.length &&
			filteredMails.length > 0
		) {
			setSelectedMailIds([]);
			setShowBulkMenu(false);
			setShowLabelMenu(false);
			return;
		}

		setSelectedMailIds(
			filteredMails.map((mail) => mail.id)
		);
	};


	const clearSelection = () => {
		setSelectedMailIds([]);
		setShowBulkMenu(false);
		setShowLabelMenu(false);
	};
	// =========================================================
	// TOGGLE STAR
	// =========================================================


	const handleToggleImportant = async (mail, event) => {

		event.stopPropagation();

		if (!mail?.id) {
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
			alert(
				error.message ||
				"Failed to update star status."
			);
		}
	};

	const handleBulkMarkImportant = async () => {
		if (selectedMailIds.length === 0) return;

		const selectedMails = filteredMails.filter((mail) =>
			selectedMailIds.some(
				(id) => String(id) === String(mail.id)
			)
		);

		for (const mail of selectedMails) {
			if (!mail.starred) {
				await handleToggleImportant(mail, {
					stopPropagation: () => { },
				});
			}
		}

		clearSelection();

		await fetchInbox();
	};

	const handleBulkMarkAsUnread = async () => {
		if (selectedMailIds.length === 0) return;

		// Get the logged-in user's ID
		const userId = getLoggedInUser();

		const selectedMails = filteredMails.filter((mail) =>
			selectedMailIds.some(
				(id) => String(id) === String(mail.id)
			)
		);

		// Only count messages that are currently read.
		// Already-unread messages must not increase the badge.
		const unreadDelta = selectedMails.filter(
			(mail) => !mail.unread
		).length;

		if (!userId) {
			alert("User ID not found. Please log in again.");
			return;
		}

		try {
			const results = await Promise.all(
				selectedMailIds.map(async (mailId) => {
					const response = await fetch(
						`${API_BASE_URL}/api/mail/${mailId}/unread/${encodeURIComponent(userId)}`,
						{
							method: "PUT",
							credentials: "include",
							headers: {
								Accept: "application/json",
							},
						}
					);

					if (!response.ok) {
						const errorText = await response.text();
						throw new Error(
							errorText ||
							`Failed to mark mail ${mailId} as unread`
						);
					}

					return mailId;
				})
			);

			window.dispatchEvent(
				new CustomEvent("mailCountsUpdated", {
					detail: {
						unreadDelta
					}
				})
			);

			await fetchInbox();
			clearSelection();

			console.log("Marked unread:", results);
		} catch (error) {
			console.error("Bulk mark unread failed:", error);
			alert(
				error.message ||
				"Failed to mark selected mails as unread."
			);
		}
	};

	const handleAddLabel = async (label) => {

		if (!label?.id) {
			console.error(
				"Label ID missing:",
				label
			);

			return;
		}

		if (
			!selectedMailIds ||
			selectedMailIds.length === 0
		) {
			return;
		}

		try {

			setSelectedLabel(label);


			// =====================================================
			// ADD LABEL TO EACH SELECTED MAIL
			// =====================================================

			for (const mailId of selectedMailIds) {

				await Promise.all(
					selectedMailIds.map(async (mailId) => {
						const response = await fetch(
							`${API_BASE_URL}/api/labels/mail`,
							{
								method: "POST",
								credentials: "include",
								headers: {
									"Content-Type": "application/json",
								},
								body: JSON.stringify({
									mailId: Number(mailId),
									labelId: Number(label.id),
								}),
							}
						);

						if (!response.ok) {
							throw new Error(
								`Failed to add label to mail ${mailId}`
							);
						}
					})
				);
			}


			// =====================================================
			// SUCCESS
			// =====================================================

			setShowLabelMenu(false);

			setShowBulkMenu(false);


			// Clear selection
			setSelectedMailIds([]);


			// Refresh labels
			await fetchLabels();


			alert(
				`"${label.name}" label added successfully.`
			);


		} catch (error) {

			alert(
				error?.message ||
				"Failed to add label."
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
		try {
			setActionSending(true);
			setError("");
			setMessage("");

			// --------------------------------------------------
			// 1. Get the actual Mail ID
			// --------------------------------------------------
			const mailId =
				actionMailId ||
				selectedMail?.mailId ||
				selectedMail?.mailID ||
				selectedMail?.mail_id ||
				selectedMail?.id;
			if (!mailId) {
				throw new Error("Mail ID is missing");
			}

			// --------------------------------------------------
			// 2. Validate action
			// --------------------------------------------------
			if (!actionMode) {
				throw new Error("Mail action is missing");
			}

			// --------------------------------------------------
			// 3. Convert recipients to arrays
			// --------------------------------------------------
			const to = convertEmailsToArray(actionTo);
			const cc = convertEmailsToArray(actionCc);
			const bcc = convertEmailsToArray(actionBcc);

			// --------------------------------------------------
			// 4. Validate recipients
			// --------------------------------------------------
			if (actionMode === "REPLY" || actionMode === "REPLY_ALL") {
				if (to.length === 0 && cc.length === 0) {
					throw new Error("At least one recipient is required");
				}
			}

			if (actionMode === "FORWARD") {
				if (to.length === 0) {
					throw new Error("Forward recipient is required");
				}
			}

			// --------------------------------------------------
			// 5. Validate body
			// --------------------------------------------------
			if (!actionBody || actionBody.trim() === "") {
				throw new Error("Mail body is required");
			}

			// --------------------------------------------------
			// 6. Prepare request
			// --------------------------------------------------
			const request = {
				to: to,
				cc: cc,
				bcc: bcc,
				subject: actionSubject || "",
				body: actionBody,
			};
			// --------------------------------------------------
			// 7. Select endpoint
			// --------------------------------------------------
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
					`Unsupported mail action: ${actionMode}`
				);
			}

			// --------------------------------------------------
			// 8. Call backend
			// --------------------------------------------------
			const response = await fetch(endpoint, {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					Accept: "application/json",
				},
				credentials: "include",
				body: JSON.stringify(request),
			});



			// --------------------------------------------------
			// 9. Read response
			// --------------------------------------------------
			const responseText = await response.text();
			let result = {};

			if (responseText) {
				try {
					result = JSON.parse(responseText);
				} catch (parseError) {

				}
			}

			// --------------------------------------------------
			// 10. Handle backend error
			// --------------------------------------------------
			if (!response.ok) {
				throw new Error(
					result?.message ||
					result?.error ||
					responseText ||
					"Failed to send mail"
				);
			}

			// --------------------------------------------------
			// 11. Check backend success
			// --------------------------------------------------
			if (result?.success === false) {
				throw new Error(
					result?.message ||
					"Mail could not be sent"
				);
			}

			// --------------------------------------------------
			// 12. SUCCESS MESSAGE
			// --------------------------------------------------
			let successMessage =
				result?.message;

			if (!successMessage) {
				if (actionMode === "REPLY") {
					successMessage = "Reply sent successfully";
				} else if (actionMode === "REPLY_ALL") {
					successMessage = "Reply All sent successfully";
				} else if (actionMode === "FORWARD") {
					successMessage = "Mail forwarded successfully";
				} else {
					successMessage = "Mail sent successfully";
				}
			}

			setMessage(successMessage);

			// --------------------------------------------------
			// 13. Close action compose
			// --------------------------------------------------
			setActionMode(null);

			setActionTo("");
			setActionCc("");
			setActionBcc("");
			setActionSubject("");
			setActionBody("");

			setQuotedBody("");
			setQuotedSender("");
			setQuotedDate("");

			setActionMailId(null);

			// --------------------------------------------------
			// 14. Refresh inbox
			// --------------------------------------------------
			await fetchInbox();

			// --------------------------------------------------
			// 15. Keep success message visible
			// --------------------------------------------------
			setTimeout(() => {
				setMessage("");
			}, 3000);

		} catch (err) {

			setError(
				err?.message ||
				"Failed to send mail"
			);

			// Do NOT close the compose/action window
			// when sending fails.

		} finally {
			setActionSending(false);
		}
	};


	// =========================================================
	// FETCH INBOX
	// =========================================================


	const fetchInbox = async (showLoader = false) => {
		try {
			if (showLoader) {
				setLoading(true);
			}

			setError("");

			let response;

			try {
				response = await fetch(
					`${API_BASE_URL}/api/mail/inbox`,
					{
						method: "GET",
						credentials: "include",
						headers: {
							Accept: "application/json",
						},
						cache: "no-store",
					}
				);
			} finally {
			}

			const responseText = await response.text();

			if (!response.ok) {
				throw new Error(
					`Inbox request failed (${response.status}): ${responseText}`
				);
			}

			let data;

			try {
				data = JSON.parse(responseText);
			} catch {
				throw new Error("Inbox API did not return valid JSON.");
			}

			const inboxData = Array.isArray(data)
				? data
				: Array.isArray(data?.data)
					? data.data
					: null;

			if (!inboxData) {
				throw new Error(
					"Inbox API response is not an array. Check the backend response."
				);
			}

			setMails(inboxData);
		} catch (err) {
			console.error("Inbox loading error:", err);

			setError(
				err.name === "AbortError"
					? "Inbox request timed out. Please check the backend."
					: err.message || "Failed to load inbox."
			);
		} finally {
			if (showLoader) {
				setLoading(false);
			}
		}
	};

	// =========================================================
	// LOAD INBOX
	// =========================================================

	useEffect(() => {
		fetchInbox(true);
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


	const normalizeDateValue = (value) => {
		if (!value) return null;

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
			);
		}

		const date = new Date(value);

		if (Number.isNaN(date.getTime())) {
			return null;
		}

		return date;
	};
	// =========================================================
	// CONVERT BACKEND DATA
	// =========================================================

	const formattedMails = useMemo(() => {
		return mails.map((recipient, index) => {

			// -------------------------------------------------------
			// MAIL OBJECT
			// -------------------------------------------------------

			const mail =
				recipient?.mail ||
				recipient?.mailEntity ||
				recipient?.mailData ||
				recipient;
			// -------------------------------------------------------
			// MAIL ID
			// -------------------------------------------------------

			const mailId =
				getValue(mail, [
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
				]) ||
				getValue(mail, [
					"id",
				]) ||
				getValue(recipient, [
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

			const senderName =
				getValue(mail, [
					"senderName",
					"senderUsername",
					"senderFullName",
					"fullName",
					"displayName",
					"username",
					"userName",
					"employeeName",
				]) ||
				getValue(mail.sender, [
					"fullName",
					"displayName",
					"username",
					"userName",
					"name",
				]) ||
				getValue(recipient, [
					"senderName",
					"senderUsername",
					"senderFullName",
				]) ||
				"";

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
			// CORRESPONDENCE LETTER NO.
			// -------------------------------------------------------

			const correspondenceLetterNo =
				getValue(mail, [
					"correspondenceLetterNo",
					"correspondence_letter_no",
					"correspondenceLetterNumber",
					"correspondence_letter_number",
				]) ??
				getValue(recipient, [
					"correspondenceLetterNo",
					"correspondence_letter_no",
					"correspondenceLetterNumber",
					"correspondence_letter_number",
				]) ??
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

			const to = recipient?.emailId || "";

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
			// ALL MAIL RECIPIENTS (TO / CC / BCC)
			// -------------------------------------------------------

			const allRecipients =
				Array.isArray(mail?.recipients)
					? mail.recipients
					: Array.isArray(recipient?.recipients)
						? recipient.recipients
						: [];

			const toUserIds = [
				...new Set(
					allRecipients
						.filter(r =>
							String(r.recipientType || r.recipient_type || "")
								.toUpperCase() === "TO"
						)
						.map(r => String(r.userId || r.user_id || "").trim())
						.filter(Boolean)
				)
			];

			const ccUserIds = [
				...new Set(
					allRecipients
						.filter(r =>
							String(r.recipientType || r.recipient_type || "")
								.toUpperCase() === "CC"
						)
						.map(r => String(r.userId || r.user_id || "").trim())
						.filter(Boolean)
				)
			];

			const bccUserIds = [
				...new Set(
					allRecipients
						.filter(r =>
							String(r.recipientType || r.recipient_type || "")
								.toUpperCase() === "BCC"
						)
						.map(r => String(r.userId || r.user_id || "").trim())
						.filter(Boolean)
				)
			];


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
			const threadId =
				getValue(mail, [
					"threadId",
					"threadID",
					"thread_id",
				]) ||
				getValue(recipient, [
					"threadId",
					"threadID",
					"thread_id",
				]) ||
				mailId;
			// -------------------------------------------------------
			// ATTACHMENTS ARRAY
			// -------------------------------------------------------



			let attachments =
				getValue(mail, [
					"attachments",
					"mailAttachments",
					"attachmentList",
					"mailAttachmentList",
				]) ||
				getValue(recipient, [
					"attachments",
					"mailAttachments",
					"attachmentList",
					"mailAttachmentList",
				]) ||
				[];

			if (!Array.isArray(attachments)) {
				attachments = [];
			}

			attachments = attachments.map((file) => ({
				...file,
				id: file.id ?? file.attachmentId ?? file.fileId,
				fileName:
					file.fileName ??
					file.filename ??
					file.name ??
					"Attachment",
				mimeType:
					file.mimeType ??
					file.fileType ??
					file.contentType ??
					"",
			}));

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
				// All recipients from backend
				recipients: allRecipients,

				// Recipient IDs separated by type
				toUserIds,
				ccUserIds,
				bccUserIds,
				senderName: senderName || "",
				senderEmail: senderEmail || "",
				senderId: senderId || "",
				subject: String(subject),
				body: String(body),
				preview: getPreview(body),
				referenceId: String(referenceId),
				correspondenceLetterNo: String(correspondenceLetterNo ?? "").trim(),
				category: String(category),
				priority: String(priority).toUpperCase(),
				requiredResponse,
				responseDate,
				createdAt,
				sentAt,
				unread,
				starred,
				attachment,
				threadId,

				parentMailId: getValue(mail, [
					"parentMailId",
					"parentMailID",
					"parent_mail_id",
				]) || getValue(recipient, [
					"parentMailId",
					"parentMailID",
					"parent_mail_id",
				]) || null,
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

	const uniqueFormattedMails = useMemo(() => {
		const map = new Map();

		formattedMails.forEach((mail) => {
			const key = String(mail.id);

			if (!map.has(key)) {
				map.set(key, mail);
			}
		});

		return Array.from(map.values());
	}, [formattedMails]);

	const threadedMails = useMemo(() => {
		const groups = new Map();

		// ---------------------------------------------------------
		// 1. Create lookup by mail ID
		// ---------------------------------------------------------
		const mailById = new Map();

		uniqueFormattedMails.forEach((mail) => {
			if (mail?.id != null) {
				mailById.set(String(mail.id), mail);
			}
		});

		// ---------------------------------------------------------
		// 2. Find the root thread
		// ---------------------------------------------------------
		const getRootThreadId = (mail) => {
			if (!mail) {
				return null;
			}

			// If backend already provides threadId, use it
			if (
				mail.threadId !== undefined &&
				mail.threadId !== null &&
				String(mail.threadId).trim() !== ""
			) {
				return String(mail.threadId);
			}

			// Otherwise follow parentMailId
			let current = mail;
			const visited = new Set();

			while (current) {
				const currentId = current?.id;

				if (
					currentId === undefined ||
					currentId === null
				) {
					break;
				}

				const currentIdString = String(currentId);

				// Prevent infinite loop
				if (visited.has(currentIdString)) {
					break;
				}

				visited.add(currentIdString);

				const parentId = current?.parentMailId;

				if (
					parentId === undefined ||
					parentId === null ||
					String(parentId).trim() === ""
				) {
					return currentIdString;
				}

				const parent = mailById.get(String(parentId));

				if (!parent) {
					// Parent is not present in current inbox response
					return String(parentId);
				}

				current = parent;
			}

			return String(mail.id);
		};

		// ---------------------------------------------------------
		// 3. Group mails
		// ---------------------------------------------------------
		uniqueFormattedMails.forEach((mail) => {
			const threadId = getRootThreadId(mail);

			if (!groups.has(threadId)) {
				groups.set(threadId, []);
			}

			groups.get(threadId).push(mail);
		});

		// ---------------------------------------------------------
		// 4. Build thread objects
		// ---------------------------------------------------------
		return Array.from(groups.entries()).map(
			([threadId, messages]) => {
				const sortedMessages = [...messages].sort(
					(a, b) => {
						const dateA =
							normalizeDateValue(
								a.sentAt || a.createdAt
							)?.getTime() || 0;

						const dateB =
							normalizeDateValue(
								b.sentAt || b.createdAt
							)?.getTime() || 0;

						return dateA - dateB;
					}
				);

				const latestMail =
					sortedMessages[
					sortedMessages.length - 1
					];

				return {
					...latestMail,

					threadId,

					messages: sortedMessages,

					messageCount:
						sortedMessages.length,

					unread: sortedMessages.some(
						(message) => message.unread
					),

					starred: sortedMessages.some(
						(message) => message.starred
					),

					latestMessageId:
						latestMail?.id || null,

					latestParentMailId:
						latestMail?.parentMailId || null,
				};
			}
		);
	}, [uniqueFormattedMails]);
	// =========================================================
	// SEARCH
	// =========================================================

	const filteredMails = useMemo(() => {
		const value = search.toLowerCase().trim();

		if (!value) {
			return threadedMails;
		}

		return threadedMails.filter((mail) => {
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

				mail.messages?.some((threadMail) =>
					threadMail.from
						?.toLowerCase()
						.includes(value) ||

					threadMail.subject
						?.toLowerCase()
						.includes(value) ||

					threadMail.preview
						?.toLowerCase()
						.includes(value) ||

					threadMail.senderEmail
						?.toLowerCase()
						.includes(value)
				) ||

				mail.tags?.some((tag) =>
					tag
						.toLowerCase()
						.includes(value)
				)
			);
		});
	}, [threadedMails, search]);

	const totalPages = Math.ceil(filteredMails.length / itemsPerPage);

	const startIndex = (currentPage - 1) * itemsPerPage;
	const endIndex = startIndex + itemsPerPage;

	const paginatedMails = filteredMails.slice(startIndex, endIndex);
	// =========================================================
	// COUNTS
	// =========================================================

	const totalMails = threadedMails.length;

	const unreadMails = threadedMails.filter(
		(mail) => mail.unread
	).length;


	// =========================================================
	// OPEN MAIL
	// =========================================================

	const openMail = async (mail) => {
		if (!mail) return;
		
		

		setShowPreview(true);
		setSelectedMail({
			...mail,
			messages: [],
		});

		try {
			const threadMessages = await fetchThreadMessages(mail);

			if (!Array.isArray(threadMessages)) {
				throw new Error("Thread response is not an array");
			}

			const existingMessages = mail.messages || [];

			const existingMessagesById = new Map(
				existingMessages.map((message) => [
					String(message.id ?? message.mailId),
					message,
				])
			);

			const normalizedMessages = threadMessages.map((message) => {
				const messageId = message.id ?? message.mailId;

				const existingMessage = existingMessagesById.get(
					String(messageId)
				);

				const attachments =
					Array.isArray(message.attachments) &&
						message.attachments.length > 0
						? message.attachments
						: existingMessage?.attachments || [];

				return {
					...existingMessage,
					...message,
					id: messageId,
					mailId: message.mailId ?? mail.id,
					senderName:
						message.senderName ||
						existingMessage?.senderName ||
						message.senderId ||
						"Unknown user",
					attachments,
				};
				})
				.sort((a, b) => {
					const dateA = new Date(
						a.sentAt ?? a.createdAt ?? 0
					).getTime();

					const dateB = new Date(
						b.sentAt ?? b.createdAt ?? 0
					).getTime();

					return dateA - dateB;
			});

			setSelectedMail({
				...mail,
				messages: normalizedMessages,
				messageCount: normalizedMessages.length,
			});

			if (mail.unread) {
				await markAsRead(mail);
			}
		} catch (err) {
			console.error("Failed to load thread:", err);

			setError(
				err.message || "Failed to load conversation"
			);
		}
	};

	// OPEN MAIL FROM CORRESPONDENCE REGISTER

	useEffect(() => {
		const previewMailId = location.state?.previewMailId;

		if (!previewMailId) {
			return;
		}

		navigate(location.pathname, {
			replace: true,
			state: null
		});
		openMail({
			id: previewMailId,
			mailId: previewMailId,
			unread: false,
			messages: []
		});

	}, [location.state, location.pathname, navigate]);


	// MARK AS READ

	const markAsRead = async (mail) => {
		try {
			const userId = getLoggedInUser();

			if (!userId || !mail.id) {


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
				unread: false,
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

			window.dispatchEvent(
				new CustomEvent("mailCountsUpdated", {
					detail: {
						unreadDelta: -1
					}
				})
			);
		} catch (err) {

		}
	};

	const getUserId = (user) => {
		if (typeof user === "string" || typeof user === "number") {
			return String(user).trim();
		}

		return String(
			user?.userId ??
			user?.user_id ??
			user?.recipientUserId ??
			user?.recipient_user_id ??
			user?.id ??
			""
		).trim();
	};

	const getUserIdsByType = (message, type) => {

		if (!message) return [];

		const directFields = {
			TO: message.toUserIds ?? message.to_user_ids,
			CC: message.ccUserIds ?? message.cc_user_ids,
			BCC: message.bccUserIds ?? message.bcc_user_ids,
		};

		const directIds = directFields[type];

		if (Array.isArray(directIds)) {
			return [...new Set(directIds.map(getUserId).filter(Boolean))];
		}

		// Fetch recipients from backend response
		const recipients =
			message.recipients ??
			message.mailRecipients ??
			message.mailRecipientDTOs ??
			message.recipientList ??
			[];

		if (!Array.isArray(recipients)) return [];

		return [
			...new Set(
				recipients
					.filter((recipient) =>
						String(
							recipient?.recipientType ??
							recipient?.recipient_type ??
							recipient?.type ??
							""
						).toUpperCase() === type
					)
					.map((recipient) =>
						String(
							recipient?.userId ??
							recipient?.user_id ??
							""
						).trim()
					)
					.filter(Boolean)
			)
		];
	};
	const openComposeForMailAction = (mail, mode) => {


		if (!mail) return;


		const messages = Array.isArray(mail.messages)
			? mail.messages
			: [];

		const currentUserId = String(getLoggedInUser() || "").trim();

		const incomingMessages = [...messages].reverse().filter((message) => {
			const senderId = String(
				message.senderId ??
				message.senderID ??
				message.sender_id ??
				message.originalMail?.senderId ??
				""
			).trim();

			return senderId && senderId !== currentUserId;
		});

		const original =
			incomingMessages[0] ||
			messages[messages.length - 1] ||
			mail;

		if (!original) return;

		const senderId = String(
			original.senderId ??
			original.senderID ??
			original.sender_id ??
			original.originalMail?.senderId ??
			""
		).trim();

		// The inbox API response contains the complete recipients array.
		// Thread message objects may not contain this property.
		const recipientSource = Array.isArray(original?.recipients)
			? original
			: Array.isArray(mail?.recipients)
				? mail
				: mail;


		const originalToUserIds = getUserIdsByType(recipientSource, "TO");
		const originalCcUserIds = getUserIdsByType(recipientSource, "CC");
		const originalBccUserIds = getUserIdsByType(recipientSource, "BCC");


		let toUserIds = [];
		let ccUserIds = [];
		let bccUserIds = [];

		if (mode === "REPLY") {
			if (!senderId) {
				setError("Sender user ID is not available.");
				return;
			}

			toUserIds = [senderId];
		}
		if (mode === "REPLY_ALL") {

			// TO = original sender + original TO recipients
			toUserIds = [
				senderId,
				...originalToUserIds,
			]
				.filter(Boolean)
				.filter((id) => id !== currentUserId);

			// CC = original CC recipients
			ccUserIds = originalCcUserIds
				.filter((id) => id !== currentUserId);

			// BCC = original BCC recipients
			bccUserIds = originalBccUserIds
				.filter((id) => id !== currentUserId);

			// Remove duplicates
			toUserIds = [...new Set(toUserIds)];
			ccUserIds = [...new Set(ccUserIds)];
			bccUserIds = [...new Set(bccUserIds)];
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

		const dateValue =
			original.sentAt ??
			original.sentDate ??
			original.sent_at ??
			original.sent_on ??
			original.createdAt ??
			original.createdDate ??
			original.created_at ??
			original.created_on ??
			original.receivedAt ??
			original.timestamp ??
			original.date ??
			original.originalMail?.sentAt ??
			original.originalMail?.createdAt ??
			null;

		const parsedDate = normalizeDateValue(dateValue);

		const originalDate = parsedDate
			? parsedDate.toLocaleString("en-IN", {
				day: "2-digit",
				month: "short",
				year: "numeric",
				hour: "2-digit",
				minute: "2-digit",
			})
			: "Date unavailable";
		// Convert common HTML email bodies to readable text for the textarea.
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
			`From: ${getSenderDisplay(original)}`,
			`Date: ${originalDate}`,
			`Subject: ${originalSubject}`,
			"",
			originalBody,
		].join("\n");


		// Thread message is used for sender, subject and body.
		// Root mail is used for project/contract/correspondence metadata.
		const mailDataSource =
			mail.mail ||
			mail.mailEntity ||
			mail.mailData ||
			mail.originalMail ||
			mail;

		const getFirstValue = (...values) =>
			values.find(
				(value) =>
					value !== undefined &&
					value !== null &&
					String(value).trim() !== ""
			) ?? "";

		// Project ID
		const projectId = getFirstValue(
			mailDataSource.projectId,
			mailDataSource.project_id,
			mailDataSource.project_id_fk,
			mailDataSource.projectIdFk,
			mailDataSource.project?.project_id,
			mailDataSource.project?.projectId,
			original.projectId,
			original.project_id_fk,
			mail.projectId,
			mail.project_id_fk
		);

		// Contract ID
		const contractId = getFirstValue(
			mailDataSource.contractId,
			mailDataSource.contract_id,
			mailDataSource.contract_id_fk,
			mailDataSource.contractIdFk,
			mailDataSource.contract?.contract_id,
			mailDataSource.contract?.contractId,
			original.contractId,
			original.contract_id,
			original.contract_id_fk,
			original.contract?.contract_id,
			mail.contractId,
			mail.contract_id,
			mail.contract_id_fk,
			mail.contract?.contract_id
		);

		// Contract short name (your DB currently stores "Test Contract" here)
		const contractShortName = getFirstValue(
			mailDataSource.contractShortName,
			mailDataSource.contract_short_name,
			mailDataSource.contract_shortname,
			original.contractShortName,
			original.contract_short_name,
			original.contract_shortname,
			mail.contractShortName,
			mail.contract_short_name,
			mail.contract_shortname
		);

		// Contract display name
		const contractName = getFirstValue(
			mailDataSource.contractName,
			mailDataSource.contract_name,
			mailDataSource.contract?.contract_name,
			mailDataSource.contract?.contractName,
			original.contractName,
			original.contract_name,
			mail.contractName,
			mail.contract_name,
			contractShortName
		);

		const correspondenceLetterNo = getFirstValue(
			mailDataSource.correspondenceLetterNo,
			mailDataSource.correspondence_letter_no,
			original.correspondenceLetterNo,
			original.correspondence_letter_no
		);

		const category = getFirstValue(
			mailDataSource.category,
			original.category
		);

		const priority = getFirstValue(
			mailDataSource.priority,
			original.priority,
			"NORMAL"
		);

		const responseDate = getFirstValue(
			mailDataSource.targetResponseDate,
			mailDataSource.target_response_date,
			mailDataSource.responseDate,
			mailDataSource.response_date,
			original.targetResponseDate,
			original.target_response_date,
			original.responseDate,
			original.response_date
		);

		const requiredResponse =
			mailDataSource.requiredResponse ??
			mailDataSource.required_response ??
			original.requiredResponse ??
			original.required_response ??
			false;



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

				projectId,
				contractId,
				contractShortName,
				contractName,
				// Keep project and contract unchanged for replies
				lockProjectContract:
					mode === "REPLY" || mode === "REPLY_ALL",

				correspondenceLetterNo,
				category,
				priority,
				responseDate,
				requiredResponse,

				referenceId: getFirstValue(
					mailDataSource.referenceId,
					original.referenceId
				),

				originalMailId:
					mail.id ??
					mail.mailId ??
					mail.mail_id,

				threadId:
					mail.threadId ??
					mail.thread_id ??
					mail.id,

				originalAttachments: Array.isArray(mail.attachments)
					? mail.attachments
					: [],
			},
		});
		// Close the inbox preview and any legacy inline composer state.
		setShowPreview(false);
		setSelectedMail(null);
		setActionMode(null);
		setActionMailId(null);
	};


	const handleReply = (mail) => {
		if (!mail) {
			console.error("Selected mail is null");
			return;
		}

		openComposeForMailAction(mail, "REPLY");
	};

	const handleReplyAll = (mail) => {
		openComposeForMailAction(mail, "REPLY_ALL");
	};

	const handleForward = (mail) => {
		openComposeForMailAction(mail, "FORWARD");
	};


	const handleBulkMarkAsRead = async () => {
		if (selectedMailIds.length === 0) return;

		const selectedMails = filteredMails.filter((mail) =>
			selectedMailIds.some(
				(id) => String(id) === String(mail.id)
			)
		);

		for (const mail of selectedMails) {
			if (mail.messages?.length > 0) {
				for (const threadMail of mail.messages) {
					if (threadMail.unread) {
						await markAsRead(threadMail);
					}
				}
			} else if (mail.unread) {
				await markAsRead(mail);
			}
		}

		clearSelection();

		await fetchInbox();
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
	// FETCH THREAD MESSAGES
	// =========================================================

	const fetchThreadMessages = async (mail) => {
		const mailId =
			mail.mailId ??
			mail.mailID ??
			mail.mail_id ??
			mail.id;

		if (!mailId) {
			throw new Error("Mail ID is missing");
		}

		const response = await fetch(
			`${API_BASE_URL}/api/mail/${mailId}/thread`,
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

		return Array.isArray(result.data) ? result.data : [];
	};



	const formatThreadDate = (value) => {
		if (!value) {
			return {
				date: "",
				time: "",
			};
		}

		let date;

		if (Array.isArray(value)) {
			const [
				year,
				month,
				day,
				hour = 0,
				minute = 0,
				second = 0,
				nanoseconds = 0,
			] = value;

			date = new Date(
				year,
				month - 1,
				day,
				hour,
				minute,
				second,
				Math.floor(nanoseconds / 1000000)
			);
		} else {
			date = new Date(value);
		}

		if (Number.isNaN(date.getTime())) {
			return {
				date: "",
				time: "",
			};
		}

		return {
			date: date.toLocaleDateString(),
			time: date.toLocaleTimeString([], {
				hour: "2-digit",
				minute: "2-digit",
			}),
		};
	};


	const getLatestMessage = (mail) => {
		if (!mail) return null;

		const messages = mail.messages || [];

		if (messages.length === 0) {
			return mail;
		}

		return messages.reduce((latest, current) => {
			const latestDate = formatThreadDate(
				latest.sentAt
			);

			const currentDate = formatThreadDate(
				current.sentAt
			);

			const latestTime = new Date(
				`${latestDate.date} ${latestDate.time}`
			).getTime();

			const currentTime = new Date(
				`${currentDate.date} ${currentDate.time}`
			).getTime();

			return currentTime > latestTime ? current : latest;
		});
	};
	// =========================================================
	// LOADING
	// =========================================================

	if (loading) {
		return (
			<div className={styles.container}>

				{message && (
					<div className={styles.successMessage}>
						{message}
					</div>
				)}

				{error && (
					<div className={styles.errorMessage}>
						{error}
					</div>
				)}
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



	const loadThread = async (mailId) => {
		const response = await fetch(
			`${API_BASE_URL}/api/mail/${mailId}/thread`,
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
			throw new Error(result.message || "Unable to load mail thread");
		}

		return Array.isArray(result.data) ? result.data : [];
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

						{/* SELECT ALL */}

						<label
							className={styles.selectAllWrapper}
							onClick={(event) => event.stopPropagation()}
						>
							<input
								type="checkbox"
								checked={
									filteredMails.length > 0 &&
									selectedMailIds.length === filteredMails.length
								}
								ref={(element) => {
									if (element) {
										element.indeterminate =
											selectedMailIds.length > 0 &&
											selectedMailIds.length <
											filteredMails.length;
									}
								}}
								onChange={toggleSelectAll}
							/>

							<span className={styles.customCheckbox}></span>
						</label>


						{/* REFRESH */}
						<button
							className={styles.toolButton}
							onClick={() => {
								clearSelection();
								fetchInbox();
							}}
							title="Refresh"
						>
							<RefreshCw size={17} />
						</button>

						{/* <button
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
						</button> */}
						{/* =================================================
						THREE DOTS - ONLY WHEN MAIL IS SELECTED
					================================================== */}

						{selectedMailIds.length > 0 && (
							<>

								<div className={styles.bulkActionWrapper}>

									<button
										type="button"
										className={`${styles.toolButton} ${styles.bulkMoreButton}`}
										title="More"
										onClick={async () => {

											const nextState = !showBulkMenu;

											setShowBulkMenu(nextState);

											setShowLabelMenu(false);

											if (nextState) {
												await fetchLabels();
											}

										}}
									>
										<MoreVertical size={18} />
									</button>


									{/* =================================================
								BULK ACTION MENU
							================================================= */}

									{showBulkMenu && (

										<div
											className={styles.bulkActionMenu}
											onClick={(event) =>
												event.stopPropagation()
											}
										>

											{/* MARK AS READ */}

											<button
												type="button"
												onClick={handleBulkMarkAsRead}
											>
												<MailOpen size={16} />

												<span>
													Mark as read
												</span>
											</button>


											{/* MARK AS UNREAD */}

											<button
												type="button"
												onClick={
													handleBulkMarkAsUnread
												}
											>
												<MailOpen size={16} />

												<span>
													Mark as unread
												</span>
											</button>


											{/* =================================================
										ADD TO LABEL
									================================================== */}

											<div
												className={styles.labelMenuWrapper}
												onMouseEnter={async () => {
													await fetchLabels();
													setShowLabelMenu(true);
												}}
												onMouseLeave={() => {
													setShowLabelMenu(false);
												}}
											>

												<button
													type="button"
													className={
														styles.labelMenuButton
													}
												>
													<span
														className={
															styles.labelIcon
														}
													>
														#
													</span>

													<span>
														Add to label
													</span>

													<span
														className={
															styles.labelArrow
														}
													>
														›
													</span>
												</button>


												{/* LABEL SUBMENU */}

												{showLabelMenu && (

													<div
														className={
															styles.labelSubMenu
														}
													>

														<div
															className={
																styles.labelSubMenuTitle
															}
														>
															Labels
														</div>

														{labels.map(
															(label) => (

																<button
																	key={label.id}
																	type="button"
																	onClick={() => handleAddLabel(label)}
																>
																	<span
																		className={styles.labelDot}
																		style={{
																			backgroundColor: label.color || "#2563EB"
																		}}
																	/>
																	{label.name}
																</button>

															)
														)}

													</div>

												)}

											</div>


											{/* DELETE */}

											{/* <button
												type="button"
												className={
													styles.deleteBulkAction
												}
												onClick={handleBulkDelete}
											>
												<Trash2 size={16} />

												<span>
													Delete
												</span>
											</button> */}


											{/* MARK IMPORTANT */}

											<button
												type="button"
												onClick={
													handleBulkMarkImportant
												}
											>
												<Star size={16} />

												<span>
													Mark as important
												</span>
											</button>

										</div>

									)}

								</div>
								<span className={styles.selectedCount}>
									{selectedMailIds.length} selected
								</span>
							</>
						)}

					</div>


					{/* RIGHT TOOLBAR */}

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

				{	/*	<div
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
				</div>*/}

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
						paginatedMails.map((mail) => {
							const dateInfo =
								formatDate(
									mail.sentAt ||
									mail.createdAt
								);

							return (
								<div
									key={mail.id}
									className={`
        ${styles.mailRow}
        ${mail.unread ? styles.unreadRow : styles.readRow}
        ${selectedMail?.id === mail.id ? styles.activeRow : ""}
    `}
									onClick={() => openMail(mail)}
								>

									{/* CHECKBOX */}

									<label className={styles.mailCheckboxWrapper} onClick={(event) => event.stopPropagation()}>
										<input
											type="checkbox"
											checked={isMailSelected(mail.id)}
											onChange={(event) =>
												toggleMailSelection(
													mail.id,
													event
												)
											}
										/>

										<span className={styles.customCheckbox}></span>
									</label>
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

											<strong
												className={mail.unread ? styles.unreadText : styles.readText}
											>
												{getSenderDisplayName(mail)}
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
											className={`${styles.mailSubject} ${mail.unread ? styles.unreadText : styles.readText
												}`}
										>
											{mail.subject}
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
											{/* <button
												type="button"
												className="transparent-btn"
												title="Move to Trash"
												onClick={(event) =>
													handleDeleteMail(mail, event)
												}
											>
												<Trash2 size={15} />
											</button> */}
										</div>

									</div>
								</div>
							);
						})
					)}
				</div>
				{/* PAGINATION */}

				<div className={styles.pagination}>
					<button
						className={styles.pageBtn}
						onClick={() => {
							if (currentPage > 1) {
								setCurrentPage(currentPage - 1);
							}
						}}
						disabled={currentPage === 1}
					>
						<ChevronLeft size={18} />
					</button>

					<span>
						{filteredMails.length === 0
							? "0"
							: `${startIndex + 1} - ${Math.min(
								endIndex,
								filteredMails.length
							)}`}{" "}
						of {filteredMails.length}
					</span>

					<button
						className={styles.pageBtn}
						onClick={() => {
							if (currentPage < totalPages) {
								setCurrentPage(currentPage + 1);
							}
						}}
						disabled={
							currentPage === totalPages ||
							filteredMails.length === 0
						}
					>
						<ChevronRight size={18} />
					</button>
				</div>
			</div>


			{/* =====================================================
				RIGHT PREVIEW
			====================================================== */}

			{showPreview && selectedMail && (
				<div className={styles.mailPreviewPanel}>
					<div className={styles.previewHeader}>
						<div>
							<h2 className={styles.previewSubject}>
								{selectedMail.subject}
							</h2>
							<div className={styles.mailInfo}>
								<span className={styles.mailId}>
									{selectedMail.referenceId || `MAIL-${selectedMail.id}`}
								</span>
								<span className={styles.mailDate}>
									{
										formatDate(selectedMail.sentAt || selectedMail.createdAt).date
									}
									{" • "}
									{
										formatDate(selectedMail.sentAt || selectedMail.createdAt).time
									}
								</span>
							</div>
						</div>

						<div className={styles.previewButtons}>
							<button className={styles.moreBtn}>
								<MoreVertical size={18} />
							</button>
							<button className={styles.closePreview}
								onClick={() => {
									setShowPreview(false);
									setSelectedMail(null);
								}}
							>
								<X size={18} />
							</button>
						</div>
					</div>

					{/* SENDER */}
					<div className={styles.previewContent}>

						<div className={styles.senderCard}>
							<div className={styles.avatar}>
								{(getSenderDisplayName(selectedMail) ||
									selectedMail.senderName ||
									selectedMail.senderId ||
									"U")
									.charAt(0)
									.toUpperCase()}
							</div>

							<div className={styles.senderDetails}>
								<h4>
									{getSenderDisplayName(selectedMail) ||
										selectedMail.senderName ||
										selectedMail.senderId ||
										"Unknown user"}
								</h4>

								<span>
									User ID: {selectedMail.senderId || "Not available"}
								</span>

								<small>To: You</small>
							</div>
						</div>

						{/* MAIL DETAILS */}

						<div style={{ padding: "14px 18px", borderBottom: "1px solid #e5e7eb", background: "#fafafa", }}>
							<div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "10px 20px", fontSize: "13px", }}>
								{/* REFERENCE */}
								<div>
									<strong>Reference ID:</strong>
									<div style={{ marginTop: "3px", color: "#4b5563", }}>
										{selectedMail.referenceId || "-"}
									</div>
								</div>

								{/* CORRESPONDENCE NO. */}
								<div>
									<strong>Correspondence No.:</strong>
									<div style={{ marginTop: "3px", color: "#4b5563" }}>
										{selectedMail?.correspondenceLetterNo?.trim() || "-"}
									</div>
								</div>
								{/* CATEGORY */}

								<div>
									<strong>Category:</strong>
									<div style={{ marginTop: "3px", color: "#4b5563", }}>
										{selectedMail.category || "-"}
									</div>
								</div>

								{/* PRIORITY */}

								<div>
									<strong>Priority:</strong>
									<div style={{ marginTop: "3px", color: "#4b5563", fontWeight: 600, }}>
										{selectedMail.priority || "NORMAL"}
									</div>
								</div>

								{/* RESPONSE REQUIRED */}

								<div>
									<strong>Response Required:</strong>
									<div style={{ marginTop: "3px", color: "#4b5563", }}>
										{selectedMail.requiredResponse ? "Yes" : "No"}
									</div>
								</div>

								{/* RESPONSE DATE */}

								{selectedMail.requiredResponse && (
									<div>
										<strong>Target Response Date:</strong>
										<div style={{ marginTop: "3px", color: "#4b5563", }}>
											{formatResponseDate(selectedMail.responseDate) || "-"}
										</div>
									</div>
								)}

								{/* RECIPIENT TYPE */}

								<div>
									<strong>Recipient Type:</strong>
									<div style={{ marginTop: "3px", color: "#4b5563", }}>
										{selectedMail.recipientType || "-"}
									</div>
								</div>
							</div>

							{/* TO */}
							<div style={{ marginTop: "12px", fontSize: "13px" }}>
								<strong>To:</strong>
								<div style={{ marginTop: "3px", color: "#4b5563" }}>
									{(selectedMail.toUserIds || selectedMail.to || []).join(", ") || "-"}
								</div>
							</div>

							{/* CC */}
							{(selectedMail.ccUserIds || selectedMail.cc || []).length > 0 && (
								<div style={{ marginTop: "8px", fontSize: "13px" }}>
									<strong>CC:</strong>
									<div style={{ marginTop: "3px", color: "#4b5563" }}>
										{(selectedMail.ccUserIds || selectedMail.cc).join(", ")}
									</div>
								</div>
							)}

							{/* BCC */}
							{(selectedMail.bccUserIds || selectedMail.bcc || []).length > 0 && (
								<div style={{ marginTop: "8px", fontSize: "13px" }}>
									<strong>BCC:</strong>
									<div style={{ marginTop: "3px", color: "#4b5563" }}>
										{(selectedMail.bccUserIds || selectedMail.bcc).join(", ")}
									</div>
								</div>
							)}
						</div>

						{/* TAGS */}

						<div className={styles.tagSection}>
							{selectedMail.tags?.map((tag) => (
								<span key={tag} className={styles.previewTag}>
									#{tag}
								</span>
							)
							)}

							{selectedMail.status && (
								<span className={styles.statusTag}>
									{selectedMail.status}
								</span>
							)}
						</div>

						{/* BODY */}



						{/* =================================================
    CONVERSATION / THREAD
================================================= */}

						<div className={styles.conversationContainer}>
							{(selectedMail.messages?.length > 0
								? selectedMail.messages
								: [selectedMail]
							).map((message, index) => {

								const messageDate = formatThreadDate(
									message.sentAt || message.createdAt
								);

								const senderName =
									message.senderName ||
									message.senderId ||
									"Unknown user";

								const toUsers = message.toUserIds || [];
								const ccUsers = message.ccUserIds || [];
								const bccUsers = message.bccUserIds || [];

								return (
									<div
										key={message.id || index}
										className={styles.conversationMessage}
									>

										{/* MESSAGE HEADER */}

										<div className={styles.conversationHeader}>
											<div className={styles.conversationSender}>

												<div className={styles.avatar}>
													{senderName
														.charAt(0)
														.toUpperCase()}
												</div>

												<div>
													<strong>{senderName}</strong>

													<div className={styles.conversationEmail}>
														User ID: {message.senderId || "Not available"}
													</div>
												</div>
											</div>

											<div className={styles.conversationDate}>
												{messageDate.date} • {messageDate.time}
											</div>
										</div>

										{/* MESSAGE SUBJECT */}

										<div className={styles.conversationSubject}>
											<strong>{message.subject || selectedMail.subject}</strong>

											{message.action && (
												<span className={styles.statusTag}>
													{message.action}
												</span>
											)}
										</div>

										{/* TO */}

										<div className={styles.conversationRecipients}>
											<strong>To:</strong>{" "}
											{toUsers.length > 0
												? toUsers.join(", ")
												: "-"}
										</div>

										{/* CC */}

										{ccUsers.length > 0 && (
											<div className={styles.conversationRecipients}>
												<strong>CC:</strong>{" "}
												{ccUsers.join(", ")}
											</div>
										)}

										{/* BCC */}

										{bccUsers.length > 0 && (
											<div className={styles.conversationRecipients}>
												<strong>BCC:</strong>{" "}
												{bccUsers.join(", ")}
											</div>
										)}

										{/* MESSAGE BODY */}

										<div className={styles.mailBody}>
											{message.body ? (
												<div
													dangerouslySetInnerHTML={{
														__html: message.body,
													}}
												/>
											) : (
												<p>No message content.</p>
											)}
										</div>

										{/* ATTACHMENTS */}

										{message.attachments?.length > 0 && (
											<div className={styles.attachmentSection}>
												<h4>Attachments</h4>

												<div className={styles.attachments}>
													{message.attachments.map((file, fileIndex) => (
														<div
															key={
																file.id ??
																file.attachmentId ??
																file.fileId ??
																fileIndex
															}
															className={styles.attachmentCard}
															onClick={(event) => {
																event.preventDefault();
																event.stopPropagation();
																openAttachment(file);
															}}
															title="Click to view attachment"
															role="button"
															tabIndex={0}
															onKeyDown={(event) => {
																if (
																	event.key === "Enter" ||
																	event.key === " "
																) {
																	event.preventDefault();
																	event.stopPropagation();
																	openAttachment(file);
																}
															}}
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

																<button
																	type="button"
																	className={styles.downloadButton}
																	title="Download"
																	onClick={(event) => {
																		event.preventDefault();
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
								);
							})}
						</div>

						{/* REPOSITORY DOCUMENTS */}

						{selectedMail
							.repositoryDocumentIds
							?.length > 0 && (
								<div className={styles.documentInfoSection}>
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

						{/* ACTIONS */}

						<div className={styles.bottomActions}>

							<button
								type="button"
								className={styles.primaryBtn}
								onClick={() => handleReply(selectedMail)}
							>
								Reply
							</button>

							<button
								type="button"
								className={styles.secondaryBtn}
								onClick={() => handleReplyAll(selectedMail)}
							>
								Reply All
							</button>

							<button
								type="button"
								className={styles.secondaryBtn}
								onClick={() => handleForward(selectedMail)}
							>
								Forward
							</button>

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