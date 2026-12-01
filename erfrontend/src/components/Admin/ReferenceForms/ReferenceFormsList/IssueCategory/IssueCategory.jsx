import React, { useEffect, useState } from "react";
import { API_BASE_URL } from "../../../../../config.js";
import { FaEdit, FaTrash } from "react-icons/fa";
import styles from "./IssueCategory.module.css";
import Swal from "sweetalert2";

export default function IssueCategory() {
	const [rows, setRows] = useState([]);

	const [showModal, setShowModal] = useState(false);
	const [mode, setMode] = useState("add");
	const [search, setSearch] = useState("");
	const [loading, setLoading] = useState(false);
	const [issueCategory, setIssueCategory] = useState("");
	const [issueCategoryOld, setIssueCategoryOld] = useState("");
	const [columns, setColumns] = useState([]);
	const [selectedRow, setSelectedRow] = useState(null);
	const [errors, setErrors] = useState({
		category: ""
	});

	const fetchData = async () => {
		console.log("fetchData called");

		setLoading(true);
		try {
			const res = await fetch(`${API_BASE_URL}/issue-category`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({})
			});

			const text = await res.text();
			console.log(text);

			const json = JSON.parse(text);
			console.log(json);
			console.log(json);
			console.log(json.issueCategoryDetails);
			console.log(json.issueCategoryDetails.countList);
			if (json.status !== "success") return;

			const categoryList = json.issueCategoryList || [];
			const tablesList = json.issueCategoryDetails?.tablesList || [];
			const countList = json.issueCategoryDetails?.countList || [];

			console.log(json.issueCategoryDetails.countList);
			console.log("COUNT LIST");
			console.table(countList);
			// Dynamic columns
			const colList = [...new Set(tablesList.map(t => t.tName).filter(Boolean))];
			setColumns(colList);

			// Create count map
			const countMap = {};
			countList.forEach(c => {
				countMap[`${c.category}|${c.tName}`] = Number(c.count || 0);
			});

			// Merge category + counts
			const merged = categoryList.map(c => {

				const row = {
					category: c.category
				};

				let total = 0;

				colList.forEach(col => {
					const cnt = countMap[`${c.category}|${col}`] || 0;
					row[col] = cnt;
					total += cnt;
				});

				row.totalCount = total;

				return row;
			});

			setRows(merged);
		}
		catch (error) {
			console.error("Failed to load data", error);
		}
		finally {
			setLoading(false);
		}

	};


	useEffect(() => {
		fetchData();
	}, []);

	/* ================= SEARCH ================= */
	const filteredRows = rows.filter(r =>
		r.category.toLowerCase().includes(search.toLowerCase())
	);

	/* ================= ADD ================= */
	const handleAdd = () => {
		setMode("add");
		setIssueCategory("");
		setErrors({ category: "" });
		setShowModal(true);
	};
	/* ================= EDIT ================= */
	const handleEdit = (row) => {
		setMode("edit");
		setIssueCategory(row.category);
		setIssueCategoryOld(row.category);
		setSelectedRow(row);
		setErrors({ category: "" });
		setShowModal(true);
	};
	const validateIssueCategory = () => {
		const value = issueCategory.trim().toLowerCase();

		if (!value) {
			setErrors({
				category: "Issue Category is required"
			});
			return false;
		}

		const exists = rows.some((item) => {
			// Ignore current row while editing
			if (
				mode === "edit" &&
				item.category.toLowerCase() === issueCategoryOld.toLowerCase()
			) {
				return false;
			}

			return item.category.trim().toLowerCase() === value;
		});

		if (exists) {
			setErrors({
				category: `"${issueCategory.trim()}" already exists`
			});
			return false;
		}

		setErrors({
			category: ""
		});

		return true;
	};

	/* ================= SAVE ================= */
	const handleSave = async () => {
		if (!validateIssueCategory()) {
			return;
		}

		const formData = new FormData();
		let message = "";

		try {
			if (mode === "add") {
				formData.append("category", issueCategory);

				await fetch(`${API_BASE_URL}/add-issue-category`, {
					method: "POST",
					body: formData
				});

				message = "Issue Category added successfully!";
			} else {
				formData.append("value_old", issueCategoryOld);
				formData.append("value_new", issueCategory);

				await fetch(`${API_BASE_URL}/update-issue-category`, {
					method: "POST",
					body: formData
				});

				message = "Issue Category updated successfully!";
			}

			window.alert(message);
			setShowModal(false);
			fetchData();
		} catch (error) {
			window.alert("Something went wrong. Please try again.");
		}
	};


	/* ================= DELETE ================= */
	const handleDelete = row => {
		Swal.fire({
			title: "Are you sure?",
			text: "You will be deleting this Issue Category!",
			icon: "warning",
			showCancelButton: true,
			confirmButtonText: "Yes, delete it!",
			cancelButtonText: "Cancel"
		}).then(async result => {
			if (result.isConfirmed) {
				const formData = new FormData();
				formData.append("category", row.category);

				await fetch(`${API_BASE_URL}/delete-issue-category`, {
					method: "POST",
					body: formData
				});

				Swal.fire("Deleted!", "Issue Category deleted.", "success");
				fetchData();
			}
		});
	};

	return (
		<div className={styles.container}>
			<div className="card">
				<div className="formHeading">
					<h2 className="center-align">Issue Category</h2>
				</div>

				<div className="innerPage">
					<div className={styles.topActions}>
						<button className="btn btn-primary" onClick={handleAdd}>
							+ Add Category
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
									<th>Category</th>

									{/* ✅ dynamic headers */}
									{columns.map(col => (
										<th key={col}>
											{col.replaceAll("_", " ").replace(/\b\w/g, c => c.toUpperCase())}
										</th>
									))}

									<th className={styles.actionCol}>Action</th>
								</tr>
							</thead>

							<tbody>

								{loading ? (
									<tr>
										<td colSpan={columns.length + 2} align="center" >
											Processing...
										</td>
									</tr>
								) : (
									<>
										{filteredRows.map(r => {
											// ✅ can delete only if all dynamic counts are 0

											const canDelete = r.totalCount === 0;

											return (
												<tr key={r.id}>
													<td>{r.category}</td>

													{/* ✅ dynamic column values */}
													{columns.map(col => (
														<td key={col}>{r[col] ? `(${r[col]})` : ""}</td>
													))}

													<td className={styles.actionCol}>
														{/* EDIT → always visible */}
														<button
															className={styles.editBtn}
															onClick={() => handleEdit(r)}
															title="Edit"
														>
															<FaEdit />
														</button>

														{/* DELETE → only if no FK references */}
														{canDelete && (
															<button
																className={styles.deleteBtn}
																onClick={() => handleDelete(r)}
																title="Delete"
															>
																<FaTrash />
															</button>
														)}
													</td>
												</tr>
											);
										})
										}

										{filteredRows.length === 0 && (
											<tr>
												<td colSpan={columns.length + 2} className="center-align">
													No records found
												</td>
											</tr>
										)}
									</>
								)}
							</tbody>

						</table>
					</div>

					{/* FOOTER */}
					<div className={styles.footerText}>
						Showing {filteredRows.length} of {filteredRows.length} entries
					</div>
				</div>
			</div>

			{/* ================= MODAL ================= */}
			{showModal && (
				<div className={styles.modalOverlay}>
					<div className={styles.modal}>
						<div className={styles.modalHeader}>
							<span>{mode === "add" ? "Add" : "Update"} Category</span>
							<span
								className={styles.close}
								onClick={() => {
									setShowModal(false);
									setIssueCategory("");
									setIssueCategoryOld("");
									setErrors({ category: "" });
								}}							>
								✕
							</span>
						</div>

						<div className={styles.modalBody}>

							<input
								type="text"
								className={styles.input}
								value={issueCategory}
								onChange={(e) => {
									setIssueCategory(e.target.value);
									setErrors({ category: "" });
								}}
								placeholder="Enter Category"
							/>
							{errors.category && (
								<span className={styles.errorText}>
									{errors.category}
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
										setIssueCategory("");
										setIssueCategoryOld("");
										setErrors({ category: "" });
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
