import React, { useState, useEffect } from "react";
import { FaEdit, FaTrash, FaTimes } from "react-icons/fa";
import "react-toastify/dist/ReactToastify.css";
import styles from "./UtilityTypes.module.css";
import { API_BASE_URL } from "../../../../../config";

const API_ENDPOINTS = {
	GET: "/utility-typess",
	ADD: "/add-utility-type",
	UPDATE: "/update-utility-type",
	DELETE: "/delete-utility-type"
};

export default function UtilityTypes() {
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
		utilityType: ""
	});

	/* ================= FETCH ================= */
	const fetchData = async () => {
		try {
			setLoading(true);

			const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.GET}`, {
				method: "GET"
			});

			const json = await response.json();

			const list =
				json?.utilityTypeDetails?.dlist1?.map((item, index) => ({
					id: index,
					utility_type: item.utility_type
				})) || [];

			setData(list.filter(i => i.utility_type));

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
		item.utility_type
			?.toLowerCase()
			.includes(search.toLowerCase())
	);

	const validateUtilityType = () => {
		const trimmed = value.trim();
		let error = "";

		if (!trimmed) {
			error = "Utility Type is required";
		} else {
			const exists = data.some((item, index) => {
				if (mode === "edit") {
					return (
						item.utility_type.toLowerCase() === trimmed.toLowerCase() &&
						index !== editIndex
					);
				}

				return (
					item.utility_type.toLowerCase() === trimmed.toLowerCase()
				);
			});

			if (exists) {
				error = `${trimmed} already exists`;
			}
		}

		setErrors({
			utilityType: error
		});

		return !error;
	};

	/* ================= ADD ================= */
	const handleAddClick = () => {
		setMode("add");
		setValue("");
		setEditId(null);
		setEditIndex(null);
		setErrors({ utilityType: "" });
		setShowModal(true);
	};
	/* ================= EDIT ================= */
	const handleEditClick = (item, index) => {
		setMode("edit");
		setValue(item.utility_type);
		setEditId(item.id);
		setEditIndex(index);
		setErrors({ utilityType: "" });
		setShowModal(true);
	};
	/* ================= DELETE ================= */
	const handleDeleteClick = async (index) => {
		if (!window.confirm("Are you sure you want to delete this Utility Type?")) return;

		try {
			const response = await fetch(`${API_BASE_URL}/delete-utility-type`, {
				method: "DELETE",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					utility_type: data[index].utility_type
				})
			});

			const result = await response.json();

			if (result.status !== "success") {
				throw new Error(result.message || "Delete failed");
			}
			alert("Utility Type deleted successfully.");
			setData(prev => prev.filter((_, i) => i !== index));

		} catch (e) {
			console.error(e);
			alert("Failed to delete utility type");
		}
	};


	/* ================= SAVE ================= */
	const handleSave = async () => {
		if (!validateUtilityType()) {
			return;
		}


		try {
			setSaving(true);
			let response;

			if (mode === "add") {
				// ADD
				response = await fetch(`${API_BASE_URL}/add-utility-type`, {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						utility_type: value.trim()
					})
				});
			} else {
				// UPDATE
				response = await fetch(`${API_BASE_URL}/update-utility-type`, {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						value_old: data[editIndex].utility_type,
						value_new: value.trim()
					})
				});
			}
			alert(
				mode === "add"
					? "Utility Type added successfully."
					: "Utility Type updated successfully."
			);

			const result = await response.json();

			if (result.status !== "success") {
				throw new Error(result.message || "Operation failed");
			}

			// UI update
			if (mode === "add") {
				setData(prev => [
					{ id: Date.now(), utility_type: value.trim() },
					...prev
				]);
			} else {
				setData(prev =>
					prev.map((item, index) =>
						index === editIndex
							? { ...item, utility_type: value.trim() }
							: item
					)
				);
			}

			setShowModal(false);
			setValue("");
			setEditIndex(null);
			setEditId(null);
			setErrors({ utilityType: "" });
		} catch (error) {
			console.error(error);
			alert(`Failed to ${mode === "add" ? "add" : "update"} utility type`);
		} finally {
			setSaving(false);
		}
	};



	/* ================= UI ================= */
	return (
		<div className={styles.container}>
			<div className="card">
				<div className="formHeading">
					<h2 className="center-align">Utility Types</h2>
				</div>

				<div className="innerPage">
					<div className={styles.topActions}>
						<button
							className="btn btn-primary"
							onClick={handleAddClick}
							disabled={loading}
						>
							+ Add Utility Type
						</button>
					</div>

					<div className={styles.searchBox}>
						<input
							type="text"
							placeholder="Search utility types..."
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
							<div className={styles.loading}>Loading utility types...</div>
						) : (
							<table className={styles.table}>
								<thead>
									<tr>
										<th>Utility Type</th>
										<th className={styles.actionCol}>Actions</th>
									</tr>
								</thead>
								<tbody>
									{filteredData.length ? (
										filteredData.map((item, index) => (
											<tr key={item.id ?? index}>
												<td>{item.utility_type}</td>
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
															onClick={() => handleDeleteClick(index)}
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
												{search ? "No matching results found" : "No utility types available"}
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
									? "Add Utility Type"
									: "Edit Utility Type"}
							</span>
							<FaTimes
								className={styles.close}
								onClick={() => {
									if (saving) return;

									setShowModal(false);
									setValue("");
									setEditId(null);
									setEditIndex(null);
									setErrors({ utilityType: "" });
								}}
							/>
						</div>

						<div className={styles.modalBody}>
							<input
								type="text"
								placeholder="Enter utility type name"
								value={value}
								onChange={(e) => {
									setValue(e.target.value);

									if (errors.utilityType) {
										setErrors({ utilityType: "" });
									}
								}}
								autoFocus
								disabled={saving}
								onKeyDown={(e) => e.key === 'Enter' && handleSave()}
							/>

							{errors.utilityType && (
								<span className={styles.errorText}>
									{errors.utilityType}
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
										setErrors({ utilityType: "" });
									}}
									disabled={saving}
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