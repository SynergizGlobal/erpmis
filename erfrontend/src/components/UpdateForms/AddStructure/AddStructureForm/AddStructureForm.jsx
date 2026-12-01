import React, { useContext, useEffect, useState } from "react";
import { RefreshContext } from "../../../../context/RefreshContext";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import Select from "react-select";
import { useNavigate, useLocation } from "react-router-dom";
import api from "../../../../api/axiosInstance";
import styles from "./AddStructureForm.module.css";
import { API_BASE_URL } from "../../../../config";

export default function StructureForm() {
	const location = useLocation();
	const navigate = useNavigate();
	const { state } = useLocation();
	const structureData = state?.structureData || null;
	const isEdit = Boolean(structureData);
	const [allTypes, setAllTypes] = useState([]);
	const [expandedIndex, setExpandedIndex] = useState(null);

	const { refresh } = useContext(RefreshContext);

	const [projectOptions, setProjectOptions] = useState([]);
	
	const [isUploading,setIsUploading] = useState(false);


	const {
		control,
		handleSubmit,
		watch,
		setValue,
		register,
		formState: { errors }
	} = useForm({
		mode: "onChange",
		defaultValues: {
			project: "",
			structureTypes: [
				{
					type: "",
					rows: [
						{
							structure: "",
							structureName: "",
							structureDetails: "",
							fromChainage: "",
							toChainage: ""
						}
					]
				}
			]
		}
	});

	const { fields: typeFields, append: addType, remove: removeType } =
		useFieldArray({
			control,
			name: "structureTypes"
		});

	const selectedProject = watch("project");
	const projectId = selectedProject?.value || "";

	const [projectChainage, setProjectChainage] = useState({ from: 0, to: 999999 });

	useEffect(() => {
		if (!projectId) return;

		api.get(`${API_BASE_URL}/structures/project-chainage/${projectId}`)
			.then(res => {
				setProjectChainage({
					from: res.data.fromChainage,
					to: res.data.toChainage
				});
			})
			.catch(err => console.error("Project chainage fetch error", err));
	}, [projectId]);


	useEffect(() => {
		if (isEdit && structureData) {

			setValue("project", {
				value: structureData.projectId,
				label: `${structureData.projectId} - ${structureData.projectName}`,
			});

			setValue("structureTypes", structureData.structureTypes);
		}
	}, [isEdit, structureData, refresh, location]);

	useEffect(() => {
		if (state?.typeOptions) {
			setAllTypes(state.typeOptions);
		}
	}, [state, refresh, location]);

	useEffect(() => {
		api.get(`${API_BASE_URL}/structures/types`)
			.then(res => {
				const options = res.data.map(t => ({ label: t, value: t }));
				setAllTypes(options);
			})
			.catch(err => console.error("Error loading types:", err));
	}, [refresh, location]);


	useEffect(() => {
		api.get(`${API_BASE_URL}/projects/api/getProjects`)
			.then(res => {
				const options = res.data.map(p => ({
					value: p.project_id,
					label: `${p.project_id} - ${p.project_name}`
				}));
				setProjectOptions(options);
			})
			.catch(err => console.error("Project Load Error:", err));
	}, [refresh, location]);

	const onSubmit = async (data) => {
		try {
			setIsUploading(true);
			const payload = {
				project: data.project.value,
				structureTypes: data.structureTypes.map(t => ({
					type: t.type?.value || t.type,       // <-- FIX HERE
					rows: t.rows
				}))
			};

			for (const type of data.structureTypes) {
				for (const row of type.rows) {

					const f = Number(row.fromChainage);
					const t = Number(row.toChainage);

					// Validate From Chainage
					if (f < projectChainage.from) {
						alert(`From Chainage ${f} must be >= project minimum ${projectChainage.from}`);
						return;
					}

					// Validate To Chainage
					if (t > projectChainage.to) {
						alert(`To Chainage ${t} must be <= project maximum ${projectChainage.to}`);
						return;
					}
				}
			}

			await api.post(`${API_BASE_URL}/structures/saveOrUpdate`, payload);

			alert("Saved successfully!");
			navigate("/updateforms/Structure");

		} catch (err) {
			console.error("SAVE ERROR:", err);
			alert("Error saving structure");
		}
		finally{
			setIsUploading(false);
		}
	};


	return (
		<div className={`${styles.container} container-padding`}>
			<div className="card">
				<div className="formHeading">
					<h2 className="center-align ps-relative">
						{isEdit ? "Update Structure" : "Add Structure"}
					</h2>
				</div>

				<div className="innerPage">
					<form onSubmit={handleSubmit(onSubmit)}>

						{/* PROJECT */}
						<div className="form-row">
							<div className="form-field">
								<label>
									Project <span className="red">*</span>
								</label>

								<Controller
									name="project"
									control={control}
									rules={{ required: true }}
									render={({ field }) => (
										<Select
											{...field}
											placeholder="Select Project"
											options={projectOptions}
											isDisabled={isEdit}
										/>
									)}
								/>
							</div>
						</div>

						{/* SHOW STRUCTURE TYPES ONLY AFTER PROJECT SELECT */}
						{projectId && (
							<div className={styles.typeBox}>
								{typeFields.map((type, typeIndex) => (
									<div
										key={type.id}
										className={styles.typeRow}
										onClick={() => setExpandedIndex(typeIndex)}
										style={{ cursor: "pointer" }}
									>

										{/* STRUCTURE TYPE DROPDOWN */}
										<label>Structure Type :</label>
										{errors?.structureTypes?.[typeIndex]?.type && (
											<p className="red">
												{errors.structureTypes[typeIndex].type.message}
											</p>
										)}
										<div className="d-flex w-100 gap-20 align-center">

										{isEdit && type.type !== "" ? (
											<input
												type="text"
												value={
													typeof type.type === "object"
														? type.type.label
														: type.type || ""
												}
												readOnly
												onClick={() => setExpandedIndex(typeIndex)}
												className={`w-100 ${styles.readonlyInput}`}
												style={{
													background: "#f5f5f5",
													fontWeight: "600",
													cursor: "pointer"
												}}
											/>
										) : (
											<>
												<Controller
													name={`structureTypes.${typeIndex}.type`}
													control={control}
													rules={{ required: "Structure Type is required" }}
													render={({ field }) => (
														<Select
															options={allTypes}
															placeholder="Select Structure Type"
															value={
																allTypes.find(opt => opt.value === field.value) || null
															}
															onChange={(val) => {
																field.onChange(val?.value);
																setExpandedIndex(typeIndex);
															}}
															onBlur={field.onBlur}
														/>
													)}
												/>
											</>
										)}

											{/* DELETE STRUCTURE TYPE BUTTON */}
											<button
												type="button"
												className={styles.deleteBtn}
												onClick={async () => {
													if (isEdit) {
														const confirmDelete = window.confirm(
															`Delete entire Structure Type (${type.type})?`
														);

														if (!confirmDelete) return;

														await api.delete(`${API_BASE_URL}/structures/type`, {
															params: {
																projectId: structureData.projectId,
																type: type.type
															}
														});
													}

													removeType(typeIndex);
												}}
											>
												X
											</button>
										</div>

										{/* SHOW NESTED ROWS ONLY WHEN STRUCTURE TYPE SELECTED */}
										{expandedIndex === typeIndex && (
											<NestedRows
												control={control}
												typeIndex={typeIndex}
												projectChainage={projectChainage}
												register={register}
												watch={watch}
												errors={errors}
											/>)}
									</div>
								))}

								{/* ADD STRUCTURE TYPE */}
								<div className={styles.mainRowAddBtn}>
									<button
										type="button"
										className={styles.addTypeBtn}
										onClick={() => {
											addType({
												type: "",
												rows: [{ structure: "", structureName: "" }],
											});

											// ✅ auto expand newly added structure type
											setExpandedIndex(typeFields.length);
										}}
									>
										+
									</button>
								</div>
							</div>
						)}

						{/* FORM BUTTONS */}
						<div className="form-post-buttons">
							<button className="btn btn-primary" type="submit" disabled={isUploading}>
								{isUploading ? "Saving..": isEdit ? "UPDATE" : "ADD"}
							</button>
							<button className="btn btn-white" type="button"
								onClick={() => navigate("/updateforms/structure")}>
								CANCEL
							</button>
						</div>
					</form>
				</div>
			</div>
		</div>
	);
}


/* ----------------------------------
  NESTED ROWS COMPONENT (MUST BE OUTSIDE)
---------------------------------- */
function NestedRows({ control, typeIndex, projectChainage, register, watch, errors }) {
	const { fields, append, remove } = useFieldArray({
		control,
		name: `structureTypes.${typeIndex}.rows`,
	});

	return (
		<div className={styles.rowBox}>
			<table className={styles.table}>
				<thead>
					<tr>
						<th>Structure </th>
						<th>Structure Name</th>
						<th>Structure Details</th>
						<th>From Chainage</th>
						<th>To Chainage</th>
						<th>Action</th>
					</tr>
				</thead>

				<tbody>
					{fields.map((row, rowIndex) => (
						<tr key={row.id}>

							<td>
								<input
									defaultValue={row.structure}
									{...register(`structureTypes.${typeIndex}.rows.${rowIndex}.structure`, {
										required: "Structure is required"
									})}
								/>
								{errors?.structureTypes?.[typeIndex]?.rows?.[rowIndex]?.structure && (
									<p className="red">
										{errors.structureTypes[typeIndex].rows[rowIndex].structure.message}
									</p>
								)}
							</td>

							<td>
								<input
									defaultValue={row.structureName}
									{...register(`structureTypes.${typeIndex}.rows.${rowIndex}.structureName`, {
										required: "Structure Name is required"
									})}
								/>
								{errors?.structureTypes?.[typeIndex]?.rows?.[rowIndex]?.structureName && (
									<p className="red">
										{errors.structureTypes[typeIndex].rows[rowIndex].structureName.message}
									</p>
								)}
							</td>

							<td>
								<input
									defaultValue={row.structureDetails}
									{...register(`structureTypes.${typeIndex}.rows.${rowIndex}.structureDetails`, {
										required: "Structure Details is required"
									})}
								/>
								{errors?.structureTypes?.[typeIndex]?.rows?.[rowIndex]?.structureDetails && (
									<p className="red">
										{errors.structureTypes[typeIndex].rows[rowIndex].structureDetails.message}
									</p>
								)}
							</td>

							<td>
								<input
									type="number"
									step="0.01"
									min={projectChainage.from}
									max={projectChainage.to}
									{...register(`structureTypes.${typeIndex}.rows.${rowIndex}.fromChainage`, {
										required: "From Chainage is required",
									})}
								/>

								{errors?.structureTypes?.[typeIndex]?.rows?.[rowIndex]?.fromChainage && (
									<p className="red">
										{errors.structureTypes[typeIndex].rows[rowIndex].fromChainage.message}
									</p>
								)}
							</td>

							<td>
								<input
									type="number"
									step="0.01"
									min={projectChainage.from}
									max={projectChainage.to}
									{...register(`structureTypes.${typeIndex}.rows.${rowIndex}.toChainage`, {
										required: "To Chainage is required",
										validate: (value) => {
											const fromValue = watch(
												`structureTypes.${typeIndex}.rows.${rowIndex}.fromChainage`
											);

											if (!fromValue || !value) return true;

											return parseFloat(value) > parseFloat(fromValue)
												|| "To Chainage must be greater than From Chainage";
										}
									})}
								/>

								{errors?.structureTypes?.[typeIndex]?.rows?.[rowIndex]?.toChainage && (
									<p className="red">
										{errors.structureTypes[typeIndex].rows[rowIndex].toChainage.message}
									</p>
								)}
							</td>

							<td>
								<button
									type="button"
									className={styles.deleteBtn}
									onClick={async () => {
										const rowData = fields[rowIndex];
										if (rowData.structureId) {
											await api.delete(`${API_BASE_URL}/structures/${rowData.structureId}`);
										}
										remove(rowIndex);
									}}
								>
									X
								</button>
							</td>

						</tr>
					))}
				</tbody>
			</table>
			<br />
			<div className={styles.mainRowAddBtn}>
				<button
					type="button"
					className={styles.addBtn}
					onClick={() =>
						append({
							structureId: "",
							structureName: "",
							structureDetails: "",
							fromChainage: "",
							toChainage: ""
						})
					}
				>
					+
				</button>
			</div>
		</div>
	);
}