
import React, { useEffect, useMemo, useState } from "react";

import {
	Search,
	Filter,
	Pencil,
	Trash2,
	ChevronLeft,
	ChevronRight,
	Star,
} from "lucide-react";

import { useNavigate } from "react-router-dom";

import styles from "./Drafts.module.css";

import { API_BASE_URL } from "../../../config.js";

export default function Drafts() {
	const navigate = useNavigate();

	// =========================================================
	// STATE
	// =========================================================

	const [drafts, setDrafts] = useState([]);

	const [loading, setLoading] = useState(true);

	const [error, setError] = useState("");

	const [search, setSearch] = useState("");

	const [showFilter, setShowFilter] = useState(false);

	const [page, setPage] = useState(1);

	const [entriesPerPage, setEntriesPerPage] = useState(10);

	// =========================================================
	// GET DRAFTS
	// =========================================================

	useEffect(() => {
		fetchDrafts();
	}, []);

	const fetchDrafts = async () => {
		try {
			setLoading(true);
			setError("");

			console.log("=================================");
			console.log("GET DRAFTS");
			console.log(
				"URL:",
				`${API_BASE_URL}/api/mail/drafts`
			);
			console.log("=================================");

			const response = await fetch(
				`${API_BASE_URL}/api/mail/drafts`,
				{
					method: "GET",
					credentials: "include",
					headers: {
						Accept: "application/json",
					},
				}
			);

			console.log(
				"Draft API status:",
				response.status
			);

			if (response.status === 401) {
				throw new Error(
					"Your session has expired. Please login again."
				);
			}

			if (!response.ok) {
				const message = await response.text();

				throw new Error(
					message || "Failed to load drafts"
				);
			}

			const data = await response.json();

			console.log(
				"================================="
			);
			console.log("DRAFT API RESPONSE:");
			console.log(data);
			console.log(
				"================================="
			);

			if (Array.isArray(data)) {
				setDrafts(data);
			} else {
				console.warn(
					"Draft API did not return an array:",
					data
				);

				setDrafts([]);
			}
		} catch (err) {
			console.error(
				"Failed to load drafts:",
				err
			);

			setError(
				err.message ||
					"Failed to load drafts"
			);

			setDrafts([]);
		} finally {
			setLoading(false);
		}
	};

	// =========================================================
	// GET MAIL ID
	// =========================================================

	const getMailId = (draft) => {
		if (!draft) {
			return null;
		}

		return (
			draft.id ??
			draft.mailId ??
			draft.mailID ??
			draft.mail_id ??
			null
		);
	};

	// =========================================================
	// GET STARRED VALUE
	// =========================================================

	const getStarredValue = (draft) => {
		if (!draft) {
			return false;
		}

		return Boolean(
			draft.starred ??
				draft.isStarred ??
				false
		);
	};

	// =========================================================
	// FORMAT DATE
	// =========================================================

	const formatDate = (dateValue) => {
		if (!dateValue) {
			return {
				date: "-",
				time: "",
			};
		}

		let date;

		// =====================================================
		// JAVA LocalDateTime ARRAY
		// [year, month, day, hour, minute, second, nano]
		// =====================================================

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

			date = new Date(
				year,
				month - 1,
				day,
				hour,
				minute,
				second,
				Math.floor(nano / 1000000)
			);
		}

		// =====================================================
		// NORMAL STRING DATE
		// =====================================================

		else if (
			typeof dateValue === "string"
		) {
			date = new Date(dateValue);
		}

		// =====================================================
		// NUMBER TIMESTAMP
		// =====================================================

		else if (
			typeof dateValue === "number"
		) {
			date = new Date(dateValue);
		}

		else {
			return {
				date: "-",
				time: "",
			};
		}

		// =====================================================
		// INVALID DATE
		// =====================================================

		if (isNaN(date.getTime())) {
			return {
				date: "-",
				time: "",
			};
		}

		// =====================================================
		// FORMAT DATE
		// =====================================================

		return {
			date: date.toLocaleDateString(
				"en-IN",
				{
					day: "2-digit",
					month: "short",
					year: "numeric",
				}
			),

			time: date.toLocaleTimeString(
				"en-IN",
				{
					hour: "2-digit",
					minute: "2-digit",
					second: "2-digit",
					hour12: true,
				}
			),
		};
	};

	// =========================================================
	// SEARCH
	// =========================================================

	const filteredDrafts = useMemo(() => {
		const searchValue =
			search.trim().toLowerCase();

		if (!searchValue) {
			return drafts;
		}

		return drafts.filter((draft) => {
			const subject =
				draft.subject || "";

			const referenceId =
				draft.referenceId || "";

			const body =
				draft.body || "";

			const createdAt =
				draft.createdAt || "";

			const updatedAt =
				draft.updatedAt || "";

			return `${subject}
				${referenceId}
				${body}
				${createdAt}
				${updatedAt}`
				.toLowerCase()
				.includes(searchValue);
		});
	}, [drafts, search]);

	// =========================================================
	// PAGINATION
	// =========================================================

	const totalPages = Math.max(
		1,
		Math.ceil(
			filteredDrafts.length /
				entriesPerPage
		)
	);

	const currentPage = Math.min(
		page,
		totalPages
	);

	const startIndex =
		(currentPage - 1) *
		entriesPerPage;

	const displayedDrafts =
		filteredDrafts.slice(
			startIndex,
			startIndex + entriesPerPage
		);

	// =========================================================
	// EDIT DRAFT
	// =========================================================

	const handleEdit = (draft) => {
		console.log(
			"================================="
		);

		console.log(
			"EDIT DRAFT CLICKED"
		);

		console.log(
			"Draft:",
			draft
		);

		console.log(
			"Draft ID:",
			getMailId(draft)
		);

		console.log(
			"================================="
		);

		if (!draft) {
			console.error(
				"Draft object is missing"
			);

			return;
		}

		const draftId =
			getMailId(draft);

		if (!draftId) {
			console.error(
				"Draft ID is missing:",
				draft
			);

			alert(
				"Unable to open draft because draft ID is missing."
			);

			return;
		}

		navigate(
			`/mail/compose/${draftId}`
		);
	};

	// =========================================================
	// SUBJECT CLICK
	// =========================================================

	const handleSubjectClick = (draft) => {
		handleEdit(draft);
	};

	
// =========================================================
// STAR / UNSTAR DRAFT
// =========================================================

const handleToggleStar = async (draft, event) => {
	event?.stopPropagation();

	const mailId = getMailId(draft);

	if (!mailId) {
		console.error("❌ MAIL ID MISSING:", draft);
		alert("Unable to update star. Mail ID is missing.");
		return;
	}

	console.log("========================================");
	console.log("⭐ STAR BUTTON CLICKED");
	console.log("MAIL ID:", mailId);
	console.log("FULL DRAFT OBJECT:", draft);
	console.log(
		"CURRENT starred:",
		draft?.starred
	);
	console.log(
		"CURRENT isStarred:",
		draft?.isStarred
	);
	console.log("========================================");

	try {
		const url =
			`${API_BASE_URL}/api/mail/${mailId}/star`;

		console.log("➡️ STAR API REQUEST");
		console.log("METHOD: PUT");
		console.log("URL:", url);

		const response = await fetch(url, {
			method: "PUT",

			credentials: "include",

			headers: {
				Accept: "application/json",
			},
		});

		console.log("========================================");
		console.log("⬅️ STAR API RESPONSE");
		console.log("STATUS:", response.status);
		console.log("OK:", response.ok);
		console.log(
			"CONTENT TYPE:",
			response.headers.get("content-type")
		);
		console.log("========================================");

		const responseText = await response.text();

		console.log("RAW RESPONSE:", responseText);

		if (!response.ok) {
			throw new Error(
				responseText ||
					`Failed to update star (${response.status})`
			);
		}

		// =====================================================
		// PARSE BACKEND RESPONSE
		// =====================================================

		let starred;

		try {
			starred = JSON.parse(responseText);
		} catch (error) {
			console.warn(
				"Response is not JSON. Parsing as boolean."
			);

			starred =
				responseText
					.trim()
					.toLowerCase() === "true";
		}

		console.log("========================================");
		console.log("⭐ BACKEND STAR VALUE");
		console.log("PARSED VALUE:", starred);
		console.log("TYPE:", typeof starred);
		console.log("========================================");

		// =====================================================
		// HANDLE OBJECT RESPONSE
		// =====================================================

		if (
			typeof starred === "object" &&
			starred !== null
		) {
			console.log(
				"Backend returned OBJECT:",
				starred
			);

			starred =
				starred.starred ??
				starred.isStarred ??
				starred.important ??
				false;
		}

		starred = Boolean(starred);

		console.log("========================================");
		console.log("⭐ FINAL STAR VALUE");
		console.log("MAIL ID:", mailId);
		console.log("STARRED:", starred);
		console.log("TYPE:", typeof starred);
		console.log("========================================");

		// =====================================================
		// UPDATE FRONTEND STATE
		// =====================================================

		setDrafts((previous) => {
			console.log(
				"========================================"
			);
			console.log(
				"🔄 UPDATING DRAFT STATE"
			);

			console.log(
				"OLD DRAFTS:",
				previous
			);

			const updated = previous.map(
				(item) => {
					const itemId =
						getMailId(item);

					console.log(
						"CHECKING ITEM:",
						itemId,
						"TARGET:",
						mailId
					);

					if (
						String(itemId) !==
						String(mailId)
					) {
						return item;
					}

					console.log(
						"✅ MATCHED DRAFT"
					);

					console.log(
						"OLD STARRED:",
						item.starred
					);

					console.log(
						"NEW STARRED:",
						starred
					);

					return {
						...item,
						starred: starred,
					};
				}
			);

			console.log(
				"UPDATED DRAFTS:",
				updated
			);

			console.log(
				"========================================"
			);

			return updated;
		});

	} catch (error) {
		console.error(
			"❌ Toggle draft star error:",
			error
		);

		alert(
			error.message ||
				"Failed to update star status."
		);
	}
};



	// =========================================================
	// MOVE DRAFT TO TRASH
	// =========================================================

	const handleDelete = async (
		draft,
		event
	) => {
		event?.stopPropagation();

		const mailId =
			getMailId(draft);

		if (!mailId) {
			console.error(
				"Mail ID missing:",
				draft
			);

			alert(
				"Unable to move draft to trash. Mail ID is missing."
			);

			return;
		}

		const confirmed =
			window.confirm(
				"Move this draft to Trash?"
			);

		if (!confirmed) {
			return;
		}

		try {
			console.log(
				"================================="
			);

			console.log(
				"MOVE DRAFT TO TRASH"
			);

			console.log(
				"MAIL ID:",
				mailId
			);

			console.log(
				"================================="
			);

			/*
			 * IMPORTANT:
			 * This assumes your backend endpoint is:
			 *
			 * PUT /api/mail/{mailId}/trash
			 *
			 * If your backend uses another endpoint,
			 * change only the URL below.
			 */

			const response =
				await fetch(
					`${API_BASE_URL}/api/mail/${mailId}/trash`,
					{
						method: "PUT",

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
				"TRASH STATUS:",
				response.status
			);

			console.log(
				"TRASH RESPONSE:",
				responseText
			);

			if (!response.ok) {
				throw new Error(
					responseText ||
						`Failed to move mail to trash (${response.status})`
				);
			}

			// =================================================
			// REMOVE FROM DRAFTS LIST
			// =================================================

			setDrafts((previous) =>
				previous.filter(
					(item) =>
						String(
							getMailId(
								item
							)
						) !==
						String(
							mailId
						)
				)
			);

			console.log(
				"Draft moved to trash successfully."
			);

		} catch (error) {
			console.error(
				"Move draft to trash error:",
				error
			);

			alert(
				error.message ||
					"Failed to move draft to Trash."
			);
		}
	};

	// =========================================================
	// PAGE CHANGE
	// =========================================================

	const changePage = (newPage) => {
		if (
			newPage < 1 ||
			newPage > totalPages
		) {
			return;
		}

		setPage(newPage);
	};

	// =========================================================
	// ENTRIES CHANGE
	// =========================================================

	const handleEntriesChange = (
		event
	) => {
		const value = Number(
			event.target.value
		);

		setEntriesPerPage(value);
		setPage(1);
	};

	// =========================================================
	// LOADING
	// =========================================================

	if (loading) {
		return (
			<div
				className={
					styles.pageContainer
				}
			>
				<div
					className={
						styles.noRecords
					}
				>
					Loading drafts...
				</div>
			</div>
		);
	}

	// =========================================================
	// ERROR
	// =========================================================

	if (error) {
		return (
			<div
				className={
					styles.pageContainer
				}
			>
				<div
					className={
						styles.pageHeader
					}
				>
					<div>
						<h1>Drafts</h1>

						<span>
							Draft messages
						</span>
					</div>
				</div>

				<div
					className={
						styles.noRecords
					}
				>
					{error}
				</div>
			</div>
		);
	}

	// =========================================================
	// UI
	// =========================================================

	return (
		<div
			className={
				styles.pageContainer
			}
		>
			{/* =================================================
			    HEADER
			================================================= */}

			<div
				className={
					styles.pageHeader
				}
			>
				<div>
					<h1>Drafts</h1>

					<span>
						{drafts.length} draft
						{drafts.length ===
						1
							? ""
							: "s"}{" "}
						messages
					</span>
				</div>

				<div
					className={
						styles.headerActions
					}
				>
					{/* SEARCH */}

					<div
						className={
							styles.searchBox
						}
					>
						<Search size={16} />

						<input
							type="text"
							placeholder="Search drafts..."
							value={
								search
							}
							onChange={(
								e
							) => {
								setSearch(
									e
										.target
										.value
								);

								setPage(
									1
								);
							}}
						/>
					</div>

					{/* FILTER */}

					<button
						type="button"
						className={
							styles.filterButton
						}
						onClick={() =>
							setShowFilter(
								!showFilter
							)
						}
					>
						<Filter
							size={15}
						/>

						Filter
					</button>
				</div>
			</div>

			{/* =================================================
			    FILTER PANEL
			================================================= */}

			{showFilter && (
				<div
					className={
						styles.filterPanel
					}
				>
					<button
						type="button"
						className={
							styles.filterOption
						}
						onClick={() => {
							setSearch(
								""
							);

							setShowFilter(
								false
							);

							setPage(
								1
							);
						}}
					>
						All Drafts
					</button>
				</div>
			)}

			{/* =================================================
			    TABLE
			================================================= */}

			<div
				className={
					styles.tableCard
				}
			>
				<table
					className={
						styles.mailTable
					}
				>
					<thead>
						<tr>
							<th>
								Subject
							</th>

							<th>
								Last Modified
							</th>

							<th
								className={
									styles.actionHeader
								}
							>
								Action
							</th>
						</tr>
					</thead>

					<tbody>
						{displayedDrafts.length >
						0 ? (
							displayedDrafts.map(
								(
									draft
								) => {
									const formatted =
										formatDate(
											draft.updatedAt ||
												draft.createdAt
										);

									const isStarred =
										getStarredValue(
											draft
										);

									const mailId =
										getMailId(
											draft
										);

									return (
										<tr
											key={
												mailId
											}
										>
											{/* =================================================
											    SUBJECT
											================================================= */}

											<td
												className={
													styles.draftSubject
												}
												onClick={() =>
													handleSubjectClick(
														draft
													)
												}
												style={{
													cursor:
														"pointer",
												}}
												title="Open Draft"
											>
												{
													draft.subject ||
														"(No Subject)"
												}
											</td>

											{/* =================================================
											    DATE
											================================================= */}

											<td>
												<div
													className={
														styles.dateCell
													}
												>
													<span>
														{
															formatted.date
														}
													</span>

													<small>
														{
															formatted.time
														}
													</small>
												</div>
											</td>

											{/* =================================================
											    ACTION
											================================================= */}

											<td>
												<div
													className={
														styles.rowActions
													}
												>
													{/* STAR */}

													<button
														type="button"
														className={
															styles.iconButton
														}
														title={
															isStarred
																? "Unstar"
																: "Star"
														}
														onClick={(
															event
														) =>
															handleToggleStar(
																draft,
																event
															)
														}
													>
														<Star
															size={
																16
															}
															fill={
																isStarred
																	? "currentColor"
																	: "none"
															}
														/>
													</button>

													{/* EDIT */}

													<button
														type="button"
														className={
															styles.iconButton
														}
														title="Edit Draft"
														onClick={(
															event
														) => {
															event.stopPropagation();

															handleEdit(
																draft
															);
														}}
													>
														<Pencil
															size={
																15
															}
														/>
													</button>

													{/* DELETE / TRASH */}

													<button
														type="button"
														className={`${styles.iconButton} ${styles.deleteIcon}`}
														title="Move to Trash"
														onClick={(
															event
														) =>
															handleDelete(
																draft,
																event
															)
														}
													>
														<Trash2
															size={
																15
															}
														/>
													</button>
												</div>
											</td>
										</tr>
									);
								}
							)
						) : (
							<tr>
								<td
									colSpan="3"
									className={
										styles.noRecords
									}
								>
									No drafts found
								</td>
							</tr>
						)}
					</tbody>
				</table>
			</div>

			{/* =================================================
			    FOOTER
			================================================= */}

			<div
				className={
					styles.tableFooter
				}
			>
				{/* ENTRIES INFO */}

				<div
					className={
						styles.entriesInfo
					}
				>
					Showing{" "}
					{filteredDrafts.length ===
					0
						? 0
						: startIndex + 1}{" "}
					-{" "}
					{Math.min(
						startIndex +
							entriesPerPage,
						filteredDrafts.length
					)}{" "}
					of{" "}
					{filteredDrafts.length}{" "}
					entries
				</div>

				{/* ENTRIES PER PAGE */}

				<div
					style={{
						display:
							"flex",
						alignItems:
							"center",
						gap: "8px",
					}}
				>
					<span>
						Show:
					</span>

					<select
						value={
							entriesPerPage
						}
						onChange={
							handleEntriesChange
						}
					>
						<option value="5">
							5
						</option>

						<option value="10">
							10
						</option>

						<option value="25">
							25
						</option>

						<option value="50">
							50
						</option>
					</select>
				</div>

				{/* PAGINATION */}

				<div
					className={
						styles.pagination
					}
				>
					<button
						type="button"
						disabled={
							currentPage ===
							1
						}
						onClick={() =>
							changePage(
								currentPage -
									1
							)
						}
					>
						<ChevronLeft
							size={15}
						/>
					</button>

					{Array.from(
						{
							length:
								totalPages,
						},
						(_, index) =>
							index + 1
					).map(
						(number) => (
							<button
								type="button"
								key={
									number
								}
								className={
									currentPage ===
									number
										? styles.activePage
										: ""
								}
								onClick={() =>
									changePage(
										number
									)
								}
							>
								{
									number
								}
							</button>
						)
					)}

					<button
						type="button"
						disabled={
							currentPage ===
							totalPages
						}
						onClick={() =>
							changePage(
								currentPage +
									1
							)
						}
					>
						<ChevronRight
							size={15}
						/>
					</button>
				</div>
			</div>
		</div>
	);
}
