import React, { useEffect, useState } from "react";
import styles from "./IssueFileType.module.css";
import { API_BASE_URL } from "../../../../../config.js";
import { FaEdit, FaTrash } from "react-icons/fa";

export default function IssueFileType() {
	const [data, setData] = useState([]);
	const [showModal, setShowModal] = useState(false);
	const [search, setSearch] = useState("");
	const [value, setValue] = useState("");
	const [mode, setMode] = useState("add");
	const [editIndex, setEditIndex] = useState(null);
	const [errors, setErrors] = useState({
		issueFileType: ""
	});

	/* ================= FETCH LIST ================= */
	const fetchIssueFileTypes = async () => {
		try {
			const res = await fetch(`${API_BASE_URL}/issue-file-type`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({})
			});

			const json = await res.json();

			const list =
				(json.issueFileType || [])
					.map(item => item.issue_file_type)
					.filter(Boolean);

			setData(list);
		} catch (err) {
			console.error("Failed to load Issue File Type", err);
		}
	};

	useEffect(() => {
		fetchIssueFileTypes();
	}, []);

	/* ================= FILTER ================= */
	const filteredData = data.filter(item =>
		item.toLowerCase().includes(search.toLowerCase())
	);

	/* ================= ADD ================= */
	const handleAddClick = () => {
		setMode("add");
		setValue("");
		setEditIndex(null);
		setShowModal(true);
	};

	/* ================= EDIT ================= */
	const handleEditClick = (item, index) => {
		setMode("edit");
		setValue(item);
		setEditIndex(index);
		setShowModal(true);
	};

	const validateIssueFileType = () => {
		const fileType = value.trim();

		if (!fileType) {
			setErrors({
				issueFileType: "Issue File Type is required"
			});
			return false;
		}

		// Check duplicates
		const duplicate = data.some(item => {
			// While editing, ignore the current value
			if (
				mode === "edit" &&
				item.toLowerCase() === data[editIndex].toLowerCase()
			) {
				return false;
			}

			return item.toLowerCase() === fileType.toLowerCase();
		});

		if (duplicate) {
			setErrors({
				issueFileType: `"${fileType}" already exists`
			});
			return false;
		}

		setErrors({
			issueFileType: ""
		});

		return true;
	};

	/* ================= SAVE ================= */
	const handleSave = async () => {
		if (!validateIssueFileType()) {
			return;
		}
		const formData = new FormData();

		if (mode === "add") {
			formData.append("issue_file_type", value.trim());

			await fetch(`${API_BASE_URL}/add-issue-file-type`, {
				method: "POST",
				body: formData
			});

			alert("Issue File Type added successfully.");
		}
		else if (mode === "edit" && editIndex !== null) {
			formData.append("value_old", data[editIndex]);
			formData.append("value_new", value.trim());

			await fetch(`${API_BASE_URL}/update-issue-file-type`, {
				method: "POST",
				body: formData
			});

			alert("Issue File Type updated successfully.");
		}

		setShowModal(false);
		setValue("");
		setEditIndex(null);
		fetchIssueFileTypes();
	};

	/* ================= DELETE ================= */
	const handleDelete = async (item) => {
		if (!window.confirm(`Delete "${item}" ?`)) return;

		const formData = new FormData();
		formData.append("issue_file_type", item);

		await fetch(`${API_BASE_URL}/delete-issue-file-type`, {
			method: "POST",
			body: formData
		});

		alert("Issue File Type deleted successfully.");
		fetchIssueFileTypes();
	};

	return (
		<div className={styles.container}>
			<div className="card">
				<div className="formHeading">
					<h2 className="center-align">Issue File Type</h2>
				</div>

				<div className="innerPage">
					{/* ADD */}
					<div className={styles.topActions}>
						<button className="btn btn-primary" onClick={handleAddClick}>
							+ Add Issue File Type
						</button>
					</div>

					{/* SEARCH */}
					<div className={styles.searchBox}>
						<input
							type="text"
							placeholder="Search"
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
					<div className={`dataTable ${styles.tableWrapper}`}>
						<table className={styles.table}>
							<thead>
								<tr>
									<th>Issue File Type</th>
									<th className={styles.actionCol}>Action</th>
								</tr>
							</thead>
							<tbody>
								{filteredData.map((item, index) => (
									<tr key={index}>
										<td>{item}</td>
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
													onClick={() => handleDelete(item)}
													title="Delete"
												>
													<FaTrash />
												</button>
											</div>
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

			{/* MODAL */}
			{showModal && (
				<div className={styles.modalOverlay}>
					<div className={styles.modal}>
						<div className={styles.modalHeader}>
							<span>
								{mode === "add"
									? "Add Issue File Type"
									: "Edit Issue File Type"}
							</span>
							<span
								className={styles.close}
								onClick={() => {
									setShowModal(false);
									setValue("");
									setEditIndex(null);
									setErrors({
										issueFileType: ""
									});
								}}              >
								✕
							</span>
						</div>

						<div className={styles.modalBody}>
							<input
								type="text"
								placeholder="Issue File Type"
								value={value}
								onChange={e => {
									setValue(e.target.value);

									if (errors.issueFileType) {
										setErrors({
											issueFileType: ""
										});
									}
								}}
							/>

							{errors.issueFileType && (
								<span className={styles.errorText}>
									{errors.issueFileType}
								</span>
							)}

							<div className={styles.modalActions}>
								<button className="btn btn-primary" onClick={handleSave}>
									{mode === "add" ? "ADD" : "UPDATE"}
								</button>
								<button
									className="btn btn-white"
									onClick={() => {
										setShowModal(false);
										setValue("");
										setEditIndex(null);
										setErrors({
											issueFileType: ""
										});
									}}                >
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
