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

	// =========================================================
	// FETCH INBOX
	// =========================================================

	const fetchInbox = async () => {
		try {
			setLoading(true);
			setError("");

			const response = await fetch(`${API_BASE_URL}/api/mail/inbox`, {
				method: "GET",
				credentials: "include",
				headers: {
					Accept: "application/json",
				},
			});

			const responseText = await response.text();

			console.log("=================================");
			console.log("INBOX STATUS:", response.status);
			console.log("INBOX RAW RESPONSE:");
			console.log(responseText);
			console.log("=================================");

			if (!response.ok) {
				throw new Error(
					responseText || `Failed to load inbox (${response.status})`
				);
			}

			let data;

			try {
				data = JSON.parse(responseText);
			} catch (jsonError) {
				throw new Error("Backend did not return valid JSON");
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
				throw new Error("Inbox response is not an array");
			}
		} catch (err) {
			console.error("Inbox error:", err);

			setError(err.message || "Failed to load inbox");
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
	// CONVERT BACKEND DATA
	// =========================================================

	const formattedMails = useMemo(() => {
		return mails.map((recipient, index) => {
			console.log(`Processing inbox record ${index}:`, recipient);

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

			const mailId = getValue(mail, [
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
			// SENDER
			// -------------------------------------------------------

			const senderId = getValue(recipient, [
				"senderId",
				"senderID",
				"sender_id",
			]);

			const senderEmail = getValue(recipient, [
				"senderEmail",
				"sender_email",
			]);

			const sender = senderEmail || senderId || "Unknown Sender";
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

			const readValue = getValue(recipient, [
				"read",
				"isRead",
				"readStatus",
				"read_status",
			]);

			const unread =
				readValue === false ||
				readValue === "false" ||
				readValue === 0;

			// -------------------------------------------------------
			// STARRED
			// -------------------------------------------------------

			const important =
				getValue(mail, [
					"starred",
					"important",
					"isStarred",
				]) === true ||
				getValue(recipient, [
					"starred",
					"important",
					"isStarred",
				]) === true;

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
			// STATUS
			// -------------------------------------------------------

			let status = "Open";

			const acknowledged = getValue(recipient, [
				"acknowledged",
				"isAcknowledged",
			]);

			const replied = getValue(recipient, [
				"replied",
				"isReplied",
			]);

			if (
				acknowledged === true ||
				acknowledged === "true"
			) {
				status = "Acknowledged";
			} else if (
				replied === true ||
				replied === "true"
			) {
				status = "Replied";
			}

			// -------------------------------------------------------
			// ATTACHMENT
			// -------------------------------------------------------

			const attachment =
				getValue(mail, [
					"attachment",
					"hasAttachment",
					"hasAttachments",
				]) === true ||
				getValue(recipient, [
					"attachment",
					"hasAttachment",
					"hasAttachments",
				]) === true;

			// -------------------------------------------------------
			// USER ID
			// -------------------------------------------------------

			const recipientUserId = getValue(recipient, [
				"userId",
				"userID",
				"user_id",
				"userIdFk",
				"user_id_fk",
			]);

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
			// FINAL OBJECT
			// -------------------------------------------------------

			const result = {
				id: mailId,

				// Display sender email
				from: String(sender),

				// Keep separately
				senderEmail: senderEmail || "",

				// Keep sender ID if needed
				senderId: senderId || "",
				subject: String(subject),

				body: String(body),

				preview: getPreview(body),

				createdAt,

				sentAt,

				unread,

				important,

				attachment,

				status,

				recipientType:
					getValue(recipient, [
						"recipientType",
						"recipient_type",
					]) || "",

				emailId: String(emailId),

				userId: recipientUserId || "",

				tags,

				originalRecipient: recipient,

				originalMail: mail,
			};

			console.log("FORMATTED MAIL:", result);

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
				mail.from?.toLowerCase().includes(value) ||
				mail.subject?.toLowerCase().includes(value) ||
				mail.preview?.toLowerCase().includes(value)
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
			console.error("Mark as read error:", err);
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
									markAsRead(selectedMail);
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
						borderBottom: "1px solid #e5e7eb",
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
								justifyContent: "center",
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
						borderBottom: "1px solid #e5e7eb",
					}}
				>

					<input
						type="text"
						placeholder="Search mail..."
						value={search}
						onChange={(e) =>
							setSearch(e.target.value)
						}
						style={{
							width: "100%",
							padding: "10px 12px",
							border: "1px solid #d1d5db",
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

							const dateInfo = formatDate(
								mail.sentAt || mail.createdAt
							);

							return (
								<div
									key={mail.id}
									className={`${styles.mailRow} ${selectedMail?.id === mail.id
										? styles.activeRow
										: ""
										}`}
									onClick={() => openMail(mail)}
								>

									{/* TOP */}

									<div className={styles.mailTop}>

										<div className={styles.mailSender}>

											{mail.unread && (
												<span
													className={styles.unreadDot}
												/>
											)}

											<strong>
												{mail.from}
											</strong>

										</div>

										<div className={styles.mailTime}>
											{dateInfo.time}
										</div>

									</div>

									{/* SUBJECT */}

									<div className={styles.mailSubjectRow}>

										<span className={styles.mailId}>
											#MAIL-{mail.id}
										</span>

										<span className={styles.mailSubject}>
											{mail.subject}
										</span>

									</div>

									{/* PREVIEW */}

									<div className={styles.mailPreview}>
										{mail.preview ||
											"No message content"}
									</div>

									{/* BOTTOM */}

									<div className={styles.mailBottom}>

										<div className={styles.tags}>

											{mail.tags?.map((tag) => (
												<span
													key={tag}
													className={styles.tag}
												>
													#{tag}
												</span>
											))}

											{mail.status && (
												<span className={styles.tag}>
													{mail.status}
												</span>
											)}

										</div>

										<div className={styles.rightIcons}>

											{mail.attachment && (
												<Paperclip size={15} />
											)}

											<Star
												size={16}
												fill={
													mail.important
														? "#fbbf24"
														: "none"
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

				<div className={styles.mailPreviewPanel}>

					{/* HEADER */}

					<div className={styles.previewHeader}>

						<div>

							<h2 className={styles.previewSubject}>
								{selectedMail.subject}
							</h2>

							<div className={styles.mailInfo}>

								<span className={styles.mailId}>
									MAIL-{selectedMail.id}
								</span>

								<span className={styles.mailDate}>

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

						<div className={styles.previewButtons}>

							<button className={styles.moreBtn}>
								<MoreVertical size={18} />
							</button>

							<button
								className={styles.closePreview}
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

					<div className={styles.senderCard}>

						<div className={styles.avatar}>
							{selectedMail.from
								? selectedMail.from
									.charAt(0)
									.toUpperCase()
								: "U"}
						</div>

						<div className={styles.senderDetails}>

							<h4>
								{selectedMail.from}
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

					{/* TAGS */}

					<div className={styles.tagSection}>

						{selectedMail.tags?.map((tag) => (
							<span
								key={tag}
								className={styles.previewTag}
							>
								#{tag}
							</span>
						))}

						<span className={styles.statusTag}>
							{selectedMail.status}
						</span>

					</div>

					{/* BODY */}

					<div className={styles.mailBody}>

						{selectedMail.body ? (

							<div
								dangerouslySetInnerHTML={{
									__html: selectedMail.body,
								}}
							/>

						) : (

							<p>
								No message content.
							</p>

						)}

					</div>

					{/* ATTACHMENT */}

					{selectedMail.attachment && (

						<div className={styles.attachmentSection}>

							<h4>
								Attachments
							</h4>

							<div className={styles.attachments}>

								<div className={styles.attachmentCard}>

									<div className={styles.fileIcon}>
										📄
									</div>

									<div>

										<div className={styles.fileName}>
											Attachment
										</div>

									</div>

								</div>

							</div>

						</div>

					)}

					{/* ACTIONS */}

					<div className={styles.bottomActions}>

						<button className={styles.primaryBtn}>
							Reply
						</button>

						<button className={styles.secondaryBtn}>
							Reply All
						</button>

						<button className={styles.secondaryBtn}>
							Forward
						</button>

					</div>

					{/* PAGINATION */}

					<div className={styles.pagination}>

						<button className={styles.pageBtn}>
							<ChevronLeft size={18} />
						</button>

						<span>
							{filteredMails.length === 0
								? "0"
								: `1 - ${filteredMails.length}`}{" "}
							of {totalMails}
						</span>

						<button className={styles.pageBtn}>
							<ChevronRight size={18} />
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