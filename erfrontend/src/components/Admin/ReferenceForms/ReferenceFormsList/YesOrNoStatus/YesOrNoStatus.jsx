import React, { useState, useEffect } from "react";
import styles from './YesOrNoStatus.module.css';
import { FaTrash } from "react-icons/fa";
import api from "../../../../../api/axiosInstance";
import { API_BASE_URL } from "../../../../../config";

export default function YesOrNoStatus() {

	const [data, setData] = useState([]);
	const [showModal, setShowModal] = useState(false);
	const [search, setSearch] = useState("");
	const [yesOrNo, setYesOrNo] = useState("");
	const [mode, setMode] = useState("add"); // add | edit
	const [editIndex, setEditIndex] = useState(null);
	const [rows, setRows] = useState([]);
	const [columns, setColumns] = useState([]);
	const [counts, setCounts] = useState([])
	const [oldValue, setOldValue] = useState("");
	const [errors, setErrors] = useState({
		yesOrNo: ""
	});


	/* ================= LOAD ================= */
	useEffect(() => {
		loadYesOrNo();
	}, []);

	const loadYesOrNo = async () => {
		try {
			const res = await fetch(`${API_BASE_URL}/api/reference/yes-or-no-status`);
			const data = await res.json();

			if (data.status === "success") {
				const details = data.yesOrNoStatusDetails;
				setRows(details.dList1 || []);
				setColumns(details.tablesList || []);
				setCounts(details.countList || []);
			}

		} catch (err) {
			console.error("Failed to load Yes / No", err);
		}
	};


	const getCount = (yesorno, tableName) => {
		const match = counts.find(
			c => c.yesorno === yesorno && c.Table_name === tableName
		);
		return match ? match.count : 0;
	};

	/* ================= SEARCH ================= */
	const filteredData = data.filter(item =>
		item.yesorno?.toLowerCase().includes(search.toLowerCase())
	);

	const validateYesOrNo = () => {
		const value = yesOrNo.trim().toLowerCase();

		let error = "";

		const exists = rows.some(row => {
			if (mode === "edit") {
				return (
					row.yesorno.toLowerCase() === value &&
					row.yesorno.toLowerCase() !== oldValue.toLowerCase()
				);
			}
			return row.yesorno.toLowerCase() === value;
		});

		if (exists) {
			error = `${yesOrNo.trim()} already exists`;
		}

		setErrors({
			yesOrNo: error
		});

		return !error;
	};

	/* ================= ADD ================= */
	const handleAddClick = () => {
		setMode("add");
		setYesOrNo("");
		setEditIndex(null);
		setShowModal(true);
	};

	/* ================= EDIT ================= */
	const handleEditClick = (row, index) => {
		setMode("edit");
		setYesOrNo(row.yesorno);
		setOldValue(row.yesorno);   // ✅ REAL OLD VALUE
		setEditIndex(index);
		setShowModal(true);
	};

	/* ================= SAVE ================= */
	const handleSave = async () => {
		if (!yesOrNo.trim()) {
			setErrors({
				yesOrNo: "Yes / No is required"
			});
			return;
		}

		if (!validateYesOrNo()) {
			return;
		}
		try {
			const params = new URLSearchParams();

			if (mode === "add") {
				params.append("yesorno", yesOrNo.trim());

				await fetch(`${API_BASE_URL}/api/reference/add-yes-or-no-status`, {
					method: "POST",
					headers: {
						"Content-Type": "application/x-www-form-urlencoded"
					},
					body: params.toString()
				});
				alert("Yes / No added successfully.");

			} else if (mode === "edit") {
				params.append("value_old", oldValue);
				params.append("value_new", yesOrNo.trim());

				await fetch(`${API_BASE_URL}/api/reference/update-yes-or-no-status`, {
					method: "POST",
					headers: {
						"Content-Type": "application/x-www-form-urlencoded"
					},
					body: params.toString()
				});
				alert("Yes / No updated successfully.");
			}

			setShowModal(false);
			setYesOrNo("");
			setEditIndex(null);
			loadYesOrNo();

		} catch (err) {
			console.error("Save failed", err);
		}
	};


	/* ================= DELETE ================= */
	const handleDelete = async (row) => {
		if (
			columns.some(col => getCount(row.yesorno, col.Table_name) > 0)
		) {
			alert("Cannot delete. This value is in use.");
			return;
		}

		const params = new URLSearchParams();
		params.append("yesorno", row.yesorno);

		await fetch(`${API_BASE_URL}/api/reference/delete-yes-or-no-status`, {
			method: "POST",
			headers: {
				"Content-Type": "application/x-www-form-urlencoded"
			},
			body: params.toString()
		});
		alert("Yes / No deleted successfully.");


		loadYesOrNo();
	};

	return (
		<div className={styles.container}>
			<div className="card">

				<div className="formHeading">
					<h2 className="center-align">Yes Or No</h2>
				</div>

				<div className="innerPage">

					<div className={styles.topActions}>
						<button className="btn btn-primary" onClick={handleAddClick}>
							+ Add Yes Or No
						</button>
					</div>

					<div className={styles.searchBox}>
						<input
							type="text"
							placeholder="Search"
							value={search}
							onChange={(e) => setSearch(e.target.value)}
						/>
					</div>

					<div className={`dataTable ${styles.tableWrapper}`}>
						<table className={styles.table}>
							<thead>
								<tr>
									<th>Yes / No</th>

									{columns.map((col, index) => (
										<th key={index}>
											{String(
												col.Table_name ??
												col.table_name ??
												col.tableName ??
												col.tName ??
												""
											).replaceAll("_", " ")}										</th>
									))}

									<th className={styles.actionCol}>Action</th>
								</tr>
							</thead>
							<tbody>
								{rows.map((row, rowIndex) => (
									<tr key={rowIndex}>
										<td>{row.yesorno}</td>

										{columns.map((col, colIndex) => (
											<td key={colIndex}>
												{getCount(
													row.yesorno,
													col.Table_name ?? col.table_name ?? col.tableName ?? col.tName
												)}
											</td>
										))}

										<td className={styles.actionCol}>
											<button
												className={styles.editBtn}
												onClick={() => handleEditClick(row, rowIndex)}
											>
												✎
											</button>

											<button
												className={styles.deleteBtn}
												disabled={
													columns.some(
														col => getCount(row.yesorno, col.Table_name) > 0
													)
												}
												onClick={() => handleDelete(row)}
											>
												<FaTrash />
											</button>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>

					<div className={styles.footerText}>
						Showing {filteredData.length} of {filteredData.length} entries
					</div>

				</div>
			</div>

			{showModal && (
				<div className={styles.modalOverlay}>
					<div className={styles.modal}>
						<div className={styles.modalHeader}>
							<span>{mode === "add" ? "Add Yes Or No" : "Edit Yes Or No"}</span>
							<span className={styles.close}
								onClick={() => {
									setShowModal(false);
									setYesOrNo("");
									setOldValue("");
									setErrors({ yesOrNo: "" });
								}}>✕</span>
						</div>

						<div className={styles.modalBody}>
							<input
								type="text"
								placeholder="Yes Or No"
								value={yesOrNo}
								onChange={(e) => {
									setYesOrNo(e.target.value);
									setErrors({ yesOrNo: "" });
								}}
							/>
							{errors.yesOrNo && (
								<span className={styles.errorText}>
									{errors.yesOrNo}
								</span>
							)}

							<div className={styles.modalActions}>
								<button className="btn btn-primary" onClick={handleSave}>
									{mode === "add" ? "ADD" : "UPDATE"}
								</button>
								<button className="btn btn-white"
									onClick={() => {
										setShowModal(false);
										setYesOrNo("");
										setOldValue("");
										setErrors({ yesOrNo: "" });
									}}	
																>
									CANCEL
								</button>
							</div>
						</div>

					</div>
				</div>
			)}
		</div>
	);
}