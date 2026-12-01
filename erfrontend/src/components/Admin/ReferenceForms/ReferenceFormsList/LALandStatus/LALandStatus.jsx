import React, { useEffect, useState } from "react";
import styles from "./LALandStatus.module.css";
import { API_BASE_URL } from "../../../../../config.js";
import { FaEdit, FaTrash } from "react-icons/fa";

export default function LALandStatus() {
	const [data, setData] = useState([]);
	const [search, setSearch] = useState("");

	const [showModal, setShowModal] = useState(false);
	const [mode, setMode] = useState("add");
	const [value, setValue] = useState("");
	const [oldValue, setOldValue] = useState("");
	const [errors, setErrors] = useState({
		status: ""
	});

	/* ================= LOAD STATUS + COUNT ================= */
	const fetchLALandStatus = async () => {
		try {
			const res = await fetch(`${API_BASE_URL}/la-land-status`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({})
			});

			const json = await res.json();
			if (json.status !== "SUCCESS") return;

			// ✅ Correct paths
			const statusList =
				json.landAcquisitionStatusDetails?.dList1 || [];

			const countList =
				json.landAcquisitionStatusDetails?.countList || [];

			// Build count map → { status : count }
			const countMap = {};
			countList.forEach(c => {
				countMap[c.la_land_status] = Number(c.count || 0);
			});

			// Merge status + count
			const merged = statusList.map(s => ({
				la_land_status: s.la_land_status,
				count: countMap[s.la_land_status] || 0
			}));

			setData(merged);
		} catch (err) {
			console.error("Failed to load LA Land Status", err);
		}
	};


	useEffect(() => {
		fetchLALandStatus();
	}, []);

	/* ================= FILTER ================= */
	const filteredData = data.filter(item =>
		(item.la_land_status || "")
			.toLowerCase()
			.includes(search.toLowerCase())
	);

	/* ================= ADD ================= */
	const handleAddClick = () => {
		setMode("add");
		setValue("");
		setOldValue("");

		setErrors({
			status: ""
		});

		setShowModal(true);
	};

	/* ================= EDIT ================= */
	const handleEditClick = item => {
		setMode("edit");
		setValue(item.la_land_status);
		setOldValue(item.la_land_status);

		setErrors({
			status: ""
		});

		setShowModal(true);
	};

	const validateStatus = () => {
	const newValue = value.trim().toLowerCase();
	const old = oldValue.trim().toLowerCase();

	if (!newValue) {
		setErrors({
			status: "Status is required"
		});
		return false;
	}

	const duplicate = data.some(item => {
		const existing = (item.la_land_status || "")
			.trim()
			.toLowerCase();

		// Ignore the current record while editing
		if (mode === "edit" && existing === old) {
			return false;
		}

		return existing === newValue;
	});

	if (duplicate) {
		setErrors({
			status: `"${value.trim()}" already exists`
		});
		return false;
	}

	setErrors({
		status: ""
	});
	return true;
};
	/* ================= SAVE ================= */
	const handleSave = async () => {
		if (!validateStatus()) {
			return;
		}
		try {
			const url =
				mode === "add"
					? "/add-la-land-status"
					: "/update-la-land-status";
			console.log("oldValue =", oldValue);
			console.log("value =", value);

			const payload =
				mode === "add"
					? { la_land_status: value.trim() }
					: {
						status_old: oldValue,
						status_new: value.trim()
					};
			console.log("Payload:", JSON.stringify(payload));

			const res = await fetch(`${API_BASE_URL}${url}`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(payload)

			});
			console.log("Payload", payload);


			console.log(res.status);
			const json = await res.json();
			console.log(json);

			if (json.status === "SUCCESS") {
				alert(json.message);
				setShowModal(false);
				fetchLALandStatus();
			} else {
				alert(json.message || "Operation failed");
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
				`Are you sure you want to delete "${item.la_land_status}"?`
			)
		)
			return;

		try {
			const res = await fetch(`${API_BASE_URL}/delete-la-land-status`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					la_land_status: item.la_land_status
				})
			});

			const json = await res.json();

			if (json.status === "SUCCESS") {
				alert(json.message || "Deleted successfully");
				fetchLALandStatus();
			} else {
				alert(json.message || "Delete failed");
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
					<h2 className="center-align">Land Status</h2>
				</div>

				<div className="innerPage">
					<div className={styles.topActions}>
						<button className="btn btn-primary" onClick={handleAddClick}>
							+ Add Status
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
									<th>Status</th>
									<th>LA Files</th>
									<th className={styles.actionCol}>Action</th>
								</tr>
							</thead>
							<tbody>
								{filteredData.map((item, index) => (
									<tr key={index}>
										<td>{item.la_land_status}</td>
										<td className="center-align">
											({item.count})
										</td>
										<td className={styles.actionCol}>
											<button
												className={styles.editBtn}
												onClick={() => handleEditClick(item)}
												title="Edit"
											>
												<FaEdit />
											</button>

											{item.count === 0 && (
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
								))}

								{filteredData.length === 0 && (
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
								{mode === "add" ? "Add Status" : "Update Status"}
							</span>
							<span
								className={styles.close}
								onClick={() => {
									setShowModal(false);
									setValue("");
									setOldValue("");

									setErrors({
										status: ""
									});
								}}							>
								✕
							</span>
						</div>

						<div className={styles.modalBody}>
							<input
								type="text"
								placeholder="Status"
								value={value}
								onChange={e => {
									setValue(e.target.value);

									if (errors.status) {
										setErrors({
											status: ""
										});
									}
								}}
							/>
							{errors.status && (
								<span className={styles.errorText}>
									{errors.status}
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
										setOldValue("");

										setErrors({
											status: ""
										});
									}}								>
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
