import React, { useEffect, useState } from "react";
import { FaEdit, FaTrash } from "react-icons/fa";
import { API_BASE_URL } from "../../../../../config.js";
import styles from './LACategory.module.css';

export default function LACategory() {
	const [data, setData] = useState([]);
	const [search, setSearch] = useState("");

	const [showModal, setShowModal] = useState(false);
	const [mode, setMode] = useState("add");

	const [value, setValue] = useState("");
	const [oldValue, setOldValue] = useState("");

	const [errors, setErrors] = useState({
		category: ""
	});

	/* ================= LOAD ================= */

	const fetchCategories = async () => {

		try {

			const res = await fetch(`${API_BASE_URL}/category`, {
				method: "POST",
				headers: {
					"Content-Type": "application/json"
				},
				body: JSON.stringify({})
			});

			const json = await res.json();

			if (!json.status) return;

			setData(json.categoryList || []);

		} catch (err) {

			console.error(err);

		}

	};

	useEffect(() => {

		fetchCategories();

	}, []);

	/* ================= SEARCH ================= */

	const filteredData = data.filter(item =>
		item.land_Type?.toLowerCase().includes(search.toLowerCase())
	);

	/* ================= ADD ================= */

	const handleAddClick = () => {
		setMode("add");
		setValue("");
		setOldValue("");

		setErrors({
			category: ""
		});

		setShowModal(true);
	};

	/* ================= EDIT ================= */

	const handleEditClick = item => {
		setMode("edit");
		setValue(item.land_Type);
		setOldValue(item.land_Type);

		setErrors({
			category: ""
		});

		setShowModal(true);
	};

	const validateCategory = () => {
		const category = value.trim();

		// Required validation
		if (!category) {
			setErrors({
				category: "Category is required"
			});
			return false;
		}

		// Duplicate validation
		const duplicate = data.some(item => {
			// Ignore current record while editing
			if (
				mode === "edit" &&
				item.land_Type.toLowerCase() === oldValue.toLowerCase()
			) {
				return false;
			}

			return item.land_Type.toLowerCase() === category.toLowerCase();
		});

		if (duplicate) {
			setErrors({
				category: `"${category}" already exists`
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

		if (!validateCategory()) {
			return;
		}

		try {

			const url =
				mode === "add"
					? "/add-category"
					: "/update-category";

			const payload =
				mode === "add"
					? {
						land_Type: value.trim()
					}
					: {
						category_old: oldValue,
						category_new: value.trim()
					};

			const res = await fetch(`${API_BASE_URL}${url}`, {

				method: "POST",

				headers: {
					"Content-Type": "application/json"
				},

				body: JSON.stringify(payload)

			});

			const json = await res.json();

			if (json.status) {

				alert(json.message);

				setShowModal(false);

				fetchCategories();

			} else {

				alert(json.error);

			}

		} catch (err) {

			console.error(err);

			alert("Server Error");

		}

	};

	/* ================= DELETE ================= */

	const handleDelete = async item => {

		if (!window.confirm(`Delete "${item.land_Type}" ?`))
			return;

		try {

			const res = await fetch(`${API_BASE_URL}/delete-category`, {

				method: "POST",

				headers: {
					"Content-Type": "application/json"
				},

				body: JSON.stringify({
					land_Type: item.land_Type
				})

			});

			const json = await res.json();

			if (json.status) {

				alert(json.message);

				fetchCategories();

			} else {

				alert(json.error);

			}

		} catch (err) {

			console.error(err);

		}

	};

	/* ================= JSX ================= */

	return (

		<div className={styles.container}>

			<div className="card">

				<div className="formHeading">

					<h2 className="center-align">

						Category

					</h2>

				</div>

				<div className="innerPage">

					<div className={styles.topActions}>

						<button
							className="btn btn-primary"
							onClick={handleAddClick}
						>

							+ Add Category

						</button>

					</div>

					<div className={styles.searchBox}>

						<input
							type="text"
							placeholder="Search"
							value={search}
							onChange={(e) =>
								setSearch(e.target.value)
							}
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

					<div className={`dataTable ${styles.tableWrapper}`}>

						<table className={styles.table}>

							<thead>

								<tr>

									<th>

										Category

									</th>

									<th className={styles.actionCol}>

										Action

									</th>

								</tr>

							</thead>

							<tbody>

								{filteredData.map((item, index) => (

									<tr key={index}>

										<td>

											{item.land_Type}

										</td>

										<td className={styles.actionCol}>

											<button
												className={styles.editBtn}
												onClick={() =>
													handleEditClick(item)
												}
											>

												<FaEdit />

											</button>

											<button
												className={styles.deleteBtn}
												onClick={() =>
													handleDelete(item)
												}
											>

												<FaTrash />

											</button>

										</td>

									</tr>

								))}

								{filteredData.length === 0 && (

									<tr>

										<td
											colSpan="2"
											className="center-align"
										>

											No records found

										</td>

									</tr>

								)}

							</tbody>

						</table>

					</div>

					<div className={styles.footerText}>

						<span>

							Showing {filteredData.length} entries of {data.length} entries

						</span>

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
									? "Add Category"
									: "Update Category"}

							</h4>

							<span
								className={styles.close}
								onClick={() => {
									setShowModal(false);
									setValue("");
									setOldValue("");

									setErrors({
										category: ""
									});
								}}							>

								✕

							</span>

						</div>

						<div className={styles.modalBody}>

							<input
								type="text"
								placeholder="Category"
								value={value}
								onChange={(e) => {
									setValue(e.target.value);

									if (errors.category) {
										setErrors({
											category: ""
										});
									}
								}}
							/>

							{errors.category && (
								<span className={styles.errorText}>
									{errors.category}
								</span>
							)}

							<div className={styles.modalActions}>

								<button
									className="btn btn-primary"
									onClick={handleSave}
								>

									{mode === "add"
										? "ADD"
										: "UPDATE"}

								</button>

								<button
									className="btn btn-white"
									onClick={() => {
										setShowModal(false);
										setValue("");
										setOldValue("");

										setErrors({
											category: ""
										});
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