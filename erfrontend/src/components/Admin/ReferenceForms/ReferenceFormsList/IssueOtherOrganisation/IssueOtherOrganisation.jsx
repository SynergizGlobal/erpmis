import React, { useEffect, useState } from "react";
import styles from "./IssueOtherOrganisation.module.css";
import { API_BASE_URL } from "../../../../../config.js";
import { FaEdit, FaTrash } from "react-icons/fa";

export default function IssueOtherOrganisation() {
	const [data, setData] = useState([]);
	const [showModal, setShowModal] = useState(false);
	const [search, setSearch] = useState("");
	const [value, setValue] = useState("");
	const [mode, setMode] = useState("add");
	const [editIndex, setEditIndex] = useState(null);
	const [errors, setErrors] = useState({
		organization: ""
	});

	/* ================= FETCH LIST ================= */
	const fetchIssueOtherOrganizations = async () => {
		try {
			const res = await fetch(`${API_BASE_URL}/issue-other-organization`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({})
			});

			const json = await res.json();

			const list =
				(json.issueOtherOrganizationDetails || [])
					.map(item => item.issue_other_organization)
					.filter(Boolean);

			setData(list);
		} catch (err) {
			console.error("Failed to load Issue Other Organization", err);
		}
	};

	useEffect(() => {
		fetchIssueOtherOrganizations();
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

		setErrors({
			organization: ""
		});

		setShowModal(true);
	};

	/* ================= EDIT ================= */
	const handleEditClick = (item, index) => {
		setMode("edit");
		setValue(item);
		setEditIndex(index);

		setErrors({
			organization: ""
		});

		setShowModal(true);
	};

	const validateOrganization = () => {
		const organization = value.trim();

		if (!organization) {
			setErrors({
				organization: "Issue Other Organization is required"
			});
			return false;
		}

		// Duplicate check
		const duplicate = data.some((item, index) => {
			// Ignore current record while editing
			if (mode === "edit" && index === editIndex) {
				return false;
			}

			return item.toLowerCase() === organization.toLowerCase();
		});

		if (duplicate) {
			setErrors({
				organization: `"${organization}" already exists`
			});
			return false;
		}

		setErrors({
			organization: ""
		});

		return true;
	};

	/* ================= SAVE ================= */
	const handleSave = async () => {
		if (!validateOrganization()) {
			return;
		}
		const formData = new FormData();

		if (mode === "add") {
			formData.append("issue_other_organization", value.trim());

			await fetch(`${API_BASE_URL}/add-issue-other-organization`, {
				method: "POST",
				body: formData
			});

			alert("Issue Other Organization added successfully.");
		}
		else if (mode === "edit" && editIndex !== null) {
			formData.append("value_old", data[editIndex]);
			formData.append("value_new", value.trim());

			await fetch(`${API_BASE_URL}/update-issue-other-organization`, {
				method: "POST",
				body: formData
			});

			alert("Issue Other Organization updated successfully.");
		}

		setShowModal(false);
		setValue("");
		setEditIndex(null);
		fetchIssueOtherOrganizations();
	};

	/* ================= DELETE ================= */
	const handleDelete = async (item) => {
		if (!window.confirm(`Delete "${item}" ?`)) return;

		const formData = new FormData();
		formData.append("issue_other_organization", item);

		await fetch(`${API_BASE_URL}/delete-issue-other-organization`, {
			method: "POST",
			body: formData
		});

		alert("Issue Other Organization deleted successfully.");
		fetchIssueOtherOrganizations();
	};

	return (
		<div className={styles.container}>
			<div className="card">
				<div className="formHeading">
					<h2 className="center-align">Issue Other Organization</h2>
				</div>

				<div className="innerPage">
					<div className={styles.topActions}>
						<button className="btn btn-primary" onClick={handleAddClick}>
							+ Add Issue Other Organization
						</button>
					</div>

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

					<div className={`dataTable ${styles.tableWrapper}`}>
						<table className={styles.table}>
							<thead>
								<tr>
									<th>Issue Other Organization</th>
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
												>
													<FaEdit />
												</button>
												<button
													className={styles.deleteBtn}
													onClick={() => handleDelete(item)}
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
						Showing {filteredData.length} entries
					</div>
				</div>
			</div>

			{showModal && (
				<div className={styles.modalOverlay}>
					<div className={styles.modal}>
						<div className={styles.modalHeader}>
							<span>
								{mode === "add"
									? "Add Issue Other Organization"
									: "Edit Issue Other Organization"}
							</span>
							<span
								className={styles.close}
								onClick={() => {
									setShowModal(false);
									setValue("");
									setEditIndex(null);

									setErrors({
										organization: ""
									});
								}}              >
								✕
							</span>
						</div>

						<div className={styles.modalBody}>
							<input
								type="text"
								placeholder="Issue Other Organization"
								value={value}
								onChange={e => {
									setValue(e.target.value);

									if (errors.organization) {
										setErrors({
											organization: ""
										});
									}
								}}
							/>

							{errors.organization && (
								<span className={styles.errorText}>
									{errors.organization}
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
											organization: ""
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
