import React, { useEffect, useState, useMemo } from "react";
import styles from "./ApprovalMatrix.module.css";
import { API_BASE_URL } from "../../../../../config.js";

export default function ApprovalMatrix() {
	const [drawingTypes, setDrawingTypes] = useState([]);
	const [approvalAuthorities, setApprovalAuthorities] = useState([]);
	// matrixMap: { "drawingType|approvalAuthority": { matrixId, approvalOrder } }
	const [matrixMap, setMatrixMap] = useState({});
	const [search, setSearch] = useState("");
	const [loading, setLoading] = useState(true);
	const [loadError, setLoadError] = useState("");
	const [savingKey, setSavingKey] = useState(null);

	const buildKey = (drawingType, approvalAuthority) => `${drawingType}|${approvalAuthority}`;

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

	/* ================= SAVE (ADD/UPDATE) ================= */
	const handleOrderChange = async (drawingType, approvalAuthority, newValue) => {
		const key = buildKey(drawingType, approvalAuthority);
		const existing = matrixMap[key] || { matrixId: "", approvalOrder: "" };

		setMatrixMap(prev => ({
			...prev,
			[key]: { ...existing, approvalOrder: newValue }
		}));
		setSavingKey(key);

		try {
			if (!existing.matrixId) {
				const formData = new FormData();
				formData.append("approval_authority", approvalAuthority);
				formData.append("drawing_type", drawingType);
				formData.append("approval_order", newValue);

				const res = await fetch(`${API_BASE_URL}/insertApprovalMatrix`, {
					method: "POST",
					body: formData
				});

				const newId = await res.text();

				setMatrixMap(prev => ({
					...prev,
					[key]: { matrixId: newId, approvalOrder: newValue }
				}));
			} else {
				const formData = new FormData();
				formData.append("matrix_id", existing.matrixId);
				formData.append("approval_order", newValue);

				const res = await fetch(`${API_BASE_URL}/updateApprovalMatrixStatus`, {
					method: "POST",
					body: formData
				});

				const result = await res.text();
				if (result !== "success") {
					throw new Error("Update failed");
				}
			}
		} catch (err) {
			console.error("Failed to save Approval Matrix", err);
			setMatrixMap(prev => ({
				...prev,
				[key]: existing
			}));
		} finally {
			setSavingKey(null);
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

												return (
													<td align="center" key={key}>
														<select
															value={cell.approvalOrder}
															disabled={savingKey === key}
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