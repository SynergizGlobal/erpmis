import React, { useState, useEffect } from "react";
import { FaEdit, FaTrash, FaTimes } from "react-icons/fa";
import "react-toastify/dist/ReactToastify.css";
import styles from "./UtilityCategory.module.css";
import { API_BASE_URL } from "../../../../../config";

const API_ENDPOINTS = {
	GET: "/utility-category",
	ADD: "/add-utility-category",
	UPDATE: "/update-utility-category",
	DELETE: "/delete-utility-category"
};

export default function UtilityCategory() {
	const [data, setData] = useState([]);
	const [loading, setLoading] = useState(true);
	const [showModal, setShowModal] = useState(false);
	const [search, setSearch] = useState("");
	const [value, setValue] = useState("");
	const [mode, setMode] = useState("add");
	const [editId, setEditId] = useState(null);
	const [editIndex, setEditIndex] = useState(null);
	const [saving, setSaving] = useState(false);
	const [errors, setErrors] = useState({
		utilityCategory: ""
	});
	/* ================= FETCH ================= */
	const fetchData = async () => {
		try {
			setLoading(true);
			const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.GET}`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({})
			});

			const json = await response.json();

			const list =
				json?.UtilityCategoryDetails?.dlist1?.map((item) => ({
					id: item.id,
					utility_category: item.utility_category
				})) || [];

			setData(list.filter((i) => i.utility_category));
		} catch (error) {
			console.error(error);
			setData([]);
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => {
		fetchData();
	}, []);

	/* ================= FILTER ================= */
	const filteredData = data.filter((item) =>
		item.utility_category
			?.toLowerCase()
			.includes(search.toLowerCase())
	);
	const validateUtilityCategory = () => {
		const trimmed = value.trim();
		let error = "";

		if (!trimmed) {
			error = "Utility Category is required";
		} else {
			const exists = data.some(item => {
				if (mode === "edit") {
					return (
						item.utility_category.toLowerCase() === trimmed.toLowerCase() &&
						item.utility_category.toLowerCase() !==
						data[editIndex].utility_category.toLowerCase()
					);
				}

				return (
					item.utility_category.toLowerCase() === trimmed.toLowerCase()
				);
			});

			if (exists) {
				error = `${trimmed} already exists`;
			}
		}

		setErrors({
			utilityCategory: error
		});

		return !error;
	};

	/* ================= ADD ================= */
	const handleAddClick = () => {
		setMode("add");
		setValue("");
		setEditId(null);
		setEditIndex(null);
		setShowModal(true);
	};

	/* ================= EDIT ================= */
	const handleEditClick = (item, index) => {
		setMode("edit");
		setValue(item.utility_category);
		setEditId(item.id);
		setEditIndex(index);
		setShowModal(true);
	};

	/* ================= DELETE ================= */
	const handleDeleteClick = async (id, index) => {
		if (!window.confirm("Are you sure you want to delete this Utility Category?")) {
			return;
		}

		try {
			const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.DELETE}`, {
				method: "DELETE",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					utility_category: data[index].utility_category
				})
			});

			const result = await response.json();

			if (!result.success) {
				throw new Error(result.message);
			}
			alert("Utility Category deleted successfully.");

			setData((prev) => prev.filter((_, i) => i !== index));
		} catch (error) {
			console.error(error);
			alert("Failed to delete utility category");
		}
	};

	/* ================= SAVE ================= */
	const handleSave = async () => {
		if (!value.trim()) {
			alert("Please enter a utility category");
			return;
		}

		if (!validateUtilityCategory()) {
			return;
		}
		try {
			setSaving(true);
			let response;

			if (mode === "add") {
				// ADD
				response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.ADD}`, {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						utility_category: value.trim()
					})
				});
			} else {
				// UPDATE (POST)
				response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.UPDATE}`, {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						value_old: data[editIndex].utility_category,
						value_new: value.trim()
					})
				});
			}

			const result = await response.json();

			if (!result.success) {
				throw new Error(result.message);
			}

			if (mode === "add") {
				setData((prev) => [
					{
						id: result.id ?? Date.now(),
						utility_category: value.trim()
					},
					...prev
				]);
			} else {
				setData((prev) =>
					prev.map((item, index) =>
						index === editIndex
							? { ...item, utility_category: value.trim() }
							: item
					)
				);
			}

			alert(
				mode === "add"
					? "Utility Category added successfully."
					: "Utility Category updated successfully."
			);

			setShowModal(false);
			setValue("");
			setEditId(null);
			setEditIndex(null);
			setErrors({ utilityCategory: "" });
		} catch (error) {
			console.error(error);
			alert(`Failed to ${mode === "add" ? "add" : "update"} utility category`);
		} finally {
			setSaving(false);
		}
	};

	/* ================= UI ================= */
	return (
		<div className={styles.container}>
			<div className="card">
				<div className="formHeading">
					<h2 className="center-align">Utility Category</h2>
				</div>

				<div className="innerPage">
					<div className={styles.topActions}>
						<button
							className="btn btn-primary"
							onClick={handleAddClick}
							disabled={loading}
						>
							+ Add Utility Category
						</button>
					</div>

					<div className={styles.searchBox}>
						<input
							type="text"
							placeholder="Search utility categories..."
							value={search}
							onChange={(e) => setSearch(e.target.value)}
							disabled={loading}
						/>
						{search && (
							<span
								className={styles.clear}
								onClick={() => setSearch("")}
							>
								<FaTimes />
							</span>
						)}
					</div>

					<div className={`dataTable ${styles.tableWrapper}`}>
						{loading ? (
							<div className={styles.loading}>Loading utility categories...</div>
						) : (
							<table className={styles.table}>
								<thead>
									<tr>
										<th>Utility Category</th>
										<th className={styles.actionCol}>Actions</th>
									</tr>
								</thead>
								<tbody>
									{filteredData.length ? (
										filteredData.map((item, index) => (
											<tr key={item.id ?? index}>
												<td>{item.utility_category}</td>
												<td className={styles.actionCol}>
													<div className={styles.actionButtons}>
														<button
															className={styles.editBtn}
															onClick={() => handleEditClick(item, index)}
															title="Edit"
														>
															<FaEdit />
														</button>
														<button
															className={styles.deleteBtn}
															onClick={() => handleDeleteClick(item.id, index)}
															title="Delete"
														>
															<FaTrash />
														</button>
													</div>
												</td>
											</tr>
										))
									) : (
										<tr>
											<td colSpan="2" className={styles.noData}>
												{search ? "No matching results found" : "No utility categories available"}
											</td>
										</tr>
									)}
								</tbody>
							</table>
						)}
					</div>
				</div>
			</div>

			{/* MODAL */}
			{showModal && (
				<div className={styles.modalOverlay}>
					<div className={styles.modal}>
						<div className={styles.modalHeader}>
							<span>
								{mode === "add"
									? "Add Utility Category"
									: "Edit Utility Category"}
							</span>
							<FaTimes
								className={styles.close}
								onClick={() => {
									if (saving) return;

									setShowModal(false);
									setValue("");
									setEditId(null);
									setEditIndex(null);
									setErrors({
										utilityCategory: ""
									});
								}} title="Close"
							/>
						</div>

						<div className={styles.modalBody}>
							<input
								type="text"
								placeholder="Enter utility category name"
								value={value}
								onChange={(e) => {
									setValue(e.target.value);
									setErrors({
										utilityCategory: ""
									});
								}} autoFocus
								disabled={saving}
								onKeyDown={(e) => e.key === 'Enter' && handleSave()}
							/>
							{errors.utilityCategory && (
								<span className={styles.errorText}>
									{errors.utilityCategory}
								</span>
							)}



							<div className={styles.modalActions}>
								<button
									className="btn btn-primary"
									onClick={handleSave}
									disabled={saving || !value.trim()}
								>
									{saving ? "Saving..." : mode === "add" ? "ADD" : "UPDATE"}
								</button>
								<button
									className="btn btn-white"
									onClick={() => {
										setShowModal(false);
										setValue("");
										setEditId(null);
										setEditIndex(null);
										setErrors({
											utilityCategory: ""
										});
									}} disabled={saving}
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