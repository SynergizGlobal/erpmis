import React, { useEffect, useState } from "react";
import styles from "./OrganizationDepartment.module.css";
import { API_BASE_URL } from "../../../../../config.js";
import { FaEdit, FaTrash } from "react-icons/fa";

export default function OrganizationDepartmentMapping() {
	const [mappingList, setMappingList] = useState([]);
	const [approvalAuthorityOptions, setApprovalAuthorityOptions] = useState([]);
	const [departmentOptions, setDepartmentOptions] = useState([]);

	const [search, setSearch] = useState("");
	const [loading, setLoading] = useState(true);
	const [loadError, setLoadError] = useState("");

	const [showModal, setShowModal] = useState(false);
	const [mode, setMode] = useState("add"); // "add" | "edit"
	const [rows, setRows] = useState([{ approvalAuthority: "", department: "" }]);
	const [editOld, setEditOld] = useState(null); // { approvalAuthority, department } of the row being edited
	const [mainError, setMainError] = useState("");
	const [saving, setSaving] = useState(false);

	/* ================= FETCH LIST + DROPDOWNS ================= */
	const fetchData = async () => {
		setLoading(true);
		setLoadError("");
		try {
			const res = await fetch(`${API_BASE_URL}/organization-department`);

			if (!res.ok) {
				throw new Error(`Request failed with status ${res.status}`);
			}

			const json = await res.json();

			setMappingList(json?.mappingList || []);
			setApprovalAuthorityOptions(json?.approvalAuthority || []);
			setDepartmentOptions(json?.departmentList || []);
		} catch (err) {
			console.error("Failed to load Organization Department Mapping", err);
			setLoadError(
				"Could not load Organization Department Mapping. The backend endpoint may not be ready yet."
			);
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => {
		fetchData();
	}, []);

	/* ================= FILTER ================= */
	const filteredList = mappingList.filter(item => {
		const lower = search.toLowerCase();
		return (
			(item.approval_authority || "").toLowerCase().includes(lower) ||
			(item.department || "").toLowerCase().includes(lower)
		);
	});

	/* ================= ADD MODAL ================= */
	const handleAddClick = () => {
		setMode("add");
		setRows([{ approvalAuthority: "", department: "" }]);
		setEditOld(null);
		setMainError("");
		setShowModal(true);
	};

	/* ================= EDIT MODAL ================= */
	const handleEditClick = (item) => {
		setMode("edit");
		setRows([{ approvalAuthority: item.approval_authority, department: item.department }]);
		setEditOld({ approvalAuthority: item.approval_authority, department: item.department });
		setMainError("");
		setShowModal(true);
	};

	const handleCloseModal = () => {
		setShowModal(false);
		setMode("add");
		setRows([{ approvalAuthority: "", department: "" }]);
		setEditOld(null);
		setMainError("");
	};

	const handleRowChange = (index, field, value) => {
		setRows(prev => {
			const updated = [...prev];
			updated[index] = { ...updated[index], [field]: value };
			return updated;
		});
	};

	const addRow = () => {
		setRows(prev => [...prev, { approvalAuthority: "", department: "" }]);
	};

	const removeRow = (index) => {
		if (rows.length === 1) {
			alert("At least one row is required.");
			return;
		}
		setRows(prev => prev.filter((_, i) => i !== index));
	};

	/* ================= SAVE (ADD or EDIT) ================= */
	const handleSave = async () => {
		setMainError("");

		const hasEmptyField = rows.some(
			row => !row.approvalAuthority.trim() || !row.department.trim()
		);

		if (hasEmptyField) {
			setMainError("Please select Approval Authority and Department in all rows.");
			return;
		}

		setSaving(true);

		try {
			if (mode === "edit") {
				const row = rows[0];
				const formData = new FormData();
				formData.append("approval_authority", row.approvalAuthority);
				formData.append("department", row.department);
				formData.append("old_approval_authority", editOld.approvalAuthority);
				formData.append("old_department", editOld.department);

				const res = await fetch(`${API_BASE_URL}/update-organization-department`, {
					method: "PUT",
					body: formData
				});

				const result = await res.text();

				await fetchData();

				if (result !== "SUCCESS") {
					setMainError("Error while updating data.");
					return;
				}

				handleCloseModal();
				return;
			}

			// mode === "add"
			const responses = await Promise.all(
				rows.map(row => {
					const formData = new FormData();
					formData.append("approval_authority", row.approvalAuthority);
					formData.append("department", row.department);

					return fetch(`${API_BASE_URL}/save-organization-department`, {
						method: "POST",
						body: formData
					}).then(res => res.text());
				})
			);

			const hasDuplicate = responses.some(r => r === "DUPLICATE");

			// Refresh the list regardless, since any non-duplicate rows may
			// have already been saved successfully.
			await fetchData();

			if (hasDuplicate) {
				setMainError("Department is already mapped.");
			} else {
				handleCloseModal();
			}
		} catch (err) {
			console.error("Failed to save Organization Department Mapping", err);
			setMainError("Error while saving data.");
		} finally {
			setSaving(false);
		}
	};

	/* ================= DELETE ================= */
	const handleDelete = async (item) => {
		if (!window.confirm(`Delete "${item.approval_authority} - ${item.department}" ?`)) return;

		try {
			const params = new URLSearchParams({
				approval_authority: item.approval_authority,
				department: item.department
			});

			const res = await fetch(
				`${API_BASE_URL}/delete-organization-department?${params.toString()}`,
				{ method: "DELETE" }
			);

			const result = await res.text();

			if (result !== "SUCCESS") {
				alert("Error while deleting data.");
				return;
			}

			fetchData();
		} catch (err) {
			console.error("Failed to delete Organization Department Mapping", err);
			alert("Error while deleting data.");
		}
	};

	return (
		<div className={styles.container}>
			<div className="card">
				<div className="formHeading">
					<h2 className="center-align">Organization Department Mapping</h2>
				</div>

				<div className="innerPage">
					{/* ADD */}
					<div className={styles.topActions}>
						<button className="btn btn-primary" onClick={handleAddClick}>
							+ Add Organization Department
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
					<div className="dataTable">
						<table className={styles.table}>
							<thead>
								<tr>
									<th>Organization</th>
									<th>Department</th>
									<th className={styles.actionCol}>Action</th>
								</tr>
							</thead>
							<tbody>
								{filteredList.map((item, index) => (
									<tr key={index}>
										<td>{item.approval_authority}</td>
										<td>{item.department}</td>
										<td className={styles.actionCol}>
											<div className={styles.actionButtons}>
												<button
													className={styles.editBtn}
													onClick={() => handleEditClick(item)}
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

						{!loading && !loadError && filteredList.length === 0 && (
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
						Showing {filteredList.length} of {mappingList.length} entries
					</div>
				</div>
			</div>

			{/* ADD MODAL */}
			{showModal && (
				<div className={styles.modalOverlay}>
					<div className={styles.modal} style={{ width: "700px" }}>
						<div className={styles.modalHeader}>
							<span>{mode === "edit" ? "Update Organization Department" : "Map Organization Department"}</span>
							<span className={styles.close} onClick={handleCloseModal}>
								✕
							</span>
						</div>

						<div className={styles.modalBody}>
							<div className="center-align">
								{mainError && (
									<span className={styles.errorText}>{mainError}</span>
								)}
							</div>

							<table className={styles.table} style={{ marginBottom: "15px" }}>
								<thead>
									<tr>
										<th>Approval Authority</th>
										<th>Department</th>
										{mode === "add" && <th style={{ width: "10%" }}>Action</th>}
									</tr>
								</thead>
								<tbody>
									{rows.map((row, index) => (
										<tr key={index}>
											<td>
												<select
													value={row.approvalAuthority}
													onChange={e =>
														handleRowChange(index, "approvalAuthority", e.target.value)
													}
												>
													<option value="">Select</option>
													{approvalAuthorityOptions.map(opt => (
														<option key={opt.approval_authority} value={opt.approval_authority}>
															{opt.approval_authority}
														</option>
													))}
												</select>
											</td>
											<td>
												<select
													value={row.department}
													onChange={e =>
														handleRowChange(index, "department", e.target.value)
													}
												>
													<option value="">Select</option>
													{departmentOptions.map(opt => (
														<option key={opt.department} value={opt.department}>
															{opt.department_name}
														</option>
													))}
												</select>
											</td>
											{mode === "add" && (
												<td className={styles.actionCol}>
													<button
														className={styles.deleteBtn}
														onClick={() => removeRow(index)}
														type="button"
													>
														✕
													</button>
												</td>
											)}
										</tr>
									))}
								</tbody>
							</table>

							{mode === "add" && (
								<div className="center-align" style={{ marginBottom: "15px" }}>
									<button className="btn btn-white" onClick={addRow} type="button">
										+ Add Row
									</button>
								</div>
							)}

							<div className={styles.modalActions}>
								<button
									className="btn btn-primary"
									onClick={handleSave}
									disabled={saving}
								>
									{saving ? "Saving..." : mode === "edit" ? "Update" : "Add"}
								</button>
								<button
									className="btn btn-white"
									onClick={handleCloseModal}
									disabled={saving}
								>
									Cancel
								</button>
							</div>
						</div>
					</div>
				</div>
			)}
		</div>
	);
}