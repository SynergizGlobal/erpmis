import React, {
	useEffect,
	useMemo,
	useState,
} from "react";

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
	X,
	Reply,
	ReplyAll,
	Forward,
	Send,
} from "lucide-react";

import styles from "./SentMail.module.css";

import { API_BASE_URL } from "../../../config.js";

export default function SentMail() {

	const [mails, setMails] = useState([]);

	const [search, setSearch] = useState("");

	const [selectedMail, setSelectedMail] =
		useState(null);

	const [showPreview, setShowPreview] =
		useState(false);

	const [loading, setLoading] =
		useState(true);

	const [error, setError] =
		useState("");

	// =====================================================
	// ACTION COMPOSER
	// =====================================================

	const [actionMode, setActionMode] =
		useState(null);

	const [actionTo, setActionTo] =
		useState("");

	const [actionCc, setActionCc] =
		useState("");

	const [actionBcc, setActionBcc] =
		useState("");

	const [actionSubject, setActionSubject] =
		useState("");

	const [actionBody, setActionBody] =
		useState("");

	const [quotedBody, setQuotedBody] =
		useState("");

	const [quotedSender, setQuotedSender] =
		useState("");

	const [quotedDate, setQuotedDate] =
		useState("");

	const [actionSending, setActionSending] =
		useState(false);


	// =====================================================
	// GET LOGGED-IN USER
	// =====================================================

	const getLoggedInUser = () => {

		return (
			sessionStorage.getItem("userId") ||
			localStorage.getItem("userId") ||
			sessionStorage.getItem("emailId") ||
			localStorage.getItem("emailId")
		);
	};


	// =====================================================
	// EMAIL HELPER
	// =====================================================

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
			mail.senderEmail ||
			mail.emailId ||
			mail.from ||
			"";

		setQuotedSender(
			senderEmail || "Unknown sender"
		);

		const dateValue =
			mail.sentAt ||
			mail.createdAt;

		if (dateValue) {

			const date =
				new Date(dateValue);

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
	// START REPLY
	// =====================================================

	const handleReply = () => {

		if (!selectedMail) {
			return;
		}

		const sender =
			selectedMail.senderEmail ||
			selectedMail.from ||
			"";

		setActionMode("REPLY");

		setActionTo(sender);

		setActionCc("");

		setActionBcc("");

		const subject =
			selectedMail.subject || "";

		setActionSubject(
			subject.startsWith("Re:")
				? subject
				: `Re: ${subject}`
		);

		setActionBody("");

		prepareQuotedMail(
			selectedMail
		);
	};


	// =====================================================
	// START REPLY ALL
	// =====================================================

	const handleReplyAll = () => {

		if (!selectedMail) {
			return;
		}

		const sender =
			selectedMail.senderEmail ||
			selectedMail.from ||
			"";

		let to = sender;

		const ccList =
			convertEmailsToArray(
				selectedMail.cc
			);

		const originalTo =
			convertEmailsToArray(
				selectedMail.to
			);

		const currentUser =
			getLoggedInUser();

		const allRecipients = [
			...originalTo,
			...ccList,
		];

		const filteredRecipients =
			allRecipients.filter(
				(email) =>
					String(email).toLowerCase() !==
					String(currentUser).toLowerCase()
			);

		if (filteredRecipients.length > 0) {

			to =
				filteredRecipients[0];

		}

		const remainingCc =
			filteredRecipients.slice(1);

		setActionMode(
			"REPLY_ALL"
		);

		setActionTo(to);

		setActionCc(
			remainingCc.join(", ")
		);

		setActionBcc("");

		const subject =
			selectedMail.subject || "";

		setActionSubject(
			subject.startsWith("Re:")
				? subject
				: `Re: ${subject}`
		);

		setActionBody("");

		prepareQuotedMail(
			selectedMail
		);
	};


	// =====================================================
	// START FORWARD
	// =====================================================

	const handleForward = () => {

		if (!selectedMail) {
			return;
		}

		setActionMode("FORWARD");

		setActionTo("");

		setActionCc("");

		setActionBcc("");

		const subject =
			selectedMail.subject || "";

		setActionSubject(
			subject.startsWith("Fwd:")
				? subject
				: `Fwd: ${subject}`
		);

		setActionBody(
			selectedMail.body || ""
		);

		prepareQuotedMail(
			selectedMail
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

		setActionSending(true);

		try {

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


			const requestBody = {

				to: to,

				cc: cc,

				bcc: bcc,

				subject:
					actionSubject.trim(),

				body:
					actionBody.trim(),
			};


			console.log(
				"SENT MAIL ACTION:"
			);

			console.log(
				"MAIL ID:",
				selectedMail.id
			);

			console.log(
				"ACTION:",
				actionMode
			);

			console.log(
				"REQUEST:",
				requestBody
			);


			let endpoint = "";


			// =================================================
			// REPLY
			// =================================================

			if (
				actionMode === "REPLY"
			) {

				endpoint =
					`${API_BASE_URL}/api/mail/${selectedMail.id}/reply`;

			}


			// =================================================
			// REPLY ALL
			// =================================================

			else if (
				actionMode === "REPLY_ALL"
			) {

				endpoint =
					`${API_BASE_URL}/api/mail/${selectedMail.id}/reply-all`;

			}


			// =================================================
			// FORWARD
			// =================================================

			else if (
				actionMode === "FORWARD"
			) {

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


			const response =
				await fetch(
					endpoint,
					{
						method: "POST",

						credentials: "include",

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


			alert(
				actionMode === "REPLY_ALL"
					? "Reply All sent successfully."
					: actionMode === "FORWARD"
						? "Mail forwarded successfully."
						: "Reply sent successfully."
			);


			closeActionComposer();


			// Refresh sent mails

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


			const response =
				await fetch(
					`${API_BASE_URL}/api/mail/sent`,
					{
						method: "GET",

						credentials: "include",

						headers: {
							Accept:
								"application/json",
						},
					}
				);


			const responseText =
				await response.text();


			console.log(
				"SENT MAIL STATUS:",
				response.status
			);

			console.log(
				"SENT MAIL RESPONSE:",
				responseText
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

			} catch (error) {

				throw new Error(
					"Backend did not return valid JSON."
				);
			}


			console.log(
				"SENT MAIL DATA:",
				data
			);


			if (Array.isArray(data)) {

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


					const senderEmail =
						getValue(
							mailObject,
							[
								"senderEmail",
								"sender_email",
								"fromEmail",
								"from_email",
								"emailId",
							]
						) ||
						getValue(
							mail,
							[
								"senderEmail",
								"sender_email",
								"fromEmail",
								"from_email",
								"emailId",
							]
						) ||
						"";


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
						) || "";


					const referenceId =
						getValue(
							mailObject,
							[
								"referenceId",
								"referenceID",
								"reference_id",
								"refId",
							]
						) || "";


					const category =
						getValue(
							mailObject,
							[
								"category",
								"mailCategory",
								"mail_category",
							]
						) || "";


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


					const createdAt =
						getValue(
							mailObject,
							[
								"createdAt",
								"createdDate",
								"created_at",
							]
						);


					const sentAt =
						getValue(
							mailObject,
							[
								"sentAt",
								"sentDate",
								"sent_at",
							]
						);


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


					return {

						id: mailId,

						from:
							senderEmail,

						senderEmail:
							senderEmail,

						subject:
							String(subject),

						body:
							String(body),

						preview:
							String(body)
								.replace(
									/<[^>]*>/g,
									""
								)
								.substring(
									0,
									100
								),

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

						originalMail:
							mailObject,

						originalRecipient:
							mail,
					};
				}
			);

		}, [mails]);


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

				return formattedMails;
			}


			return formattedMails.filter(
				(mail) => {

					return (

						mail.subject
							?.toLowerCase()
							.includes(value)

						||

						mail.body
							?.toLowerCase()
							.includes(value)

						||

						mail.referenceId
							?.toLowerCase()
							.includes(value)

						||

						formatEmailList(
							mail.to
						)
							.toLowerCase()
							.includes(value)

					);
				}
			);

		}, [
			formattedMails,
			search,
		]);


	// =====================================================
	// FORMAT EMAIL LIST
	// =====================================================

	const formatEmailList = (value) => {

		if (!value) {
			return "";
		}

		if (Array.isArray(value)) {

			return value.join(", ");
		}

		return String(value);
	};


	// =====================================================
	// FORMAT DATE
	// =====================================================

	const formatDate = (dateValue) => {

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


	// =====================================================
	// OPEN MAIL
	// =====================================================

	const openMail = (mail) => {

		setSelectedMail(mail);

		setShowPreview(true);

		closeActionComposer();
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
	// LOADING
	// =====================================================

	if (loading) {

		return (
			<div className={styles.container}>

				<div className={styles.loading}>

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
			<div className={styles.container}>

				<div className={styles.error}>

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


	// =====================================================
	// MAIN UI
	// =====================================================

	return (

		<div className={styles.container}>

			{/* ========================================= */}
			{/* HEADER */}
			{/* ========================================= */}

			<div className={styles.header}>

				<h2>
					Sent Mail
				</h2>


				<div className={styles.headerActions}>

					<input
						type="text"
						placeholder="Search sent mail..."
						value={search}
						onChange={(e) =>
							setSearch(
								e.target.value
							)
						}
						className={
							styles.searchInput
						}
					/>


					<button
						onClick={
							fetchSentMails
						}
						title="Refresh"
					>
						<RefreshCw
							size={18}
						/>
					</button>

				</div>

			</div>


			{/* ========================================= */}
			{/* MAIL LIST */}
			{/* ========================================= */}

			<div className={styles.mailList}>

				{filteredMails.length === 0 ? (

					<div
						className={
							styles.empty
						}
					>
						No sent mails found.
					</div>

				) : (

					filteredMails.map(
						(mail) => {

							const date =
								formatDate(
									mail.sentAt ||
									mail.createdAt
								);


							return (

								<div
									key={mail.id}
									className={
										styles.mailRow
									}
									onClick={() =>
										openMail(
											mail
										)
									}
								>

									<Star
										size={18}
									/>


									<div
										className={
											styles.mailContent
										}
									>

										<div
											className={
												styles.mailTop
											}
										>

											<span>
												To:{" "}
												{formatEmailList(
													mail.to
												)}
											</span>

											<span>
												{
													date.date
												}
											</span>

										</div>


										<div
											className={
												styles.subject
											}
										>
											{
												mail.subject
											}
										</div>


										<div
											className={
												styles.preview
											}
										>
											{
												mail.preview
											}
										</div>

									</div>

								</div>
							);
						}
					)
				)}

			</div>


			{/* ========================================= */}
			{/* GMAIL STYLE MAIL VIEW */}
			{/* ========================================= */}

			{showPreview &&
				selectedMail && (

					<div
						className={
							styles.previewOverlay
						}
					>

						<div
							className={
								styles.previewPanel
							}
						>

							{/* HEADER */}

							<div
								className={
									styles.previewHeader
								}
							>

								<button
									onClick={
										closePreview
									}
								>
									<X
										size={20}
									/>
								</button>


								<strong>
									{
										selectedMail.subject
									}
								</strong>

							</div>


							{/* MAIL DETAILS */}

							<div
								className={
									styles.mailDetails
								}
							>

								<div>

									<strong>
										From:
									</strong>

									<span>
										{
											selectedMail.senderEmail ||
											getLoggedInUser()
										}
									</span>

								</div>


								<div>

									<strong>
										To:
									</strong>

									<span>
										{
											formatEmailList(
												selectedMail.to
											)
										}
									</span>

								</div>


								{selectedMail.cc &&
									formatEmailList(
										selectedMail.cc
									) && (

										<div>

											<strong>
												Cc:
											</strong>

											<span>
												{
													formatEmailList(
														selectedMail.cc
													)
												}
											</span>

										</div>
									)}


								{selectedMail.bcc &&
									formatEmailList(
										selectedMail.bcc
									) && (

										<div>

											<strong>
												Bcc:
											</strong>

											<span>
												{
													formatEmailList(
														selectedMail.bcc
													)
												}
											</span>

										</div>
									)}


								<div>

									<strong>
										Date:
									</strong>

									<span>
										{
											formatDate(
												selectedMail.sentAt ||
												selectedMail.createdAt
											).date
										}{" "}
										{
											formatDate(
												selectedMail.sentAt ||
												selectedMail.createdAt
											).time
										}
									</span>

								</div>

							</div>


							{/* BODY */}

							<div
								className={
									styles.mailBody
								}
							>

								<div
									dangerouslySetInnerHTML={{
										__html:
											selectedMail.body ||
											"",
									}}
								/>

							</div>


							{/* ATTACHMENTS */}

							{selectedMail.attachments?.length >
								0 && (

									<div
										className={
											styles.attachments
										}
									>

										<strong>
											Attachments
										</strong>

										{selectedMail.attachments.map(
											(
												attachment,
												index
											) => (

												<div
													key={
														attachment.id ||
														index
													}
												>

													<Paperclip
														size={16}
													/>

													{
														attachment.fileName ||
														attachment.file_name ||
														attachment.name
													}

												</div>

											)
										)}

									</div>
								)}


							{/* ================================= */}
							{/* ACTION BUTTONS */}
							{/* ================================= */}

							{!actionMode && (

								<div
									className={
										styles.actionButtons
									}
								>

									<button
										onClick={
											handleReply
										}
									>

										<Reply
											size={17}
										/>

										Reply

									</button>


									{/*<button
										onClick={
											handleReplyAll
										}
									>

										<ReplyAll
											size={17}
										/>

										Reply All

									</button>*/}


									<button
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
							)}


							{/* ================================= */}
							{/* ACTION COMPOSER */}
							{/* ================================= */}

							{actionMode && (

								<div
									className={
										styles.actionComposer
									}
								>

									<div
										className={
											styles.composerTitle
										}
									>

										{actionMode ===
											"REPLY"
											? "Reply"
											: actionMode ===
												"REPLY_ALL"
												? "Reply All"
												: "Forward"}


										<button
											onClick={
												closeActionComposer
											}
										>

											<X
												size={17}
											/>

										</button>

									</div>


									{/* TO */}

									<div
										className={
											styles.field
										}
									>

										<label>
											To
										</label>

										<input
											value={
												actionTo
											}
											onChange={(e) =>
												setActionTo(
													e.target.value
												)
											}
											placeholder="Recipient email"
										/>

									</div>


									{/* CC */}

									<div
										className={
											styles.field
										}
									>

										<label>
											Cc
										</label>

										<input
											value={
												actionCc
											}
											onChange={(e) =>
												setActionCc(
													e.target.value
												)
											}
											placeholder="Cc"
										/>

									</div>


									{/* BCC */}

									<div
										className={
											styles.field
										}
									>

										<label>
											Bcc
										</label>

										<input
											value={
												actionBcc
											}
											onChange={(e) =>
												setActionBcc(
													e.target.value
												)
											}
											placeholder="Bcc"
										/>

									</div>


									{/* SUBJECT */}

									<div
										className={
											styles.field
										}
									>

										<label>
											Subject
										</label>

										<input
											value={
												actionSubject
											}
											onChange={(e) =>
												setActionSubject(
													e.target.value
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
										onChange={(e) =>
											setActionBody(
												e.target.value
											)
										}
										placeholder="Write your message..."
									/>


									{/* QUOTED MAIL */}

									{quotedBody && (

										<div
											className={
												styles.quotedMail
											}
										>

											<div>
												On{" "}
												{
													quotedDate
												}{" "}
												{
													quotedSender
												}{" "}
												wrote:
											</div>

											<div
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
											styles.composerFooter
										}
									>

										<button
											onClick={
												handleActionSend
											}
											disabled={
												actionSending
											}
										>

											<Send
												size={17}
											/>

											{actionSending
												? "Sending..."
												: "Send"}

										</button>


										<button
											onClick={
												closeActionComposer
											}
										>

											Cancel

										</button>

									</div>

								</div>
							)}

						</div>

					</div>
				)}

		</div>
	);
}