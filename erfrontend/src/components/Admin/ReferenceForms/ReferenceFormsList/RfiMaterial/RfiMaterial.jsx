import React, { useEffect, useState } from "react";
import { API_BASE_URL } from "../../../../../config.js";
import { FaEdit, FaTrash, FaPlus, FaTimes } from "react-icons/fa";
import styles from "./RfiMaterial.module.css";
import Swal from "sweetalert2";

export default function RfiMaterial() {
	const [rows, setRows] = useState([]);
	const [items, setItems] = useState([]);

	const [showModal, setShowModal] = useState(false);
	const [mode, setMode] = useState("add");
	const [search, setSearch] = useState("");

	const [itemIdFk, setItemIdFk] = useState("");
	const [itemIdFkOld, setItemIdFkOld] = useState("");
	const [subRows, setSubRows] = useState([""]);

	/* ================= FETCH ITEMS (for dropdown) ================= */
	const fetchItemsDropdown = async () => {
		try {
			const res = await fetch(`${API_BASE_URL}/api/items`);
			const json = await res.json();
			if (json.success && Array.isArray(json.data)) {
				setItems(
					json.data.map(i => ({
						value: i.id,
						label: i.item
					}))
				);
			}
		} catch (err) {
			console.error("Failed to load Items dropdown", err);
		}
	};

	/* ================= FETCH ================= */
	const fetchData = async () => {
		try {
			const res = await fetch(`${API_BASE_URL}/api/rfi-material`, {
				method: "GET"
			});
			const json = await res.json();
			if (!json.status) return;

			/* TABLE ROWS (grouped by item) */
			const rowsData =
				(json.materialDetails?.dList1 || []).map((entry, idx) => ({
					id: idx + 1,
					item_id_fk: entry.item_id_fk,
					item: entry.item,
					material: entry.material ? entry.material.split(",") : []
				}));

			setRows(rowsData);
		} catch (err) {
			console.error("Failed to load Materials", err);
		}
	};

	useEffect(() => {
		fetchData();
		fetchItemsDropdown();
	}, []);

	/* ================= FILTER ================= */
	const filteredRows = rows.filter(r =>
		(r.item || "").toLowerCase().includes(search.toLowerCase())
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
	const handleAdd = async () => {
		setMode("add");
		setItemIdFk("");
		setSubRows([""]);
		await fetchItemsDropdown();
		setShowModal(true);
	};

	/* ================= EDIT ================= */
	const handleEdit = async row => {
		setMode("edit");
		setItemIdFk(row.item_id_fk);
		setItemIdFkOld(row.item_id_fk);
		setSubRows(row.material.length ? row.material : [""]);
		await fetchItemsDropdown();
		setShowModal(true);
	};

	/* ================= SAVE ================= */
	const handleSave = async () => {
		if (!itemIdFk) {
			Swal.fire("Error", "Item is required", "error");
			return;
		}

		const cleanedSubs = subRows
			.map(v => v.trim())
			.filter(v => v);

		if (cleanedSubs.length === 0) {
			Swal.fire("Error", "At least one Material required", "error");
			return;
		}

		const payload =
			mode === "add"
				? {
						item_id_fk: itemIdFk,
						material: cleanedSubs.join(",")
				  }
				: {
						item_id_fk_old: itemIdFkOld,
						item_id_fk_new: itemIdFk,
						material_new: cleanedSubs.join(",")
				  };

		try {
			await fetch(
				`${API_BASE_URL}/api/rfi-material/${
					mode === "add" ? "add" : "update"
				}`,
				{
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify(payload)
				}
			);

			setShowModal(false);
			fetchData();
		} catch (err) {
			console.error("Save failed", err);
			Swal.fire("Error", "Server error", "error");
		}
	};

	/* ================= DELETE ================= */
	const handleDelete = row => {
		Swal.fire({
			title: "Are you sure?",
			text: "This will delete all materials under this item",
			icon: "warning",
			showCancelButton: true,
			confirmButtonText: "Yes, delete",
			cancelButtonText: "Cancel"
		}).then(async result => {
			if (result.isConfirmed) {
				await fetch(`${API_BASE_URL}/api/rfi-material/delete`, {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						item_id_fk: row.item_id_fk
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
					<h2 className="center-align">Material</h2>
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
							placeholder="Search Item"
							value={search}
							onChange={e => setSearch(e.target.value)}
						/>
					</div>

					<div className={`dataTable ${styles.tableWrapper}`}>
						<table className={styles.table}>
							<thead>
								<tr>
									<th>Item</th>
									<th>Materials</th>
									<th className={styles.actionCol}>Action</th>
								</tr>
							</thead>
							<tbody>
								{filteredRows.map(r => (
									<tr key={r.id}>
										<td>{r.item}</td>
										<td>
											{r.material.map((s, i) => (
												<div key={i}>▸ {s}</div>
											))}
										</td>
										<td className={styles.actionCol}>
										<div className={styles.actionButtons}>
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
											</div>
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
									? "Add Material"
									: "Update Material"}
							</h4>
							<span
								className={styles.close}
								onClick={() => setShowModal(false)}
							>
								✕
							</span>
						</div>

						<div className={styles.modalBody}>
							<div className={styles.row}>
								{/* LEFT COLUMN : ITEM */}
								<div className={styles.col}>
									<p className={styles.searchableLabel}>
										Item
									</p>
									<select
										className={styles.select}
										value={itemIdFk}
										onChange={e => setItemIdFk(e.target.value)}
									>
										<option value="">Select</option>
										{items.map(i => (
											<option key={i.value} value={i.value}>
												{i.label}
											</option>
										))}
									</select>
								</div>

								{/* RIGHT COLUMN : MATERIALS */}
								<div className={`${styles.col} ${styles.boxGrey}`}>
									{subRows.map((v, i) => (
										<div key={i} className={styles.contractRow}>
											<input
												type="text"
												className={styles.select}
												value={v}
												onChange={e =>
													updateSubRow(i, e.target.value)
												}
												placeholder="Material"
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
									onClick={() => setShowModal(false)}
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