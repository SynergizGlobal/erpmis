import React, { useEffect, useState } from "react";
import { API_BASE_URL } from "../../../../../config.js";
import { FaEdit, FaTrash, FaPlus, FaTimes } from "react-icons/fa";
import styles from "./LASubCategory.module.css";
import Swal from "sweetalert2";

export default function LASubCategory() {
	const [rows, setRows] = useState([]);
	const [categories, setCategories] = useState([]);

	const [showModal, setShowModal] = useState(false);
	const [mode, setMode] = useState("add");
	const [search, setSearch] = useState("");

	const [category, setCategory] = useState("");
	const [categoryOld, setCategoryOld] = useState("");
	const [subRows, setSubRows] = useState([""]);
	const [errors, setErrors] = useState({
		category: "",
		subCategory: ""
	});

	/* ================= FETCH ================= */
	const fetchData = async () => {
		try {
			const res = await fetch(`${API_BASE_URL}/la-sub-category`, {
				method: "GET"
			});
			const json = await res.json();
			console.log(json);
			if (!json.status) return;

			/* CATEGORY DROPDOWN */
			setCategories(
				(json.LACategorysList || []).map(c => ({
					value: c.la_category,
					label: c.la_category
				}))
			);

			/* TABLE ROWS */
			const rowsData =
				(json.landAcquisitionSubCategoryDetails?.dList1 || []).map(
					(item, idx) => ({
						id: idx + 1,
						la_category_fk: item.la_category_fk,
						la_sub_category: item.la_sub_category
							? item.la_sub_category.split(",")
							: []
					})
				);

			setRows(rowsData);
		} catch (err) {
			console.error("Failed to load LA Sub Category", err);
		}
	};

	useEffect(() => {
		fetchData();
	}, []);

	/* ================= FILTER ================= */
	const filteredRows = rows.filter(r =>
		(r.la_category_fk || "")
			.toLowerCase()
			.includes(search.toLowerCase())
	);

	/* ================= ROW HELPERS ================= */
	const addSubRow = () => setSubRows([...subRows, ""]);
	const removeSubRow = i =>
		setSubRows(subRows.filter((_, idx) => idx !== i));

	const updateSubRow = (i, val) => {
		const updated = [...subRows];
		updated[i] = val;
		setSubRows(updated);
	};

	/* ================= ADD ================= */
	const handleAdd = () => {
		setMode("add");
		setCategory("");
		setSubRows([""]);
		setErrors({
			category: "",
			subCategory: ""
		});
		setShowModal(true);
	};
	/* ================= EDIT ================= */
	const handleEdit = row => {
		setMode("edit");
		setCategory(row.la_category_fk);
		setCategoryOld(row.la_category_fk);
		setSubRows(row.la_sub_category.length ? row.la_sub_category : [""]);
		setErrors({
			category: "",
			subCategory: ""
		});
		setShowModal(true);
	};
	const closeModal = () => {
		setShowModal(false);
		setErrors({
			category: "",
			subCategory: ""
		});

		setCategory("");
		setCategoryOld("");
		setSubRows([""]);
	};

	const validateForm = () => {
		let isValid = true;

		const newErrors = {
			category: "",
			subCategory: ""
		};

		// Category validation
		if (!category.trim()) {
			newErrors.category = "Category is required";
			isValid = false;
		}

		// Clean values
		const cleanedSubs = subRows
			.map(s => s.trim())
			.filter(Boolean);

		// Required validation
		if (cleanedSubs.length === 0) {
			newErrors.subCategory =
				"At least one Sub Category is required";
			isValid = false;
		}

		// Duplicate inside modal
		const duplicateInModal = cleanedSubs.find(
			(item, index) =>
				cleanedSubs
					.map(v => v.toLowerCase())
					.indexOf(item.toLowerCase()) !== index
		);

		if (duplicateInModal) {
			newErrors.subCategory =
				`"${duplicateInModal}" already exists`;
			isValid = false;
		}

		// Duplicate with existing records
		const existingRow = rows.find(r => {
			const existingCategory = (r.la_category_fk || "").trim().toLowerCase();
			const selectedCategory = (category || "").trim().toLowerCase();
			const oldCategory = (categoryOld || "").trim().toLowerCase();

			// Ignore current record while editing
			if (mode === "edit" && existingCategory === oldCategory) {
				return false;
			}

			return existingCategory === selectedCategory;
		});
		if (existingRow) {
			const duplicate = cleanedSubs.find(sub =>
				(existingRow.la_sub_category || []).some(existing =>
					(existing || "").trim().toLowerCase() ===
					(sub || "").trim().toLowerCase()
				)
			);

			if (duplicate) {
				newErrors.subCategory =
					`"${duplicate}" already exists`;
				isValid = false;
			}
		}

		setErrors(newErrors);

		return isValid;
	};

	/* ================= SAVE ================= */
	const handleSave = async () => {
		const newErrors = {};

		if (!validateForm()) {
			return;
		}
		const cleanedSubs = subRows
			.map(s => s.trim())
			.filter(s => s !== "");

		if (cleanedSubs.length === 0) {
			newErrors.subCategory = "At least one Sub Category is required";
		}

		// Check duplicate values entered in the modal
		const uniqueSubs = cleanedSubs.map(s => s.toLowerCase());
		if (new Set(uniqueSubs).size !== uniqueSubs.length) {
			newErrors.subCategory = "Duplicate Sub Categories are not allowed";
		}

		// Check if already exists under selected category
		const existingCategory = rows.find(
			r =>
				(r.la_category_fk || "").toLowerCase() ===
				(category || "").toLowerCase()
		);
		if (existingCategory && mode === "add") {
			const duplicates = cleanedSubs.filter(sub =>
				(existingCategory.la_sub_category || []).some(
					s =>
						(s || "").toLowerCase() ===
						(sub || "").toLowerCase()
				)
			);

			if (duplicates.length > 0) {
				newErrors.subCategory =
					`${duplicates.join(", ")} already exists under this category.`;
			}
		}




		const payload =
			mode === "add"
				? {
					la_category_fk: category,
					la_sub_category: cleanedSubs.join(",")
				}
				: {
					la_category_fk_old: categoryOld,
					la_category_fk_new: category,
					la_sub_category_new: cleanedSubs.join(","),
					value_old: cleanedSubs.join(",")
				};

		try {
			const response = await fetch(
				`${API_BASE_URL}/${mode === "add"
					? "add-la-sub-category"
					: "update-la-sub-category"
				}`,
				{
					method: "POST",
					headers: {
						"Content-Type": "application/json"
					},
					body: JSON.stringify(payload)
				}
			);

			const result = await response.json();

			if (result.status) {
				alert(result.message);
				setShowModal(false);
				fetchData();
			} else {
				alert(result.error);
			}
		} catch (err) {
			alert("Server Error");
		}
	};

	/* ================= DELETE ================= */
	const handleDelete = row => {
		Swal.fire({
			title: "Are you sure?",
			text: "This will delete all sub categories under this category",
			icon: "warning",
			showCancelButton: true,
			confirmButtonText: "Yes, delete",
			cancelButtonText: "Cancel"
		}).then(async result => {
			if (result.isConfirmed) {
				await fetch(`${API_BASE_URL}/delete-la-sub-category`, {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						la_category_fk: row.la_category_fk
					})
				});
				fetchData();
			}
		});
	};

	/* ================= JSX ================= */
	return (
		<div className={styles.container}>
			<div className="card">
				<div className="formHeading">
					<h2 className="center-align">LA Sub Category</h2>
				</div>

				<div className="innerPage">
					<div className={styles.topActions}>
						<button className="btn btn-primary" onClick={handleAdd}>
							+ Add
						</button>
					</div>

					<div className={styles.searchBox}>
						<input
							type="text"
							placeholder="Search Category"
							value={search}
							onChange={e => setSearch(e.target.value)}
						/>
					</div>

					<div className={`dataTable ${styles.tableWrapper}`}>
						<table className={styles.table}>
							<thead>
								<tr>
									<th>Category</th>
									<th>Sub Categories</th>
									<th className={styles.actionCol}>Action</th>
								</tr>
							</thead>
							<tbody>
								{filteredRows.map(r => (
									<tr key={r.id}>
										<td>{r.la_category_fk || "-"}</td>
										<td>
											{r.la_sub_category.map((s, i) => (
												<div key={i}>▸ {s}</div>
											))}
										</td>
										<td className={styles.actionCol}>
											<button
												className={styles.editBtn}
												onClick={() => handleEdit(r)}
											>
												<FaEdit />
											</button>
											<button
												className={styles.deleteBtn}
												onClick={() => handleDelete(r)}
											>
												<FaTrash />
											</button>
										</td>
									</tr>
								))}

								{filteredRows.length === 0 && (
									<tr>
										<td colSpan={3} className="center-align">
											No records found
										</td>
									</tr>
								)}
							</tbody>
						</table>
					</div>
					<div className={styles.footerText}>
						Showing {filteredRows.length} entries of {filteredRows.length} entries
					</div>
				</div>
			</div>

			{/* ================= MODAL ================= */}
			{showModal && (
				<div className={styles.modalOverlay}>
					<div className={styles.modal}>
						<div className={styles.modalHeader}>
							<h4>
								{mode === "add"
									? "Add LA Sub Category"
									: "Update LA Sub Category"}
							</h4>
							<span
								className={styles.close}
								onClick={closeModal}
							>
								✕
							</span>
						</div>

						<div className={styles.modalBody}>
							<div className={styles.row}>
								{/* LEFT COLUMN : CATEGORY */}
								<div className={styles.col}>
									<p className={styles.searchableLabel}>
										Category
									</p>
									<select
										className={styles.select}
										value={category}
										onChange={e => setCategory(e.target.value)}
									>
										<option value="">Select</option>
										{categories.map(c => (
											<option key={c.value} value={c.value}>
												{c.label}
											</option>
										))}
									</select>
								</div>

								{/* RIGHT COLUMN : SUB CATEGORIES */}
								<div className={`${styles.col} ${styles.boxGrey}`}>
									{subRows.map((v, i) => (
										<div key={i} className={styles.contractRow}>
											<input
												type="text"
												className={styles.select}
												value={v}
												onChange={e => {
													updateSubRow(i, e.target.value);
													setErrors({
														...errors,
														subCategory: ""
													});
												}}
												placeholder="Sub Category"
											/>
											

											{subRows.length > 1 && (
												<button
													className={styles.removeBtn}
													onClick={() => removeSubRow(i)}
												>
													<FaTimes />
												</button>
											)}
										</div>
									))}
									{errors.subCategory && (
										<div className={styles.errorText}>
											{errors.subCategory}
										</div>
									)}

									<button
										className="btn btn-primary"
										onClick={addSubRow}
									>
										<FaPlus /> Add
									</button>
								</div>
							</div>

							<div className={styles.modalActions}>
								<button
									className="btn btn-primary"
									onClick={handleSave}
								>
									{mode === "add" ? "ADD" : "UPDATE"}
								</button>
								<button
									className="btn btn-white"
									onClick={closeModal}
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