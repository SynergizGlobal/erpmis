import React, { useEffect, useRef, useState } from "react";
import { useForm, Controller, useFieldArray } from "react-hook-form";
import Select from "react-select";
import { useNavigate, useLocation, useParams } from "react-router-dom";
import styles from './IssuesForm.module.css';
import { API_BASE_URL } from "../../../../config";

import { MdOutlineDeleteSweep } from 'react-icons/md';
import { BiListPlus } from 'react-icons/bi';
import { RiAttachment2 } from 'react-icons/ri';

// A component is identified by its structure + name (the same name exists under many structures).
const componentKey = (structureId, component) => `${structureId}|${component}`;
const parseComponentKey = (key) => {
	const i = key.indexOf("|");
	return { structure_id: key.slice(0, i), component: key.slice(i + 1) };
};

export default function IssuesForm() {

	const navigate = useNavigate();
	const { state } = useLocation();
	const { issue_id } = useParams();
	const issueId = state?.issue_id || issue_id;
	const isEdit = Boolean(issueId);
	const [issueDetails, setissueDetails] = useState(null);
	const [projectOptions, setProjectOptions] = useState([]);
	const [contractOptions, setContractOptions] = useState([]);
	const [structureTypeOptions, setStructureTypeOptions] = useState([]);
	const [structureOptions, setStructureOptions] = useState([]);
	const [componentOptions, setComponentOptions] = useState([]);
	const [issueCategoryOptions, setIssueCategoryOptions] = useState([]);
	const [shortDescriptionOptions, setShortDescriptionOptions] = useState([]);
	const [issuePriorityOptions, setIssuePriorityOptions] = useState([]);
	const [responsibleOrganisationOptions, setResponsibleOrganisationOptions] = useState([]);
	const [otherResponsibleOrganisationOptions, setOtherResponsibleOrganisationOptions] = useState([]);
	const [escalatedToOptions, setEscalatedToOptions] = useState([]);
	const [issueFileTypesOptions, setIssueFileTypesOptions] = useState([]);
	const [issueStatusOptions, setIssueStatusOptions] = useState([]);
	const [issueResponsiblePersonOptions, setIssueResponsiblePersonOptions] = useState([]);
	const [selectedContractTypeFk, setSelectedContractTypeFk] = useState("");
	const [isSaving, setIsSaving] = useState(false);
	const [isLoadingData, setLoadingData] = useState(false);
	const [isPrefilled, setIsPrefilled] = useState(false);
	// Edit fills the form in once the dropdown lists have arrived (they may be empty);
	// a failed load shows loadError instead of an endless spinner.
	const [optionsLoaded, setOptionsLoaded] = useState(false);
	const [loadError, setLoadError] = useState("");
	const modificationRowsRef = useRef([]);
	const userName = localStorage.getItem("userName")?.toLowerCase();
	// Only the responsible person, escalated-to person, contract HOD / Dy HOD or IT Admin may update;
	// everyone else sees the issue view-only (the backend refuses their update as well).
	const readOnly = isEdit && issueDetails?.readonlyForm === true;


	const {
		register,
		control,
		handleSubmit,
		setValue,
		getValues,
		reset,
		watch,
		formState: { errors },
	} = useForm({
		defaultValues: {
			project_id_fk: "",
			contract_id_fk: "",
			structure_types: [],
			structure_ids: [],
			component_keys: [],
			impacted_chainage_from: "",
			impacted_chainage_to: "",
			category_fk: "",
			title: "",
			priority_fk: "",
			description: "",
			corrective_measure: "",
			date: "",
			modified_by: "",
			modified_date: "",
			location: "",
			other_organization: "",
			zonal_railway_fk: "",
			reported_by: "",
			status_fk: "",
			other_org_resposible_person_name: "",
			other_org_resposible_person_designation: "",

			documentsTable: [
				{ issue_file_types: "", issueFiles: null, fileName: "" }
			],
			modificationTable: [],

		}
	});


	const selectedProject = watch("project_id_fk");
	const selectedContract = watch("contract_id_fk");
	const selectedCategory = watch("category_fk");
	const selectedStructureTypes = watch("structure_types");
	// Stable dependency (JSON, as a type name may contain a comma).
	const selectedStructureTypesKey = JSON.stringify(selectedStructureTypes || []);
	const selectedStructureIds = watch("structure_ids");
	// Stable dependency for the component effect (watch can hand back a new array each render).
	const selectedStructureIdsKey = (selectedStructureIds || []).join(",");


	const {
		fields: documentsTableFields,
		append: appendDocumentsTable,
		remove: removeDocumentsTable,
		replace: replaceDocumentsTable
	} = useFieldArray({ control, name: "documentsTable" });

	const {
		fields: modificationTableFields,
		replace: replaceModificationTable
	} = useFieldArray({ control, name: "modificationTable" });



	useEffect(() => {
		if (!isEdit || !issueId) return;

		setLoadingData(true);

		fetch(`${API_BASE_URL}/issue/ajax/form/get-issue/issue`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ issue_id: issueId }),
			credentials: "include",
		})
			.then((res) => {
				if (!res.ok) throw new Error(`HTTP ${res.status}`);
				return res.json();
			})
			.then((data) => {
				console.log("Full Design Details:", data);
				if (!data || !data.issue_id) throw new Error("Issue not found");
				setissueDetails(data);
			})
			.catch((err) => {
				console.error("Failed to load issue:", err);
				setLoadError("Could not load issue details. The issue may not exist, or you may not have access to it.");
				setLoadingData(false);
			})

	}, [issueId, setValue, isEdit]);



	useEffect(() => {
		if (!isEdit || !issueDetails || isPrefilled) return;

		if (!optionsLoaded) return;

		const d = issueDetails;


		// ---------- Normalize date ----------
		const normalizeDate = (raw) => {
			if (!raw) return "";

			if (/^\d{2}-\d{2}-\d{4}$/.test(raw)) {
				const [dd, mm, yyyy] = raw.split("-");
				return `${yyyy}-${mm}-${dd}`;
			}

			if (/^\d{4}-\d{2}-\d{2}/.test(raw)) {
				return raw.substring(0, 10);
			}

			return "";
		};

		// ---------- Prefill base values ONLY ----------
		const values = {
			issue_id: d.issue_id || "",
			title: d.title || "",
			description: d.description || "",
			corrective_measure: d.corrective_measure || "",
			date: normalizeDate(d.date),
			modified_by: d.modified_by || "",
			modified_date: normalizeDate(d.modified_date),
			location: d.location || "",
			reported_by: d.reported_by || "",

			//  ONLY BASE DROPDOWNS
			project_id_fk: d.project_id_fk || "",
			contract_id_fk: d.contract_id_fk || "",
			structure_types: (d.issueStructureTypesList || []).map((t) => t.structure_type),
			structure_ids: (d.issueStructuresList || []).map((s) => String(s.structure_id)),
			component_keys: (d.issueComponentsList || []).map((c) => componentKey(c.structure_id, c.component)),
			impacted_chainage_from: d.impacted_chainage_from ?? "",
			impacted_chainage_to: d.impacted_chainage_to ?? "",
			category_fk: d.category_fk || "",
			priority_fk: d.priority_fk || "",
			status_fk: d.status_fk || "",

			other_organization: d.other_organization || "",
			zonal_railway_fk: d.zonal_railway_fk || "",

			other_org_resposible_person_name: d.other_org_resposible_person_name || "",
			other_org_resposible_person_designation: d.other_org_resposible_person_designation || "",
			assigned_date: normalizeDate(d.assigned_date),
			resolved_date: normalizeDate(d.resolved_date),
			escalation_date: normalizeDate(d.escalation_date),
			responsible_person: d.responsible_person || "",
			escalated_to: d.escalated_to || "",
			modificationTable: modificationRowsRef.current,
		};

		//  RESET ONLY ONCE
		reset(values);

		// ---------- FILE PREFILL ----------
		if (Array.isArray(d.issueFilesList)) {
			const cleaned = d.issueFilesList.map((f) => ({
				issue_file_types: {
					value: f.issue_file_type_fk,
					label: f.issue_file_type_fk,
				},
				issueFiles: null,
				fileName: f.file_name || "",
				issue_file_id: f.issue_file_id || "",
			}));

			replaceDocumentsTable(cleaned);
		}

		setIsPrefilled(true);
		setLoadingData(false);

	}, [isEdit, issueDetails, optionsLoaded, isPrefilled]);

	const contractsReq = useRef(0);
	useEffect(() => {
		const req = ++contractsReq.current;
		if (!selectedProject) {
			return;
		}
		fetch(`${API_BASE_URL}/issue/ajax/getContractsListForIssuesForm`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ project_id_fk: selectedProject }),
			credentials: "include"
		})
			.then(res => res.json())
			.then(data => {
				if (req !== contractsReq.current) return; // a newer project was picked meanwhile
				setContractOptions(
					data?.map(c => ({
						value: c.contract_id_fk,
						label: `${c.contract_short_name} `,
						contract_type_fk: c.contract_type_fk,
					})) || []
				);
			})
			.catch(err => console.error("Failed to load Issue form data:", err));
	}, [selectedProject]);

	// Issue Category follows the selected contract's type. Reloaded on every contract
	// change - also when the contract has no type (then the unfiltered list), so the
	// previous contract's list never lingers. The type is read from the contract
	// options, so it is also right when Edit fills the form in.
	const contractTypeFk =
		contractOptions.find((c) => c.value === selectedContract)?.contract_type_fk || selectedContractTypeFk || "";
	const categoryContractRef = useRef("");
	const categoryReq = useRef(0);

	useEffect(() => {
		if (!selectedContract) {
			return;
		}
		// Only a switch from one contract to another may drop the chosen category;
		// the first load (Add, or Edit filling in) keeps it.
		const contractSwitched = !!categoryContractRef.current && categoryContractRef.current !== selectedContract;
		categoryContractRef.current = selectedContract;
		const req = ++categoryReq.current;

		fetch(`${API_BASE_URL}/issue/ajax/getIssueCategoryListForIssuesForm`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ contract_type_fk: contractTypeFk }),
			credentials: "include"
		})
			.then(res => res.json())
			.then(data => {
				if (req !== categoryReq.current) return;
				const options = (data || []).map(i => ({ value: i.category, label: i.category }));
				const current = getValues("category_fk");
				const inList = !current || options.some((o) => o.value === current);
				if (!inList && contractSwitched) {
					setValue("category_fk", "");
					setValue("title", "");
				} else if (!inList) {
					// Keep a saved category visible on Edit even if it is no longer linked.
					options.push({ value: current, label: current });
				}
				setIssueCategoryOptions(options);
			})
			.catch(err => console.error("Failed to load Issue form data:", err));
	}, [selectedContract, contractTypeFk]);

	// Short Description lists only the chosen category's titles; empty until a category is picked.
	const titlesReq = useRef(0);
	useEffect(() => {
		const req = ++titlesReq.current;
		if (!selectedCategory) {
			setShortDescriptionOptions([]);
			return;
		}
		fetch(`${API_BASE_URL}/issue/ajax/getIssueTitlesListForIssuesForm`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ category_fk: selectedCategory }),
			credentials: "include"
		})
			.then(res => res.json())
			.then(data => {
				if (req !== titlesReq.current) return;
				const titles = [...new Set((data || []).map(i => i.short_description).filter(Boolean))];
				// Keep a saved title visible on Edit even if it is no longer listed for its category.
				const current = getValues("title");
				if (current && !titles.includes(current)) titles.push(current);
				setShortDescriptionOptions(titles.map(t => ({ value: t, label: t })));
			})
			.catch(err => console.error("Failed to load Issue form data:", err));
	}, [selectedCategory]);




	// Structure Type -> Structure -> Component cascade. Each list drops selections
	// that are no longer in it; a sequence number ignores out-of-order responses.
	const structureTypeReq = useRef(0);
	const structureReq = useRef(0);
	const componentReq = useRef(0);

	const postJson = (path, body) =>
		fetch(`${API_BASE_URL}${path}`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(body),
			credentials: "include",
		}).then((res) => res.json());

	useEffect(() => {
		const req = ++structureTypeReq.current;
		if (!selectedContract) {
			setStructureTypeOptions([]);
			return;
		}
		postJson("/issue/ajax/getStructureTypeListForIssue", { contract_id_fk: selectedContract })
			.then((data) => {
				if (req !== structureTypeReq.current) return;
				const options = (data || []).map((t) => ({ value: t.structure_type, label: t.structure_type }));
				setStructureTypeOptions(options);
				const valid = new Set(options.map((o) => o.value));
				const current = getValues("structure_types") || [];
				const kept = current.filter((t) => valid.has(t));
				if (kept.length !== current.length) setValue("structure_types", kept);
			})
			.catch((err) => console.error("Failed to load structure types:", err));
	}, [selectedContract]);

	useEffect(() => {
		const req = ++structureReq.current;
		if (!selectedContract) {
			setStructureOptions([]);
			return;
		}
		postJson("/issue/ajax/getStructureListForIssue", {
			contract_id_fk: selectedContract,
			structure_types: JSON.parse(selectedStructureTypesKey),
		})
			.then((data) => {
				if (req !== structureReq.current) return;
				const rows = data || [];
				// The same name can exist twice under one contract - add the id to tell them apart.
				const counts = rows.reduce((m, r) => ({ ...m, [r.structure]: (m[r.structure] || 0) + 1 }), {});
				const options = rows.map((r) => ({
					value: String(r.structure_id),
					label: counts[r.structure] > 1 ? `${r.structure} (ID ${r.structure_id})` : r.structure,
				}));
				setStructureOptions(options);
				const valid = new Set(options.map((o) => o.value));
				const current = getValues("structure_ids") || [];
				const kept = current.filter((id) => valid.has(id));
				if (kept.length !== current.length) setValue("structure_ids", kept);
			})
			.catch((err) => console.error("Failed to load structures:", err));
	}, [selectedContract, selectedStructureTypesKey]);

	useEffect(() => {
		const req = ++componentReq.current;
		const ids = selectedStructureIdsKey ? selectedStructureIdsKey.split(",") : [];
		if (!selectedContract || ids.length === 0) {
			setComponentOptions([]);
			if ((getValues("component_keys") || []).length) setValue("component_keys", []);
			return;
		}
		postJson("/issue/ajax/getComponentListForIssue", { contract_id_fk: selectedContract, structure_ids: ids })
			.then((data) => {
				if (req !== componentReq.current) return;
				const rows = data || [];
				const options = rows.map((r) => ({
					value: componentKey(r.structure_id, r.component),
					label: ids.length > 1 ? `${r.structure} - ${r.component}` : r.component,
				}));
				setComponentOptions(options);
				const valid = new Set(options.map((o) => o.value));
				const current = getValues("component_keys") || [];
				const kept = current.filter((k) => valid.has(k));
				if (kept.length !== current.length) setValue("component_keys", kept);
			})
			.catch((err) => console.error("Failed to load components:", err));
	}, [selectedContract, selectedStructureIdsKey]);


	useEffect(() => {
		fetch(`${API_BASE_URL}/issue/ajax/form/add-issue-form`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ issue_id: issueId }),
			credentials: "include"
		})
			.then(res => {
				if (!res.ok) throw new Error(`HTTP ${res.status}`);
				return res.json();
			})
			.then(data => {
				// 1. Projects Dropdown
				setProjectOptions(
					data.projectsList?.map(p => ({
						value: p.project_id_fk,
						label: `${p.project_id_fk}-${p.project_name}`
					})) || []
				);

				// 2. Contracts Dropdown - loaded per project by the Project effect.



				// 4. Issue Priority List
				setIssuePriorityOptions(
					data.issuesPriorityList?.map(i => ({
						value: i.priority,
						label: i.priority
					})) || []
				);

				// 5. Issue Category List
				setIssueCategoryOptions(
					data.issuesCategoryList?.map(i => ({
						value: i.category,
						label: i.category
					})) || []
				);

				// 6. Titles List (short descriptions) - loaded per category by the Category effect.


				console.log("Response =", data);
				console.log("Other Organizations =", data.otherOrganizations);
				// 12. Other Organizations
				setOtherResponsibleOrganisationOptions(
					data.otherOrganizations?.map(o => ({
						value: o.other_organization,
						label: o.other_organization
					})) || []
				);


				// 12. Other Organizations
				setResponsibleOrganisationOptions(
					data.railwayList?.map(o => ({
						value: o.railway_id,
						label: o.railway_name
					})) || []
				);



				// 13. File Types
				setIssueFileTypesOptions(
					data.issueFileTypes?.map(t => ({
						value: t.issue_file_type,
						label: t.issue_file_type
					})) || []
				);

				setIssueStatusOptions(
					data.issuesStatusList?.map(t => ({
						value: t.status,
						label: t.status
					})) || []
				);

				// 14. ResponsiblePersonList

				setIssueResponsiblePersonOptions(
					data.responsiblePersonList?.map(t => ({
						value: t.responsible_person_user_id,
						label: t.responsible_person + " - " + t.responsible_person_designation
					})) || []
				);

				setEscalatedToOptions(
					data.escalatedToList?.map(t => ({
						value: t.escalated_to_user_id,
						label: t.user_name + " - " + t.escalated_to_designation
					})) || []
				);




				// History rows; the Edit prefill passes them to reset(), which would otherwise empty the table.
				modificationRowsRef.current = (data.actionTakens || []).map((f) => ({
					modified_by: f.user_name || "",
					modified_date: f.created_date || "",
					comment: f.comment || "",
				}));
				replaceModificationTable(modificationRowsRef.current);

				setOptionsLoaded(true);
			})
			.catch(err => {
				console.error("Failed to load Issue form data:", err);
				setLoadError("Could not load the form. Please try again.");
				setLoadingData(false);
			});
	}, []);


	useEffect(() => {
		if (userName) {
			setValue("reported_by", userName);
		}
	}, [userName, setValue]);







	const onSubmit = async (data) => {
		try {

			setIsSaving(true);
			const formData = new FormData();

			//  sendING issue_id for UPDATE FOR UPDATE 
			if (isEdit) {
				formData.append("issue_id", issueId);
				formData.append("status_fk", data.status_fk || "");
			}

			formData.append("contract_id_fk", data.contract_id_fk || "");
			formData.append("project_id_fk", data.project_id_fk || "");
			formData.append("structure_types_json", JSON.stringify(data.structure_types || []));
			formData.append("structure_ids_json", JSON.stringify(data.structure_ids || []));
			formData.append("components_json", JSON.stringify((data.component_keys || []).map(parseComponentKey)));
			formData.append("impacted_chainage_from", data.impacted_chainage_from ?? "");
			formData.append("impacted_chainage_to", data.impacted_chainage_to ?? "");
			formData.append("category_fk", data.category_fk || "");
			formData.append("title", data.title);
			formData.append("priority_fk", data.priority_fk || "");
			formData.append("description", data.description || "");
			formData.append("corrective_measure", data.corrective_measure || "");
			formData.append("date", data.date || "");
			formData.append("location", data.location || "");
			formData.append("other_organization", data.other_organization ?? "");

			if (data.zonal_railway_fk) { formData.append("zonal_railway_fk", data.zonal_railway_fk || ""); }
			formData.append("other_org_resposible_person_name", data.other_org_resposible_person_name || "");

			formData.append("other_org_resposible_person_designation", data.other_org_resposible_person_designation || "");

			formData.append("reported_by", data.reported_by || "");

			formData.append("assigned_date", data.assigned_date || "");
			formData.append("resolved_date", data.resolved_date || "");
			formData.append("escalation_date", data.escalation_date || "");

			if (data.responsible_person) {
				formData.append("responsible_person", data.responsible_person || "");
			}
			if (data.escalated_to) {
				formData.append("escalated_to", data.escalated_to || "");
			}



			const documents = data.documentsTable || [];
			// Type / id / name of each row go as one JSON value, in the same order as issueFiles.
			// Sent as separate fields, Spring splits a lone value at commas ("Report, final.pdf").
			const filesMeta = [];

			documents.forEach((row) => {
				const file = row.issueFiles?.[0] ?? null;

				const type =
					row.issue_file_types?.value ??
					row.issue_file_types ??
					"";

				const fileId =
					row.issue_file_id?.value ??
					row.issue_file_id ??
					"";

				const fileName =
					row.fileName?.value ??
					row.fileName ??
					"";

				if (file) {
					formData.append("issueFiles", file);
					filesMeta.push({ issue_file_type: type, issue_file_id: String(fileId), file_name: file.name });
				} else {
					const empty = new Blob([], {
						type: "application/octet-stream",
					});

					formData.append("issueFiles", empty);
					filesMeta.push({ issue_file_type: type, issue_file_id: String(fileId), file_name: fileName });
				}
			});
			formData.append("files_json", JSON.stringify(filesMeta));


			const url = isEdit
				? `${API_BASE_URL}/issue/update-issue`
				: `${API_BASE_URL}/issue/add-issue`;

			const response = await fetch(url, {
				method: "POST",
				body: formData,
				credentials: "include"
			});

			const msg = await response.text();

			if (!response.ok) {
				alert("Failed to Save Issue!");
				return;
			}

			if (isEdit) {
				// update-issue answers HTTP 200 with {"success": "..."} or {"error": "..."}.
				let result = null;
				try {
					result = JSON.parse(msg);
				} catch {
					// not JSON - handled below
				}
				if (!result || result.error) {
					alert(result?.error || "Failed to update Issue!");
					return; // stay on the form so the user can retry
				}
				alert(result.success);
			} else {
				// add-issue answers HTTP 200 with true/false.
				if (msg.trim() !== "true") {
					alert("Failed to add Issue!");
					return; // stay on the form so the user can fix and retry
				}
				alert("Issue Added Successfully!");
			}
			navigate("/updateforms/issues");

		} catch (err) {
			console.error("SAVE ERROR:", err);
			alert("Error saving issue");
		}
		finally {
			setIsSaving(false);
		}
	};

	if (loadError) {
		return (
			<div className={styles.loaderContainer}>
				<p className="red">{loadError}</p>
				<button type="button" className="btn btn-white" onClick={() => navigate("/updateforms/issues")}>
					Back
				</button>
			</div>
		);
	}

	if (isLoadingData) {
		return (
			<div className={styles.loaderContainer}>
				<div className={styles.loader}></div>
				<p>Loading Issue Details...</p>
			</div>
		);
	}

	return (
		<div className={`${styles.container} container-padding`}>
			<div className="card">
				<div className="formHeading">
					<h2 className="center-align ps-relative">
						{isEdit ? `Edit Issue (${issueId})` : "Add Issue"}
					</h2>
				</div>

				<div className="innerPage">
					<form onSubmit={handleSubmit(onSubmit)} encType="multipart/form-data">
						{readOnly && (
							<p className="red center-align">View only - you do not have permission to update this issue.</p>
						)}
						<fieldset disabled={readOnly} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>

						{/* PAN + Specialization */}
						<div className="form-row">
							<div className="form-field">
								<label>Project <span className="red">*</span></label>
								<Controller
									name="project_id_fk"
									control={control}
									rules={{ required: "Project is required" }}
									render={({ field }) => {
										const selectedOption =
											projectOptions.find(opt => opt.value === field.value) || null;

										return (
											<Select
												{...field}
												options={projectOptions}
												classNamePrefix="react-select"
												isDisabled={readOnly}
												placeholder="Select value"
												isSearchable
												isClearable
												value={selectedOption} // ✅ map value → object

												onChange={(selected) => {
													const value = selected?.value || "";
													// A contract belongs to one project - pick it again after a change.
													if (value !== field.value) {
														setValue("contract_id_fk", "");
														setSelectedContractTypeFk("");
														setContractOptions([]);
													}
													field.onChange(value);
												}}
											/>
										);
									}}
								/>
								{errors.project_id_fk && (
									<span className="red">{errors.project_id_fk.message}</span>
								)}
							</div>

							<div>
								<input type="hidden" {...register("department_id_fk")} />
								<input type="hidden" {...register("hod")} />
								<input type="hidden" {...register("dy_hod")} />
								<input type="hidden" {...register("contract_type")} />
							</div>


							<div className="form-field">
								<label>Contract <span className="red">*</span></label>

								<Controller
									name="contract_id_fk"
									control={control}
									rules={{ required: "Contract is required" }}
									render={({ field }) => {
										const selectedOption =
											contractOptions.find(opt => opt.value === field.value) || null;

										return (
											<Select
												{...field}
												options={contractOptions}
												classNamePrefix="react-select"
												isDisabled={readOnly || !selectedProject}
												placeholder={selectedProject ? "Select Contract" : "Select Project first"}
												isSearchable
												isClearable
												value={selectedOption}

												onChange={(selected) => {
													const value = selected?.value || "";

													field.onChange(value);

													setSelectedContractTypeFk(selected?.contract_type_fk || "");
													setValue("department_id_fk", selected?.department_fk || "");
													setValue("hod", selected?.hod || "");
													setValue("dy_hod", selected?.dyhod || "");
													setValue("contract_type", selected?.contract_type || "");
												}}
											/>
										);
									}}
								/>

								{errors.contract_id_fk && (
									<span className="red">{errors.contract_id_fk.message}</span>
								)}
							</div>

							<div className="form-field">
								<label>Structure Type</label>
								<Controller
									name="structure_types"
									control={control}
									render={({ field }) => (
										<Select
											isMulti
											closeMenuOnSelect={false}
											options={structureTypeOptions}
											classNamePrefix="react-select"
											placeholder={selectedContract ? "Select value(s)" : "Select Contract first"}
											isSearchable
											isDisabled={readOnly || !selectedContract}
											value={structureTypeOptions.filter((opt) => (field.value || []).includes(opt.value))}
											onChange={(opts) => field.onChange((opts || []).map((o) => o.value))}
										/>
									)}
								/>
							</div>
							<div className="form-field">
								<label>Structure</label>
								<Controller
									name="structure_ids"
									control={control}
									render={({ field }) => (
										<Select
											isMulti
											closeMenuOnSelect={false}
											options={structureOptions}
											classNamePrefix="react-select"
											placeholder={selectedContract ? "Select value(s)" : "Select Contract first"}
											isSearchable
											isDisabled={readOnly || !selectedContract}
											value={structureOptions.filter((opt) => (field.value || []).includes(opt.value))}
											onChange={(opts) => field.onChange((opts || []).map((o) => o.value))}
										/>
									)}
								/>
							</div>
							<div className="form-field">
								<label>Component</label>
								<Controller
									name="component_keys"
									control={control}
									render={({ field }) => (
										<Select
											isMulti
											closeMenuOnSelect={false}
											options={componentOptions}
											classNamePrefix="react-select"
											placeholder={(selectedStructureIds || []).length ? "Select value(s)" : "Select Structure first"}
											isSearchable
											isDisabled={readOnly || !(selectedStructureIds || []).length}
											value={componentOptions.filter((opt) => (field.value || []).includes(opt.value))}
											onChange={(opts) => field.onChange((opts || []).map((o) => o.value))}
										/>
									)}
								/>
							</div>
							<div className="form-field">
								<label>
									Issue Category <span className="red">*</span>
								</label>

								<Controller
									name="category_fk"
									control={control}
									rules={{ required: "Category is required." }}
									render={({ field }) => {
										const selectedOption =
											issueCategoryOptions.find(opt => opt.value === field.value) || null;

										return (
											<Select
												{...field}
												options={issueCategoryOptions}
												classNamePrefix="react-select"
												isDisabled={readOnly}
												placeholder="Select value"
												isSearchable
												isClearable
												value={selectedOption} // ✅ map value → object

												onChange={(selected) => {
													const value = selected?.value || "";
													// A title belongs to one category - pick it again after a change.
													if (value !== field.value) setValue("title", "");
													field.onChange(value); // ✅ store only value
												}}
											/>
										);
									}}
								/>

								{errors.category_fk && (
									<span className="red">{errors.category_fk.message}</span>
								)}
							</div>
							<div className="form-field">
								<label>Short Description <span className="red">*</span></label>
								<Controller
									name="title"
									control={control}
									rules={{ required: "Short description Required." }}
									render={({ field }) => {
										const selectedOption =
											shortDescriptionOptions.find(opt => opt.value === field.value) || null;

										return (
											<Select
												{...field}
												options={shortDescriptionOptions}
												classNamePrefix="react-select"
												placeholder={selectedCategory ? "Select value" : "Select Issue Category first"}
												isDisabled={readOnly || !selectedCategory}
												isSearchable
												isClearable
												value={selectedOption}
												onChange={(opt) => field.onChange(opt?.value || "")}
											/>
										);
									}}
								/>

								{errors.title && (
									<span className="red">{errors.title.message}</span>
								)}
							</div>
							<div className="form-field">
								<label>Issue Priority <span className="red">*</span></label>
								<Controller
									name="priority_fk"
									control={control}
									rules={{ required: "Issue Priority Required." }}
									render={({ field }) => {
										const selectedOption =
											issuePriorityOptions.find(opt => opt.value === field.value) || null;

										return (
											<Select
												{...field}
												options={issuePriorityOptions}
												classNamePrefix="react-select"
												isDisabled={readOnly}
												placeholder="Select value"
												isSearchable
												isClearable
												value={selectedOption} // ✅ show selected properly

												onChange={(selected) => {
													field.onChange(selected?.value || ""); // ✅ store only value
												}}
											/>
										);
									}}
								/>
								{errors.priority_fk && (
									<span className="red">{errors.priority_fk.message}</span>
								)}
							</div>
							<div className="form-field">
								<label>Impacted Chainage From</label>
								<input
									{...register("impacted_chainage_from", {
										validate: (v) => v === "" || v == null || Number(v) >= 0 || "Chainage cannot be negative",
									})}
									type="number"
									step="0.01"
									min="0"
									placeholder="e.g. 111150.00"
								/>
								{errors.impacted_chainage_from && (
									<span className="red">{errors.impacted_chainage_from.message}</span>
								)}
							</div>
							<div className="form-field">
								<label>Impacted Chainage To</label>
								<input
									{...register("impacted_chainage_to", {
										validate: (v) => {
											if (v === "" || v == null) return true;
											if (Number(v) < 0) return "Chainage cannot be negative";
											const from = getValues("impacted_chainage_from");
											return from === "" || from == null || Number(from) <= Number(v)
												|| "Chainage To must be greater than or equal to Chainage From";
										},
									})}
									type="number"
									step="0.01"
									min="0"
									placeholder="e.g. 112500.00"
								/>
								{errors.impacted_chainage_to && (
									<span className="red">{errors.impacted_chainage_to.message}</span>
								)}
							</div>

						</div>


						<div className="form-row">
							<div className="form-field">
								<label>Description of Issue </label>
								<textarea
									{...register("description")}
									onChange={(e) => setValue("description", e.target.value)}
									name="description"
									maxLength={1000}
									rows="3"
								></textarea>
								<div style={{ textAlign: "right" }}>
									{watch("description")?.length || 0}/1000
								</div>
							</div>
						</div>

						{isEdit && modificationTableFields.length > 0 && (
							<div className="table-responsive dataTable">
								<table className="table table-bordered align-middle">
									<thead className="table-light">
										<tr>
											<th style={{ width: "15%" }}>Modified By</th>
											<th style={{ width: "15%" }}>Modified Date</th>
											<th style={{ width: "15%" }}>Action / Comments</th>
										</tr>
									</thead>

									<tbody>
										{modificationTableFields.length > 0 ? (
											modificationTableFields.map((item, index) => (
												<tr key={index}>
													<td>{item.modified_by}</td>
													<td>{item.modified_date}</td>
													<td>{item.comment}</td>
												</tr>
											))
										) : (
											<tr>
												<td colSpan="3" className="text-center text-muted">
													Not yet modified
												</td>
											</tr>
										)}
									</tbody>
								</table>
							</div>
						)}
						<div className="form-row">
							<div className="form-field">
								<label>Action Taken</label>
								<textarea
									{...register("corrective_measure")}
									onChange={(e) => setValue("corrective_measure", e.target.value)}
									name="corrective_measure"
									rows="3"
									maxLength={1000}
								></textarea>
								<div style={{ textAlign: "right" }}>
									{watch("corrective_measure")?.length || 0}/1000
								</div>
							</div>
						</div>


						<div className="form-row">
							<div className="form-field">
								<label>Deadline for Issue Resolution</label>
								<input {...register("date")} type="date" placeholder="Select Date" />
							</div>

							<div className="form-field">
								<label>Location/Station/KM </label>
								<input {...register("location")} type="text" />
							</div>



							<div className="form-field">
								<label>
									Responsible Organization (Pending with) <span className="red">*</span>
								</label>

								<Controller
									name="other_organization"
									control={control}
									rules={{ required: "Responsible Organization is required" }}
									render={({ field }) => {
										const selectedOption =
											otherResponsibleOrganisationOptions.find(
												(opt) => opt.value === field.value
											) || null;

										return (
											<Select
												{...field}
												options={otherResponsibleOrganisationOptions}
												classNamePrefix="react-select"
												isDisabled={readOnly}
												placeholder="Select value"
												isSearchable
												isClearable
												value={selectedOption}

												onChange={(selected) => {
													field.onChange(selected?.value || "");
												}}
											/>
										);
									}}
								/>

								{errors.other_organization && (
									<span className="red">{errors.other_organization.message}</span>
								)}
							</div>

						</div>


						{watch("other_organization") && (
							<div className="form-row">
								<div className="form-field">
									<label>Responsible Person Name: </label>
									<input
										{...register("other_org_resposible_person_name")}
										type="text"
									/>
								</div>

								<div className="form-field">
									<label>Responsible Person Designation: </label>
									<input
										{...register("other_org_resposible_person_designation")}
										type="text"
									/>
								</div>
							</div>
						)}

						<div className="form-row">

							<div className="form-field">
								<label>Reported by <span className="red">*</span> </label>

								<input
									type="text"
									rules={{ required: "Reported by is required" }}
									{...register("reported_by")}
									defaultValue={userName}
									className="form-control"
								/>

								{errors.reported_by && (
									<p className="error-text">{errors.reported_by.message}</p>
								)}
							</div>

							{isEdit && (
								<div className="form-field">
									<label>Issue Status <span className="red">*</span></label>
									<Controller
										name="status_fk"
										control={control}
										rules={{ required: "Issue Status is required" }}
										render={({ field }) => {
											const selectedOption =
												issueStatusOptions.find(opt => opt.value === field.value) || null;

											return (
												<Select
													{...field}
													options={issueStatusOptions}
													classNamePrefix="react-select"
													isDisabled={readOnly}
													placeholder="Select value"
													isSearchable
													value={selectedOption}

													onChange={(selected) => {
														field.onChange(selected?.value || "");
													}}
												/>
											);
										}}
									/>
									{errors.status_fk && (
										<span className="red">{errors.status_fk.message}</span>
									)}
								</div>
							)}
						</div>

						{isEdit && ((watch("status_fk") === "Assigned") || (watch("status_fk") === "Closed")
							|| (watch("status_fk") === "Escalated")) && (
								<div className="form-row">

									<div className="form-field">
										<label>Assigned Date: </label>
										<input {...register("assigned_date")} type="date" placeholder="Select Date" />
									</div>

									<div className="form-field">
										<label>Responsible Person from SWR: </label>
										<Controller
											name="responsible_person"
											control={control}
											render={({ field }) => (
												<Select
													options={issueResponsiblePersonOptions}
													classNamePrefix="react-select"
													isDisabled={readOnly}
													placeholder="Select value"
													isSearchable
													isClearable

													// ⬇️ Display selected option correctly
													value={issueResponsiblePersonOptions.find(
														(option) => option.value === field.value
													)}

													// ⬇️ Store only primitive value
													onChange={(selected) => field.onChange(selected?.value || "")}
												/>
											)}
										/>
									</div>


									{(watch("status_fk") === "Closed" || watch("status_fk") === "Escalated") && (
										<div className="form-field">
											<label>Resolved Date: </label>
											<input {...register("resolved_date")} type="date" placeholder="Select Date" />
										</div>
									)}



									{watch("status_fk") === "Escalated" && (
										<>
											<div className="form-field">
												<label>Escalated Date: </label>
												<input {...register("escalation_date")} type="date" placeholder="Select Date" />
											</div>
											<div className="form-field">
												<label>Esclated To: </label>
												<Controller
													name="escalated_to"
													control={control}
													render={({ field }) => (
														<Select
															options={escalatedToOptions}
															classNamePrefix="react-select"
															isDisabled={readOnly}
															placeholder="Select value"
															isSearchable
															isClearable

															// ⬇️ Display selected option correctly
															value={escalatedToOptions.find(
																(option) => option.value === field.value
															)}

															// ⬇️ Store only primitive value
															onChange={(selected) => field.onChange(selected?.value || "")}
														/>
													)}
												/>
											</div>
										</>
									)}</div>
							)}




						<div className="table-responsive dataTable ">
							<table className="table table-bordered align-middle">
								<thead className="table-light">
									<tr>
										<th style={{ width: "15%" }}>File Type </th>
										<th style={{ width: "15%" }}>Attachment</th>
										<th style={{ width: "15%" }}>Action</th>
									</tr>
								</thead>
								<tbody>
									{documentsTableFields.length > 0 ? (
										documentsTableFields.map((item, index) => (
											<tr key={item.id}>
												<td>
													<Controller
														name={`documentsTable.${index}.issue_file_types`}
														control={control}
														render={({ field }) => (
															<Select
																{...field}
																options={issueFileTypesOptions}
																classNamePrefix="react-select"
																isDisabled={readOnly}
																placeholder="Select File Type"
																isSearchable
																isClearable
																value={field.value}
																onChange={(opt) => field.onChange(opt)}
															/>
														)}
													/>
												</td>

												{/* FILE CELL */}
												<td>
													<div className={styles["file-upload-wrapper"]}>

														{/* ===== Upload Button ===== */}
														<label
															htmlFor={`file-${index}`}
															className={styles["file-upload-label-icon"]}
														>
															<RiAttachment2 size={20} style={{ marginRight: "6px" }} />
															Upload File
														</label>

														<input
															id={`file-${index}`}
															type="file"
															{...register(`documentsTable.${index}.issueFiles`)}
															className={styles["file-upload-input"]}
														/>

														{/* ===== If New File Selected ===== */}
														{watch(`documentsTable.${index}.issueFiles`)?.[0]?.name ? (
															<p className={styles["file-name"]}>
																{watch(`documentsTable.${index}.issueFiles`)[0].name}
															</p>
														) : item.fileName ? (

															/* ===== Existing File (Download Link) ===== */
															<p className={styles["file-name-existing"]}>
																<a
																	href={`${API_BASE_URL}/ISSUE_FILES/${issueId}/${encodeURIComponent(item.fileName)}`}
																	target="_blank"
																	rel="noopener noreferrer"
																>
																	{item.fileName}
																</a>
															</p>

														) : null}

													</div>

													{/* ===== Hidden File ID (VERY IMPORTANT for update) ===== */}
													<input
														type="hidden"
														{...register(`documentsTable.${index}.issue_file_ids`)}
														defaultValue={item.issue_file_id || ""}
													/>
												</td>
												{/* ACTION BUTTON */}
												<td className="text-center d-flex align-center justify-content-center">
													<button
														type="button"
														className="btn btn-outline-danger"
														onClick={() => removeDocumentsTable(index)}
													>
														<MdOutlineDeleteSweep size={26} />
													</button>
												</td>
											</tr>
										))
									) : (
										<tr>
											<td colSpan="4" className="text-center text-muted">
												No rows added yet.
											</td>
										</tr>
									)}
								</tbody>

							</table>
						</div>


						<div className="d-flex align-center justify-content-center mt-1">
							<button
								type="button"
								className="btn-2 btn-green"
								onClick={() =>
									appendDocumentsTable({ issue_file_types: "", issueFiles: "" })
								}
							>
								<BiListPlus
									size="24"
								/>
							</button>
						</div>
						</fieldset>

						{/* Buttons */}
						<div className="form-post-buttons">
							{!readOnly && (
								<button
									type="submit"
									className="btn btn-primary"
									disabled={isSaving}
								>
									{isSaving ? "Saving.." : isEdit ? "UPDATE" : "ADD"}
								</button>
							)}

							<button
								type="button"
								className="btn btn-white"
								onClick={() => navigate(-1)}
							>
								Cancel
							</button>
						</div>
					</form>
				</div>
			</div>
		</div>
	);
}