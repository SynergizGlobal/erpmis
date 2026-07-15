import React, { useEffect, useState } from "react";
import { FaEdit, FaTrash } from "react-icons/fa";
import { API_BASE_URL } from "../../../../../config.js";
import styles from './LACategory.module.css';

export default function LACategory() {
 const [data, setData] = useState([
    {
        id: 1,
        category_name: "Architectural"
    },
    {
        id: 2,
        category_name: "Bridge"
    },
    {
        id: 3,
        category_name: "ESP"
    },
    {
        id: 4,
        category_name: "GAD"
    }
]);
	const [search, setSearch] = useState("");

	const [showModal, setShowModal] = useState(false);
	const [mode, setMode] = useState("add");

	const [value, setValue] = useState("");
	const [oldValue, setOldValue] = useState("");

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
		item.category_name?.toLowerCase().includes(search.toLowerCase())
	);

  

	/* ================= ADD ================= */

	const handleAddClick = () => {

		setMode("add");
		setValue("");
		setOldValue("");
		setShowModal(true);

	};

	/* ================= EDIT ================= */

	const handleEditClick = item => {

		setMode("edit");
		setValue(item.category_name);
		setOldValue(item.category_name);
		setShowModal(true);

	};

	/* ================= SAVE ================= */

	const handleSave = async () => {

		if (!value.trim()) {

			alert("Category is required");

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
						category_name: value.trim()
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

		if (!window.confirm(`Delete "${item.category_name}" ?`))
			return;

		try {

			const res = await fetch(`${API_BASE_URL}/delete-category`, {

				method: "POST",

				headers: {
					"Content-Type": "application/json"
				},

				body: JSON.stringify({
					category_name: item.category_name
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

											{item.category_name}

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
								onClick={() => setShowModal(false)}
							>

								✕

							</span>

						</div>

						<div className={styles.modalBody}>

							<input
								type="text"
								placeholder="Category"
								value={value}
								onChange={(e) =>
									setValue(e.target.value)
								}
							/>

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
									onClick={() =>
										setShowModal(false)
									}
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