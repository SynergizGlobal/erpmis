import React, { useState, useEffect, useRef } from "react";
import { useForm, Controller, useFieldArray } from "react-hook-form";
import Select from "react-select";
import { useNavigate, useLocation, Outlet } from "react-router-dom";
import api from "../../../../api/axiosInstance";
import styles from './DesignDrawingForm.module.css';
import { API_BASE_URL } from "../../../../config";

import { MdOutlineDeleteSweep } from 'react-icons/md';
import { BiListPlus } from 'react-icons/bi';
import { RiAttachment2 } from 'react-icons/ri';

export default function DesignDrawingForm() {

	const navigate = useNavigate();
	const { state } = useLocation();
	const designId = state?.design_id;

	const isEdit = Boolean(designId);
	const [projectOptions, setProjectOptions] = useState([]);
	const [contractOptions, setContractOptions] = useState([]);
	const [preparedByOptions, setPreparedByOptions] = useState([]);
	const [approvingRailwayOptions, setApprovingRailwayOptions] = useState([]);
	const [structureTypeOptions, setStructureTypeOptions] = useState([]);
	const [drawingTypeOptions, setDrawingTypeOptions] = useState([]);
	const [revisionStatusOptions, setRevisionStatusOptions] = useState([]);
	const [approvalAuthorityOptions, setApprovalAuthorityOptions] = useState([]);
	const [structureOptions, setStructureOptions] = useState([]);
	const [allStructureTypes, setAllStructureTypes] = useState([]);
	const [allStructures, setAllStructures] = useState([]);
	const [editListsReady, setEditListsReady] = useState(false);
	const editPrefillDone = useRef(false);
	
	const [isSaving, setIsSaving] = useState(false);
	const {
		register,
		control,
		handleSubmit,
		setValue,
		watch,
		reset,
		getValues,
		formState: { errors },
	} = useForm({
		defaultValues: {
			project_id_fk: "",
			approving_railway: { value: "SWR", label: "SWR" },
			structure_type_fk: "",
			structure_id_fk: "",
			component: "",
			contract_id_fk: "",
			prepared_by_id_fk: "",
			consultant_contract_id_fk: "",
			proof_consultant_contract_id_fk: "",
			threepvc: "",
			drawing_type_fk: "",
			approval_authority_fk: "",
			required_date: "",
			gfc_released: "",
			drawing_title: "",
			contractor_drawing_no: "",
			mrvc_drawing_no: "",
			division_drawing_no: "",
			hq_drawing_no: "",
			revisionDetailsFields: [],
			remarks: "",
			drawingStatusFields: [],
		},
	});

	const {
		fields: revisionDetailsFields,
		append: appendRevisionDetails,
		remove: removeRevisionDetails,
		replace
	} = useFieldArray({
		control,
		name: "revisionDetailsFields",
	});
	
	const stageOptions = [
	    { value: "Review", label: "Review" },
	    { value: "Approval", label: "Approval" },
	];

	const {
		fields: drawingStatusFields,
		append: appendDrawingStatus,
		remove: removeDrawingStatus,
		replace: replaceDrawingStatus,
	} = useFieldArray({
		control,
		name: "drawingStatusFields",
	});

	const [submissionPurposeOptions, setSubmissionPurposeOptions] = useState([]);
	const [authorityOptions, setAuthorityOptions] = useState([]);
	const [submittedByOfficials, setSubmittedByOfficials] = useState({});
	const [submittedToOfficials, setSubmittedToOfficials] = useState({});

	const allStatusRows = watch("drawingStatusFields") || [];
	const latestRowIndex = allStatusRows.findIndex(r => r?.latest);
	const [duplicateDrawingNoIndexes, setDuplicateDrawingNoIndexes] = useState(new Set());
	const [approvalMatrixList, setApprovalMatrixList] = useState([]);
	
	const didInitDrawingStatus = useRef(false);

	const fetchAllStructureTypes = async () => {
		try {
			const response = await fetch(
				`${API_BASE_URL}/design/ajax/getStructureTypesforDesign`,
				{
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ project_id_fk: "" }),
				}
			);
			const data = await response.json();
			
			const formattedTypes = data?.map((s) => ({
				value: s.structure_type_fk,
				label: s.structure_type_fk,
			})) || [];
			
			setAllStructureTypes(formattedTypes);
			if (!isEdit) setStructureTypeOptions(formattedTypes);
		} catch (error) {
			console.error("Error fetching all structure types:", error);
		}
	};

	const getFirstValue = (value) => {
	    if (Array.isArray(value)) {
	        return value[0] || "";
	    }

	    return value || "";
	};
	
	const fetchAllStructures = async () => {
		try {
			const response = await fetch(
				`${API_BASE_URL}/design/ajax/getStructureIdsforDesign`,
				{
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ 
						project_id_fk: "", 
						structure_type_fk: "" 
					}),
				}
			);
			const data = await response.json();
			
			const formattedStructures = data?.map((s) => ({
				value: s.structure_id_fk,
				label: s.structure_name,
			})) || [];
			
			setAllStructures(formattedStructures);
			if (!isEdit) setStructureOptions(formattedStructures);
		} catch (error) {
			console.error("Error fetching all structures:", error);
		}
	};

	useEffect(() => {
		fetch(`${API_BASE_URL}/design/ajax/form/add-design-form`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({})
		})
			// .then(res => res.json())
			.then(async (res) => {
					const text = await res.text();

					console.log("Status:", res.status);
					console.log("Response:", text);

					return text ? JSON.parse(text) : {};
				})
			.then(data => {
				
				console.log("All top-level keys:", Object.keys(data));
				 console.log("submssionpurpose present?", "submssionpurpose" in data);
				 console.log("submssionpurpose value:", data.submssionpurpose);

				// Project Dropdown
				setProjectOptions(
					data.projectsList?.map(p => ({
						value: p.project_id,
						label: `${p.project_id}${p.project_name ? " - " + p.project_name : ""}`,
						work_code: p.work_code
					})) || []
				);

				// Contract Dropdown
				if (!isEdit) {
				    setContractOptions(
				        data.contractsList?.map(c => ({
				            value: c.contract_id,
				            label: `${c.contract_id}${c.contract_short_name ? " - " + c.contract_short_name : ""}`
				        })) || []
				    );
				}

				// Prepared By Dropdown
				setPreparedByOptions(
					data.preparedBy?.map(p => ({
						value: p.prepared_by_id_fk,
						label: p.prepared_by_id_fk
					})) || []
				);

				// Approving Railway
				const railwayOptions =
					data.approvingRailway?.map(a => ({
						value: a.railway_id,
						label: a.railway_id
					})) || [];

				setApprovingRailwayOptions(railwayOptions);

				// Default to SWR in add mode
				if (!isEdit) {
					const swr = railwayOptions.find(
						o => String(o.value).trim().toUpperCase() === "SWR"
					);
					if (swr) {
						setValue("approving_railway", swr, {
							shouldValidate: true,
							shouldDirty: true,
						});
					}
				}

				// Drawing Types
				setDrawingTypeOptions(
					data.drawingTypeList?.map(d => ({
						value: d.drawing_type_fk,
						label: d.drawing_type_fk
					})) || []
				);

				
				setRevisionStatusOptions(
					data.revisionStatuses?.map(r => ({
						value: r.revision_status,
						label: r.revision_status
					})) || []
				);

				// Approval Authorities
				setApprovalAuthorityOptions(
					data.approvalAuthority?.map(a => ({
						value: a.approval_authority_fk,
						label: a.approval_authority_fk
					})) || []
				);

				setAuthorityOptions(
					data.approvalAuthority?.map(a => ({
						value: a.approval_authority_fk,
						label: a.approval_authority_fk
					})) || []
				);

			/*	setStageOptions(
					data.stage?.map(s => ({ value: s.stage_fk, label: s.stage_fk })) || []
				);*/
				setSubmissionPurposeOptions(
					data.submssionpurpose?.map(s => ({ value: s.submission_purpose, label: s.submission_purpose })) || []
				);
			})
			.then(() => {
				// ✅ Fetch all structure types and structures after initial data loads
				fetchAllStructureTypes();
				fetchAllStructures();
			});
	}, []);

	
	const getLoggedInUserId = () => {
	    try {
	        const stored = localStorage.getItem("user");
	        if (!stored) return null;
	        const parsed = JSON.parse(stored);
	        return parsed?.userId || parsed?.user_id || null;
	    } catch (e) {
	        console.log("❌ getLoggedInUserId parse error:", e);
	        return null;
	    }
	};
	
	const [designDetails, setDesignDetails] = useState(null);

	useEffect(() => {
		if (!isEdit || !designId) return;

		fetch(`${API_BASE_URL}/design/ajax/form/get-design/designDetails`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ design_id: designId }),
		})
			// .then((res) => res.json())
			.then(async (res) => {
				const text = await res.text();

				console.log("Status:", res.status);
				console.log("Design Details Response:", text);

				return text ? JSON.parse(text) : {};
			})
			.then((data) => {
				console.log("Full Design Details:", data);
				setDesignDetails(data);
			});
	}, [designId, isEdit]);

	useEffect(() => {
		if (!isEdit || !designDetails) return;

		if (!designDetails) return;

		const d = designDetails;

		// Helper to match dropdown values
		const findOption = (options, value, fallbackLabel) => {
		    if (!value) return null;
		    const clean = String(value).trim();
		    return (
		        options.find(o => String(o.value).trim().toUpperCase() === clean.toUpperCase()) ||
		        { value: clean, label: fallbackLabel || clean }
		    );
		};

		const normalizeDate = (raw) => {
			if (!raw) return "";
			if (/^\d{2}-\d{2}-\d{4}$/.test(raw)) {
				const [dd, mm, yyyy] = raw.split("-");
				return `${yyyy}-${mm}-${dd}`;
			}
			return raw.substring(0, 10);
		};

		const values = {
			component: d.component || "",
			consultant_contract_id_fk: d.consultant_contract_id_fk || "",
			proof_consultant_contract_id_fk: d.proof_consultant_contract_id_fk || "",
			threepvc: d.threepvc || "",
			drawing_title: d.drawing_title || "",
			remarks: d.remarks || "",
			contractor_drawing_no: d.contractor_drawing_no || "",
			mrvc_drawing_no: d.mrvc_drawing_no || "",
			division_drawing_no: d.division_drawing_no || "",
			hq_drawing_no: d.hq_drawing_no || "",
			required_date: normalizeDate(d.required_date),
			gfc_released: normalizeDate(d.gfc_released),
		};

		// Dropdown Prefill
		values.project_id_fk = findOption(projectOptions, d.project_id_fk);
		values.approving_railway = { value: "SWR", label: "SWR" };
		values.structure_type_fk = findOption(structureTypeOptions, d.structure_type_fk);
		values.structure_id_fk = findOption(structureOptions, d.structure_id_fk, d.structure_name);
		values.drawing_type_fk = findOption(drawingTypeOptions, d.drawing_type_fk);
		values.approval_authority_fk = findOption(approvalAuthorityOptions, d.approval_authority_fk);
		values.prepared_by_id_fk = findOption(preparedByOptions, d.prepared_by_id_fk);
		values.contract_id_fk = findOption(contractOptions, d.contract_id_fk);

		reset(values);


		// Revision Table
		if (Array.isArray(d.designRevisions) && d.designRevisions.length > 0) {
			const cleaned = d.designRevisions.map((r, i) => ({
				revisions: r.revision || `R${i + 1}`,
				drawing_nos: r.drawing_no || "",
				correspondence_letter_nos: r.correspondence_letter_no || "",
				revision_dates: normalizeDate(r.revision_date),
				revision_status: r.revision_status_fk || "",
				remarkss: r.remarks || "",
				uploadFileNames: r.upload_file || "",
				uploadFiles: null,
				current: r.current === "Y" || r.current === true,
			}));

			replace(cleaned);
		}

		// Drawing Status Table
		// Drawing Status Table
		if (Array.isArray(d.designStatusList) && d.designStatusList.length > 0) {
			const cleanedStatus = d.designStatusList.map(s => ({
			    drawing_nos: s.drawing_no || "",
			    stage_fks: s.stage_fk || "",
			    submitted_by_authority: s.submitted_by_authority || "",
			    submitted_by_department: s.submitted_by_department || "",
			    submitted_by_official: s.submitted_by_official || "",
			    submitted_to_authority: s.submitted_to_authority || "",
			    submitted_to_department: s.submitted_to_department || "",
			    submitted_to_official: s.submitted_to_official || "",
			    submssion_purposes: s.submission_purpose || "", 
				correspondence: s.correspondence || "", 
			    submitted_dates: normalizeDate(s.submitted_date),
			    latest: (s.latest_disp ?? "").toString().trim().toLowerCase() === "yes",
			    remarkss: s.remarks || "",                          
			    uploadFileNames: s.upload_file || "",
				uploadFileNames2: s.upload_file2 || "",
			}));
		    replaceDrawingStatus(cleanedStatus);
			if (d.drawing_type_fk) {
			    fetchApprovalMatrixForDrawingType(d.drawing_type_fk).then(matrix => {
			        autoFillApprovalAuthority(matrix);   // always the current top order from the matrix
			        if (cleanedStatus.length) loadOrganizations(cleanedStatus.length - 1, cleanedStatus, matrix);
			    });
			}

		    cleanedStatus.forEach((row, index) => {
		        // Seed the Organisation dropdown with the stored value so it renders immediately,
		        // then chain-load Departments -> Officials using the correct params each step expects
		        if (row.submitted_by_authority) {
		            setSubmittedByOrganizations(prev => ({
		                ...prev,
		                [index]: [{ value: row.submitted_by_authority, label: row.submitted_by_authority }]
		            }));
		            loadDepartments(row.submitted_by_authority, index, "BY");
		        }
		        if (row.submitted_by_department) {
		            setSubmittedByDepartments(prev => ({
		                ...prev,
		                [index]: [{ value: row.submitted_by_department, label: row.submitted_by_department }]
		            }));
		            loadOfficials(row.submitted_by_department, index, "BY");
		        }

		        if (row.submitted_to_authority) {
		            setSubmittedToOrganizations(prev => ({
		                ...prev,
		                [index]: [{ value: row.submitted_to_authority, label: row.submitted_to_authority }]
		            }));
		            loadDepartments(row.submitted_to_authority, index, "TO");
		        }
		        if (row.submitted_to_department) {
		            setSubmittedToDepartments(prev => ({
		                ...prev,
		                [index]: [{ value: row.submitted_to_department, label: row.submitted_to_department }]
		            }));
		            loadOfficials(row.submitted_to_department, index, "TO");
					
					console.log("🔍 submissionPurposeOptions:", submissionPurposeOptions);
					console.log("🔍 raw designStatusList:", d.designStatusList);
		        }
		    });
		}
	}, [
		isEdit,
		designDetails,
		projectOptions,
		approvingRailwayOptions,
		structureTypeOptions,
		structureOptions,
		drawingTypeOptions,
		approvalAuthorityOptions,
		preparedByOptions,
		contractOptions,
		reset,
		replace,
		replaceDrawingStatus
	]);
	
	useEffect(() => {
	    if (!isEdit || !designDetails) return;
	    const d = designDetails;
	    const projectId = d.project_id_fk || "";
	    const contractId = d.contract_id_fk || "";
	    const typeId = d.structure_type_fk || "";

	    const post = async (path, body) => {
	        const res = await fetch(`${API_BASE_URL}/design/ajax/${path}`, {
	            method: "POST",
	            headers: { "Content-Type": "application/json" },
	            body: JSON.stringify(body),
	        });
	        const text = await res.text();
	        return text ? JSON.parse(text) : [];
	    };

	    // keep the saved value in the list even if it no longer matches the filter
	    const withSaved = (list, saved) =>
	        saved && !list.some(o => String(o.value) === String(saved.value)) ? [saved, ...list] : list;

	    (async () => {
	        try {
	            const [contracts, types, structures] = await Promise.all([
	                post("getContractsListForDesignForm", { project_id_fk: projectId }),
	                post("getStructureTypesforDesign", { project_id_fk: projectId, contract_id_fk: contractId }),
	                post("getStructureIdsforDesign", {
	                    project_id_fk: projectId,
	                    contract_id_fk: contractId,
	                    structure_type_fk: typeId,
	                }),
	            ]);

	            const contractOpts = (contracts || []).map(c => ({
	                value: c.contract_id,
	                label: `${c.contract_id}${c.contract_short_name ? " - " + c.contract_short_name : ""}`,
	            }));
	            const typeOpts = (types || []).map(s => ({ value: s.structure_type_fk, label: s.structure_type_fk }));
	            const structOpts = (structures || []).map(s => ({ value: s.structure_id_fk, label: s.structure_name }));

	            setContractOptions(withSaved(contractOpts, contractId && { value: contractId, label: contractId }));
	            setStructureTypeOptions(withSaved(typeOpts, typeId && { value: typeId, label: typeId }));
	            setStructureOptions(withSaved(
	                structOpts,
	                d.structure_id_fk && { value: d.structure_id_fk, label: d.structure_name || d.structure_id_fk }
	            ));
	        } catch (e) {
	            console.error("Error loading filtered lists for edit:", e);
	            // fall back to the full lists so the form still works
	            setStructureTypeOptions(allStructureTypes);
	            setStructureOptions(allStructures);
	        } finally {
	            setEditListsReady(true);
	        }
	    })();
	}, [isEdit, designDetails]);

	// ✅ useRef guard ensures exactly ONE row is added on mount in add mode.
	useEffect(() => {
		if (!isEdit && !didInitDrawingStatus.current) {
			didInitDrawingStatus.current = true;
			appendDrawingStatus({
				stage_fks: "",
				submitted_by_authority:"",
				submitted_by_official:"",
				submitted_to_authority:"",
				submitted_to_official:"",
				submssion_purposes: "",
				submitted_dates: "",
				correspondence: "",
				remarkss: "",
				uploadFileNames: "",
				latest: false,
			});
		}
	}, [isEdit, appendDrawingStatus]);
	
	const CAD_EXTENSIONS = ["dwg", "ifc", "rvt", "nwc"];

	const isCadFile = (fileName) => {
	    if (!fileName) return false;
	    const ext = fileName.split(".").pop()?.toLowerCase();
	    return CAD_EXTENSIONS.includes(ext);
	};

	const handleReviewClick = (fileName) => {
	    navigate(`/3dviewer?filename=${encodeURIComponent(fileName)}`);
	};

	const normalizeSelectFields = (data, fields) => {
		fields.forEach((field) => {
			if (data[field] && typeof data[field] === "object") {
				data[field] = data[field]?.value || "";
			}
		});
	};

	const fetchStructureTypesForContract = async (contractId, projectId = "") => {
	    setValue("structure_type_fk", null);
	    setValue("structure_id_fk", null);
	    if (!contractId && !projectId) {
	        setStructureTypeOptions(allStructureTypes);
	        setStructureOptions(allStructures);
	        return;
	    }
	    try {
	        const response = await fetch(`${API_BASE_URL}/design/ajax/getStructureTypesforDesign`, {
	            method: "POST",
	            headers: { "Content-Type": "application/json" },
	            body: JSON.stringify({ contract_id_fk: contractId, project_id_fk: projectId }),
	        });
	        const data = await response.json();
	        setStructureTypeOptions(data?.map(s => ({ value: s.structure_type_fk, label: s.structure_type_fk })) || []);
	        setStructureOptions([]);
	    } catch (error) {
	        console.error("Error fetching structure types:", error);
	    }
	};

	const fetchStructureIdsForContract = async (contractId, structureType) => {
	    if (!contractId || !structureType) {
	        setStructureOptions(allStructures);
	        setValue("structure_id_fk", null);
	        return;
	    }
	    try {
	        const response = await fetch(
	            `${API_BASE_URL}/design/ajax/getStructureIdsforDesign`,
	            {
	                method: "POST",
	                headers: { "Content-Type": "application/json" },
	                body: JSON.stringify({ contract_id_fk: contractId, structure_type_fk: structureType }),
	            }
	        );
	        const data = await response.json();
	        const formattedStructures = data?.map((s) => ({
	            value: s.structure_id_fk,
	            label: s.structure_name,
	        })) || [];
			setStructureOptions(formattedStructures);
			const current = getValues("structure_id_fk");
			const stillValid = current && formattedStructures.some(
				s => String(s.value) === String(current.value)
			);
			if (!stillValid) setValue("structure_id_fk", null);
	    } catch (error) {
	        console.error("Error fetching structure IDs:", error);
	    }
	};

	// ✅ UPDATED: Fetch Structure IDs when Structure Type changes
	const fetchStructureIdsForType = async (projectId, structureType) => {
	
		if (!projectId || !structureType) {
			setStructureOptions(allStructures);
			setValue("structure_id_fk", null);
			return;
		}

		try {
			const response = await fetch(
				`${API_BASE_URL}/design/ajax/getStructureIdsforDesign`,
				{
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ 
						project_id_fk: projectId,
						structure_type_fk: structureType 
					}),
				}
			);

			const data = await response.json();

			const formattedStructures =
				data?.map((s) => ({
					value: s.structure_id_fk,
					label: s.structure_name,
				})) || [];

			setStructureOptions(formattedStructures);
			setValue("structure_id_fk", null);
		} catch (error) {
			console.error("Error fetching structure IDs:", error);
		}
	};

	const fetchContractsByProject = async (projectId) => {
		if (!projectId) {
			// If no project selected, fetch all contracts
			try {
				const response = await fetch(
					`${API_BASE_URL}/design/ajax/getContractsListForDesignForm`,
					{
						method: "POST",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify({ project_id_fk: "" }),
					}
				);

				const data = await response.json();

				const formattedContracts =
					data?.map((c) => ({
						value: c.contract_id,
						label: `${c.contract_id}${c.contract_short_name ? " - " + c.contract_short_name : ""}`,
					})) || [];

				setContractOptions(formattedContracts);
				setValue("contract_id_fk", null);
			} catch (error) {
				console.error("Error fetching all contracts:", error);
			}
			return;
		}

		try {
			const response = await fetch(
				`${API_BASE_URL}/design/ajax/getContractsListForDesignForm`,
				{
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ project_id_fk: projectId }),
				}
			);

			const data = await response.json();

			const formattedContracts =
				data?.map((c) => ({
					value: c.contract_id,
					label: `${c.contract_id}${c.contract_short_name ? " - " + c.contract_short_name : ""}`,
				})) || [];

			setContractOptions(formattedContracts);
			setValue("contract_id_fk", null);
		} catch (error) {
			console.error("Error fetching contracts:", error);
		}
	};
	
	// ---------- shared submit helpers (used by Add and Update) ----------
	const SELECT_FIELDS = [
		"project_id_fk",
		"approving_railway",
		"structure_type_fk",
		"structure_id_fk",
		"drawing_type_fk",
		"approval_authority_fk",
		"contract_id_fk",
		"prepared_by_id_fk",
	];

	// Rows the user actually filled in; untouched blank rows are skipped
	const getFilledStatusRows = (rows) =>
		(rows || []).filter(r =>
			String(r?.drawing_nos || "").trim() ||
			r?.stage_fks ||
			r?.submitted_by_authority ||
			r?.submitted_to_authority ||
			r?.submssion_purposes
		);

	// Plain form fields (everything except the two table arrays)
	const appendCommonFields = (formData, data) => {
		normalizeSelectFields(data, SELECT_FIELDS);
		Object.keys(data).forEach((key) => {
			if (key === "revisionDetailsFields" || key === "drawingStatusFields") return;
			if (data[key] != null) formData.append(key, data[key]);
		});
	};

	const appendRevisionRows = (formData, rows, requireFile) => {
		(rows || []).forEach((item) => {
			formData.append("revisions", item.revisions || "");
			formData.append("drawing_nos", item.drawing_nos || "");
			formData.append("correspondence_letter_nos", item.correspondence_letter_nos || "");
			formData.append("revision_dates", item.revision_dates || "");
			formData.append("revision_status_fks", item.revision_status || "");
			formData.append("remarkss", item.remarkss || "");
			formData.append("currents", item.current ? "Y" : "N");

			if (item.uploadFiles?.length > 0) {
				formData.append("uploadFiles", item.uploadFiles[0]);
				formData.append("uploadFileNames", item.uploadFiles[0].name);
			} else if (requireFile) {
				throw new Error("Please upload a file for each revision row.");
			} else {
				formData.append("uploadFiles", new Blob([]), "");
				formData.append("uploadFileNames", item.uploadFileNames || "");
			}
		});
	};

	const appendStatusRows = (formData, rows) => {
		rows.forEach((item) => {
			formData.append("sub_drawing_nos", item.drawing_nos || "");
			formData.append("stage_fks", item.stage_fks || "");
			formData.append("submssion_purposes", item.submssion_purposes || "");
			formData.append("correspondences", item.correspondence || "");
			formData.append("submitted_dates", item.submitted_dates || "");
			formData.append("latest", item.latest ? "Yes" : "No");
			formData.append("status_remarks_arr", item.remarkss || "");
			formData.append("submitted_by_authority", item.submitted_by_authority || "");
			formData.append("submitted_by_department", item.submitted_by_department || "");
			formData.append("submitted_by_official", item.submitted_by_official || "");
			formData.append("submitted_to_authority", item.submitted_to_authority || "");
			formData.append("submitted_to_department", item.submitted_to_department || "");
			formData.append("submitted_to_official", item.submitted_to_official || "");
			if (item.uploadFiles?.length > 0) {
				formData.append("statusFiles", item.uploadFiles[0]);
				formData.append("upload_files", item.uploadFiles[0].name);
			} else {
				formData.append("statusFiles", new Blob([]), "");
				formData.append("upload_files", item.uploadFileNames || "");
			}
			if (item.uploadFiles2?.length > 0) {
				formData.append("statusFiles2", item.uploadFiles2[0]);
				formData.append("upload_files2", item.uploadFiles2[0].name);
			} else {
				formData.append("statusFiles2", new Blob([]), "");
				formData.append("upload_files2", item.uploadFileNames2 || "");
			}
		});
		formData.append("statusRowNo", rows.length);
	};

	const postDesign = async (path, formData) => {
		const response = await fetch(`${API_BASE_URL}${path}`, {
			method: "POST",
			body: formData,
			credentials: "include",
		});
		if (!response.ok) throw new Error(`Server returned ${response.status}`);
	};

	const onSubmitSave = async (data) => {
		try {
			setIsSaving(true);

			if (checkDuplicateDrawingNos(data.drawingStatusFields).size > 0) {
				alert("Duplicate Drawing No. found. Please make each Drawing No. unique.");
				return;
			}
			
			if (hasNewRowAfterFinalApproval(data.drawingStatusFields)) {
			    alert("Approval is already complete. Remove the extra row(s) added after the final approval.");
			    return;
			}

			const formData = new FormData();
			appendCommonFields(formData, data);
			formData.append("work_code", data.project_id_fk);
			appendRevisionRows(formData, data.revisionDetailsFields, true);
			appendStatusRows(formData, getFilledStatusRows(data.drawingStatusFields));

			await postDesign("/design/add-design", formData);

			alert("Design Saved Successfully!");
			navigate("/updateforms/design");
		} catch (err) {
			console.error("Save Error:", err);
			alert("Save failed: " + (err?.message || err));
		} finally {
			setIsSaving(false);
		}
	};
	
	const [submittedByDepartments, setSubmittedByDepartments] = useState({});
	const [submittedToDepartments, setSubmittedToDepartments] = useState({});
	
	const [submittedByOrganizations, setSubmittedByOrganizations] = useState({});
	const [submittedToOrganizations, setSubmittedToOrganizations] = useState({});
	
	const drawingStatusWatchAll = watch("drawingStatusFields") || [];
	const hasLatestSelected = drawingStatusWatchAll.some(r => r?.latest);
	
	const [showLatestOnly, setShowLatestOnly] = useState(false);

	const [maxApprovalOrder, setMaxApprovalOrder] = useState(0);
	
	const fetchApprovalMatrixForDrawingType = async (drawingTypeOverride) => {
	    const drawingType = drawingTypeOverride || watch("drawing_type_fk")?.value;
	    if (!drawingType) return [];                     // was: return;
	    try {
	        const res = await api.get(`/design/getOrganizationsByDrawingType`, {
	            params: { drawingType, stage: "Review", designId: designId || "" }
	        });
	        const rawList = Array.isArray(res.data)
	            ? res.data
	            : (res.data && Array.isArray(res.data.data)) ? res.data.data
	            : (res.data && Array.isArray(res.data.content)) ? res.data.content
	            : (res.data ? [res.data] : []);
	        setApprovalMatrixList(rawList);
	        const currentMax = rawList.reduce(
	            (max, item) => Math.max(max, parseInt(item.approvalOrder, 10) || 0),
	            0
	        );
	        setMaxApprovalOrder(currentMax);
	        return rawList;                                // add this line
	    } catch (e) {
	        console.log("fetchApprovalMatrixForDrawingType error", e);
	        return [];                                      // add this line
	    }
	};
	
	// Approval Authority = authority with the highest approval order for the drawing type
	const autoFillApprovalAuthority = (matrix) => {
	    if (!matrix?.length) return;

	    // approval_order is varchar in the DB, so compare as numbers, not strings
	    const top = matrix.reduce((best, m) =>
	        (parseInt(m.approvalOrder, 10) || 0) > (parseInt(best.approvalOrder, 10) || 0) ? m : best
	    , matrix[0]);

	    if (!(parseInt(top.approvalOrder, 10) > 0)) return;

	    const name = String(top.approvalAuthority || "").trim();
	    const option =
	        approvalAuthorityOptions.find(o => String(o.value).trim().toLowerCase() === name.toLowerCase())
	        || { value: name, label: name };

	    setValue("approval_authority_fk", option, { shouldValidate: true, shouldDirty: true });
	};
	
	const resetDrawingStatusForNewDrawingType = () => {
	    replaceDrawingStatus([{
	        drawing_nos: "",
	        stage_fks: "",
	        submitted_by_authority: "",
	        submitted_by_department: "",
	        submitted_by_official: "",
	        submitted_to_authority: "",
	        submitted_to_department: "",
	        submitted_to_official: "",
	        submssion_purposes: "",
	        correspondence: "",
	        submitted_dates: "",
	        remarkss: "",
	        uploadFileNames: "",
	        latest: false,
	    }]);
	    setSubmittedByOrganizations({});
	    setSubmittedToOrganizations({});
	    setSubmittedByDepartments({});
	    setSubmittedToDepartments({});
	    setSubmittedByOfficials({});
	    setSubmittedToOfficials({});
	    setDuplicateDrawingNoIndexes(new Set());
	};
	const isApprovedApproval = (r) => r?.stage_fks === "Approval" && r?.submssion_purposes === "Approved";



	const getAllowedStages = (rows, index) => {
	    // Both Review and Approval are always selectable — no forced restriction.
	    return stageOptions;
	};
	
	const normOrg = (v) => String(v || "").toLowerCase().replace(/\bswr\b/g, "").replace(/[^a-z0-9]/g, "");
	const isContractorOrg = (v) => normOrg(v) === "contractor";
	const orderOfAuthority = (matrix, name) => {
	    if (!name || isContractorOrg(name)) return 0;
	    const m = matrix.find(x => normOrg(x.approvalAuthority) === normOrg(name));
	    return m ? (parseInt(m.approvalOrder, 10) || 0) : 0;
	};

	// holder = previous row's "Submitted To"
	const getHolderInfo = (rows, rowIndex, matrix) => {
	    if (rowIndex === 0) return { holder: 1, contractorHolds: false, lastOrder: 1 };
	    const prevTo = rows[rowIndex - 1]?.submitted_to_authority;
	    const contractorHolds = isContractorOrg(prevTo);
	    const top = matrix.reduce((m, x) => Math.max(m, parseInt(x.approvalOrder, 10) || 0), 0);

	    const approvedBefore = rows.slice(0, rowIndex).filter(isApprovedApproval).length;
	    const legacyEstimate = Math.min(top, 1 + approvedBefore);

	    let lastOrder = 0;
	    for (let i = rowIndex - 1; i >= 0; i--) {
	        const o = orderOfAuthority(matrix, rows[i]?.submitted_to_authority)
	               || orderOfAuthority(matrix, rows[i]?.submitted_by_authority);
	        if (o) { lastOrder = o; break; }
	    }
	    lastOrder = lastOrder || legacyEstimate;

	    const holder = contractorHolds ? lastOrder : (orderOfAuthority(matrix, prevTo) || legacyEstimate);
	    return { holder, contractorHolds, lastOrder };
	};

	const buildOrgOptions = (rows, rowIndex, matrix) => {
	    const stage = rows[rowIndex]?.stage_fks;
	    if (!stage || !matrix?.length) return { by: [], to: [] };

	   // const cycle = getCycleForRow(rows, rowIndex);
		const find = (o) => matrix.find(m => parseInt(m.approvalOrder, 10) === o);
		const opt = (m) => m ? { value: m.approvalAuthority, label: m.approvalAuthority } : null;
		const contractor = { value: "Contractor", label: "Contractor" };
		const { holder, contractorHolds } = getHolderInfo(rows, rowIndex, matrix);
		const current  = opt(find(holder));
		const previous = holder > 1 ? opt(find(holder - 1)) : null;
		const next     = opt(find(holder + 1));

		let by = [], to = [];
		if (rowIndex === 0) {
			if (stage === "Review") { by = [contractor]; to = [current]; }
			else { by = [current]; to = [current, next, contractor]; }  
		} else if (contractorHolds) {
		    by = [contractor];
		    to = [current, previous];
		} else if (stage === "Review") {
		    by = [current, contractor];
		    to = [current, previous, contractor];
		} else { // Approval
		    const prevApproved = isApprovedApproval(rows[rowIndex - 1]);   // previous row = Approval + Approved
		    by = prevApproved ? [current, next] : [current];
		    to = [current, next, contractor];
		}

		// keep the saved value visible (edit mode)
		const norm = (v) => String(v || "").trim().toLowerCase();
		const savedBy = rows[rowIndex]?.submitted_by_authority;
		const savedTo = rows[rowIndex]?.submitted_to_authority;
		if (savedBy && !by.some(o => norm(o?.value) === norm(savedBy))) by.push({ value: savedBy, label: savedBy });
		if (savedTo && !to.some(o => norm(o?.value) === norm(savedTo))) to.push({ value: savedTo, label: savedTo });

		const clean = (arr) => {
		    const seen = new Set();
		    return arr.filter(o => {
		        if (!o) return false;
		        const key = norm(o.value);
		        if (seen.has(key)) return false;
		        seen.add(key);
		        return true;
		    });
		};
		return { by: clean(by), to: clean(to) };
	};

	// synchronous now: no API call per stage change
	const loadOrganizations = (rowIndex, rows, matrix) => {
	    const { by, to } = buildOrgOptions(rows, rowIndex, matrix);
	    setSubmittedByOrganizations(prev => ({ ...prev, [rowIndex]: by }));
	    setSubmittedToOrganizations(prev => ({ ...prev, [rowIndex]: to }));
	};

	const maxRealOrder = approvalMatrixList.reduce(
	    (max, item) => Math.max(max, parseInt(item.approvalOrder, 10) || 0), 0);

		const isFinalApprovalRow = (r) =>
		    maxRealOrder > 0 && isApprovedApproval(r) &&
		    orderOfAuthority(approvalMatrixList, r?.submitted_by_authority) === maxRealOrder;
		const finalApprovalReached = allStatusRows.some(isFinalApprovalRow);

		const hasNewRowAfterFinalApproval = (rows) => {
		    const idx = (rows || []).findIndex(isFinalApprovalRow);
		    return idx !== -1 && rows.slice(idx + 1).some(r => r?.isNew);
		};

	const lastIndex = drawingStatusFields.length - 1;

	const blankStatusRow = () => ({
	    drawing_nos: "", stage_fks: "",
	    submitted_by_authority: "", submitted_by_department: "", submitted_by_official: "",
	    submitted_to_authority: "", submitted_to_department: "", submitted_to_official: "",
	    submssion_purposes: "", correspondence: "", submitted_dates: "",
	    remarkss: "", uploadFileNames: "", latest: false, isNew: true,
	});

	const addNextStatusRow = () => {
	    const rows = getValues("drawingStatusFields") || [];
		if (rows.some(isFinalApprovalRow)) {
		    alert("Approval is already complete (final authority reached). No further rows can be added.");
		    return;
		}
	    const last = rows[rows.length - 1];
	    if (last) {
	        if (!String(last.drawing_nos || "").trim() || !last.stage_fks ||
	            !last.submitted_by_authority || !last.submitted_to_authority || !last.submssion_purposes) {
	            alert("Please complete the current row (Drawing No, Stage, Submitted By/To Organisation, Purpose) before adding the next one.");
	            return;
	        }
	        if (last.stage_fks === "Approval" && last.submssion_purposes !== "Approved") {
	            alert("For Approval stage, Purpose of Submission must be 'Approved'. Otherwise change the Stage to Review.");
	            return;
	        }
	    }
	    appendDrawingStatus(blankStatusRow());
	};
	
	const clearRowCaches = (index) => {
	    [setSubmittedByOrganizations, setSubmittedToOrganizations, setSubmittedByDepartments,
	     setSubmittedToDepartments, setSubmittedByOfficials, setSubmittedToOfficials]
	        .forEach(setter => setter(prev => { const n = { ...prev }; delete n[index]; return n; }));
	};

	
	const loadDepartments = async (authority, rowIndex, type) => {
	    if (!authority) return;
	    const contractId = watch("contract_id_fk")?.value || "";
	    try {
	        const res = await api.get(`/design/ajax/getDepartmentsByOrganization`, {
	            params: { organization: authority, contract: contractId }
	        });
	        const departments = res.data.map(item => ({
	            value: item.department,
	            label: item.department_name
	        }));
	        if (type === "BY") {
	            setSubmittedByDepartments(prev => ({ ...prev, [rowIndex]: departments }));
	        } else {
	            setSubmittedToDepartments(prev => ({ ...prev, [rowIndex]: departments }));
	        }
	    } catch (e) {
	        console.log(e);
	    }
	};

	const loadOfficials = async (department, rowIndex, type) => {
	    if (!department) return;
	    const organization = watch(`drawingStatusFields.${rowIndex}.${type === "BY" ? "submitted_by_authority" : "submitted_to_authority"}`) || "";
	    const contractId = watch("contract_id_fk")?.value || "";
	    try {
	        const res = await api.get(`/design/ajax/getOfficialsByDepartment`, {
	            params: { department, organization, contractId }
	        });
	        const officials = res.data.map(item => ({
	            value: item.user_id,
	            label: item.user_name
	        }));
	        if (type === "BY") {
	            setSubmittedByOfficials(prev => ({ ...prev, [rowIndex]: officials }));
	        } else {
	            setSubmittedToOfficials(prev => ({ ...prev, [rowIndex]: officials }));
	        }
	    } catch (e) {
	        console.log("❌ loadOfficials error:", e);
	    }
	};
	
	/*const maxRealOrder = approvalMatrixList.reduce(
	    (max, item) => Math.max(max, parseInt(item.approvalOrder, 10) || 0),
	    0
	);

	const finalApprovalReached = drawingStatusFields.some((_, i) => {
	    const stage = watch(`drawingStatusFields.${i}.stage_fks`);
	    const purpose = watch(`drawingStatusFields.${i}.submssion_purposes`);
	    const toAuth = watch(`drawingStatusFields.${i}.submitted_to_authority`);
	    if (stage !== "Approval" || purpose !== "Approved") return false;
	    const authObj = approvalMatrixList.find(a => a.approvalAuthority === toAuth);
	    return authObj && parseInt(authObj.approvalOrder, 10) === maxRealOrder;
	});
	
	const loadOrganizations = async (rowIndex) => {
		    const drawingType = watch("drawing_type_fk")?.value;
		    const stage = watch(`drawingStatusFields.${rowIndex}.stage_fks`);

		    if (!drawingType || !stage) return;

		    try {
		        const res = await api.get(`/design/getOrganizationsByDrawingType`, {
		            params: { drawingType, stage, designId: designId || "" }
		        });

		        const rawList = Array.isArray(res.data)
		            ? res.data
		            : (res.data && Array.isArray(res.data.data)) ? res.data.data
		            : (res.data && Array.isArray(res.data.content)) ? res.data.content
		            : (res.data ? [res.data] : []);

		        const currentMax = rawList.reduce(
		            (max, item) => Math.max(max, parseInt(item.approvalOrder, 10) || 0),
		            0
		        );
				setApprovalMatrixList(rawList);
		        setMaxApprovalOrder(currentMax);

		        const currentOrder = rowIndex;
		        const findByOrder = (order) =>
		            rawList.find(item => parseInt(item.approvalOrder, 10) === order);
		        const toOpt = (item) => ({ value: item.approvalAuthority, label: item.approvalAuthority });
		        const contractorOpt = { value: "Contractor", label: "Contractor" };

		        let byOrgs = [];
		        let toOrgs = [];

		        if (stage === "Review") {
		            if (currentOrder === 0) {
		                // Row 0: By = Contractor ONLY, To = rank 1 ONLY
		                byOrgs = [contractorOpt];
		                const rank1 = findByOrder(1);
		                if (rank1) toOrgs = [toOpt(rank1)];
		            } else {
		                const reviewRatingOrder = Math.floor((currentOrder + 1) / 2);
		                const current = findByOrder(reviewRatingOrder);
		                const previous = reviewRatingOrder > 1 ? findByOrder(reviewRatingOrder - 1) : null;

		                if (current) byOrgs.push(toOpt(current));
		                byOrgs.push(contractorOpt);

		                if (current) toOrgs.push(toOpt(current));
		                if (previous) toOrgs.push(toOpt(previous));
		                toOrgs.push(contractorOpt);
		            }
		        } else if (stage === "Approval") {
		            const approvalRatingOrder = currentOrder / 2;
		            const previous = findByOrder(approvalRatingOrder);
		            const next = findByOrder(approvalRatingOrder + 1);

		            if (previous) byOrgs.push(toOpt(previous));
		            if (previous) toOrgs.push(toOpt(previous));
		            if (next) toOrgs.push(toOpt(next));
		            toOrgs.push(contractorOpt);
		        }

		        const currentBy = watch(`drawingStatusFields.${rowIndex}.submitted_by_authority`);
		        const currentTo = watch(`drawingStatusFields.${rowIndex}.submitted_to_authority`);
		        if (currentBy && !byOrgs.some(o => o.value === currentBy)) byOrgs.push({ value: currentBy, label: currentBy });
		        if (currentTo && !toOrgs.some(o => o.value === currentTo)) toOrgs.push({ value: currentTo, label: currentTo });

		        const dedupe = (arr) => {
		            const seen = new Set();
		            return arr.filter(o => (seen.has(o.value) ? false : seen.add(o.value)));
		        };

		        setSubmittedByOrganizations(prev => ({ ...prev, [rowIndex]: dedupe(byOrgs) }));
		        setSubmittedToOrganizations(prev => ({ ...prev, [rowIndex]: dedupe(toOrgs) }));
		    } catch (e) {
		        console.log("API call FAILED:", e);
		    }
		};
*/
	
	const canAddNextStatusRow = () => {
	    const rNo = drawingStatusFields.length;
	    if (rNo >= 3 && rNo % 2 === 1) {
	        const prevStage = watch(`drawingStatusFields.${rNo - 1}.stage_fks`);
	        const prevPurpose = watch(`drawingStatusFields.${rNo - 1}.submssion_purposes`);
	        if (prevStage !== "Approval" || prevPurpose !== "Approved") {
	            alert("Next Review stage can be added only when the previous Approval stage has Submission Purpose = Approved.");
	            return false;
	        }
	    }
	    return true;
	};
	
	const checkDuplicateDrawingNos = (rows) => {
	    const seen = {};
	    const dupes = new Set();
	    (rows || []).forEach((row, i) => {
	        const val = String(row?.drawing_nos || "").trim().toLowerCase();
	        if (!val) return;
	        if (seen[val] !== undefined) {
	            dupes.add(seen[val]);
	            dupes.add(i);
	        } else {
	            seen[val] = i;
	        }
	    });
	    setDuplicateDrawingNoIndexes(dupes);
	    return dupes;
	};
	
	const onSubmitUpdate = async (data) => {
		try {
			setIsSaving(true);

			if (checkDuplicateDrawingNos(data.drawingStatusFields).size > 0) {
				alert("Duplicate Drawing No. found. Please make each Drawing No. unique.");
				return;
			}
			if (hasNewRowAfterFinalApproval(data.drawingStatusFields)) {
			    alert("Approval is already complete. Remove the extra row(s) added after the final approval.");
			    return;
			}

			const formData = new FormData();
			formData.append("design_id", designId);
			formData.append("design_seq_id", designDetails?.design_seq_id || "");
			appendCommonFields(formData, data);
			appendRevisionRows(formData, data.revisionDetailsFields, false);
			appendStatusRows(formData, getFilledStatusRows(data.drawingStatusFields));

			await postDesign("/design/update-design", formData);

			alert("Design Updated Successfully!");
			navigate("/updateforms/design");
		} catch (err) {
			console.error("Update Error:", err);
			alert("Update failed: " + (err?.message || err));
		} finally {
			setIsSaving(false);
		}
	};
	
	const onInvalid = (errs) => {
		const labels = {
			project_id_fk: "Project",
			structure_type_fk: "Structure Type",
			structure_id_fk: "Structure",
			drawing_type_fk: "Drawing Type",
			approval_authority_fk: "Approval Authority",
			drawing_title: "Drawing Title",
		};
		console.log("Form validation errors:", errs);
		alert("Please fill the required field(s): " +
			Object.keys(errs).map(k => labels[k] || k).join(", "));
		window.scrollTo({ top: 0, behavior: "smooth" });
	};

	return (
		<div className={styles.container}>
			<div className="card">
				<div className="formHeading">
					<h2 className="center-align ps-relative">
						{isEdit ? "Edit Design & Drawing" : "Add Design & Drawing"}
					</h2>
				</div>
				<div className="innerPage">
					<form onSubmit={handleSubmit(isEdit ? onSubmitUpdate : onSubmitSave, onInvalid)}
						encType="multipart/form-data">

						<h6 className="d-flex justify-content-center mt-1 mb-2">Work Details</h6>

						<div className="form-row">
							{/* PROJECT */}
							<div className="form-field">
								<label>Project <span className="red">*</span></label>
								<Controller
									name="project_id_fk"
									control={control}
									rules={{ required: true }}
									render={({ field }) => (
										<Select
											{...field}
											options={projectOptions}
											classNamePrefix="react-select"
											placeholder="Select Project"
											isSearchable
											isClearable
											onChange={(selected) => {
											    field.onChange(selected);
											    const projectId = selected?.value || "";
											    fetchContractsByProject(projectId);
											    fetchStructureTypesForContract("", projectId);
											}}
										/>
									)}
								/>
								{errors.project_id_fk && <span className="red">Required</span>}
							</div>

							{/* APPROVING RAILWAY */}
							{/* APPROVING RAILWAY (fixed: SWR) */}
							<div className="form-field">
								<label>Approving Railway</label>
								<input
									type="text"
									readOnly
									tabIndex={-1}
									value="ER"
									style={{ backgroundColor: "#f1f1f1", cursor: "not-allowed" }}
								/>
							</div>
							
							{/* CONTRACT */}
							<div className="form-field">
							    <label>Contract</label>
							    <Controller
							        name="contract_id_fk"
							        control={control}
							        render={({ field }) => (
							            <Select
							                {...field}
							                options={contractOptions}
							                classNamePrefix="react-select"
							                placeholder="Select"
							                isSearchable
							                isClearable
											onChange={(selected) => {
											    field.onChange(selected);
											    fetchStructureTypesForContract(selected?.value || "", watch("project_id_fk")?.value || "");
											}}
							            />
							        )}
							    />
							</div>

						   {/* STRUCTURE TYPE */}
						   <div className="form-field">
						       <label>Structure Type <span className="red">*</span></label>
						       <Controller
						           name="structure_type_fk"
						           control={control}
						           rules={{ required: true }}
						           render={({ field }) => (
						               <Select
						                   {...field}
						                   options={structureTypeOptions}
						                   classNamePrefix="react-select"
						                   placeholder="Select Value"
						                   isSearchable
						                   isClearable
						                   onChange={(selected) => {
						                       field.onChange(selected);
						                       const contractId = watch("contract_id_fk")?.value || "";
						                       const structureType = selected?.value || "";
						                       fetchStructureIdsForContract(contractId, structureType);
						                   }}
						               />
						           )}
						       />
						       {errors.structure_type_fk && <span className="red">Required</span>}
						   </div>

							{/* STRUCTURE */}
							<div className="form-field">
								<label>Structure <span className="red">*</span></label>
								<Controller
									name="structure_id_fk"
									control={control}
									rules={{ required: true }}
									render={({ field }) => (
										<Select
											{...field}
											options={structureOptions}
											classNamePrefix="react-select"
											placeholder="Select Value"
											isSearchable
											isClearable
										/>
									)}
								/>
								{errors.structure_id_fk && <span className="red">Required</span>}
							</div>
							

							{/* CONSULTANT */}
							<div className="form-field">
								<label>Consultant</label>
								<input
									{...register("consultant_contract_id_fk")}
									type="text"
									placeholder="Enter Consultant"
								/>
							</div>

							{/* PROOF CONSULTANT */}
							<div className="form-field">
								<label>Proof Consultant</label>
								<input
									{...register("proof_consultant_contract_id_fk")}
									type="text"
									placeholder="Enter Proof Consultant"
								/>
							</div>

							{/* DRAWING TYPE */}
							<div className="form-field">
								<label>Drawing Type <span className="red">*</span></label>
								<Controller
								    name="drawing_type_fk"
								    control={control}
								    rules={{ required: true }}
								    render={({ field }) => (
								        <Select
								            {...field}
								            options={drawingTypeOptions}
								            classNamePrefix="react-select"
								            placeholder="Select Value"
								            isSearchable
											onChange={async (selected) => {
											    const hasExistingData = drawingStatusFields.some(f =>
											        String(f?.drawing_nos || "").trim() ||
											        String(f?.submitted_by_authority || "").trim() ||
											        String(f?.submitted_to_authority || "").trim()
											    );

											    if (hasExistingData) {
											        const confirmed = window.confirm(
											            "Changing Drawing Type will clear the current Drawing Status rows, since they're tied to the previous Drawing Type's approval order. Continue?"
											        );
											        if (!confirmed) return;
											    }

											    field.onChange(selected);
											    resetDrawingStatusForNewDrawingType();

											    const matrix = await fetchApprovalMatrixForDrawingType(selected?.value || "");
											    autoFillApprovalAuthority(matrix);   // <-- new
											}}
								        />
								    )}
								/>
								{errors.drawing_type_fk && <span className="red">Required</span>}
							</div>

							{/* APPROVAL AUTHORITY (auto-filled from Drawing Type, not editable) */}
							<div className="form-field">
								<label>Approval Authority <span className="red">*</span></label>
								<Controller
									name="approval_authority_fk"
									control={control}
									rules={{ required: true }}
									render={({ field }) => (
										<input
											type="text"
											readOnly
											tabIndex={-1}
											value={field.value?.label || ""}
											placeholder="Auto-filled from Drawing Type"
											style={{ backgroundColor: "#f1f1f1", cursor: "not-allowed" }}
										/>
									)}
								/>
								{errors.approval_authority_fk && <span className="red">Select a Drawing Type with an approval flow</span>}
							</div>


							<div className="form-field">
								<label>Drawing Approval Date</label>
								<input {...register("gfc_released")} type="date" />
							</div>
							<div className="form-field"></div>
							<div className="form-field"></div>
						</div>

						<h6 className="d-flex justify-content-center mt-1 mb-2">Drawing Details</h6>

						<div className="form-row">
							<div className="form-field">
								<label>Drawing Title <span className="red">*</span></label>
								<textarea
									{...register("drawing_title", { required: true })}
									onChange={(e) => setValue("drawing_title", e.target.value)}
									name="drawing_title"
									maxLength={1000}
									rows="3"
								></textarea>
								<div style={{ fontSize: "12px", color: "#555", textAlign: "right" }}>
									{watch("drawing_title")?.length || 0}/200
									{errors.drawing_title && <span className="red">Required</span>}
								</div>
							</div>
						</div>

						<div className="form-row">
							<div className="form-field">
								<label>Agency Drawing No</label>
								<input {...register("contractor_drawing_no")} type="text" placeholder="Enter Value" />
							</div>
							<div className="form-field">
								<label>ER Drawing No</label>
								<input {...register("mrvc_drawing_no")} type="text" placeholder="Enter Value" />
							</div>
							<div className="form-field">
								<label>Divisional Drawing No</label>
								<input {...register("division_drawing_no")} type="text" placeholder="Enter Value" />
							</div>
							<div className="form-field">
								<label>HQ Drawing No</label>
								<input {...register("hq_drawing_no")} type="text" placeholder="Enter Value" />
							</div>
						</div>

						{/* DRAWING STATUS */}
						<div className="row mt-1 mb-2">
						<div className="d-flex justify-content-center align-items-center gap-3 mt-1 mb-2">
						    <h6 className="mb-0">Drawing Status</h6>
						    <label style={{ marginLeft: "16px", fontWeight: "normal" }}>
						        <input
						            type="checkbox"
						            checked={showLatestOnly}
						            onChange={(e) => setShowLatestOnly(e.target.checked)}
						            style={{ marginRight: "6px" }}
						        />
						        Show Latest
						    </label>
						</div>

						<div className={`table-responsive dataTable ${styles["status-table-wrapper"]}`}>
							<table className={`table table-bordered align-middle ${styles["status-table"]}`}>
									<thead className="table-light">
										<tr>
											<th rowSpan={2} style={{ width: "150px" }}>Bridge No <span className="red">*</span></th>
											<th rowSpan={2} style={{ width: "160px", verticalAlign: "middle" }}>Stage</th>
											<th colSpan={3} className="text-center">Submitted By</th>
											<th colSpan={3} className="text-center">Submitted To</th>
											<th rowSpan={2} style={{ width: "180px", verticalAlign: "middle" }}>Purpose of Submission</th>
											<th rowSpan={2} style={{ width: "180px", verticalAlign: "middle" }}>Correspondence</th> 
											<th rowSpan={2} style={{ width: "180px", verticalAlign: "middle" }}>Remarks</th>
											<th rowSpan={2} style={{ width: "140px", verticalAlign: "middle" }}>Submitted Date</th>
											<th rowSpan={2} style={{ width: "120px", verticalAlign: "middle" }}>Upload Drawing</th>
											<th rowSpan={2} style={{ width: "120px", verticalAlign: "middle" }}>Upload Document</th>
											<th rowSpan={2} style={{ width: "80px", verticalAlign: "middle" }}>Latest</th>
											<th rowSpan={2} style={{ width: "100px", verticalAlign: "middle" }}>Action</th>
										</tr>
										<tr>
											<th style={{ width: "140px" }}>Organisation</th>
											<th style={{ width: "140px" }}>Department</th>
											<th style={{ width: "180px" }}>Official</th>

											<th style={{ width: "140px" }}>Organisation</th>
											<th style={{ width: "140px" }}>Department</th>
											<th style={{ width: "180px" }}>Official</th>
										</tr>
									</thead>
									<tbody>
										{drawingStatusFields.length > 0 ? (
											drawingStatusFields.map((item, index) => (
											    (showLatestOnly && !allStatusRows[index]?.latest) ? null : (
													<tr
														key={item.id}
														style={index !== lastIndex ? { pointerEvents: "none", opacity: 0.6, backgroundColor: "#f1f1f1" } : undefined}
														onKeyDownCapture={index !== lastIndex ? (e) => { if (e.key !== "Tab") e.preventDefault(); } : undefined}
													>
													{/* Stage */}
													<td>
													    <input
													        type="text"
													        {...register(`drawingStatusFields.${index}.drawing_nos`)}
													        className="form-control"
													        onChange={(e) => {
													            setValue(`drawingStatusFields.${index}.drawing_nos`, e.target.value);
													            checkDuplicateDrawingNos(watch("drawingStatusFields") || []);
													        }}
													    />
													    {duplicateDrawingNoIndexes.has(index) && (
													        <span className="red" style={{ fontSize: "12px", display: "block", marginTop: "2px" }}>
													            Duplicate Drawing No.
													        </span>
													    )}
													</td>

													<td>
													<select
														{...register(`drawingStatusFields.${index}.stage_fks`)}
														className="form-control"
														{...(index !== lastIndex ? { tabIndex: -1, style: { pointerEvents: "none", backgroundColor: "#f1f1f1" } } : {})}
														onChange={async (e) => {
															const val = e.target.value;
															setValue(`drawingStatusFields.${index}.stage_fks`, val);
															setValue(`drawingStatusFields.${index}.submitted_by_authority`, "");
															setValue(`drawingStatusFields.${index}.submitted_by_department`, "");
															setValue(`drawingStatusFields.${index}.submitted_by_official`, "");
															setValue(`drawingStatusFields.${index}.submitted_to_authority`, "");
															setValue(`drawingStatusFields.${index}.submitted_to_department`, "");
															setValue(`drawingStatusFields.${index}.submitted_to_official`, "");
															const matrix = approvalMatrixList.length ? approvalMatrixList : await fetchApprovalMatrixForDrawingType();
															loadOrganizations(index, getValues("drawingStatusFields"), matrix || []);
														}}
													>
														<option value="">Select</option>
														{getAllowedStages(allStatusRows, index).map(opt => (
															<option key={opt.value} value={opt.value}>{opt.label}</option>
														))}
													</select>
													</td>

													<td>
														{/* <select
															{...register(`drawingStatusFields.${index}.submitted_by_authority`)}
															className="form-control"
														>
															<option value="">Select</option>
															{authorityOptions?.map((item) => (
																<option key={item.value} value={item.value}>
																	{item.label}
																</option>
															))}
														</select> */}

														<select
															className="form-control"
															value={watch(`drawingStatusFields.${index}.submitted_by_authority`) || ""}
															onChange={(e) => {
															    const value = e.target.value;
															    setValue(`drawingStatusFields.${index}.submitted_by_authority`, value);
															    setValue(`drawingStatusFields.${index}.submitted_by_official`, "");
															    setValue(`drawingStatusFields.${index}.submitted_by_department`, "");
															    loadDepartments(value, index, "BY");   // Organisation only loads 
															}}
														>
															<option value="">Select</option>
															{(submittedByOrganizations[index] || []).map(opt => (
																<option key={opt.value} value={opt.value}>{opt.label}</option>
															))}
														</select>
													</td>

													<td>
													    <select
													        className="form-control"
													        value={watch(`drawingStatusFields.${index}.submitted_by_department`) || ""}
													        onChange={(e) => {
													            const value = e.target.value;
													            setValue(`drawingStatusFields.${index}.submitted_by_department`, value);
													            setValue(`drawingStatusFields.${index}.submitted_by_official`, "");
													            loadOfficials(value, index, "BY");
													        }}
													    >
													        <option value="">Select</option>
													        {(submittedByDepartments[index] || []).map(opt => (
													            <option key={opt.value} value={opt.value}>{opt.label}</option>
													        ))}
													    </select>
													</td>

													<td>

														<select
															{...register(
																`drawingStatusFields.${index}.submitted_by_official`
															)}
															className="form-control"
														>

															<option value="">
																Select
															</option>

															{(submittedByOfficials[index] || []).map(option => (

															<option
																key={option.value}
																value={option.value}
															>
																{option.label}
															</option>
															))}
														</select>

													</td>

													<td>
													    <select
													        className="form-control"
													        value={watch(`drawingStatusFields.${index}.submitted_to_authority`) || ""}
													        onChange={(e) => {
													            const value = e.target.value;
													            setValue(`drawingStatusFields.${index}.submitted_to_authority`, value);
													            setValue(`drawingStatusFields.${index}.submitted_to_official`, "");
													            setValue(`drawingStatusFields.${index}.submitted_to_department`, "");
													            loadDepartments(value, index, "TO");
													        }}
													    >
													        <option value="">Select</option>
													        {(submittedToOrganizations[index] || []).map(opt => (
													            <option key={opt.value} value={opt.value}>{opt.label}</option>
													        ))}
													    </select>
													</td>
													
													<td>
													    <select
													        className="form-control"
													        value={watch(`drawingStatusFields.${index}.submitted_to_department`) || ""}
													        onChange={(e) => {
													            const value = e.target.value;
													            setValue(`drawingStatusFields.${index}.submitted_to_department`, value);
													            setValue(`drawingStatusFields.${index}.submitted_to_official`, "");
													            loadOfficials(value, index, "TO");
													        }}
													    >
													        <option value="">Select</option>
													        {(submittedToDepartments[index] || []).map(opt => (
													            <option key={opt.value} value={opt.value}>{opt.label}</option>
													        ))}
													    </select>
													</td>

													{/* Purpose of Submission */}
													<td>

														<select
															{...register(
																`drawingStatusFields.${index}.submitted_to_official`
															)}
															className="form-control"
														>

															<option value="">
																Select
															</option>

															{(submittedToOfficials[index] || []).map(option => (
																<option
																	key={option.value}
																	value={option.value}
																>
																	{option.label}
																</option>
																))}

														</select>

													</td>

													<td>
													<select
													    className="form-control"
													    value={watch(`drawingStatusFields.${index}.submssion_purposes`) || ""}
														onChange={(e) => {
															const v = e.target.value;
															if (allStatusRows[index]?.stage_fks === "Approval" && v !== "" && v !== "Approved") {
																alert("For Approval stage, Purpose of Submission must be 'Approved'. Otherwise change the Stage to Review.");
																return;
															}
															setValue(`drawingStatusFields.${index}.submssion_purposes`, v);
														}}
													>
													    <option value="">Select</option>
													    {submissionPurposeOptions.map(opt => (
													        <option key={opt.value} value={opt.value}>{opt.label}</option>
													    ))}
													</select>
													</td>
													
													{/* Correspondence — new */}
													<td>
													    <input
													        type="text"
													        className="form-control"
															readOnly={index !== lastIndex}
															{...(index !== lastIndex ? { tabIndex: -1, style: { pointerEvents: "none", backgroundColor: "#f1f1f1" } } : {})}
													        value={watch(`drawingStatusFields.${index}.correspondence`) || ""}
													        onChange={(e) => setValue(`drawingStatusFields.${index}.correspondence`, e.target.value)}
													    />
													</td>

													{/* Remarks */}
													<td>
													<input
													    type="text"
													    className="form-control"
													    value={watch(`drawingStatusFields.${index}.remarkss`) || ""}
													    onChange={(e) => setValue(`drawingStatusFields.${index}.remarkss`, e.target.value)}
													/>
													</td>

													{/* Submitted Date */}
													<td style={{ width: "130px" }}>
														<input
															type="date"
															{...register(`drawingStatusFields.${index}.submitted_dates`)}
															className="form-control"
															style={{ padding: "4px 6px", fontSize: "13px" }}
														/>
													</td>

													{/* Upload File */}
													<td>
														<div className={styles["file-upload-wrapper"]}>
															<label htmlFor={`status-file-${index}`} className={styles["file-upload-label-icon"]} style={{ display: index !== lastIndex ? "none" : undefined }}>
																<RiAttachment2 size={20} style={{ marginRight: "6px" }} />
															</label>

															<input
																id={`status-file-${index}`}
																type="file"
																{...register(`drawingStatusFields.${index}.uploadFiles`)}
																className={styles["file-upload-input"]}
															/>

															{watch(`drawingStatusFields.${index}.uploadFiles`)?.[0]?.name ? (
															    <p>{watch(`drawingStatusFields.${index}.uploadFiles`)[0].name}</p>
															) : watch(`drawingStatusFields.${index}.uploadFileNames`) ? (
															    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
															        <a
															           href={`${API_BASE_URL}/DESIGN_STATUS_FILES/${watch(`drawingStatusFields.${index}.uploadFileNames`)}`}
															            target="_blank"
															            rel="noopener noreferrer"
															            style={{ color: "blue", textDecoration: "underline" }}
															        >
															            {watch(`drawingStatusFields.${index}.uploadFileNames`)}
															        </a>
																	{isCadFile(watch(`drawingStatusFields.${index}.uploadFileNames`)) &&
																	 String(watch(`drawingStatusFields.${index}.submitted_to_official`)) === String(getLoggedInUserId()) && (
																	    <button
																	        type="button"
																	        className="btn btn-sm btn-outline-primary"
																	        onClick={() => handleReviewClick(watch(`drawingStatusFields.${index}.uploadFileNames`))}
																	    >
																	        Review
																	    </button>
																	)}
															    </div>
															) : null}
														</div>
													</td>
													
													{/* Upload File 2 */}
													<td>
														<div className={styles["file-upload-wrapper"]}>
															<label htmlFor={`status-file2-${index}`} className={styles["file-upload-label-icon"]} style={{ display: index !== lastIndex ? "none" : undefined }}>
																<RiAttachment2 size={20} style={{ marginRight: "6px" }} />
															</label>

															<input
																id={`status-file2-${index}`}
																type="file"
																{...register(`drawingStatusFields.${index}.uploadFiles2`)}
																className={styles["file-upload-input"]}
															/>

															{watch(`drawingStatusFields.${index}.uploadFiles2`)?.[0]?.name ? (
																<p>{watch(`drawingStatusFields.${index}.uploadFiles2`)[0].name}</p>
															) : watch(`drawingStatusFields.${index}.uploadFileNames2`) ? (
																<a
																	href={`${API_BASE_URL}/DESIGN_STATUS_DOCUMENTS/${watch(`drawingStatusFields.${index}.uploadFileNames2`)}`}
																	target="_blank"
																	rel="noopener noreferrer"
																	style={{ color: "blue", textDecoration: "underline" }}
																>
																	{watch(`drawingStatusFields.${index}.uploadFileNames2`)}
																</a>
															) : null}
														</div>
													</td>

													{/* ✅ FIXED: Latest checkbox — uses both register + checked + custom onChange */}
													<td className="text-center" style={{ width: "80px", pointerEvents: "auto" }}>
													    <input
													        type="checkbox"
													        checked={!!allStatusRows[index]?.latest}
													        disabled={latestRowIndex !== -1 && latestRowIndex !== index}
													        onChange={(e) => {
													            const checked = e.target.checked;
													            drawingStatusFields.forEach((_, i) => {
													                setValue(`drawingStatusFields.${i}.latest`, false, { shouldDirty: true });
													            });
													            if (checked) {
													                setValue(`drawingStatusFields.${index}.latest`, true, { shouldDirty: true });
													            }
													        }}
													        style={{
													            cursor: (latestRowIndex !== -1 && latestRowIndex !== index) ? "not-allowed" : "pointer",
													            opacity: (latestRowIndex !== -1 && latestRowIndex !== index) ? 0.4 : 1,
													        }}
													    />
													</td>

													{/* Remove */}
													<td className="text-center d-flex align-center justify-content-center">
													<button
														type="button"
														className="btn btn-outline-danger"
														style={{ display: (index === lastIndex && item.isNew) ? undefined : "none" }}
														onClick={() => {
															removeDrawingStatus(index);
															clearRowCaches(index);
															if (drawingStatusFields.length === 1) {
																appendDrawingStatus(blankStatusRow());
															}
														}}
													>
														<MdOutlineDeleteSweep size={26} />
													</button>
													</td>
												</tr>
												)
											))
										) : (
											<tr>
												<td colSpan="7" className="text-center text-muted">
													No Drawing Status rows added yet.
												</td>
											</tr>
										)}
									</tbody>
								</table>
							</div>

							{/* ✅ FIXED: Add Row Button now includes remarkss and uploadFileNames */}
							{!finalApprovalReached && (
							    <div className="d-flex align-center justify-content-center mt-1">
							        <button
							            type="button"
							            className="btn-2 btn-green"
							            onClick={addNextStatusRow}
							        >
							            <BiListPlus size={20} />
							        </button>
							    </div>
							)}
							{errors.drawingStatusFields && (
								<span className="red">Please fill all required Drawing Status fields.</span>
							)}
						</div>

						{/* Revision Details */}
						{/* <div className="row mt-1 mb-2">
							<h6 className="d-flex justify-content-center mt-1 mb-2">Revision Details</h6>

							<div className="table-responsive dataTable">
								<table className="table table-bordered align-middle">
									<thead className="table-light">
										<tr>
											<th style={{ width: "150px" }}>Revision No.</th>
											<th style={{ width: "150px" }}>Drawing No. <span className="red">*</span></th>
											<th style={{ width: "150px" }}>Correspondence Letter No. <span className="red">*</span></th>
											<th style={{ width: "150px" }}>Revision Date <span className="red">*</span></th>
											<th style={{ width: "150px" }}>Revision Status <span className="red">*</span></th>
											<th style={{ width: "180px" }}>Remarks</th>
											<th style={{ width: "180px" }}>Upload File <span className="red">*</span></th>
											<th style={{ width: "100px" }}>Current</th>
											<th style={{ width: "100px" }}>Action</th>
										</tr>
									</thead>
									<tbody>
										{revisionDetailsFields.length > 0 ? (
											revisionDetailsFields.map((item, index) => (
												<tr key={item.id}>
													<td>
														<span className="form-control-static">
															{isEdit
																? (watch(`revisionDetailsFields.${index}.revisions`) || item.revisions)
																: `R${index + 1}`}
														</span>
														<input
															type="hidden"
															{...register(`revisionDetailsFields.${index}.revisions`)}
															value={
																isEdit
																	? (watch(`revisionDetailsFields.${index}.revisions`) || item.revisions)
																	: `R${index + 1}`
															}
															readOnly
														/>
													</td>
													<td>
														<input
															type="text"
															{...register(`revisionDetailsFields.${index}.drawing_nos`)}
															className="form-control"
														/>
														{errors.revisionDetailsFields?.[index]?.drawing_nos && (
															<span className="red">
																{errors.revisionDetailsFields[index].drawing_nos.message}
															</span>
														)}
													</td>
													<td>
														<input
															type="text"
															{...register(`revisionDetailsFields.${index}.correspondence_letter_nos`)}
															className="form-control"
														/>
														{errors.revisionDetailsFields?.[index]?.correspondence_letter_nos && (
															<span className="red">
																{errors.revisionDetailsFields[index].correspondence_letter_nos.message}
															</span>
														)}
													</td>
													<td>
														<input
															type="date"
															{...register(`revisionDetailsFields.${index}.revision_dates`)}
															className="form-control"
														/>
														{errors.revisionDetailsFields?.[index]?.revision_dates && (
															<span className="red">
																{errors.revisionDetailsFields[index].revision_dates.message}
															</span>
														)}
													</td>
													<td>
														<select
															{...register(`revisionDetailsFields.${index}.revision_status`)}
															className="form-control"
															defaultValue={item.revision_status || ""}
														>
															<option value="">Select Status</option>
															{revisionStatusOptions.map((opt) => (
																<option key={opt.value} value={opt.value}>
																	{opt.label}
																</option>
															))}
														</select>
														{errors.revisionDetailsFields?.[index]?.revision_status && (
															<span className="red">
																{errors.revisionDetailsFields[index].revision_status.message}
															</span>
														)}
													</td>

													<td>
														<input
															type="text"
															{...register(`revisionDetailsFields.${index}.remarkss`)}
															className="form-control"
														/>
													</td>
													<td>
														<div className={styles["file-upload-wrapper"]}>
															<label htmlFor={`file-${index}`} className={styles["file-upload-label-icon"]}>
																<RiAttachment2 size={20} style={{ marginRight: "6px" }} />
															</label>

															<input
																id={`file-${index}`}
																type="file"
																{...register(`revisionDetailsFields.${index}.uploadFiles`)}
																className={styles["file-upload-input"]}
															/>

															{watch(`revisionDetailsFields.${index}.uploadFiles`)?.[0]?.name ? (
																<p>{watch(`revisionDetailsFields.${index}.uploadFiles`)[0].name}</p>
															) : watch(`revisionDetailsFields.${index}.uploadFileNames`) ? (
																<p>
																	<a
																		href={`${API_BASE_URL}/DESIGN_REVISION_FILES/${watch(`revisionDetailsFields.${index}.uploadFileNames`)}`}
																		target="_blank"
																		rel="noopener noreferrer"
																		style={{ color: "blue", textDecoration: "underline" }}
																	>
																		{watch(`revisionDetailsFields.${index}.uploadFileNames`)}
																	</a>
																</p>
															) : null}
														</div>
													</td>

													<td>
														<input
															type="checkbox"
															{...register(`revisionDetailsFields.${index}.current`)}
															className="form-control"
														/>
													</td>
													<td className="text-center d-flex align-center justify-content-center">
														<button
															type="button"
															className="btn btn-outline-danger"
															onClick={() => removeRevisionDetails(index)}
														>
															<MdOutlineDeleteSweep size="26" />
														</button>
													</td>
												</tr>
											))
										) : (
											<tr>
												<td colSpan="9" className="text-center text-muted">
													No Revision Details Rows Added yet.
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
										appendRevisionDetails({
											revisions: `R${revisionDetailsFields.length + 1}`,
											drawing_nos: "",
											correspondence_letter_nos: "",
											revision_dates: "",
											revision_status: "",
											remarkss: "",
											uploadFileNames: "",
											current: "",
										})
									}
								>
									<BiListPlus size="24" />
								</button>
							</div>
						</div> */}

						<div className="form-row">
							<div className="form-field">
								<label>Remarks:</label>

								<textarea
									{...register("remarks")}
									onChange={(e) => setValue("remarks", e.target.value)}
									maxLength={1000}
									rows={3}
								></textarea>

								<div style={{ fontSize: "12px", color: "#555", textAlign: "right" }}>
									{watch("remarks")?.length || 0}/1000
								</div>
							</div>
						</div>

						{/* Buttons */}
						<div className="form-post-buttons">
						<button 
							type="submit" 
							className="btn btn-primary"
							disabled={isSaving}
						>
							{isSaving ? "Saving.." : (isEdit ? "Update" : "Save")}
						</button>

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
			<Outlet />
		</div>
	);
}