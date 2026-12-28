import React, { useEffect, useState, useRef } from "react";
import Select from "react-select";
import { useForm, Controller, useFieldArray } from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";
import api from "../../../../api/axiosInstance";
import { API_BASE_URL } from "../../../../config";
import { BiListPlus } from 'react-icons/bi';
import { MdOutlineDeleteSweep } from 'react-icons/md';
import { RiAttachment2 } from 'react-icons/ri';
import styles from "./LandAcquisitionProcessForm.module.css";

const docBtnStyle = {
	display: "inline-flex", alignItems: "center", gap: "6px", cursor: "pointer",
	background: "var(--primary-color, #1a3c6e)", color: "#fff", padding: "6px 14px",
	borderRadius: "4px", fontSize: "12px", whiteSpace: "nowrap", margin: 0,
};

function LandPdfUpload({ label, inputId, file, savedName, onPick, onClear }) {
	const inputRef = useRef(null);
	const handleChange = (e) => {
		const f = e.target.files?.[0];
		e.target.value = "";
		if (!f) return;
		const isPdf = f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf");
		if (!isPdf) { alert("Only PDF files are allowed."); return; }
		onPick(f);
	};
	const downloadUrl = savedName
		? `${API_BASE_URL}/land-acquisition/download-la-process-file?filename=${encodeURIComponent(savedName)}`
		: null;

	return (
		<div>
			<div style={{ fontSize: "13px", color: "#000", fontWeight: 600, marginBottom: "6px" }}>{label}</div>
			<div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
			<button
				type="button"
				className="btn btn-primary"
				style={{ display: "inline-flex", alignItems: "center", gap: "6px", padding: "6px 14px", fontSize: "12px", width: "auto" }}
				onClick={() => inputRef.current?.click()}
			>
			<RiAttachment2 size={16} />
			{file || savedName ? "Replace File" : "Upload File"}
			</button>
			<input ref={inputRef} id={inputId} type="file" accept=".pdf,application/pdf"
				onChange={handleChange} style={{ display: "none" }} />
				{file ? (
					<span style={{ fontSize: "12px", color: "#475569", wordBreak: "break-all" }}>{file.name}</span>
				) : savedName ? (
					<a href={downloadUrl} target="_blank" rel="noopener noreferrer" title="Click to download"
						style={{ fontSize: "12px", color: "#2563eb", textDecoration: "underline", wordBreak: "break-all" }}>
						{savedName}
					</a>
				) : (
					<span style={{ fontSize: "12px", color: "#999" }}>No file chosen</span>
				)}
				{(file || savedName) && (
					<button type="button" title="Remove" onClick={onClear}
						style={{ border: "none", background: "#e53935", color: "#fff", borderRadius: "4px",
							width: "22px", height: "22px", lineHeight: "20px", cursor: "pointer", padding: 0 }}>
						×
					</button>
				)}
			</div>
		</div>
	);
}

function LandDocumentsBlock({ type, sectionIndex, ri, row, patchLandRow }) {
	const idBase = `${type}-${sectionIndex}-${ri}`;
	return (
		<div className={styles.detailsBlock}>
			<div className={styles.detailsBlockTitle}>Documents</div>
			<div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "15px", padding: "12px" }}>
				<LandPdfUpload
					label="Land Plan"
					inputId={`${idBase}-landplan`}
					file={row.landPlanFile}
					savedName={row.landPlanFileName}
					onPick={(f) => patchLandRow(sectionIndex, type, ri, { landPlanFile: f })}
					onClear={() => row.landPlanFile
						? patchLandRow(sectionIndex, type, ri, { landPlanFile: null })
						: patchLandRow(sectionIndex, type, ri, { landPlanFileName: "" })}
				/>
				<LandPdfUpload
					label="JM Sheet"
					inputId={`${idBase}-jmsheet`}
					file={row.jmSheetFile}
					savedName={row.jmSheetFileName}
					onPick={(f) => patchLandRow(sectionIndex, type, ri, { jmSheetFile: f })}
					onClear={() => row.jmSheetFile
						? patchLandRow(sectionIndex, type, ri, { jmSheetFile: null })
						: patchLandRow(sectionIndex, type, ri, { jmSheetFileName: "" })}
				/>
			</div>
		</div>
	);
}

export default function LandAcquisitionProcessForm() {
	const { id } = useParams();
	const isEditMode = !!id;
	const navigate = useNavigate();

	// popup state
	const [activeLandPopup, setActiveLandPopup] = useState(null);
	// { sectionIndex: 0, type: "PRIVATE" | "GOVT" | "FOREST" }

	// per-section land data stored as arrays of objects
	const [sectionLandData, setSectionLandData] = useState({});
	// key: `${sectionIndex}_${type}`, value: array of row objects

	const [projects, setProjects] = useState([]);
	const [laId, setLaId] = useState("");
	const [deletedSections, setDeletedSections] = useState([]);

	const {
		register,
		handleSubmit,
		control,
		setValue,
		reset,
		watch,
		formState: { errors, isSubmitting }
	} = useForm({
		defaultValues: {
			sections: [{ section: "", tdc: "", length: "", stationStart: "", stationEnd: "" }],
		},
	});

	const sectionArr = useFieldArray({ control, name: "sections" });

	useEffect(() => { loadProjects(); }, []);

	const loadProjects = async () => {
		const res = await api.get(`${API_BASE_URL}/land-acquisition/land-acquisition-process`);
		setProjects(
			res.data.projectsList.map((p) => ({
				value: p.project_id,
				label: `${p.project_id} - ${p.project_name}`,
			}))
		);
	};

	// Indian Railway Act stages
	const IRA_STAGES = [
		{ stage: "20A", df: "issuance20a", sf: "status20a", rf: "remarks20a" },
		{ stage: "20B", df: "issuance20b", sf: "status20b", rf: "remarks20b" },
		{ stage: "20C", df: "issuance20c", sf: "status20c", rf: "remarks20c" },
		{ stage: "20D", df: "issuance20d", sf: "status20d", rf: "remarks20d" },
		{ stage: "20E", df: "issuance20e", sf: "status20e", rf: "remarks20e" },
		{ stage: "20F", df: "issuance20f", sf: "status20f", rf: "remarks20f" },
		{ stage: "20H", df: "issuance20h", sf: "status20h", rf: "remarks20h" },
	];

	// RFCTLARR Act, 2013 stages
	const RFCTLARR_STAGES = [
		{ stage: "11", df: "stage11Date", sf: "stage11Status", rf: "stage11Remarks" },
		{ stage: "15", df: "stage15Date", sf: "stage15Status", rf: "stage15Remarks" },
		{ stage: "19", df: "stage19Date", sf: "stage19Status", rf: "stage19Remarks" },
		{ stage: "21", df: "stage21Date", sf: "stage21Status", rf: "stage21Remarks" },
		{ stage: "23", df: "stage23Date", sf: "stage23Status", rf: "stage23Remarks" },
		{ stage: "25", df: "stage25Date", sf: "stage25Status", rf: "stage25Remarks" },
	];

	const [stageStatusOptions, setStageStatusOptions] = useState([]);

	useEffect(() => {
		const fetchStageStatusList = async () => {
			try {
				const res = await api.get(
					`${API_BASE_URL}/land-acquisition/form/ajax/getStatusList`,
					{ withCredentials: true }
				);
				const options = (res.data || [])
					.filter(s => s.status)
					.map(s => ({ value: s.status, label: s.status }));
				setStageStatusOptions(options);
			} catch (err) {
				console.error("Stage status list error:", err);
			}
		};
		fetchStageStatusList();
	}, []);

	const loadedIdRef = useRef(null);

	useEffect(() => {
		if (projects.length && id && loadedIdRef.current !== id) {
			loadedIdRef.current = id;
			loadEdit();
		}
	}, [projects, id]);

	const loadEdit = async () => {
		if (!id) return;
		try {
			const res = await api.get(
				`${API_BASE_URL}/land-acquisition/get-land-acquisition-process/${id}`
			);
			const data = res.data.LADetails;
			setLaId(data?.lapId || "");

			const privateLands = data.privateLands || [];
			const governmentLands = data.governmentLands || [];
			const forestLands = data.forestLands || [];

			// Saved section info (TDC/length) lives only on the land rows
			const savedMap = {};
			[...privateLands, ...governmentLands, ...forestLands].forEach(l => {
				const key = (l.section || "").trim();
				if (!savedMap[key]) {
					savedMap[key] = {
						section: l.section || "",
						tdc: l.sectionTdc || "",
						length: l.sectionLengthKm || "",
						stationStart: l.stationStart || "",
						stationEnd: l.stationEnd || "",
					};
				}
			});

			// All block sections of the project (includes sections with no land rows)
			let blockSections = [];
			try {
				const bsRes = await api.get(
					`${API_BASE_URL}/land-acquisition/get-block-sections/${data.projectId}`
				);
				blockSections = bsRes.data?.blockSections || [];
			} catch (e) {
				console.error("Error loading block sections:", e);
			}

			const builtSections = [];
			const usedKeys = new Set();
			
			const deletedSet = new Set((data.deletedSections || []).map(s => (s || "").trim()));
			setDeletedSections([...deletedSet]);
			blockSections = blockSections.filter(bs => !deletedSet.has((bs.section || "").trim()));

			// 1) every block section, overlaid with saved TDC/length if present
			blockSections.forEach(bs => {
				const key = (bs.section || "").trim();
				const saved = savedMap[key] || {};
				usedKeys.add(key);
				builtSections.push({
					section: bs.section || "",
					tdc: saved.tdc || "",
					length: saved.length || "",
					stationStart: bs.from_chainage ?? saved.stationStart ?? "",
					stationEnd: bs.to_chainage ?? saved.stationEnd ?? "",
					fromProject: true,
				});
			});

			// 2) manually added sections that are saved but not in block sections
			Object.entries(savedMap).forEach(([key, s]) => {
				if (!usedKeys.has(key)) {
					builtSections.push({ ...s, fromProject: false });
				}
			});

			// Rebuild sectionLandData keyed by section index + type
			const sameSection = (l, sec) =>
				(l.section || "").trim() === (sec.section || "").trim();

			const landMap = {};
			builtSections.forEach((sec, i) => {
				landMap[`${i}_PRIVATE`] = privateLands.filter(l => sameSection(l, sec));
				landMap[`${i}_GOVT`] = governmentLands.filter(l => sameSection(l, sec));
				landMap[`${i}_FOREST`] = forestLands.filter(l => sameSection(l, sec));
			});
			setSectionLandData(landMap);

			reset({
				...data,
				project: projects.find(p => p.value === data.projectId),
				sections: builtSections.length > 0
					? builtSections
					: [{ section: "", tdc: "", length: "", stationStart: "", stationEnd: "", fromProject: false }],
			});
		} catch (err) {
			console.error("API Error:", err);
		}
	};

	const handleProjectChange = async (selected) => {
		if (!selected?.value) return;
		try {
			const res = await api.get(
				`${API_BASE_URL}/land-acquisition/ajax/check-project-exists`,
				{ params: { projectId: selected.value } }
			);
			if (res.data === true || res.data === "true") {
				alert("Record already exists for this project");
				setValue("project", null);
				return;
			}

			if (!isEditMode) {
				setSectionLandData({});
				await loadBlockSections(selected.value);
			}
		} catch (err) {
			console.error(err);
		}
	};

	// returns true if sections table is still at its untouched default state
	const isSectionsDefault = () => {
		const current = watch("sections") || [];
		if (current.length !== 1) return false;
		const row = current[0];
		return (
			!row.section && !row.tdc && !row.length &&
			!row.stationStart && !row.stationEnd
		);
	};


	const loadBlockSections = async (projectId) => {
		try {
			const res = await api.get(
				`${API_BASE_URL}/land-acquisition/get-block-sections/${projectId}`
			);
			const blockSections = res.data?.blockSections || [];

			if (blockSections.length > 0) {
				const mapped = blockSections.map((bs) => ({
					section: bs.section || "",
					tdc: bs.tdc || "",
					length: "",
					stationStart: bs.from_chainage ?? "",
					stationEnd: bs.to_chainage ?? "",
					fromProject: true,   // ← new flag, needed for issue 2 below
				}));
				sectionArr.replace(mapped);
			} else {
				sectionArr.replace([
					{ section: "", tdc: "", length: "", stationStart: "", stationEnd: "", fromProject: false }
				]);
			}
		} catch (err) {
			console.error("Error loading block sections:", err);
		}
	};

	// get land rows for a section+type
	const getLandRows = (sectionIndex, type) => {
		const key = `${sectionIndex}_${type}`;
		return sectionLandData[key] || [];
	};

	// update land rows for a section+type
	const setLandRows = (sectionIndex, type, rows) => {
		const key = `${sectionIndex}_${type}`;
		setSectionLandData(prev => ({ ...prev, [key]: rows }));
	};

	const addLandRow = (sectionIndex, type) => {
		const rows = getLandRows(sectionIndex, type);
		setLandRows(sectionIndex, type, [...rows, {}]);
	};

	const removeLandRow = (sectionIndex, type, rowIndex) => {
		const rows = getLandRows(sectionIndex, type);
		setLandRows(sectionIndex, type, rows.filter((_, i) => i !== rowIndex));
	};

	const updateLandRow = (sectionIndex, type, rowIndex, field, value) => {
		const rows = getLandRows(sectionIndex, type);
		const updated = rows.map((r, i) => i === rowIndex ? { ...r, [field]: value } : r);
		setLandRows(sectionIndex, type, updated);
	};
	
	const patchLandRow = (sectionIndex, type, rowIndex, patch) => {
		const key = `${sectionIndex}_${type}`;
		setSectionLandData(prev => ({
			...prev,
			[key]: (prev[key] || []).map((r, i) => i === rowIndex ? { ...r, ...patch } : r),
		}));
	};
	
	const handleRemoveSection = (i) => {
		const name = ((watch("sections") || [])[i]?.section || "").trim();
		if (!window.confirm(`Delete ${name || "this section"} and all its Private / Government / Forest land records?`)) return;

		if (name) setDeletedSections(prev => (prev.includes(name) ? prev : [...prev, name]));

		// re-key land data so later sections keep their own rows
		setSectionLandData(prev => {
			const next = {};
			Object.entries(prev).forEach(([k, rows]) => {
				const [idx, type] = k.split("_");
				const n = Number(idx);
				if (n === i) return;                       // drop the deleted section's rows
				next[`${n > i ? n - 1 : n}_${type}`] = rows;
			});
			return next;
		});

		setActiveLandPopup(null);
		sectionArr.remove(i);
	};

	const onSubmit = async (data) => {
		const allPrivate = [], allGovt = [], allForest = [];
		const fileParts = [];   // [key, File]
		let rowCounter = 0;

		const collectRows = (sectionIndex, type, target, sectionInfo) => {
			getLandRows(sectionIndex, type).forEach(r => {
				const { _showDetails, landPlanFile, jmSheetFile, ...cleanRow } = r;
				const hasData =
					Object.values(cleanRow).some(v => v !== null && v !== "" && v !== undefined) ||
					!!landPlanFile || !!jmSheetFile;
				if (!hasData) return;

				rowCounter += 1;
				const rowId = `${type}_${rowCounter}`;
				const out = { ...cleanRow, ...sectionInfo };
				if (landPlanFile) {
					out.landPlanFileKey = `landPlan_${rowId}`;
					fileParts.push([out.landPlanFileKey, landPlanFile]);
				}
				if (jmSheetFile) {
					out.jmSheetFileKey = `jmSheet_${rowId}`;
					fileParts.push([out.jmSheetFileKey, jmSheetFile]);
				}
				target.push(out);
			});
		};

		(data.sections || []).forEach((sec, i) => {
			const sectionInfo = {
				section: sec.section,
				sectionTdc: sec.tdc,
				sectionLengthKm: sec.length,
				stationStart: sec.stationStart,
				stationEnd: sec.stationEnd,
			};
			collectRows(i, "PRIVATE", allPrivate, sectionInfo);
			collectRows(i, "GOVT", allGovt, sectionInfo);
			collectRows(i, "FOREST", allForest, sectionInfo);
		});

		const formData = new FormData();
		formData.append("projectId", data.project?.value);
		formData.append("submissionOfProposalToGM", data.submissionOfProposalToGM || "");
		formData.append("approvalOfGM", data.approvalOfGM || "");
		formData.append("draftLetterToConForApprovalRP", data.draftLetterToConForApprovalRP || "");
		formData.append("dateOfApprovalOfConstructionRP", data.dateOfApprovalOfConstructionRP || "");
		formData.append("dateOfUploadingOfGazetteNotificationRP", data.dateOfUploadingOfGazetteNotificationRP || "");
		formData.append("publicationInGazetteRP", data.publicationInGazetteRP || "");
		formData.append("privateLandsJson", JSON.stringify(allPrivate));
		formData.append("governmentLandsJson", JSON.stringify(allGovt));
		formData.append("forestLandsJson", JSON.stringify(allForest));
		fileParts.forEach(([key, file]) => formData.append(key, file));
		
		const stillPresent = new Set((data.sections || []).map(s => (s.section || "").trim()));
		formData.append(
			"deletedSectionsJson",
			JSON.stringify(deletedSections.filter(n => !stillPresent.has(n)))
		);

		try {
			if (id) {
				formData.append("id", id);
				formData.append("laId", laId);
			}
			const res = await api.post(
				`${API_BASE_URL}/land-acquisition/save-laProcess-details`,
				formData
			);
			if (res.status === 200) {
				alert(id ? "Updated Successfully" : "Saved Successfully");
				navigate("/updateforms/landacquisitionprocess");
			}
		} catch (e) {
			console.error(e);
			alert("Error saving data");
		}
	};

	// current popup land rows (for rendering inside modal)
	const popupRows = activeLandPopup
		? getLandRows(activeLandPopup.sectionIndex, activeLandPopup.type)
		: [];

	const currentSections = watch("sections") || [];


	return (
		<div className={`${styles.container} container-padding`}>
			<div className="card">
				<div className="formHeading">
					<h2 className="center-align ps-relative">
						{id ? "Update" : "Add"} Land Acquisition Process
					</h2>
				</div>

				<div className="innerPage">
					<form onSubmit={handleSubmit(onSubmit)}>

						{/* PROJECT */}
						<div style={{ width: "600px" }}>
							<label>Project Name <span className="red">*</span></label>
							<Controller
								name="project"
								control={control}
								rules={{ required: "Project is required" }}
								render={({ field }) => (
									<Select
										{...field}
										options={projects}
										placeholder="Select Project"
										isDisabled={isEditMode}
										isClearable
										onChange={(selected) => {
											field.onChange(selected);
											handleProjectChange(selected);
										}}
									/>
								)}
							/>
							{errors.project && <span className="red">{errors.project.message}</span>}
						</div>

						{/* DECLARATION */}
						<h6 className="d-flex justify-content-center mt-1 mb-2">
							Declaration of Special Railway Project
						</h6>
						<div className="form-row">
							<div className="form-field"><label>Submission of Proposal to GM</label><input type="date" {...register("submissionOfProposalToGM")} /></div>
							<div className="form-field"><label>Approval of GM</label><input type="date" {...register("approvalOfGM")} /></div>
							<div className="form-field"><label>Draft Letter to CE/Con</label><input type="date" {...register("draftLetterToConForApprovalRP")} /></div>
							<div className="form-field"><label>Date of Approval of Construction</label><input type="date" {...register("dateOfApprovalOfConstructionRP")} /></div>
							<div className="form-field"><label>Uploading of Gazette Notification</label><input type="date" {...register("dateOfUploadingOfGazetteNotificationRP")} /></div>
							<div className="form-field"><label>Publication in Gazette</label><input type="date" {...register("publicationInGazetteRP")} /></div>
						</div>

						{/* LAND DETAILS TABLE */}
						<h6 className="d-flex justify-content-center mt-2 mb-1">Land Details</h6>
						<div className="row mt-1 mb-2">
							<div className="table-responsive dataTable">
								<table className="table table-bordered align-middle">
									<thead className="table-light">
										<tr>
											<th>Section</th>
											<th>Section TDC</th>
											<th>Section Length (Km)</th>
											<th>Section Start</th>
											<th>Section End</th>
											<th>Types of Land</th>
											<th>Action</th>
										</tr>
									</thead>
									<tbody>
										{sectionArr.fields.map((f, i) => (
											<tr key={f.id}>
												<td>
													<input
														className="form-control"
														{...register(`sections.${i}.section`)}
														placeholder="Section"
														readOnly={f.fromProject}
														title={f.fromProject ? "Auto-filled from project. Edit in the Project form to change." : ""}
														style={f.fromProject ? { backgroundColor: "#f0f0f0", cursor: "not-allowed" } : undefined}
													/>
												</td>
												<td><input type="date" className="form-control" {...register(`sections.${i}.tdc`)} /></td>
												<td><input className="form-control" {...register(`sections.${i}.length`)} placeholder="Enter Length" onKeyDown={(e) => {
													if (e.key === '-') e.preventDefault();
												}} /></td>
												<td>
													<input
														className="form-control"
														{...register(`sections.${i}.stationStart`)}
														placeholder="Start"
														readOnly={f.fromProject}
														title={f.fromProject ? "Auto-filled from project. Edit in the Project form to change." : ""}
														style={f.fromProject ? { backgroundColor: "#f0f0f0", cursor: "not-allowed" } : undefined}
													/>
												</td>
												<td>
													<input
														className="form-control"
														{...register(`sections.${i}.stationEnd`)}
														placeholder="End"
														readOnly={f.fromProject}
														title={f.fromProject ? "Auto-filled from project. Edit in the Project form to change." : ""}
														style={f.fromProject ? { backgroundColor: "#f0f0f0", cursor: "not-allowed" } : undefined}
													/>
												</td>
												<td>
													{(() => {
														const hasAnyLandData =
															getLandRows(i, "PRIVATE").length > 0 ||
															getLandRows(i, "GOVT").length > 0 ||
															getLandRows(i, "FOREST").length > 0;
														return (
															<div className={styles.landTypeBtns} style={{ alignItems: "center" }}>
																<button
																	type="button"
																	className="btn btn-primary"
																	style={{
																		width: "100px",
																		opacity: hasAnyLandData && getLandRows(i, "PRIVATE").length === 0 ? 0.4 : 1,
																	}}
																	onClick={() => {
																		if (getLandRows(i, "PRIVATE").length === 0) addLandRow(i, "PRIVATE");
																		setActiveLandPopup({ sectionIndex: i, type: "PRIVATE" });
																	}}
																>
																	Private
																</button>
																<button
																	type="button"
																	className="btn btn-primary"
																	style={{
																		width: "100px",
																		opacity: hasAnyLandData && getLandRows(i, "GOVT").length === 0 ? 0.4 : 1,
																	}}
																	onClick={() => {
																		if (getLandRows(i, "GOVT").length === 0) addLandRow(i, "GOVT");
																		setActiveLandPopup({ sectionIndex: i, type: "GOVT" });
																	}}
																>
																	Government
																</button>
																<button
																	type="button"
																	className="btn btn-primary"
																	style={{
																		width: "100px",
																		opacity: hasAnyLandData && getLandRows(i, "FOREST").length === 0 ? 0.4 : 1,
																	}}
																	onClick={() => {
																		if (getLandRows(i, "FOREST").length === 0) addLandRow(i, "FOREST");
																		setActiveLandPopup({ sectionIndex: i, type: "FOREST" });
																	}}
																>
																	Forest
																</button>
															</div>
														);
													})()}
												</td>
												<td className="text-center">
													<button
														type="button"
														className="btn btn-outline-danger"
														onClick={() => handleRemoveSection(i)}
													>
														<MdOutlineDeleteSweep size="22" />
													</button>
												</td>
											</tr>
										))}
									</tbody>
								</table>
							</div>

							<div className="d-flex align-center justify-content-center mt-1">
								<button
									type="button"
									className="btn-2 btn-green"
									onClick={() => sectionArr.append({ section: "", tdc: "", length: "", stationStart: "", stationEnd: "", fromProject: false })}
								>
									<BiListPlus size={24} />
								</button>
							</div>
						</div>

						{/* FORM BUTTONS */}
						<div className="form-post-buttons">
							<button className="btn btn-primary" type="submit" disabled={isSubmitting}>
								{isSubmitting ? (id ? "Updating..." : "Submitting...") : (id ? "Update" : "Submit")}
							</button>
							<button className="btn btn-white" type="button" onClick={() => navigate(-1)}>
								Cancel
							</button>
						</div>

					</form>
				</div>
			</div>

			{activeLandPopup && (
				<div className={styles.popupOverlay}>
					<div className={styles.popupBox}>

						<div className={styles.popupHeader}>
							<span>{activeLandPopup.type === "PRIVATE" ? "PRIVATE" :
								activeLandPopup.type === "GOVT" ? "GOVERNMENT" : "FOREST"} LAND</span>
							<button className={styles.popupCloseBtn} onClick={() => setActiveLandPopup(null)}>×</button>
						</div>

						<div className={styles.popupSectionBar}>
							<span>Section: <b>{currentSections[activeLandPopup.sectionIndex]?.section}</b></span>
							<span>TDC: <b>{currentSections[activeLandPopup.sectionIndex]?.tdc}</b></span>
							<span>Section Length(Km): <b>{currentSections[activeLandPopup.sectionIndex]?.length}</b></span>
							<span>Section Start: <b>{currentSections[activeLandPopup.sectionIndex]?.stationStart}</b></span>
							<span>Section End: <b>{currentSections[activeLandPopup.sectionIndex]?.stationEnd}</b></span>
						</div>

						<div className={styles.popupBody}>
							<div className={styles.tableScrollWrapper}>

								{/* PRIVATE */}
								{activeLandPopup.type === "PRIVATE" && (
									<table className={styles.popupTable}>
										<thead>
											<tr>
												<th>State</th><th>Sub-Division</th><th>District</th>
												<th>Taluka</th><th>Village</th><th>Collector</th>
												<th>Area Required (ha)</th><th>Area Acquired (ha)</th>
												<th>Length Required (km)</th><th>Length Acquired (km)</th>
												<th>Details</th>
											</tr>
										</thead>
										<tbody>
											{popupRows.map((row, ri) => (
												<>
													<tr key={`main-${ri}`}>
														{["state", "subDivision", "district", "taluka", "village", "collector"].map(f => (
															<td key={f}>
																<input value={row[f] || ""}
																	onChange={e => updateLandRow(activeLandPopup.sectionIndex, "PRIVATE", ri, f, e.target.value)} />
															</td>
														))}
														{["areaRequired", "areaAcquired", "lengthRequiredKm", "lengthAcquired"].map(f => (
															<td key={f}>
																<input type="number" step="0.01" value={row[f] || ""}
																	onChange={e => updateLandRow(activeLandPopup.sectionIndex, "PRIVATE", ri, f, e.target.value)} />
															</td>
														))}
														<td>
															<button
																type="button"
																className={`${styles.showDetailsBtn} ${row._showDetails ? styles.active : ""}`}
																onClick={() => updateLandRow(activeLandPopup.sectionIndex, "PRIVATE", ri, "_showDetails", !row._showDetails)}
															>
																{row._showDetails ? "Hide Details" : "Show Details"}
															</button>
														</td>
													</tr>

													{row._showDetails && (
														<tr key={`detail-${ri}`} className={styles.detailsRow}>
															<td colSpan={11}>

																{/* BASIC DETAILS */}
																<div className={styles.detailsBlock}>
																	<div className={styles.detailsBlockTitle}>Basic Details</div>
																	<div className={styles.detailsGrid5}>
																		{[
																			{ label: "Chainage From", field: "chainageFrom" },
																			{ label: "Chainage To", field: "chainageTo" },
																			{ label: "Proposal Sub Length", field: "proposalSubmissionLength" },
																			{ label: "Proposal Sub Area", field: "proposalSubmissionArea" },
																			{ label: "Survey Numbers", field: "surveyNumbers" },
																		].map(({ label, field }) => (
																			<div key={field} className={styles.detailsField}>
																				<label>{label}</label>
																				<input value={row[field] || ""}
																					onChange={e => updateLandRow(activeLandPopup.sectionIndex, "PRIVATE", ri, field, e.target.value)} />
																			</div>
																		))}
																	</div>
																</div>

																{/* CALA DETAILS */}
																<div className={styles.detailsBlock}>
																	<div className={styles.detailsBlockTitle}>CALA Details</div>
																	<div className={styles.detailsGrid3}>
																		{[
																			{ label: "Name", field: "calaName" },
																			{ label: "Designation", field: "calaDesignation" },
																			{ label: "Appointment Date", field: "calaAppointmentDate", type: "date" },
																		].map(({ label, field, type }) => (
																			<div key={field} className={styles.detailsField}>
																				<label>{label}</label>
																				<input type={type || "text"} value={row[field] || ""}
																					onChange={e => updateLandRow(activeLandPopup.sectionIndex, "PRIVATE", ri, field, e.target.value)} />
																			</div>
																		))}
																	</div>
																</div>

																{/* STAGES DETAILS — heading, then act radios, then table */}
																<div className={styles.detailsBlock}>
																	<div className={styles.detailsBlockTitle}>Stages Details</div>

																	{/* Act radio buttons — directly under the heading */}
																	<div
																		className="d-flex justify-content-center align-items-center"
																		style={{ gap: "40px", padding: "6px 0" }}
																	>
																		<label
																			style={{
																				cursor: "pointer",
																				display: "inline-flex",
																				alignItems: "center",
																				gap: "6px",
																				whiteSpace: "nowrap",
																			}}
																		>
																			<input
																				type="radio"
																				name={`act-type-${ri}`}
																				checked={(row.privateActType || "IRA") === "IRA"}
																				onChange={() => updateLandRow(activeLandPopup.sectionIndex, "PRIVATE", ri, "privateActType", "IRA")}
																			/>
																			Indian Railway Act
																		</label>
																		<label
																			style={{
																				cursor: "pointer",
																				display: "inline-flex",
																				alignItems: "center",
																				gap: "6px",
																				whiteSpace: "nowrap",
																			}}
																		>
																			<input
																				type="radio"
																				name={`act-type-${ri}`}
																				checked={row.privateActType === "RFCTLARR"}
																				onChange={() => updateLandRow(activeLandPopup.sectionIndex, "PRIVATE", ri, "privateActType", "RFCTLARR")}
																			/>
																			RFCTLARR Act, 2013
																		</label>
																	</div>

																	{/* Stages table — switches based on selected act */}
																	<table className={styles.stagesTable}>
																		<thead>
																			<tr>
																				<th>Stage</th>
																				<th>Date</th>
																				<th>Status</th>
																				<th>Remarks</th>
																			</tr>
																		</thead>
																		<tbody>
																			{(row.privateActType === "RFCTLARR" ? RFCTLARR_STAGES : IRA_STAGES).map(({ stage, df, sf, rf }) => (
																				<tr key={stage}>
																					<td>{stage}</td>
																					<td>
																						<input
																							type="date"
																							value={row[df] || ""}
																							onChange={e => updateLandRow(activeLandPopup.sectionIndex, "PRIVATE", ri, df, e.target.value)}
																						/>
																					</td>
																					<td>
																						<select
																							value={row[sf] || ""}
																							onChange={e => updateLandRow(activeLandPopup.sectionIndex, "PRIVATE", ri, sf, e.target.value)}
																						>
																							<option value="">Select</option>
																							{stageStatusOptions.map(o => (
																								<option key={o.value} value={o.value}>{o.label}</option>
																							))}
																						</select>
																					</td>
																					<td>
																						<input
																							value={row[rf] || ""}
																							placeholder="Remarks"
																							onChange={e => updateLandRow(activeLandPopup.sectionIndex, "PRIVATE", ri, rf, e.target.value)}
																						/>
																					</td>
																				</tr>
																			))}

																			{/* Final Handover — constant regardless of act */}
																			<tr key="finalHandover">
																				<td>Final Handover</td>
																				<td>
																					<input
																						type="date"
																						value={row.finalHandoverDate || ""}
																						onChange={e => updateLandRow(activeLandPopup.sectionIndex, "PRIVATE", ri, "finalHandoverDate", e.target.value)}
																					/>
																				</td>
																				<td>
																					<select
																						value={row.statusFinalHandover || ""}
																						onChange={e => updateLandRow(activeLandPopup.sectionIndex, "PRIVATE", ri, "statusFinalHandover", e.target.value)}
																					>
																						<option value="">Select</option>
																						{stageStatusOptions.map(o => (
																							<option key={o.value} value={o.value}>{o.label}</option>
																						))}
																					</select>
																				</td>
																				<td>
																					<input
																						value={row.remarksFinalHandover || ""}
																						placeholder="Remarks"
																						onChange={e => updateLandRow(activeLandPopup.sectionIndex, "PRIVATE", ri, "remarksFinalHandover", e.target.value)}
																					/>
																				</td>
																			</tr>
																		</tbody>
																	</table>
																</div>
																<LandDocumentsBlock
																	type="PRIVATE"
																	sectionIndex={activeLandPopup.sectionIndex}
																	ri={ri}
																	row={row}
																	patchLandRow={patchLandRow}
																/>

															</td>
														</tr>
													)}
												</>
											))}
										</tbody>
									</table>
								)}
								{/* ===== GOVT TABLE ===== */}
								{activeLandPopup.type === "GOVT" && (
									<table className={styles.popupTable}>
										<thead>
											<tr>
												<th>State</th>
												<th>Sub-Division</th>
												<th>District</th>
												<th>Taluka</th>
												<th>Village</th>
												<th>Collector</th>
												<th>Area Required (ha)</th>
												<th>Area Acquired (ha)</th>
												<th>Length Required (km)</th>
												<th>Length Acquired (km)</th>
												<th>Details</th>
											</tr>
										</thead>
										<tbody>
											{popupRows.map((row, ri) => (
												<>
													{/* MAIN ROW */}
													<tr key={`govt-main-${ri}`}>
														{["state", "subDivision", "district", "taluka", "village", "collector"].map(f => (
															<td key={f}>
																<input value={row[f] || ""}
																	onChange={e => updateLandRow(activeLandPopup.sectionIndex, "GOVT", ri, f, e.target.value)} />
															</td>
														))}
														{["areaRequired", "areaAcquired", "lengthRequiredKm", "lengthAcquired"].map(f => (
															<td key={f}>
																<input type="number" step="0.01" value={row[f] || ""}
																	onChange={e => updateLandRow(activeLandPopup.sectionIndex, "GOVT", ri, f, e.target.value)} />
															</td>
														))}
														<td>
															<button
																type="button"
																className={`${styles.showDetailsBtn} ${row._showDetails ? styles.active : ""}`}
																onClick={() => updateLandRow(activeLandPopup.sectionIndex, "GOVT", ri, "_showDetails", !row._showDetails)}
															>
																{row._showDetails ? "Hide Details" : "Show Details"}
															</button>
														</td>
													</tr>

													{/* DETAILS ROW */}
													{row._showDetails && (
														<tr key={`govt-detail-${ri}`} className={styles.detailsRow}>
															<td colSpan={11}>

																{/* BASIC DETAILS */}
																<div className={styles.detailsBlock}>
																	<div className={styles.detailsBlockTitle}>Basic Details</div>
																	<div className={styles.detailsGrid5}>
																		{[
																			{ label: "Chainage From", field: "chainageFrom" },
																			{ label: "Chainage To", field: "chainageTo" },
																			{ label: "Proposal Sub Length", field: "proposalSubmissionLength" },
																			{ label: "Proposal Sub Area", field: "proposalSubmissionArea" },
																			{ label: "Survey Numbers", field: "surveyNumbers" },
																		].map(({ label, field }) => (
																			<div key={field} className={styles.detailsField}>
																				<label>{label}</label>
																				<input value={row[field] || ""}
																					onChange={e => updateLandRow(activeLandPopup.sectionIndex, "GOVT", ri, field, e.target.value)} />
																			</div>
																		))}
																	</div>
																</div>

																{/* CALA DETAILS */}
																<div className={styles.detailsBlock}>
																	<div className={styles.detailsBlockTitle}>CALA Details</div>
																	<div className={styles.detailsGrid3}>
																		{[
																			{ label: "Name", field: "calaName" },
																			{ label: "Designation", field: "calaDesignation" },
																			{ label: "Appointment Date", field: "calaAppointmentDate", type: "date" },
																		].map(({ label, field, type }) => (
																			<div key={field} className={styles.detailsField}>
																				<label>{label}</label>
																				<input type={type || "text"} value={row[field] || ""}
																					onChange={e => updateLandRow(activeLandPopup.sectionIndex, "GOVT", ri, field, e.target.value)} />
																			</div>
																		))}
																	</div>
																</div>

																{/* STAGES DETAILS - GOVT specific */}
																<div className={styles.detailsBlock}>
																	<div className={styles.detailsBlockTitle}>Stages Details</div>
																	<table className={styles.stagesTable}>
																		<thead>
																			<tr>
																				<th colSpan={2} style={{ textAlign: "center" }}>STAGES DETAILS</th>
																				<th colSpan={2} style={{ textAlign: "center" }}>PAYMENT DETAILS</th>
																			</tr>
																			<tr>
																				<th>Stage</th>
																				<th>Date</th>
																				<th>Type</th>
																				<th>Amount</th>
																			</tr>
																		</thead>
																		<tbody>
																			{[
																				{ stage: "Proposal Submission", dateField: "proposalSubmission", amountLabel: null, amountField: null },
																				{ stage: "NOC", dateField: "noc", amountLabel: null, amountField: null },
																				{ stage: "Payment", dateField: "paymentDate", amountLabel: "Payment Amount", amountField: "payment" },
																				{ stage: "Valuation", dateField: "valuationDate", amountLabel: "Amount Demanded", amountField: "amountDemanded" },
																				{ stage: "Transfer", dateField: "landTransfer", amountLabel: null, amountField: null },
																			].map(({ stage, dateField, amountLabel, amountField }, si) => (
																				<tr key={si}>
																					<td>{stage}</td>
																					<td>
																						<input type="date" value={row[dateField] || ""}
																							onChange={e => updateLandRow(activeLandPopup.sectionIndex, "GOVT", ri, dateField, e.target.value)} />
																					</td>
																					<td>{amountLabel || ""}</td>
																					<td>
																						{amountField && (
																							<input type="number" step="0.01" value={row[amountField] || ""}
																								onChange={e => updateLandRow(activeLandPopup.sectionIndex, "GOVT", ri, amountField, e.target.value)} />
																						)}
																					</td>
																				</tr>
																			))}
																		</tbody>
																	</table>
																</div>
																<LandDocumentsBlock
																	type="GOVT"
																	sectionIndex={activeLandPopup.sectionIndex}
																	ri={ri}
																	row={row}
																	patchLandRow={patchLandRow}
																/>

															</td>
														</tr>
													)}
												</>
											))}
										</tbody>
									</table>
								)}


								{/* ===== FOREST TABLE ===== */}
								{activeLandPopup.type === "FOREST" && (
									<table className={styles.popupTable}>
										<thead>
											<tr>
												<th>State</th>
												<th>Sub-Division</th>
												<th>District</th>
												<th>Taluka</th>
												<th>Village</th>
												<th>Collector</th>
												<th>Area Required (ha)</th>
												<th>Area Acquired (ha)</th>
												<th>Length Required (km)</th>
												<th>Length Acquired (km)</th>
												<th>Details</th>
											</tr>
										</thead>
										<tbody>
											{popupRows.map((row, ri) => (
												<>
													{/* MAIN ROW */}
													<tr key={`forest-main-${ri}`}>
														{["state", "subDivision", "district", "taluka", "village", "collector"].map(f => (
															<td key={f}>
																<input value={row[f] || ""}
																	onChange={e => updateLandRow(activeLandPopup.sectionIndex, "FOREST", ri, f, e.target.value)} />
															</td>
														))}
														{["areaRequired", "areaAcquired", "lengthRequiredKm", "lengthAcquired"].map(f => (
															<td key={f}>
																<input type="number" step="0.01" value={row[f] || ""}
																	onChange={e => updateLandRow(activeLandPopup.sectionIndex, "FOREST", ri, f, e.target.value)} />
															</td>
														))}
														<td>
															<button
																type="button"
																className={`${styles.showDetailsBtn} ${row._showDetails ? styles.active : ""}`}
																onClick={() => updateLandRow(activeLandPopup.sectionIndex, "FOREST", ri, "_showDetails", !row._showDetails)}
															>
																{row._showDetails ? "Hide Details" : "Show Details"}
															</button>
														</td>
													</tr>

													{/* DETAILS ROW */}
													{row._showDetails && (
														<tr key={`forest-detail-${ri}`} className={styles.detailsRow}>
															<td colSpan={11}>

																{/* BASIC DETAILS */}
																<div className={styles.detailsBlock}>
																	<div className={styles.detailsBlockTitle}>Basic Details</div>
																	<div className={styles.detailsGrid5}>
																		{[
																			{ label: "Chainage From", field: "chainageFrom" },
																			{ label: "Chainage To", field: "chainageTo" },
																			{ label: "Proposal Sub Length", field: "proposalSubmissionLength" },
																			{ label: "Proposal Sub Area", field: "proposalSubmissionArea" },
																			{ label: "Survey Numbers", field: "surveyNumbers" },
																		].map(({ label, field }) => (
																			<div key={field} className={styles.detailsField}>
																				<label>{label}</label>
																				<input value={row[field] || ""}
																					onChange={e => updateLandRow(activeLandPopup.sectionIndex, "FOREST", ri, field, e.target.value)} />
																			</div>
																		))}
																	</div>
																</div>

																{/* CALA DETAILS */}
																<div className={styles.detailsBlock}>
																	<div className={styles.detailsBlockTitle}>CALA Details</div>
																	<div className={styles.detailsGrid3}>
																		{[
																			{ label: "Name", field: "calaName" },
																			{ label: "Designation", field: "calaDesignation" },
																			{ label: "Appointment Date", field: "calaAppointmentDate", type: "date" },
																		].map(({ label, field, type }) => (
																			<div key={field} className={styles.detailsField}>
																				<label>{label}</label>
																				<input type={type || "text"} value={row[field] || ""}
																					onChange={e => updateLandRow(activeLandPopup.sectionIndex, "FOREST", ri, field, e.target.value)} />
																			</div>
																		))}
																	</div>
																</div>

																{/* STAGES DETAILS - FOREST specific */}
																<div className={styles.detailsBlock}>
																	<div className={styles.detailsBlockTitle}>Stages Details</div>
																	<table className={styles.stagesTable}>
																		<thead>
																			<tr>
																				<th colSpan={2} style={{ textAlign: "center" }}>STAGES DETAILS</th>
																				<th colSpan={2} style={{ textAlign: "center" }}>PAYMENT DETAILS</th>
																			</tr>
																			<tr>
																				<th>Stage</th>
																				<th>Date</th>
																				<th>Type</th>
																				<th>Amount</th>
																			</tr>
																		</thead>
																		<tbody>
																			{[
																				{ stage: "Proposal Submission", dateField: "submissionOfProposal", amountLabel: null, amountField: null },
																				{ stage: "Verification", dateField: "physicalVerification", amountLabel: null, amountField: null },
																				{ stage: "Clearance", dateField: "firstStageClearance", amountLabel: null, amountField: null },
																				{ stage: "Payment", dateField: "paymentDate", amountLabel: "Payment Amount", amountField: "payment" },
																				{ stage: "Valuation", dateField: null, amountLabel: "Valuation Amount", amountField: "valuation" },
																				{ stage: "Possession", dateField: "possession", amountLabel: null, amountField: null },
																			].map(({ stage, dateField, amountLabel, amountField }, si) => (
																				<tr key={si}>
																					<td>{stage}</td>
																					<td>
																						{dateField && (
																							<input type="date" value={row[dateField] || ""}
																								onChange={e => updateLandRow(activeLandPopup.sectionIndex, "FOREST", ri, dateField, e.target.value)} />
																						)}
																					</td>
																					<td>{amountLabel || ""}</td>
																					<td>
																						{amountField && (
																							<input type="number" step="0.01" value={row[amountField] || ""}
																								onChange={e => updateLandRow(activeLandPopup.sectionIndex, "FOREST", ri, amountField, e.target.value)} />
																						)}
																					</td>
																				</tr>
																			))}
																		</tbody>
																	</table>
																</div>
																<LandDocumentsBlock
																	type="FOREST"
																	sectionIndex={activeLandPopup.sectionIndex}
																	ri={ri}
																	row={row}
																	patchLandRow={patchLandRow}
																/>

															</td>
														</tr>
													)}
												</>
											))}
										</tbody>
									</table>
								)}

							</div>

							<div className="d-flex justify-content-center mt-2">
								<button type="button" className="btn-2 btn-green"
									onClick={() => addLandRow(activeLandPopup.sectionIndex, activeLandPopup.type)}>
									<BiListPlus size={24} />
								</button>
							</div>
						</div>

						<div className={styles.popupFooter}>
							<button type="button" className={styles.popupAddBtn} onClick={() => setActiveLandPopup(null)}>ADD</button>
							<button type="button" className={styles.popupCancelBtn} onClick={() => setActiveLandPopup(null)}>CANCEL</button>
						</div>

					</div>
				</div>
			)}
		</div>
	);
}