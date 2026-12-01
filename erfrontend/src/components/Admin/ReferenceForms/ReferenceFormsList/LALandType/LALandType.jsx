import React, { useEffect, useState } from "react";
import styles from "./LALandType.module.css";
import { API_BASE_URL } from "../../../../../config.js";
import { FaEdit, FaTrash } from "react-icons/fa";

export default function LALandType() {
	const [data, setData] = useState([]);
	const [search, setSearch] = useState("");

	const [showModal, setShowModal] = useState(false);
	const [mode, setMode] = useState("add");
	const [value, setValue] = useState("");
	const [oldValue, setOldValue] = useState("");

	const [errors, setErrors] = useState({
		value: ""
	});

	/* ================= LOAD LA CATEGORY ================= */
	const fetchLALandType = async () => {
		try {
			const res = await fetch(`${API_BASE_URL}/la-category`, {
				method: "GET"
			});

			const json = await res.json();
			if (!json.status) return;

			// Main category list
			const list = json.LACategoryList || [];

			// Count list from backend
			const countList =
				json.landAcquisitionCategoryDetails?.countList || [];

			/*
			  countMap structure:
			  {
				"Category A": {
				  landIdentification: 55,
				  subCategory: 21
				}
			  }
			*/
			const countMap = {};

			countList.forEach(c => {
				const category = c.la_category;
				const table = c.tName;
				const count = Number(c.count || 0);

				if (!countMap[category]) {
					countMap[category] = {
						landIdentification: 0,
						subCategory: 0
					};
				}

				if (table === "la_land_identification") {
					countMap[category].landIdentification = count;
				}

				if (table === "la_sub_category") {
					countMap[category].subCategory = count;
				}
			});

			// Merge category + split counts
			const merged = list.map(c => ({
				la_category: c.la_category,
				landIdentification:
					countMap[c.la_category]?.landIdentification || 0,
				subCategory:
					countMap[c.la_category]?.subCategory || 0
			}));

			setData(merged);
		} catch (err) {
			console.error("Failed to load LA Category", err);
		}
	};

	useEffect(() => {
		fetchLALandType();
	}, []);

	/* ================= FILTER ================= */
	const filteredData = data.filter(item =>
		item.la_category
			.toLowerCase()
			.includes(search.toLowerCase())
	);

	/* ================= ADD ================= */
	const handleAddClick = () => {
		setMode("add");
		setValue("");
		setOldValue("");
		setErrors({ value: "" });
		setShowModal(true);
	};
	/* ================= EDIT ================= */
	const handleEditClick = item => {
		setMode("edit");
		setValue(item.la_category);
		setOldValue(item.la_category);
		setErrors({ value: "" });
		setShowModal(true);
	};

	const validateForm = () => {
		let isValid = true;

		const newErrors = {
			value: ""
		};

		const newValue = value.trim();

		// Required validation
		if (!newValue) {
			newErrors.value = "Type of Land is required";
			isValid = false;
		}

		// Duplicate validation (case-insensitive)
		else {
			const duplicate = data.some(item => {
				// Ignore current record while editing
				if (
					mode === "edit" &&
					item.la_category.toLowerCase() === oldValue.toLowerCase()
				) {
					return false;
				}

				return (
					item.la_category.toLowerCase() ===
					newValue.toLowerCase()
				);
			});

			if (duplicate) {
				newErrors.value = "Type of Land already exists";
				isValid = false;
			}
		}

		setErrors(newErrors);
		return isValid;
	};
	/* ================= SAVE ================= */
	const handleSave = async () => {
		if (!validateForm()) {
			return;
		}
		const url =
			mode === "add"
				? "/add-la-category"
				: "/update-la-category";

		const payload =
			mode === "add"
				? { la_category: value.trim() }
				: {
					value_old: oldValue,
					value_new: value.trim()
				};

		try {
			const res = await fetch(`${API_BASE_URL}${url}`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(payload)
			});

			const json = await res.json();

			if (json.status) {
				alert(json.message || "Operation successful");
				setShowModal(false);
				fetchLALandType();
			} else {
				alert(json.error || "Operation failed");
			}
		} catch (err) {
			console.error("Save failed", err);
			alert("Server error. Try again.");
		}
	};

	/* ================= DELETE ================= */
	const handleDelete = async item => {
		if (item.count > 0) return;

		if (
			!window.confirm(
				`Are you sure you want to delete "${item.la_category}"?`
			)
		)
			return;

		try {
			const res = await fetch(`${API_BASE_URL}/delete-la-category`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					la_category: item.la_category
				})
			});

			const json = await res.json();

			if (json.status) {
				alert(json.message || "Deleted successfully");
				fetchLALandType();
			} else {
				alert(json.error || "Delete failed");
			}
		} catch (err) {
			console.error("Delete failed", err);
			alert("Server error. Try again.");
		}
	};

	/* ================= JSX ================= */
	return (
		<div className={styles.container}>
			<div className="card">
				<div className="formHeading">
					<h2 className="center-align">
						Type Of Land
					</h2>
				</div>

				<div className="innerPage">
					<div className={styles.topActions}>
						<button
							className="btn btn-primary"
							onClick={handleAddClick}
						>
							+ Add Type
						</button>
					</div>

					<div className={styles.searchBox}>
						<input
							type="text"
							placeholder="Search"
							value={search}
							onChange={e => setSearch(e.target.value)}
						/>
					</div>

					<div className={`dataTable ${styles.tableWrapper}`}>
						<table className={styles.table}>
							<thead>
								<tr>
									<th>Land Type</th>
									<th className="center-align">Land Identification</th>
									<th className="center-align">Sub Category</th>
									<th className={styles.actionCol}>Action</th>
								</tr>
							</thead>

							<tbody>
								{filteredData.map((item, index) => {
									const canDelete =
										item.landIdentification === 0 &&
										item.subCategory === 0;

									return (
										<tr key={index}>
											<td>{item.la_category}</td>

											<td className="center-align">
												{item.landIdentification > 0
													? `(${item.landIdentification})`
													: ""}
											</td>

											<td className="center-align">
												{item.subCategory > 0
													? `(${item.subCategory})`
													: ""}
											</td>

											<td className={styles.actionCol}>
												<button
													className={styles.editBtn}
													onClick={() => handleEditClick(item)}
													title="Edit"
												>
													<FaEdit />
												</button>

												{canDelete && (
													<button
														className={styles.deleteBtn}
														onClick={() => handleDelete(item)}
														title="Delete"
													>
														<FaTrash />
													</button>
												)}
											</td>
										</tr>
									);
								})}


								{filteredData.length === 0 && (
									<tr>
										<td colSpan={4} className="center-align">
											No records found
										</td>
									</tr>
								)}
							</tbody>
						</table>

					</div>

					<div className={styles.footerText}>
						Showing {filteredData.length} entries of {filteredData.length} entries
					</div>
				</div>
			</div>

			{/* ================= MODAL ================= */}
			{showModal && (
				<div className={styles.modalOverlay}>
					<div className={styles.modal}>
						<div className={styles.modalHeader}>
							<span>
								{mode === "add"
									? "Add Type of Land"
									: "Update Type of Land"}
							</span>
							<span
								className={styles.close}
								onClick={() => {
									setShowModal(false);
									setValue("");
									setOldValue("");
									setErrors({ value: "" });
								}}							>
								✕
							</span>
						</div>

						<div className={styles.modalBody}>
							<input
								type="text"
								placeholder="Type of Land"
								value={value}
								onChange={e => {
									setValue(e.target.value);
									setErrors({ value: "" });
								}}
							/>

							{errors.value && (
								<span className={styles.errorText}>
									{errors.value}
								</span>
							)}

							<div className={styles.modalActions}>
								<button
									className="btn btn-primary"
									onClick={handleSave}
								>
									{mode === "add" ? "ADD" : "UPDATE"}
								</button>
								<button
									className="btn btn-white"
									onClick={() => {
										setShowModal(false);
										setValue("");
										setOldValue("");
										setErrors({ value: "" });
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
