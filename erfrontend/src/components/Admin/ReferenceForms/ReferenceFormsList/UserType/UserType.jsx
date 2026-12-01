import React, { useState, useEffect } from "react";
import { Outlet } from 'react-router-dom';
import { FaEdit, FaTrash } from "react-icons/fa";
import styles from './UserType.module.css';
import api from "../../../../../api/axiosInstance";
import { API_BASE_URL } from "../../../../../config";

const INITIAL_DATA = [

];

export default function UserType() {
	const [data, setData] = useState(INITIAL_DATA);
	const [showModal, setShowModal] = useState(false);
	const [search, setSearch] = useState("");
	const [value, setValue] = useState("");
	const [mode, setMode] = useState("add"); // add | edit
	const [editIndex, setEditIndex] = useState(null);
	const [errors, setErrors] = useState({
		value: ""
	});

	const filteredData = data.filter(item =>
		item.toLowerCase().includes(search.toLowerCase())
	);

	const validateUserType = () => {
		const lowerValue = value.trim().toLowerCase();

		const exists = data.some((item, index) => {
			if (mode === "edit" && index === editIndex) {
				return false; // Ignore current value while editing
			}
			return item.toLowerCase() === lowerValue;
		});

		if (exists) {
			setErrors({
				value: `"${value.trim()}" already exists`
			});
			return false;
		}

		setErrors({ value: "" });
		return true;
	};
	/* ===== ADD ===== */
	const handleAddClick = () => {
		setMode("add");
		setValue("");
		setEditIndex(null);
		setShowModal(true);
	};

	/* ===== EDIT ===== */
	const handleEditClick = (item, index) => {
		setMode("edit");
		setValue(item);
		setEditIndex(index);
		setShowModal(true);
	};

	useEffect(() => {
		api
			.get(`${API_BASE_URL}/api/user-type/list`)
			.then((res) => {
				setData(res.data || []);
			})
			.catch((err) => {
				console.error("Failed to load user types", err);
			});
	}, []);


	/* ===== SAVE ===== */
	const handleSave = async () => {
		if (!value.trim()) {
			setErrors({
				value: "User Type is required"
			});
			return;
		}

		if (!validateUserType()) {
			return;
		}
		try {
			if (mode === "add") {
				await api.post(`${API_BASE_URL}/api/user-type/add`, {
					user_type: value.trim()
				});
				alert("User Type added successfully.");

			}
			else if (mode === "edit" && editIndex !== null) {
				await api.put(`${API_BASE_URL}/api/user-type/update`, {
					value_old: data[editIndex],
					value_new: value.trim()
				});
				alert("User Type updated successfully.");

			}

			setShowModal(false);
			setValue("");
			setEditIndex(null);

			// reload list
			const res = await api.get(`${API_BASE_URL}/api/user-type/list`);
			setData(res.data || []);
		} catch (err) {
			console.error("Save failed", err);
		}
	};

	const handleDelete = async (item) => {
		if (!window.confirm("Delete this UserType?")) return;

		try {
			await api.delete(`${API_BASE_URL}/api/user-type/delete`, {
				params: { user_type: item }
			});
			alert("User Type deleted successfully.");


			const res = await api.get(`${API_BASE_URL}/api/user-type/list`);
			setData(res.data || []);
		} catch (err) {
			console.error("Delete failed", err);
		}
	};


	return (
		<div className={styles.container}>
			<div className="card">
				{/* HEADER */}
				<div className="formHeading">
					<h2 className="center-align ps-relative">
						UserType
					</h2>
				</div>

				{/* INNER PAGE */}
				<div className="innerPage">
					{/* ADD BUTTON */}
					<div className={styles.topActions}>
						<button
							className="btn btn-primary"
							onClick={handleAddClick}
						>
							+ Add UserType
						</button>
					</div>

					{/* SEARCH */}
					<div className={styles.searchBox}>
						<input
							type="text"
							placeholder="Search"
							value={search}
							onChange={(e) => setSearch(e.target.value)}
						/>
						{search && (
							<span
								className={styles.clear}
								onClick={() => setSearch("")}
							>
								✕
							</span>
						)}
					</div>

					{/* TABLE */}
					<div className={`dataTable ${styles.tableWrapper}`}>
						<table className={styles.table}>
							<thead>
								<tr>
									<th>UserType</th>
									<th className={styles.actionCol}>Action</th>
								</tr>
							</thead>
							<tbody>
								{filteredData.map((item, index) => (
									<tr key={index}>
										<td>{item}</td>
										<td className={styles.actionCol}>
											<button
												className={styles.editBtn}
												onClick={() => handleEditClick(item, index)}
											>
												✎
											</button>
											<button
												className={styles.deleteBtn}
												onClick={() => handleDelete(item)}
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
						Showing 1 to {filteredData.length} of {filteredData.length} entries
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
									? "Add UserType"
									: "Edit UserType"}
							</span>
							<span
								className={styles.close}
								onClick={() => {
									setShowModal(false);
									setValue("");
									setEditIndex(null);
									setErrors({ value: "" });
								}}
							>
								✕
							</span>
						</div>

						<div className={styles.modalBody}>
							<input
								type="text"
								placeholder="UserType"
								value={value}
								onChange={(e) => {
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
										setEditIndex(null);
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
