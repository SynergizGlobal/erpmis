import React, { useEffect, useState, useMemo } from "react";
import styles from "./ApprovalMatrix.module.css";
import { API_BASE_URL } from "../../../../../config.js";

export default function ApprovalMatrix() {
	const [drawingTypes, setDrawingTypes] = useState([]);
	const [approvalAuthorities, setApprovalAuthorities] = useState([]);
	// matrixMap: { "drawingType|approvalAuthority": { matrixId, approvalOrder } }
	const [matrixMap, setMatrixMap] = useState({});
	// Snapshot taken when Edit is clicked, used to restore on Cancel and to diff on Save
	const [originalMatrixMap, setOriginalMatrixMap] = useState({});
	const [lockedAuthorities, setLockedAuthorities] = useState([]);
	const [search, setSearch] = useState("");
	const [loading, setLoading] = useState(true);
	const [loadError, setLoadError] = useState("");
	const [isEditing, setIsEditing] = useState(false);
	const [isSaving, setIsSaving] = useState(false);

	const buildKey = (drawingType, approvalAuthority) => `${drawingType}|${approvalAuthority}`;

	const isLocked = (drawingType, authority) =>
		lockedAuthorities.includes(buildKey(drawingType, authority));

	/* ================= FETCH MATRIX ================= */
	const fetchApprovalMatrix = async () => {
		setLoading(true);
		setLoadError("");
		try {
			const res = await fetch(`${API_BASE_URL}/approval-matrix`);

			if (!res.ok) {
				throw new Error(`Request failed with status ${res.status}`);
			}

			const json = await res.json();

			const dTypes =
				json?.drawingTypeDetails?.dList1?.filter(item => item?.drawing_type) || [];

			const authorities =
				json?.approvalMatrixDetails?.dList1?.filter(item => item?.approval_authority) || [];

			const countList = json?.approvalMatrixDetails?.countList || [];

			const map = {};
			countList.forEach(item => {
				if (item?.drawing_type && item?.approval_authority) {
					map[buildKey(item.drawing_type, item.approval_authority)] = {
						matrixId: item.matrix_id,
						approvalOrder: item.approval_order != null ? String(item.approval_order) : ""
					};
				}
			});

			setDrawingTypes(dTypes);
			setApprovalAuthorities(authorities);
			setMatrixMap(map);
			setLockedAuthorities(json?.lockedAuthorities || []);
			setIsEditing(false);
		} catch (err) {
			console.error("Failed to load Approval Matrix", err);
			setLoadError(
				"Could not load Approval Matrix data. The backend endpoint may not be ready yet."
			);
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => {
		fetchApprovalMatrix();
	}, []);

	/* ================= FILTER ================= */
	const filteredDrawingTypes = drawingTypes.filter(item =>
		item.drawing_type.toLowerCase().includes(search.toLowerCase())
	);

	const orderOptions = useMemo(
		() => Array.from({ length: approvalAuthorities.length }, (_, i) => i + 1),
		[approvalAuthorities.length]
	);

	/* ================= ROW DEDUPE ================= */
	const getUsedOrdersInRow = (drawingType, excludeAuthority) => {
		const used = new Set();
		approvalAuthorities.forEach(authObj => {
			const authority = authObj.approval_authority;
			if (authority === excludeAuthority) return;
			const cell = matrixMap[buildKey(drawingType, authority)];
			if (cell && cell.approvalOrder !== "") {
				used.add(cell.approvalOrder);
			}
		});
		return used;
	};

	/* ================= EDIT (local only, no API call) ================= */
	const handleOrderChange = (drawingType, approvalAuthority, newValue) => {
		const key = buildKey(drawingType, approvalAuthority);
		const existing = matrixMap[key] || { matrixId: "", approvalOrder: "" };

		setMatrixMap(prev => ({
			...prev,
			[key]: { ...existing, approvalOrder: newValue }
		}));
	};

	/* ================= EDIT / CANCEL / SAVE (bulk) ================= */
	const handleEditClick = () => {
		// snapshot current values so Cancel can restore them
		setOriginalMatrixMap(JSON.parse(JSON.stringify(matrixMap)));
		setIsEditing(true);
	};

	const handleCancelClick = () => {
		setMatrixMap(originalMatrixMap);
		setIsEditing(false);
	};

	const handleSaveClick = async () => {
		setIsSaving(true);

		try {
			// Find every cell that actually changed vs the snapshot taken on Edit
			const changedEntries = Object.entries(matrixMap).filter(([key, cell]) => {
				const original = originalMatrixMap[key] || { approvalOrder: "" };
				return cell.approvalOrder !== original.approvalOrder;
			});

			for (const [key, cell] of changedEntries) {
				if (cell.approvalOrder === "") {
					// no support for clearing/deleting a rank yet — skip
					continue;
				}

				const [drawingType, approvalAuthority] = key.split("|");

				if (!cell.matrixId) {
					const formData = new FormData();
					formData.append("approval_authority", approvalAuthority);
					formData.append("drawing_type", drawingType);
					formData.append("approval_order", cell.approvalOrder);

					const res = await fetch(`${API_BASE_URL}/insertApprovalMatrix`, {
						method: "POST",
						body: formData
					});

					const newId = await res.text();

					setMatrixMap(prev => ({
						...prev,
						[key]: { matrixId: newId, approvalOrder: cell.approvalOrder }
					}));
				} else {
					const formData = new FormData();
					formData.append("matrix_id", cell.matrixId);
					formData.append("drawing_type", drawingType);
					formData.append("approval_order", cell.approvalOrder);

					const res = await fetch(`${API_BASE_URL}/updateApprovalMatrixStatus`, {
						method: "POST",
						body: formData
					});

					const result = await res.text();

					if (result !== "success") {
						throw new Error(result);
					}
				}
			}

			// Re-pull from server so any server-side swap logic (locked/target-rank swap) is reflected
			await fetchApprovalMatrix();
		} catch (err) {
			console.error("Failed to save Approval Matrix", err);
			alert(String(err.message || err).replace(/^ERROR:\s*/, ""));
			// keep whatever succeeded locally staged; user can retry Save or Cancel
		} finally {
			setIsSaving(false);
		}
	};

	return (
		<div className={styles.container}>
			<div className="card">
				<div className="formHeading">
					<h2 className="center-align">Approval Matrix</h2>
				</div>

				<div className="innerPage">
					{/* SEARCH */}
					<div className={styles.searchBox}>
						<input
							type="text"
							placeholder="Search Drawing Type"
							value={search}
							onChange={e => setSearch(e.target.value)}
						/>
						{search && (
							<span className={styles.clear} onClick={() => setSearch("")}>
								✕
							</span>
						)}
					</div>

					{/* TABLE */}
					<div className="dataTable">
						<table className={styles.table}>
							<thead>
								<tr>
									<th style={{ position: "sticky", left: 0, zIndex: 3, minWidth: 180 }}>
										Drawing Type
									</th>
									{approvalAuthorities.map(authObj => (
										<th key={authObj.approval_authority}>
											{authObj.approval_authority}
										</th>
									))}
								</tr>
							</thead>
							<tbody>
								{filteredDrawingTypes.map(drawObj => {
									const drawingType = drawObj.drawing_type;
									return (
										<tr key={drawingType}>
											<td style={{ position: "sticky", left: 0, background: "#fff", zIndex: 3, fontWeight: 600 }}>
												{drawingType}
											</td>
											{approvalAuthorities.map(authObj => {
												const authority = authObj.approval_authority;
												const key = buildKey(drawingType, authority);
												const cell =
													matrixMap[key] || { matrixId: "", approvalOrder: "" };
												const usedOrders = getUsedOrdersInRow(drawingType, authority);
												const locked = isLocked(drawingType, authority);

												// Not editing yet -> always show a disabled/greyed select (matches screenshot 1)
												// Editing -> locked cells stay disabled, unlocked cells become editable
												const cellDisabled = !isEditing || locked || isSaving;

												return (
													<td align="center" key={key}>
														<select
															className={styles.approvalOrder}
															value={cell.approvalOrder}
															disabled={cellDisabled}
															title={locked ? "Locked — already used in an Approved design" : undefined}
															onChange={e =>
																handleOrderChange(
																	drawingType,
																	authority,
																	e.target.value
																)
															}
														>
															<option value="">-</option>
															{orderOptions.map(i => (
																<option
																	key={i}
																	value={i}
																	disabled={usedOrders.has(String(i))}
																>
																	{i}
																</option>
															))}
														</select>
													</td>
												);
											})}
										</tr>
									);
								})}

								{/* EDIT / SAVE / CANCEL — footer row, mirrors the reference JSP layout */}
								<tr>
									<td colSpan={approvalAuthorities.length + 1}>
										<div className={styles.footerButtons}>
											{!isEditing ? (
												<button
													type="button"
													className="btn btn-primary"
													onClick={handleEditClick}
													disabled={loading || !!loadError}
												>
													Edit
												</button>
											) : (
												<>
													<button
														type="button"
														className="btn btn-primary"
														onClick={handleSaveClick}
														disabled={isSaving}
													>
														{isSaving ? "Saving..." : "Save"}
													</button>
													<button
														type="button"
														className="btn btn-white"
														onClick={handleCancelClick}
														disabled={isSaving}
													>
														Cancel
													</button>
												</>
											)}
										</div>
									</td>
								</tr>
							</tbody>
						</table>

						{!loading && !loadError && filteredDrawingTypes.length === 0 && (
							<div className="center-align" style={{ padding: "15px" }}>
								No records found.
							</div>
						)}

						{loading && (
							<div className="center-align" style={{ padding: "15px" }}>
								Loading...
							</div>
						)}

						{loadError && (
							<div className="center-align" style={{ padding: "15px", color: "red" }}>
								{loadError}
							</div>
						)}
					</div>

					<div className={styles.footerText}>
						Showing {filteredDrawingTypes.length} of {drawingTypes.length} entries
					</div>
				</div>
			</div>
		</div>
	);
}