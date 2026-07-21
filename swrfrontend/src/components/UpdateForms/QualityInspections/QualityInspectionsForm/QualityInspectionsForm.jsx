import React, { useState, useEffect, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Select from "react-select";
import styles from "./QualityInspectionsForm.module.css";
import { API_BASE_URL } from "../../../../config";
import { RiAttachment2 } from "react-icons/ri";
import api from "../../../../api/axiosInstance";


const BASE = `${API_BASE_URL}/quality-inspection`;


// ── Helper: fetch JSON ────────────────────────────────────────────────────────
const fetchJSON = async (url) => {
	const res = await fetch(url, { credentials: "include" });
	return res.json();
};

// ── Helper: map list to react-select options ──────────────────────────────────
const toOptions = (list = [], valueKey, labelKey) =>
	list.map((item) => ({ value: item[valueKey], label: item[labelKey] }));

// ── Empty table row ─────────────────────────────
const emptyRow = () => ({

	// Hidden Backend IDs
	qualityNcrId: null,

	testParameterId: null,

	// Grouping keys
	categoryId: null,
	categoryLabel: "",
	subCategoryId: null,
	subCategoryLabel: "",

	// Display Fields
	parameter: "",

	acceptanceCriteria: "",

	uom: "",

	frequency: "",

	result: "",

	passFail: null,

	ncrRequired: null,

	// Reinspection
	reinspectedOn: "",

	finalResult: "",

	finalPassFail: null,

	// Files
	file: null,

	existingFileName: null,

	fileId: null

});




const PASS_FAIL_OPTIONS = [
	{ value: "Pass", label: "Pass" },
	{ value: "Fail", label: "Fail" },
];

const YES_NO_OPTIONS = [
	{ value: "Yes", label: "Yes" },
	{ value: "No", label: "No" },
];

export default function QualityInspectionsForm() {

	const navigate = useNavigate();
	const { inspection_id } = useParams();

	const inspId = inspection_id;

	const isEdit = Boolean(inspId);
	
	const [inspectionData, setInspectionData] = useState(null);

	// ── Dropdown options ──────────────────────────────────────────────────────
	const [projectOptions, setProjectOptions] = useState([]);
	const [sectionOptions, setSectionOptions] = useState([]);
	const [contractOptions, setContractOptions] = useState([]);
	const [structureTypeOptions, setStructureTypeOptions] = useState([]);
	const [structureOptions, setStructureOptions] = useState([]);
	const [itemOptions, setItemOptions] = useState([]);
	const [inspTypeOptions, setInspTypeOptions] = useState([]);
	const [categoryOptions, setCategoryOptions] = useState([]);
	// subCategoryOptionsMap: { [categoryId]: options[] } — used internally
	// subCategoryGroupedOptions: react-select grouped options array for the single dropdown
	const [subCategoryOptionsMap, setSubCategoryOptionsMap] = useState({});
	const [subCategoryGroupedOptions, setSubCategoryGroupedOptions] = useState([]);

	// ── Selected values ───────────────────────────────────────────────────────
	const [selectedProject, setSelectedProject] = useState(null);
	const [selectedSection, setSelectedSection] = useState(null);
	const [selectedContract, setSelectedContract] = useState(null);
	const [selectedStructureType, setSelectedStructureType] = useState(null);
	const [selectedStructure, setSelectedStructure] = useState(null);
	const [selectedItem, setSelectedItem] = useState(null);
	const [selectedInspType, setSelectedInspType] = useState(null);
	// Multi-select: arrays
	const [selectedCategories, setSelectedCategories] = useState([]);
	// Single flat array of all selected sub-categories across all categories
	const [selectedSubCategories, setSelectedSubCategories] = useState([]);
	const [isCorrectionRequired, setIsCorrectionRequired] = useState("No");

	// ── Form fields ───────────────────────────────────────────────────────────
	const [inspectedBy, setInspectedBy] = useState("");
	// ── Table rows ────────────────────────────────────────────────────────────
	const [inspectionRows, setInspectionRows] = useState([emptyRow()]);

	// ── Loading states ────────────────────────────────────────────────────────
	const [loadingParams, setLoadingParams] = useState(false);
	const [isSaving, setIsSaving] = useState(false);
	const [fieldErrors, setFieldErrors] = useState({});
	const [ncrCompliance, setNcrCompliance] = useState("");
	const [isLoadingData,setLoadingData] = useState(false);


	const userType =
		(
			localStorage.getItem("userTypeFk") || ""
		).trim().toLowerCase();


	// CONTRACTOR SIDE
	const isContractorSideAccess =

		userType === "contractor" ||

		userType === "contractor rep";


	// ENGINEER SIDE
	const isEngineerSideAccess =

		userType === "hod" ||

		userType === "dyhod" ||

		userType === "officers ( jr./sr. scale )";


	// ROLE
	const userRole =
		(
			localStorage.getItem("userRoleNameFk") || ""
		).trim().toLowerCase();

	// ADMIN
	const isAdmin =
		userRole === "it admin";

	const [inspectionStatus, setInspectionStatus] = useState("");
	const [databaseInspectionStatus, setdatabaseInspectionStatus] = useState("");
	// BASIC DETAILSsetInspectionStatus
	const [lotNo, setLotNo] = useState("");
	const [location, setLocation] = useState("");

	const [inspectionId, setInspectionId] = useState("");
	const [inspectionNo, setInspectionNo] = useState("");

	const [ncrComplaince, setNcrComplaince] = useState("");

	// NCR DETAILS
	const [correctiveActionReqd, setCorrectiveActionReqd] = useState("");
	const [actionTargetDate, setActionTargetDate] = useState("");

	const [correctiveActionTaken, setCorrectiveActionTaken] = useState("");
	const [comments, setComments] = useState("");

	const [complianceDate, setComplianceDate] = useState("");

	// FINAL CLOSURE
	const [closedDate, setClosedDate] = useState("");


	const [finalAttachment, setFinalAttachment] = useState(null);

	const STATUS = {

		DRAFT: "Draft",

		PASSED: "Passed",

		FAILED: "Failed",

		NCR_RAISED: "NCR Raised",
		
		RECTIFICATION_PENDING: "Rectification Pending",
		
		RECTIFICATION_OVERDUE: "Rectification Overdue",

		NCR_OVERDUE: "NCR Overdue",

		NCR_COMPLIANCE_SUBMITTED:
			"NCR-Compliance Submitted",
		RECTIFICATION_SUBMITTED: "Rectification Submitted",

		RE_INSPECTION_PENDING:
			"Re-Inspection Pending"
	};


	const currentStage = {

		[STATUS.DRAFT]: 1,

		[STATUS.NCR_RAISED]: 3,
		
		[STATUS.RECTIFICATION_PENDING]: 3,

		[STATUS.NCR_OVERDUE]: 3,

		[STATUS.NCR_COMPLIANCE_SUBMITTED]: 4,
		
		[STATUS.RECTIFICATION_SUBMITTED]: 4,

		[STATUS.RE_INSPECTION_PENDING]: 4,

		[STATUS.PASSED]: 5,

		[STATUS.FAILED]: 5
	};


	const isNcrFlow =
		ncrComplaince?.toLowerCase() === "yes";


	const isNcrRequired = inspectionRows.some(
		row => row.ncrRequired?.value === "Yes"
	);
	
	const isAnyFail = inspectionRows.some(
		row => row.passFail?.value === "Fail"
	);
	
	const activateReinspection = isNcrRequired || isAnyFail ;
	
	useEffect(() => {

		if (isNcrRequired) {
			setIsCorrectionRequired("Yes");
		}

	}, [isNcrRequired]);
	

	


	const currentStep =
		currentStage[
		inspectionStatus || STATUS.DRAFT
		];


	const uiStage = (() => {
		
		// ==================================================
			// DIRECT PASS (NO NCR FLOW)
			// ==================================================
		 
			if (
				inspectionStatus === STATUS.PASSED &&
				ncrCompliance?.toLowerCase() === "no"
			) {
		 
				return 1;
			}
		 
			// ==================================================
			// STEP 2 DURING INITIAL INSPECTION
			// ==================================================

		// STEP 2 during initial inspection
		if (
			currentStep === 1 &&
			(
				isNcrRequired ||
				isNcrFlow ||
				isCorrectionRequired === "Yes"
			)
		) {

			return 2;

		}

		return currentStep;

	})();
	
	
	const isFinished =

	  databaseInspectionStatus === STATUS.PASSED ||

	  databaseInspectionStatus === STATUS.FAILED;



	  const validateForm = (isSubmit = false) => {

	  	const fieldErrors = {
	  		project: "",
	  		section: "",
	  		contract: "",
	  		structureType: "",
	  		structure: "",
	  		item: "",
	  		inspType: "",
	  		categories: "",
	  		subCategories: "",
	  		location: "",
		lotBatchNo:"",
	  		correctiveActionReqd: "",
	  		actionTargetDate: "",
	  		correctiveActionTaken: "",
	  		complianceDate: "",
	  		closedDate: "",
	  		tableRows: {}
	  	};

	  	let hasErrors = false;

	  	// FIRST INVALID FIELD FOCUS
	  	let firstInvalidSelector = null;

	  	// ─────────────────────────────────────────────
	  	// BASIC FIELDS
	  	// ─────────────────────────────────────────────

	  	if (!selectedProject) {

	  		fieldErrors.project = "Project is required";

	  		if (!firstInvalidSelector) {
	  			firstInvalidSelector =
	  				".project-select .react-select__control";
	  		}

	  		hasErrors = true;
	  	}

	  	if (!selectedSection) {

	  		fieldErrors.section = "Section is required";

	  		if (!firstInvalidSelector) {
	  			firstInvalidSelector =
	  				".section-select .react-select__control";
	  		}

	  		hasErrors = true;
	  	}

	  	if (!selectedContract) {

	  		fieldErrors.contract = "Contract is required";

	  		if (!firstInvalidSelector) {
	  			firstInvalidSelector =
	  				".contract-select .react-select__control";
	  		}

	  		hasErrors = true;
	  	}

	  	if (!selectedStructureType) {

	  		fieldErrors.structureType =
	  			"Structure Type is required";

	  		if (!firstInvalidSelector) {
	  			firstInvalidSelector =
	  				".structure-type-select .react-select__control";
	  		}

	  		hasErrors = true;
	  	}

	  	if (!selectedStructure) {

	  		fieldErrors.structure =
	  			"Structure is required";

	  		if (!firstInvalidSelector) {
	  			firstInvalidSelector =
	  				".structure-select .react-select__control";
	  		}

	  		hasErrors = true;
	  	}

	  	if (!selectedItem) {

	  		fieldErrors.item =
	  			"Item is required";

	  		if (!firstInvalidSelector) {
	  			firstInvalidSelector =
	  				".item-select .react-select__control";
	  		}

	  		hasErrors = true;
	  	}

	  	if (!selectedInspType) {

	  		fieldErrors.inspType =
	  			"Inspection Type is required";

	  		if (!firstInvalidSelector) {
	  			firstInvalidSelector =
	  				".insp-type-select .react-select__control";
	  		}

	  		hasErrors = true;
	  	}

	  	if (!selectedCategories || selectedCategories.length === 0) {

	  		fieldErrors.categories =
	  			"At least one Category is required";

	  		if (!firstInvalidSelector) {
	  			firstInvalidSelector =
	  				".category-select .react-select__control";
	  		}

	  		hasErrors = true;
	  	}

	  	if (selectedCategories.length > 0 && selectedSubCategories.length === 0) {

	  		fieldErrors.subCategories =
	  			"At least one Sub-Category is required";

	  		hasErrors = true;
	  	}


	  	// ─────────────────────────────────────────────
	  	// TABLE VALIDATION
	  	// ─────────────────────────────────────────────

		if (isSubmit) {
			
			if (!location?.trim()) {

				fieldErrors.location =
					"Location is required";

				if (!firstInvalidSelector) {
					firstInvalidSelector =
						".location-input";
				}

				hasErrors = true;
			}


			if (!lotNo?.trim()) {

				fieldErrors.lotBatchNo =
					"Lot/Batch No. is required";

				if (!firstInvalidSelector) {
					firstInvalidSelector =
						".lotbatch-input";
				}
				hasErrors = true;
			}
				
	  	inspectionRows.forEach((row, index) => {

	  		fieldErrors.tableRows[index] = {};

	  		if (!row.result?.trim()) {

	  			fieldErrors.tableRows[index].result =
	  				"Required";

	  			hasErrors = true;
	  		}

	  		if (!row.passFail) {

	  			fieldErrors.tableRows[index].passFail =
	  				"Required";

	  			hasErrors = true;
	  		}

	  		if (!row.ncrRequired) {

	  			fieldErrors.tableRows[index].ncrRequired =
	  				"Required";

	  			hasErrors = true;
	  		}
	  	});
		}

	  	// ─────────────────────────────────────────────
	  	// SUBMIT VALIDATIONS
	  	// ─────────────────────────────────────────────

	  	if (isSubmit) {

	  		// NCR RAISED or Clarification required(Optional)  
	  		if (isCorrectionRequired === "Yes") {

	  			if (!correctiveActionReqd?.trim()) {

	  				fieldErrors.correctiveActionReqd =
	  					"Corrective Action Required is required";

	  				if (!firstInvalidSelector) {
	  					firstInvalidSelector =
	  						".corrective-action-required";
	  				}

	  				hasErrors = true;
	  			}

	  			if (!actionTargetDate) {

	  				fieldErrors.actionTargetDate =
	  					"Target Date is required";

	  				if (!firstInvalidSelector) {
	  					firstInvalidSelector =
	  						".target-date";
	  				}

	  				hasErrors = true;
	  			}
	  		}
			


	  		// NCR COMPLIANCE
	  		if (
	  			inspectionStatus === STATUS.NCR_RAISED ||
	  			inspectionStatus === STATUS.NCR_OVERDUE || 
				inspectionStatus === STATUS.RECTIFICATION_PENDING ||
				inspectionStatus === STATUS.RECTIFICATION_OVERDUE
	  		) {

	  			if (!correctiveActionTaken?.trim()) {

	  				fieldErrors.correctiveActionTaken =
	  					"Corrective Action Taken is required";

	  				if (!firstInvalidSelector) {
	  					firstInvalidSelector =
	  						".corrective-action-taken";
	  				}

	  				hasErrors = true;
	  			}

	  			if (!complianceDate) {

	  				fieldErrors.complianceDate =
	  					"Compliance Date is required";

	  				if (!firstInvalidSelector) {
	  					firstInvalidSelector =
	  						".compliance-date";
	  				}

	  				hasErrors = true;
	  			}
	  		}

	  		// REINSPECTION
	  		if (inspectionStatus === STATUS.RECTIFICATION_SUBMITTED ||
						inspectionStatus === STATUS.RECTIFICATION_OVERDUE ||
					inspectionStatus === STATUS.RE_INSPECTION_PENDING || 
						inspectionStatus === STATUS.NCR_COMPLIANCE_SUBMITTED ) {

	  			inspectionRows.forEach((row, index) => {

	  				if (row.ncrRequired?.value === "Yes" || row.passFail?.value === "Fail") {

	  					if (!row.reinspectedOn) {

	  						fieldErrors.tableRows[index].reinspectedOn =
	  							"Required";

	  						hasErrors = true;
	  					}

	  					if (!row.finalResult?.trim()) {

	  						fieldErrors.tableRows[index].finalResult =
	  							"Required";

	  						hasErrors = true;
	  					}

	  					if (!row.finalPassFail) {

	  						fieldErrors.tableRows[index].finalPassFail =
	  							"Required";

	  						hasErrors = true;
	  					}
	  				}
	  			});

	  			if (!closedDate) {

	  				fieldErrors.closedDate =
	  					"Closed Date is required";

	  				if (!firstInvalidSelector) {
	  					firstInvalidSelector =
	  						".closed-date";
	  				}

	  				hasErrors = true;
	  			}
	  		}
	  	}

	  	// ─────────────────────────────────────────────
	  	// SET ERRORS
	  	// ─────────────────────────────────────────────

	  	setFieldErrors(fieldErrors);

	  	// ─────────────────────────────────────────────
	  	// FOCUS FIRST INVALID FIELD
	  	// ─────────────────────────────────────────────

	  	if (firstInvalidSelector) {

	  		setTimeout(() => {

	  			const element =
	  				document.querySelector(firstInvalidSelector);

	  			element?.scrollIntoView({
	  				behavior: "smooth",
	  				block: "center"
	  			});

	  			element?.focus();

	  		}, 100);
	  	}

	  	return !hasErrors;
	  };

	const handleSubmit = async () => {

		// Validate form before submit
		const isValid = validateForm(true);

		if (!isValid) {

			return;
		}

		let status = "";

		// STEP 4 -> REINSPECTION
		if (
			inspectionStatus === STATUS.NCR_COMPLIANCE_SUBMITTED ||
			inspectionStatus === STATUS.RE_INSPECTION_PENDING ||
			inspectionStatus === STATUS.RECTIFICATION_SUBMITTED
		) {

			const anyReFail = inspectionRows.some(
				row => row.finalPassFail?.value === "Fail"
			);

			status = anyReFail
				? STATUS.FAILED
				: STATUS.PASSED;
		}

		// STEP 3 submission -> CONTRACTOR COMPLIANCE
		else if (
			inspectionStatus === STATUS.NCR_RAISED ||
			inspectionStatus === STATUS.NCR_OVERDUE
		) {

			status = STATUS.NCR_COMPLIANCE_SUBMITTED;
		}
		
		// STEP 3 submission -> CONTRACTOR COMPLIANCE
		else if (
			inspectionStatus === STATUS.RECTIFICATION_PENDING ||
			inspectionStatus === STATUS.RECTIFICATION_OVERDUE
		) {
			status = STATUS.RECTIFICATION_SUBMITTED;
		}

		// STEP 1 -> INITIAL INSPECTION
		else {

			const isNcrRequired = inspectionRows.some(
				row => row.ncrRequired?.value === "Yes"
			);

			const hasRectificationDetails =
				correctiveActionReqd?.trim() &&
				actionTargetDate;

			if (isNcrRequired) {

				status = STATUS.NCR_RAISED;

			}
			else if (hasRectificationDetails) {

				status = STATUS.RECTIFICATION_PENDING;

			}
			else {
				status = STATUS.PASSED;
			}
		}

		console.log(
			"Current Stage : ",
			currentStage[status]
		);

		await saveInspection(status);
	};


	const handleSave = async () => {

		// Validate basic fields for draft
		const isValid = validateForm(false);

		if (!isValid) {

			return;
		}

		console.log(
			"Current Stage : ",
			currentStage[STATUS.DRAFT]
		);

		await saveInspection(STATUS.DRAFT);
	};

	const saveInspection = async (status) => {
		
		
		const step = (() => {

		  // STEP 5 -> if closed date is there in the formdata then it has ncr Compliance true. (Not Directly Passed)
		  if (
		    closedDate &&
		    (
		      status === STATUS.PASSED ||
		      status === STATUS.FAILED
		    )
		  ) {

		    return 5;

		  }
		   

		  // Contractor submition time handling the step
		  if (
		    status === STATUS.NCR_COMPLIANCE_SUBMITTED ||
		    status === STATUS.RE_INSPECTION_PENDING ||
			status === STATUS.RECTIFICATION_SUBMITTED
		  ) {

		    return 4;

		  }

		  // step 2 will be handle in ui while step 1 is ongoing and direct jumping to step 3
		  if (
		    status === STATUS.NCR_RAISED ||
		    status === STATUS.NCR_OVERDUE ||
			status === STATUS.RECTIFICATION_PENDING
		  ) {

		    return 3;

		  }

		  // if saved as draft or Direct Submission fallback
		  return 1;

		})();
		
		
			
		const formData = new FormData();

		formData.append("inspection_id", inspectionId || "");
		formData.append("inspection_no", inspectionNo || "");
		formData.append("contract_id_fk", selectedContract?.value || "");
		formData.append("inspection_status", status);
		formData.append("inspection_step", step);
		formData.append("submitted_via", "WEB");
		
		
		if (uiStage === 1 || uiStage === 2) {

		formData.append("project_id_fk", selectedProject?.value || "");
		
		formData.append("section_id_fk", selectedSection?.value || "");
		
		formData.append("structure_type_fk", selectedStructureType?.value || "");

		formData.append("structure_id_fk", selectedStructure?.value || "");
		
		formData.append("structure_name", selectedStructure?.label || "");
		
		formData.append("item_id_fk", selectedItem?.value || "");
		
		formData.append("item_name", selectedItem?.label || "");
		
		formData.append("item_code", selectedItem?.itemCode || "");


		formData.append("type_id_fk", selectedInspType?.value || "");

		// Multi-select: send first selected category/sub-category for backward compat,
		// or join all if backend supports it
		formData.append("category_id_fk", selectedCategories.map(c => c.value).join(",") || "");

		const allSubCats = selectedSubCategories.map(sc => sc.value);
		formData.append("sub_category_id_fk", allSubCats.join(",") || "");

		formData.append("location", location || "");

		formData.append("lot_no", lotNo || "");
		
		formData.append(
			"is_correction_required",
			isCorrectionRequired || ""
		);
		
		
			if (isCorrectionRequired === "Yes") {

				formData.append(
					"corrective_action_reqd",
					correctiveActionReqd
				);


				formData.append(
					"action_target_date",
					actionTargetDate || ""
				);

			}

		}

		if (uiStage !== 3) {



			// PARAMETERS + REINSPECTION
			inspectionRows.forEach((row) => {

				// Existing NCR Row Id
				formData.append(
					"quality_ncr_ids",
					row.qualityNcrId || ""
				);

				formData.append(
					"parameter_names",
					row.parameter || "-"
				);

				// INITIAL INSPECTION
				formData.append(
					"parameter_ids",
					row.testParameterId || ""
				);

				formData.append(
					"results",
					row.result || ""
				);

				formData.append(
					"pass_fails",
					row.passFail?.value || ""
				);

				formData.append(
					"is_ncr_requireds",
					row.ncrRequired?.value || ""
				);

				// REINSPECTION
				formData.append(
					"re_inspected_ons",
					row.reinspectedOn || ""
				);

				formData.append(
					"revised_results",
					row.finalResult || ""
				);

				formData.append(
					"revised_pass_fails",
					row.finalPassFail?.value || ""
				);
				
				formData.append(
						    "parameter_category_ids",
						    row.categoryId || ""
						);

						formData.append(
						    "parameter_sub_category_ids",
						    row.subCategoryId || ""
						);
				// ==================================================
				// FILES (INDEX SAFE)
				// ==================================================

				formData.append(
					"upload_files",
					row.file
						? row.file
						: new Blob([], {
							type: "application/octet-stream"
						})
				);

			});


			// FAILED PARAMETERS for Rectification 
			inspectionRows.forEach((row) => {

				if (row.passFail?.value?.toLowerCase() === "fail") {

					formData.append(
						"failed_parameters",
						row.parameter || ""
					);
				}

			});


			// NCR requested PARAMETERS 
			inspectionRows.forEach((row) => {

				if (row.ncrRequired?.value?.toLowerCase() === "yes") {

					formData.append(
						"ncr_requested_parameters",
						row.parameter || ""
					);
				}

			});


		}

		
		if (uiStage === 3) {

		formData.append(
			"corrective_action_taken",
			correctiveActionTaken || ""
		);

		formData.append(
			"compliance_date",
			complianceDate || ""
		);
		}
		
		

		if (uiStage === 4) {
			formData.append(
				"inspection_closed_on",
				closedDate || ""
			);

			if (finalAttachment) {
				formData.append("final_attachment", finalAttachment);
			}
			if (finalAttachment) {
				formData.append("comments", comments);
			}
		}
	
	// SAVE STEP



		try {
			setIsSaving(true);

			const response = await api.post(
				`${API_BASE_URL}/quality-inspection/save-submit`,
				formData,
				{
					headers: {
						"Content-Type": "multipart/form-data"
					},
					withCredentials: true
				}
			);

			setFieldErrors({});
			alert(response.data);

			// Navigate back to quality inspections list after successful save/submit
			setTimeout(() => {
				navigate(-1);
				// Refresh the page to fetch latest data
				//window.location.reload();
			}, 500);

		} catch (err) {

			console.error(err);

			alert("Failed to save inspection");
		}
		finally{
			setIsSaving(false);
		}
	};

	useEffect(() => {
		// 1. Projects + inspectedBy
		fetchJSON(`${BASE}/dropdown-projects`).then((res) => {
			if (res.success) {
				setProjectOptions(
				  (res.data || []).map((item) => ({
				    value: item.projectIdFk,                         
				    label: `${item.projectIdFk} - ${item.projectName}`, 
				  }))
				);
				if (res.data.length > 0) {
					setInspectedBy(res.data[0].inspectedBy || "");
				}
			}
		});

		// 2. All sections (no project selected yet)
		fetchJSON(`${BASE}/dropdown-sections`).then((res) => {
			if (res.success) {
				setSectionOptions(toOptions(res.data, "section_id", "section_name"));
			}
		});

		// 3. All inspection types
		fetchJSON(`${BASE}/dropdown-inspection-types`).then((res) => {
			if (res.success) {
				setInspTypeOptions(toOptions(res.data, "insp_type_id", "type"));
			}
		});

		// 4. All categories (no item yet)
		fetchJSON(`${BASE}/dropdown-categories`).then((res) => {
			if (res.success) {
				setCategoryOptions(
					toOptions(res.data, "insp_category_id", "category")
				);
			}
		});
	}, []);


	const handleProjectChange = useCallback(async (opt) => {
		setFieldErrors((prev) => ({
			...prev,
			project: opt ? "" : "Project is required"
		}));
		
		setSelectedProject(opt);
		// Reset dependents
		setSelectedSection(null);
		setSelectedContract(null);
		setSelectedStructureType(null);
		setSelectedStructure(null);
		setSelectedItem(null);
		setSelectedCategories([]);
		setSelectedSubCategories([]);
		setSubCategoryOptionsMap({});
		setSubCategoryGroupedOptions([]);
		setInspectionRows([emptyRow()]);

		if (!opt) {
			// No project → load all sections
			fetchJSON(`${BASE}/dropdown-sections`).then((res) => {
				if (res.success)
					setSectionOptions(toOptions(res.data, "section_id", "section_name"));
			});
			setContractOptions([]);
			setStructureTypeOptions([]);
			return;
		}

		const pid = opt.value;

		// Section — auto-fill from project
		fetchJSON(`${BASE}/dropdown-sections?projectIdFk=${pid}`).then((res) => {
			if (res.success) {
				const opts = toOptions(res.data, "section_id", "section_name");
				setSectionOptions(opts);
				if (opts.length === 1) setSelectedSection(opts[0]); // auto-select if only 1
			}
		});

		// Contracts filtered by project
		fetchJSON(`${BASE}/dropdown-contracts?projectIdFk=${pid}`).then((res) => {
			if (res.success)
				setContractOptions(
				      (res.data || []).map((item) => ({
				        value: item.id,
				        label: `${item.id} - ${item.name}`,  
				      }))
				    );
		});

		// Structure types filtered by project
		fetchJSON(`${BASE}/dropdown-structure-types?projectIdFk=${pid}`).then((res) => {
			if (res.success)
				setStructureTypeOptions(
					toOptions(res.data, "structure_type_fk", "structure_type_fk")
				);
		});
	}, []);

	// ═══════════════════════════════════════════════════════════════════════════
	// ON STRUCTURE TYPE CHANGE → load structures + items
	// ═══════════════════════════════════════════════════════════════════════════
	const handleStructureTypeChange = useCallback(async (opt) => {
		
		setSelectedStructureType(opt);
		setFieldErrors((prev) => ({
				...prev,
				structureType: opt ? "" : "Structure Type is required"
			}));
		setSelectedStructure(null);
		setSelectedItem(null);
		setSelectedCategories([]);
		setSelectedSubCategories([]);
		setSubCategoryOptionsMap({});
		setSubCategoryGroupedOptions([]);
		setInspectionRows([emptyRow()]);

		if (!opt) {
			setStructureOptions([]);
			setItemOptions([]);
			return;
		}

		const stf = opt.value;
		const pid = selectedProject?.value || "";

		// Structures
		const structUrl = pid
			? `${BASE}/dropdown-structures?structureTypeFk=${stf}&projectIdFk=${pid}`
			: `${BASE}/dropdown-structures?structureTypeFk=${stf}`;
		fetchJSON(structUrl).then((res) => {
			if (res.success)
				setStructureOptions(
					toOptions(res.data, "structure_id_fk", "structure_name")
				);
		});

		// Items
		fetchJSON(
			`${BASE}/dropdown-items?structureTypeFk=${stf}`
		).then((res) => {

			if (res.success) {

				const itemOptions =
					res.data.map((item) => ({

						value: item.item_id,

						label: item.item_name,

						itemCode: item.item_code

					}));

				setItemOptions(itemOptions);

			}

		});
	}, [selectedProject]);

	// ═══════════════════════════════════════════════════════════════════════════
	// ON ITEM CHANGE → load categories
	// ═══════════════════════════════════════════════════════════════════════════
	const handleItemChange = useCallback(async (opt) => {
	    setSelectedItem(opt);
		setFieldErrors((prev) => ({
				...prev,
				item: opt ? "" : "Item is required"
			}));

	    setSelectedCategories([]);
	    setSelectedSubCategories([]);
	    setSubCategoryOptionsMap({});
	    setSubCategoryGroupedOptions([]);
	    setInspectionRows([emptyRow()]);

	    // Always load all categories regardless of item selected
	    fetchJSON(`${BASE}/dropdown-categories`).then((res) => {
	        if (res.success)
	            setCategoryOptions(toOptions(res.data, "insp_category_id", "category"));
	    });
	}, []);
	
	// ═══════════════════════════════════════════════════════════════════════════
	// Helper: rebuild the single grouped options list from the current map
	// ═══════════════════════════════════════════════════════════════════════════
	const rebuildGroupedOptions = (newCategories, newMap) => {
		const grouped = newCategories
			.filter(cat => newMap[cat.value]?.length > 0)
			.map(cat => ({
				label: cat.label,
				options: newMap[cat.value].map(sc => ({
					...sc,
					// embed categoryId/label so handleSubCategoryChange can use it
					categoryId: cat.value,
					categoryLabel: cat.label
				}))
			}));
		setSubCategoryGroupedOptions(grouped);
	};

	// ═══════════════════════════════════════════════════════════════════════════
	// ON CATEGORY CHANGE (multi) → load sub-categories, rebuild single dropdown
	// ═══════════════════════════════════════════════════════════════════════════
	const handleCategoryChange = useCallback(async (opts) => {
		const newSelected = opts || [];
		setSelectedCategories(newSelected);
		setFieldErrors((prev) => ({
			...prev,
			categories: newSelected.length > 0 ? "" : "At least one Category is required"
		}));

		// Drop sub-category selections that belong to deselected categories
		setSelectedSubCategories((prev) =>
			prev.filter(sc =>
				newSelected.find(c => String(c.value) === String(sc.categoryId))
			)
		);

		// Clean up options map for deselected categories
		const cleanedMap = {};
		newSelected.forEach(cat => {
			// Keep existing entries; new ones will be fetched below
		});

		const itemId = selectedItem?.value || "";
		const fetchPromises = newSelected.map(cat =>
			fetchJSON(
				itemId
					? `${BASE}/dropdown-sub-categories?itemIdFk=${itemId}&categoryIdFk=${cat.value}`
					: `${BASE}/dropdown-sub-categories?categoryIdFk=${cat.value}`
			).then(res => {
				if (res.success) {
					cleanedMap[cat.value] = toOptions(res.data, "insp_sub_category_id", "sub_category");
				}
			})
		);

		await Promise.all(fetchPromises);

		setSubCategoryOptionsMap(cleanedMap);
		rebuildGroupedOptions(newSelected, cleanedMap);

		// Only reset rows when ALL categories are cleared
		// When adding a new category, existing rows from other categories must be preserved
		if (newSelected.length === 0) {
			setInspectionRows([emptyRow()]);
		} else {
			// Drop rows belonging to deselected categories
			setInspectionRows(prev => {
				const kept = prev.filter(r =>
					r.categoryId === null ||
					newSelected.find(c => String(c.value) === String(r.categoryId))
				);
				return kept.length > 0 ? kept : [emptyRow()];
			});
		}
	}, [selectedItem]);

	// ═══════════════════════════════════════════════════════════════════════════
	// ON SUB-CATEGORY CHANGE (single merged dropdown) → fetch parameters
	// ═══════════════════════════════════════════════════════════════════════════
	const handleSubCategoryChange = useCallback(async (opts) => {
		const newSubSelected = opts || [];
		setSelectedSubCategories(newSubSelected);
		setFieldErrors((prev) => ({ ...prev, subCategories: "" }));

		const itemId = selectedItem?.value;
		if (!itemId || newSubSelected.length === 0) {
			setInspectionRows([emptyRow()]);
			return;
		}

		setLoadingParams(true);
		try {
			// Fetch parameters only for sub-categories not yet in the table
			const existingKeys = new Set(
				inspectionRows
					.filter(r => r.subCategoryId !== null)
					.map(r => `${r.categoryId}_${r.subCategoryId}`)
			);

			const newRows = [];
			for (const subCat of newSubSelected) {
				const key = `${subCat.categoryId}_${subCat.value}`;
				if (existingKeys.has(String(key))) continue; // already loaded, skip
				const res = await fetchJSON(
					`${BASE}/test-parameters` +
					`?itemIdFk=${itemId}` +
					`&categoryIdFk=${subCat.categoryId}` +
					`&subCategoryIdFk=${subCat.value}`
				);
				if (res.success && res.data.length > 0) {
					const rows = res.data.map((p) => ({
						...emptyRow(),
						categoryId: subCat.categoryId,
						categoryLabel: subCat.categoryLabel,
						subCategoryId: subCat.value,
						subCategoryLabel: subCat.label,
						testParameterId: p.insp_test_parameter_id,
						parameter: p.test_description || "",
						acceptanceCriteria: p.acceptance_criteria || "",
						uom: p.unit_of_measure || "",
						frequency: p.frequency || "",
					}));
					newRows.push(...rows);
				}
			}

			// Build the selected sub-category key set for pruning removed ones
			const selectedKeys = new Set(
				newSubSelected.map(sc => `${sc.categoryId}_${sc.value}`)
			);

			setInspectionRows(prev => {
				// Keep rows whose sub-category is still selected
				// Drop empty placeholder rows (categoryId === null) since real rows are coming
				const kept = prev.filter(r =>
					r.categoryId !== null &&
					r.subCategoryId !== null &&
					selectedKeys.has(`${r.categoryId}_${r.subCategoryId}`)
				);
				const merged = [...kept, ...newRows];
				return merged.length > 0 ? merged : [emptyRow()];
			});
		} catch {
			// keep existing rows on error
		} finally {
			setLoadingParams(false);
		}
	}, [selectedItem, inspectionRows]);

	// ═══════════════════════════════════════════════════════════════════════════
	// TABLE ROW HELPERS
	// ═══════════════════════════════════════════════════════════════════════════
	const updateRow = (index, field, value) => {

		setInspectionRows((prevRows) => {

			const updatedRows = [...prevRows];

			updatedRows[index] = {
				...updatedRows[index],
				[field]: value
			};

			return updatedRows;
		});

		// CLEAR VALIDATION ERROR
		setFieldErrors((prev) => {

			const updatedTableRows = {
				...prev.tableRows,
				[index]: {
					...prev.tableRows?.[index],
					[field]:
						value &&
						(
							typeof value !== "string" ||
							value.trim() !== ""
						)
							? ""
							: "Required"
				}
			};

			return {
				...prev,
				tableRows: updatedTableRows
			};
		});
	};

//	const addRow = () => setInspectionRows((prev) => [...prev, emptyRow()]);

	
	const loadInspectionData = async () => {

		try {
			setLoadingData(true);

			const response = await api.get(
				`${API_BASE_URL}/quality-inspection/inspection-view/${inspId}`,
				{
					withCredentials: true
				}
			);

			const data = response?.data?.data;
			setInspectionData(data);

			if (!data) return;

			console.log("Inspection Data :", data);

			// BASIC
			setInspectionId(data.inspection_id || "");
			setInspectionNo(data.inspection_no || "");
			setNcrCompliance(data.ncr_compliance || "");
			setInspectionStatus(
				data.inspection_status || ""
			);
			setdatabaseInspectionStatus(data.inspection_status || "");

			setLocation(data.location || "");

			setLotNo(data.lot_no || "");

			setNcrComplaince(
				data.ncr_compliance || ""
			);

			// NCR DETAILS
			setIsCorrectionRequired(
				data.is_correction_required || ""
			);
			setCorrectiveActionReqd(
				data.corrective_action_reqd || ""
			);

			setActionTargetDate(
				data.action_target_date || ""
			);

			setCorrectiveActionTaken(
				data.corrective_action_taken || ""
			);

			setComplianceDate(
				data.compliance_date || ""
			);

			setClosedDate(
				data.inspection_closed_on || ""
			);
			setComments(data.comments || "");

			// DROPDOWNS
			setSelectedProject({
				value: data.project_id_fk,
				label: data.project_name
			});

			setSelectedSection({
				value: data.section_id_fk,
				label: data.section_name
			});

			setSelectedContract({
				value: data.contract_id_fk,
				label: data.contract_short_name
			});

			setSelectedStructureType({
				value: data.structure_type_fk,
				label: data.structure_type_fk
			});

			setSelectedStructure({
				value: data.structure_id_fk,
				label: data.structure
			});

			setSelectedItem({
				value: data.item_id_fk,
				label: data.item_name
			});

			// ── Multi-select: reconstruct from ncrRows ────────────────────────
			if (data.ncrRows && data.ncrRows.length > 0) {

				// Derive unique categories from rows
				const catMap = {};
				const subCatMap = {}; // { [categoryId]: { [subCatId]: label } }
				data.ncrRows.forEach((row) => {
					if (row.category_id && row.category) {
						catMap[row.category_id] = row.category;
					}
					if (row.category_id && row.sub_category_id && row.sub_category) {
						if (!subCatMap[row.category_id]) subCatMap[row.category_id] = {};
						subCatMap[row.category_id][row.sub_category_id] = row.sub_category;
					}
				});

				const rebuiltCategories = Object.entries(catMap).map(([id, label]) => ({
					value: Number(id) || id,
					label
				}));
				setSelectedCategories(rebuiltCategories);

				// Build flat selectedSubCategories with embedded categoryId/categoryLabel
				const flatSubCats = [];
				const rebuiltOptionsMap = {};
				Object.entries(subCatMap).forEach(([catId, subMap]) => {
					const catLabel = catMap[catId] || "";
					const optsList = Object.entries(subMap).map(([id, label]) => ({
						value: Number(id) || id,
						label,
						categoryId: Number(catId) || catId,
						categoryLabel: catLabel
					}));
					rebuiltOptionsMap[catId] = optsList;
					flatSubCats.push(...optsList);
				});
				setSelectedSubCategories(flatSubCats);
				setSubCategoryOptionsMap(rebuiltOptionsMap);
				// Build grouped options for the single dropdown
				const grouped = rebuiltCategories
					.filter(cat => rebuiltOptionsMap[cat.value]?.length > 0)
					.map(cat => ({
						label: cat.label,
						options: rebuiltOptionsMap[cat.value]
					}));
				setSubCategoryGroupedOptions(grouped);

			} else {
				// Fallback: single category/subcategory from top-level data
				if (data.category_id_fk && data.category) {
					setSelectedCategories([{ value: data.category_id_fk, label: data.category }]);
				}
				if (data.sub_category_id_fk && data.sub_category) {
					const sc = {
						value: data.sub_category_id_fk,
						label: data.sub_category,
						categoryId: data.category_id_fk,
						categoryLabel: data.category || ""
					};
					setSelectedSubCategories([sc]);
					setSubCategoryOptionsMap({ [data.category_id_fk]: [sc] });
					setSubCategoryGroupedOptions([{
						label: data.category || "",
						options: [sc]
					}]);
				}
			}

			setSelectedInspType({
				value: data.type_id_fk,
				label: data.inspection_type
			});

			// TABLE ROWS
			if (
				data.ncrRows &&
				data.ncrRows.length > 0
			) {

				const mappedRows =
					data.ncrRows.map((row) => ({

						...emptyRow(),

						qualityNcrId:
							row.quality_ncr_id || "",

						testParameterId:
							row.parameter_id || "",

						// Grouping keys from row data
						categoryId: row.category_id || null,
						categoryLabel: row.category || "",
						subCategoryId: row.sub_category_id || null,
						subCategoryLabel: row.sub_category || "",

						parameter:
							row.test_description || "",

						acceptanceCriteria:
							row.acceptance_criteria || "",

						uom:
							row.unit_of_measure || "",

						frequency:
							row.frequency || "",

						result:
							row.result || "",

						passFail:
							row.pass_fail
								? {
									value: row.pass_fail,
									label: row.pass_fail
								}
								: null,

						ncrRequired:
							row.is_ncr_required
								? {
									value: row.is_ncr_required,
									label: row.is_ncr_required
								}
								: null,

						reinspectedOn:
							row.re_inspected_on || "",

						finalResult:
							row.revised_result || "",

						finalPassFail:
							row.revised_pass_fail
								? {
									value:
										row.revised_pass_fail,
									label:
										row.revised_pass_fail
								}
								: null,

						existingFileName:
							row.file_name || "",

						fileId:
							row.attachment_id || ""

					}));

				setInspectionRows(mappedRows);

			}

		} catch (err) {

			console.error(
				"Failed to load inspection",
				err
			);

		}
		finally{
			setLoadingData(false);
		}

	};

	useEffect(() => {

		if (!isEdit) return;

		loadInspectionData();

	}, [inspId]);

	// ═══════════════════════════════════════════════════════════════════════════
	// LOAD DEPENDENT DROPDOWNS AFTER INSPECTION DATA IS LOADED (EDIT MODE)
	// ═══════════════════════════════════════════════════════════════════════════
	useEffect(() => {

		if (!isEdit || !inspectionData) return;

		const loadDependentDropdowns = async () => {

			try {

				// Load Contracts filtered by project
				if (selectedProject?.value) {
					const pid = selectedProject.value;

					fetchJSON(`${BASE}/dropdown-contracts?projectIdFk=${pid}`).then(
						(res) => {
							if (res.success)
								setContractOptions(
									(res.data || []).map((item) => ({
										value: item.id,
										label: `${item.id} - ${item.name}`,
									}))
								);
						}
					);

					// Structure types filtered by project
					fetchJSON(
						`${BASE}/dropdown-structure-types?projectIdFk=${pid}`
					).then((res) => {
						if (res.success)
							setStructureTypeOptions(
								toOptions(
									res.data,
									"structure_type_fk",
									"structure_type_fk"
								)
							);
					});

					// Sections filtered by project
					fetchJSON(
						`${BASE}/dropdown-sections?projectIdFk=${pid}`
					).then((res) => {
						if (res.success) {
							const opts = toOptions(
								res.data,
								"section_id",
								"section_name"
							);
							setSectionOptions(opts);
						}
					});
				}

				// Load structures filtered by structure type + project
				if (selectedStructureType?.value) {
					const stf = selectedStructureType.value;
					const pid = selectedProject?.value || "";

					const structUrl = pid
						? `${BASE}/dropdown-structures?structureTypeFk=${stf}&projectIdFk=${pid}`
						: `${BASE}/dropdown-structures?structureTypeFk=${stf}`;

					fetchJSON(structUrl).then((res) => {
						if (res.success)
							setStructureOptions(
								toOptions(
									res.data,
									"structure_id_fk",
									"structure_name"
								)
							);
					});

					// Items filtered by structure type
					fetchJSON(
						`${BASE}/dropdown-items?structureTypeFk=${stf}`
					).then((res) => {
						if (res.success) {
							const itemOptions = res.data.map((item) => ({
								value: item.item_id,
								label: item.item_name,
								itemCode: item.item_code,
							}));

							setItemOptions(itemOptions);
						}
					});
				}

				// Load sub-categories for all selected categories and rebuild grouped options
				if (selectedCategories.length > 0) {
					const itemId = selectedItem?.value || "";
					const newOptionsMap = {};
					const fetchPromises = selectedCategories.map(cat => {
						const url = itemId
							? `${BASE}/dropdown-sub-categories?itemIdFk=${itemId}&categoryIdFk=${cat.value}`
							: `${BASE}/dropdown-sub-categories?categoryIdFk=${cat.value}`;
						return fetchJSON(url).then((res) => {
							if (res.success) {
								newOptionsMap[cat.value] = toOptions(res.data, "insp_sub_category_id", "sub_category");
							}
						});
					});
					Promise.all(fetchPromises).then(() => {
						setSubCategoryOptionsMap(newOptionsMap);
						const grouped = selectedCategories
							.filter(cat => newOptionsMap[cat.value]?.length > 0)
							.map(cat => ({
								label: cat.label,
								options: (newOptionsMap[cat.value] || []).map(sc => ({
									...sc,
									categoryId: cat.value,
									categoryLabel: cat.label
								}))
							}));
						setSubCategoryGroupedOptions(grouped);
					});
				}

			} catch (err) {
				console.error("Error loading dependent dropdowns:", err);
			}
		};

		loadDependentDropdowns();

	}, [isEdit, inspectionData, selectedProject, selectedStructureType, selectedCategories, selectedItem]);
	
	
	// ═══════════════════════════════════════════════════════════════════════════
	// BUILD GROUPED TABLE ROWS for rendering
	// Groups rows by categoryId → subCategoryId, injecting header rows
	// ═══════════════════════════════════════════════════════════════════════════
	const buildGroupedRows = () => {
		const result = [];
		let lastGroupKey = null;

		// Sort rows so same category/subcategory are together
		const sorted = [...inspectionRows].sort((a, b) => {
			if (a.categoryId === b.categoryId) {
				return String(a.subCategoryId).localeCompare(String(b.subCategoryId));
			}
			return String(a.categoryId).localeCompare(String(b.categoryId));
		});

		sorted.forEach((row, originalIndex) => {
			const origIdx = inspectionRows.indexOf(row);
			const idx = origIdx >= 0 ? origIdx : originalIndex;

			const groupKey = `${row.categoryId}_${row.subCategoryId}`;

			// Combined Category - Sub-Category header
			if (groupKey !== lastGroupKey) {
				const catLabel = row.categoryLabel || `Category ${row.categoryId}`;
				const subLabel = row.subCategoryLabel || `Sub-Category ${row.subCategoryId}`;
				result.push({
					type: "group-header",
					label: row.categoryId !== null ? `${catLabel} - ${subLabel}` : ""
				});
				lastGroupKey = groupKey;
			}

			result.push({ type: "row", row, idx });
		});

		return result;
	};

	
	if (isLoadingData) {
		return (
			<div className={styles.loaderContainer}>
				<div className={styles.loader}></div>
				<p>Loading Inspection Details..</p>
			</div>
		);
	}

	const totalColumns = (uiStage >= 4 && activateReinspection) ? 11 : 8;
	const groupedRows = buildGroupedRows();

	return (
		<div className={`${styles.container} container-padding`}>
			<div className="card">

				{/* Header */}
				<div className="formHeading">
					<h2 className="center-align ps-relative">Quality Inspection Form</h2>
				</div>

				<div className="innerPage">

					{/* ── ROW 1: Project / Section / Contract ── */}
					<div className="form-row">

						<div className="form-field">
							<label>Project <span className="red">*</span></label>
							<Select
							className="project-select"
								options={projectOptions}
								value={selectedProject}
								isDisabled={
									!isEngineerSideAccess &&
									!isAdmin
								}
								onChange={handleProjectChange}
								placeholder="Select Project"
								isClearable
								classNamePrefix="react-select"
							/>
							{fieldErrors.project && (
								<div style={{ color: "#dc3545", fontSize: "14px", marginTop: "6px" }}>
									{fieldErrors.project}
								</div>
							)}
						</div>

						<div className="form-field">
							<label>Section <span className="red">*</span></label>
							<Select
							className="section-select"
								options={sectionOptions}
								value={selectedSection}
								isDisabled={
									!isEngineerSideAccess &&
									!isAdmin
								}
								onChange={(selectedOption) => {

									setSelectedSection(selectedOption);

									setFieldErrors((prev) => ({
										...prev,
										section: selectedOption ? "" : "Section is required"
									}));
								}}
								placeholder="Select Section"
								isClearable
								classNamePrefix="react-select"
							/>
							{fieldErrors.section && (
								<div style={{ color: "#dc3545", fontSize: "14px", marginTop: "6px" }}>
									{fieldErrors.section}
								</div>
							)}
						</div>

						<div className="form-field">
							<label>Contract <span className="red">*</span></label>
							<Select
							className="contract-select"
								options={contractOptions}
								value={selectedContract}
								isDisabled={
									!isEngineerSideAccess &&
									!isAdmin
								}
								onChange={(selectedOption) => {

									setSelectedContract(selectedOption);

									setFieldErrors((prev) => ({
										...prev,
										contract: selectedOption ? "" : "Contract is required"
									}));
								}}
								placeholder={selectedProject ? "Select Contract" : "Select Project first"}
								isClearable
								classNamePrefix="react-select"
							/>
							{fieldErrors.contract && (
								<div style={{ color: "#dc3545", fontSize: "14px", marginTop: "6px" }}>
									{fieldErrors.contract}
								</div>
							)}
						</div>

					</div>

					{/* ── ROW 2: Structure Type / Structure / Item ── */}
					<div className="form-row">

						<div className="form-field">
							<label>Structure Type <span className="red">*</span></label>
							<Select
							className="structure-type-select"
								options={structureTypeOptions}
								value={selectedStructureType}
								isDisabled={
									!isEngineerSideAccess &&
									!isAdmin
								}
								onChange={handleStructureTypeChange}
								placeholder={selectedProject ? "Select Structure Type" : "Select Project first"}
								isClearable
								classNamePrefix="react-select"
							/>
							{fieldErrors.structureType && (
								<div style={{ color: "#dc3545", fontSize: "14px", marginTop: "6px" }}>
									{fieldErrors.structureType}
								</div>
							)}
						</div>

						<div className="form-field">
							<label>Structure <span className="red">*</span></label>
							<Select
							className="structure-select"
								options={structureOptions}
								value={selectedStructure}
								isDisabled={
									!isEngineerSideAccess &&
									!isAdmin
								}
								onChange={(selectedOption) => {

									setSelectedStructure(selectedOption);

									setFieldErrors((prev) => ({
										...prev,
										structure: selectedOption ? "" : "Structure is required"
									}));
								}}
								placeholder={selectedStructureType ? "Select Structure" : "Select Structure Type first"}
								isClearable
								classNamePrefix="react-select"
							/>
							{fieldErrors.structure && (
								<div style={{ color: "#dc3545", fontSize: "14px", marginTop: "6px" }}>
									{fieldErrors.structure}
								</div>
							)}
						</div>

						<div className="form-field">
							<label>Item <span className="red">*</span></label>
							<Select
							className="item-select"
								options={itemOptions}
								value={selectedItem}
								isDisabled={
									!isEngineerSideAccess &&
									!isAdmin
								}
								onChange={handleItemChange}
								placeholder={selectedStructureType ? "Select Item" : "Select Structure Type first"}
								isClearable
								classNamePrefix="react-select"
							/>
							{fieldErrors.item && (
								<div style={{ color: "#dc3545", fontSize: "14px", marginTop: "6px" }}>
									{fieldErrors.item}
								</div>
							)}
						</div>

					</div>

					{/* ── ROW 3: Inspection Type / Category (multi) ── */}
					<div className="form-row">

						<div className="form-field">
							<label>Inspection Type <span className="red">*</span></label>
							<Select
							className="insp-type-select"
								options={inspTypeOptions}
								value={selectedInspType}
								isDisabled={
									!isEngineerSideAccess &&
									!isAdmin
								}
								onChange={(selectedOption) => {

									setSelectedInspType(selectedOption);

									setFieldErrors((prev) => ({
										...prev,
										inspType: selectedOption ? "" : "Inspection Type is required"
									}));
								}}
								placeholder="Select Inspection Type"
								isClearable
								classNamePrefix="react-select"
							/>
							{fieldErrors.inspType && (
								<div style={{ color: "#dc3545", fontSize: "14px", marginTop: "6px" }}>
									{fieldErrors.inspType}
								</div>
							)}
						</div>

						<div className="form-field">
							<label>Category <span className="red">*</span></label>
							<Select
							className="category-select"
								options={categoryOptions}
								value={selectedCategories}
								isMulti
								isDisabled={
									!isEngineerSideAccess &&
									!isAdmin
								}
								onChange={handleCategoryChange}
								placeholder={selectedItem ? "Select Category" : "Select Item first"}
								isClearable
								classNamePrefix="react-select"
							/>
							{fieldErrors.categories && (
								<div style={{ color: "#dc3545", fontSize: "14px", marginTop: "6px" }}>
									{fieldErrors.categories}
								</div>
							)}
						</div>

					</div>

					{/* ── Sub-Category: single merged multi-select grouped by category ── */}
					<div className="form-row">
						<div className="form-field">
							<label>Sub-Category <span className="red">*</span></label>
							<Select
								className="subcategory-select"
								options={subCategoryGroupedOptions}
								value={selectedSubCategories}
								isMulti
								isDisabled={
									!isEngineerSideAccess &&
									!isAdmin
								}
								getOptionValue={(opt) => `${opt.categoryId}_${opt.value}`}
								onChange={handleSubCategoryChange}
								placeholder={
									selectedCategories.length > 0
										? "Select Sub-Category"
										: "Select Category first"
								}
								isClearable
								classNamePrefix="react-select"
							/>
							{fieldErrors.subCategories && (
								<div style={{ color: "#dc3545", fontSize: "14px", marginTop: "6px" }}>
									{fieldErrors.subCategories}
								</div>
							)}
						</div>
					</div>

					{/* ── ROW 4: Location / Inspection By / Lot-Batch ── */}
					<div className="form-row">

						<div className="form-field">
							<label>Location <span className="red">*</span></label>
							<input
							className="location-input"
								type="text"
								value={location}
								disabled={
									!isEngineerSideAccess &&
									!isAdmin
								}
								onChange={(e) => {

									setLocation(e.target.value);

									setFieldErrors((prev) => ({
										...prev,
										location: e.target.value.trim()
											? ""
											: "Location is required"
									}));
								}}
							/>
							{fieldErrors.location && (
								<div style={{ color: "#dc3545", fontSize: "14px", marginTop: "6px" }}>
									{fieldErrors.location}
								</div>
							)}
						</div>

						<div className="form-field">
							<label>Inspection By</label>
							{/* Auto-filled from session via projects API */}
							<input type="text" value={inspectedBy} readOnly />
						</div>

						<div className="form-field">

						<div className="form-field">
							<label>Lot/Batch No. <span className="red">*</span></label>
							<input
							className="lotbatch-input"
								type="text"
								value={lotNo}
								disabled={
									!isEngineerSideAccess &&
									!isAdmin
								}
								onChange={(e) => {

									setLotNo(e.target.value);

									setFieldErrors((prev) => ({
										...prev,
										lotBatchNo: e.target.value.trim()
											? ""
											: "Lot/Batch No. is required"
									}));
								}}
							/>
							{fieldErrors.lotBatchNo && (
								<div style={{ color: "#dc3545", fontSize: "14px", marginTop: "6px" }}>
									{fieldErrors.lotBatchNo}
								</div>
							)}
						</div>
						</div>

					</div>

					{/* ── TABLE ── */}
					<div className="table-responsive dataTable mt-2">
						{loadingParams && (
							<p style={{ textAlign: "center", color: "#888" }}>
								Loading parameters...
							</p>
						)}

						<table className={`${styles.inspectionTable} table`}>
							<thead>
								<tr>
									<th>Parameters</th>
									<th>Acceptance Criteria</th>
									<th>UOM</th>
									<th>Frequency</th>
									<th>Result <span className="red">*</span></th>
									<th>Pass / Fail <span className="red">*</span></th>
									<th>Is NCR Required <span className="red">*</span></th>
									{(uiStage >= 4 && activateReinspection) && (
										<>
											<th>
												Reinspected On <span className="red">*</span>
											</th>

											<th>
												Result <span className="red">*</span>
											</th>

											<th>
												Pass / Fail <span className="red">*</span>
											</th>
										</>
									)}
									<th>Attachment </th>
								</tr>
							</thead>

							<tbody>

								{groupedRows.map((entry, i) => {

								if (entry.type === "group-header") {
									if (!entry.label) return null;  // skip empty bar
									return (
										<tr key={`group-header-${i}`}>
											<td
												colSpan={totalColumns}
												style={{
													background: "#d32f2f",
													fontWeight: "600",
													fontSize: "13px",
													padding: "8px 16px",
													color: "#ffffff",
													letterSpacing: "0.3px"
												}}
											>
												{entry.label}
											</td>
										</tr>
									);
								}


									// type === "row"
									const { row, idx: index } = entry;

									return (
										<tr key={`row-${index}`}>

											{/* Parameters — auto-filled, read-only */}
											<td>
												<input type="text" value={row.parameter} readOnly />
											</td>

											{/* Acceptance Criteria — auto-filled, read-only */}
											<td>
												<input type="text" value={row.acceptanceCriteria} readOnly />
											</td>

											{/* UOM — auto-filled, read-only */}
											<td>
												<input type="text" value={row.uom} readOnly />
											</td>

											{/* Frequency — auto-filled, read-only */}
											<td>
												<input type="text" value={row.frequency} readOnly />
											</td>

											{/* Result — user input */}
											<td>
												<input
													type="text"
													value={row.result}
													disabled={
														uiStage > 2 ||
														(
															!isEngineerSideAccess &&
															!isAdmin
														)
													}

													onChange={(e) => updateRow(index, "result", e.target.value)}
												/>
												{fieldErrors.tableRows?.[index]?.result && (
													<div style={{ color: "#dc3545", fontSize: "12px", marginTop: "4px" }}>
														{fieldErrors.tableRows[index].result}
													</div>
												)}
											</td>

											{/* Pass / Fail */}
											<td>

												<Select
													options={PASS_FAIL_OPTIONS}
													value={row.passFail}
													isDisabled={
														uiStage > 2 ||
														(
															!isEngineerSideAccess &&
															!isAdmin
														)
													}
													onChange={(opt) => {

														updateRow(
															index,
															"passFail",
															opt
														);
														updateRow(
															index,
															"ncrRequired",
															opt?.value === "Fail"
																? {
																	value: "Yes",
																	label: "Yes"
																}
																: {
																	value: "No",
																	label: "No"
																}
														);

													}}
													classNamePrefix="react-select"
												/>
												{fieldErrors.tableRows?.[index]?.passFail && (
													<div style={{ color: "#dc3545", fontSize: "12px", marginTop: "4px" }}>
														{fieldErrors.tableRows[index].passFail}
													</div>
												)}

											</td>

											{/* Is NCR Required */}
											<td>

												<Select
													options={YES_NO_OPTIONS}
													value={row.ncrRequired}
													isDisabled={
														uiStage > 2 ||
														(
															!isEngineerSideAccess &&
															!isAdmin
														)
													}
													onChange={(opt) => {
														updateRow(index, "ncrRequired", opt);
													}}
													classNamePrefix="react-select"
												/>

												{fieldErrors.tableRows?.[index]?.ncrRequired && (
													<div
														style={{
															color: "#dc3545",
															fontSize: "12px",
															marginTop: "4px"
														}}
													>
														{fieldErrors.tableRows[index].ncrRequired}
													</div>
												)}

											</td>

											{(uiStage >= 4 && activateReinspection) && (
												<>
													{/* Reinspected On */}
													<td>
														<input
															type="date"
															value={row.reinspectedOn || ""}
															className={
																fieldErrors.tableRows?.[index]?.reinspectedOn
																	? "input-error"
																	: ""
															}
															disabled={
																row.ncrRequired?.value === "No" &&
																row.passFail?.value === "Pass"
															}
															onChange={(e) =>
																updateRow(
																	index,
																	"reinspectedOn",
																	e.target.value
																)
															}
														/>

														{fieldErrors.tableRows?.[index]?.reinspectedOn && (
															<div
																style={{
																	color: "#dc3545",
																	fontSize: "12px",
																	marginTop: "4px"
																}}
															>
																{fieldErrors.tableRows[index].reinspectedOn}
															</div>
														)}
													</td>

													{/* Final Result */}
													<td>
														<input
															type="text"
															value={row.finalResult || ""}
															className={
																fieldErrors.tableRows?.[index]?.finalResult
																	? "input-error"
																	: ""
															}
															disabled={
																row.ncrRequired?.value === "No" &&
																row.passFail?.value === "Pass"
															}
															onChange={(e) =>
																updateRow(
																	index,
																	"finalResult",
																	e.target.value
																)
															}
														/>

														{fieldErrors.tableRows?.[index]?.finalResult && (
															<div
																style={{
																	color: "#dc3545",
																	fontSize: "12px",
																	marginTop: "4px"
																}}
															>
																{fieldErrors.tableRows[index].finalResult}
															</div>
														)}
													</td>

													{/* Final Pass / Fail */}
													<td>
														<Select
															options={PASS_FAIL_OPTIONS}
															value={row.finalPassFail || null}
															isDisabled={
																row.ncrRequired?.value === "No" &&
																row.passFail?.value === "Pass"
															}
															onChange={(opt) =>
																updateRow(
																	index,
																	"finalPassFail",
																	opt
																)
															}
															className={
																fieldErrors.tableRows?.[index]?.finalPassFail
																	? "field-error"
																	: ""
															}
															classNamePrefix="react-select"
														/>

														{fieldErrors.tableRows?.[index]?.finalPassFail && (
															<div
																style={{
																	color: "#dc3545",
																	fontSize: "12px",
																	marginTop: "4px"
																}}
															>
																{fieldErrors.tableRows[index].finalPassFail}
															</div>
														)}
													</td>
												</>
											)}

											{/* Attachment */}
											<td>
												<div className={styles["file-upload-wrapper"]}>

													<label
														htmlFor={`inspection-file-${index}`}
														className={styles["file-upload-label-icon"]}
													>
														<RiAttachment2
															size={20}
															style={{ marginRight: "6px" }}
														/>
													</label>

													<input
														id={`inspection-file-${index}`}
														type="file"
														disabled={
															!isEngineerSideAccess &&
															!isAdmin
														}
														className={styles["file-upload-input"]}
														onChange={(e) =>
															updateRow(index, "file", e.target.files[0])
														}
													/>

													{row.file?.name ? (

														<p className={styles["file-name"]}>
															{row.file.name}
														</p>

													) : row.existingFileName ? (

														<p className={styles["file-name-existing"]}>
															<a
																href={`${API_BASE_URL}/QUALITY_INSPECTION_FILES/${inspId}/${row.existingFileName}`}
																target="_blank"
																rel="noopener noreferrer"
																style={{
																	color: "blue",
																	textDecoration: "underline"
																}}
															>
																{row.existingFileName}
															</a>
														</p>

													) : null}

												</div>
											</td>

										</tr>
									);
								})}
							</tbody>
						</table>
					</div>
					
					{/* Corrective Action Required */}
					<div className="form-field">

						<div
							style={{
								display: "flex",
								justifyContent: "center",
								alignItems: "center",
								marginBottom: "20px",
								gap: "20px"
							}}
						>
							<label
								style={{
									fontWeight: "600",
									marginRight: "10px"
								}}
							>
								Is Correction Required?
							</label>

							<label>
								<input
									type="radio"
									name="is_correction_required"
									value="Yes"
									checked={isCorrectionRequired === "Yes"}
									disabled={
										isNcrRequired ||
										(uiStage > 2) ||
										(!isEngineerSideAccess && !isAdmin)
									}
									onChange={(e) =>
										setIsCorrectionRequired(
											e.target.value
										)
									}
								/>
								{" "}Yes
							</label>

							<label>
								<input
									type="radio"
									name="is_correction_required"
									value="No"
									checked={isCorrectionRequired === "No"}
									disabled={
										isNcrRequired ||
										(uiStage > 2) ||
										(!isEngineerSideAccess && !isAdmin)
									}
									onChange={(e) =>
										setIsCorrectionRequired(
											e.target.value
										)
									}
								/>
								{" "}No
							</label>
						</div>
					</div>

					{isCorrectionRequired === "Yes" && (

						<>


							<div className="form-row">

								{/* Corrective Action Required */}
								<div className="form-field">

									<label>
										Corrective Action Required
									</label>

									<textarea
										rows="4"
										maxLength={500}
										value={correctiveActionReqd}
										className={
											fieldErrors.correctiveActionReqd
												? "input-error"
												: ""
										}
										disabled={
											!isEngineerSideAccess &&
											!isAdmin
										}
										onChange={(e) => {

											const value = e.target.value;

											setCorrectiveActionReqd(value);

											setFieldErrors((prev) => ({
												...prev,
												correctiveActionReqd: ""
											}));
										}}
									/>

									{fieldErrors.correctiveActionReqd && (
										<div
											style={{
												color: "#dc3545",
												fontSize: "14px",
												marginTop: "6px"
											}}
										>
											{fieldErrors.correctiveActionReqd}
										</div>
									)}

								</div>

								{/* Target Date */}
								<div className="form-field">

									<label>Target Date</label>

									<input
										type="date"
										value={actionTargetDate}
										className={
											fieldErrors.actionTargetDate
												? "input-error"
												: ""
										}
										disabled={
											!isEngineerSideAccess &&
											!isAdmin
										}
										onChange={(e) => {

											const value = e.target.value;

											setActionTargetDate(value);

											setFieldErrors((prev) => ({
												...prev,
												actionTargetDate: ""
											}));
										}}
									/>

									{fieldErrors.actionTargetDate && (
										<div
											style={{
												color: "#dc3545",
												fontSize: "14px",
												marginTop: "6px"
											}}
										>
											{fieldErrors.actionTargetDate}
										</div>
									)}

								</div>

							</div>
						</>

					)}

					{uiStage >= 3 && (

						<div className="form-row">

							<div className="form-field">

								<label>
									Corrective Action Taken
								</label>

								<textarea
									rows="4"
									maxLength={500}
									value={correctiveActionTaken}
									className={
										fieldErrors.correctiveActionTaken
											? "input-error"
											: ""
									}
									disabled={
										!isContractorSideAccess &&
										!isAdmin
									}
									onChange={(e) => {

										setCorrectiveActionTaken(
											e.target.value
										);

										setFieldErrors((prev) => ({
											...prev,
											correctiveActionTaken:
												e.target.value.trim()
													? ""
													: "Corrective Action Taken is required"
										}));
									}}
								/>

								{fieldErrors.correctiveActionTaken && (
									<div
										style={{
											color: "#dc3545",
											fontSize: "14px",
											marginTop: "6px"
										}}
									>
										{fieldErrors.correctiveActionTaken}
									</div>
								)}

							</div>

							<div className="form-field">

								<label>
									Compliance Date
								</label>

								<input
									type="date"
									value={complianceDate}
									className={
										fieldErrors.complianceDate
											? "input-error"
											: ""
									}
									disabled={
										!isContractorSideAccess &&
										!isAdmin
									}
									onChange={(e) => {

										setComplianceDate(
											e.target.value
										);

										setFieldErrors((prev) => ({
											...prev,
											complianceDate:
												e.target.value
													? ""
													: "Compliance Date is required"
										}));
									}}
								/>

								{fieldErrors.complianceDate && (
									<div
										style={{
											color: "#dc3545",
											fontSize: "14px",
											marginTop: "6px"
										}}
									>
										{fieldErrors.complianceDate}
									</div>
								)}

							</div>

						</div>

					)}

					{uiStage >= 4 && (
						<>

							<div className="form-row">

								{/* Add Attachment / Photo */}
								<div className="form-field">

									<label>
										Add Attachment / Photo
									</label>

									<input
										type="file"
										disabled={
											!isEngineerSideAccess &&
											!isAdmin
										}
										onChange={(e) =>
											setFinalAttachment(
												e.target.files[0]
											)
										}
									/>

								</div>

								{/* Closed Date */}
								<div className="form-field">

									<label>
										Closed On
									</label>

									<input
										type="date"
										value={closedDate || ""}
										className={
											fieldErrors.closedDate
												? "input-error"
												: ""
										}
										disabled={
											!isEngineerSideAccess &&
											!isAdmin
										}
										onChange={(e) => {

											setClosedDate(
												e.target.value
											);

											setFieldErrors((prev) => ({
												...prev,
												closedDate:
													e.target.value
														? ""
														: "Closed Date is required"
											}));
										}}
									/>

									{fieldErrors.closedDate && (
										<div
											style={{
												color: "#dc3545",
												fontSize: "14px",
												marginTop: "6px"
											}}
										>
											{fieldErrors.closedDate}
										</div>
									)}

								</div>

							</div>

							<div className="form-row">

								<div className="form-field">

									<label>
										Comments:
									</label>

									<textarea
										rows="4"
										maxLength={500}
										value={comments}
										disabled={
											!isEngineerSideAccess &&
											!isAdmin
										}
										onChange={(e) => {

											setComments(e.target.value);

										}}
									/>


								</div>
							</div>


						</>
					)}



					{/* ── BUTTONS ── */}
					<div className="form-post-buttons">
						{(
							!inspectionStatus ||
							inspectionStatus === STATUS.DRAFT
						) && (

								<button
									type="button"
									className="btn btn-secondary"
									disabled={inspectionStatus === STATUS.PASSED || 
										inspectionStatus === STATUS.FAILED || isSaving
									}
									onClick={handleSave}
								>
									{isSaving?'saving':'Save As Draft'}
								</button>

							)}
						<button
							type="button"
							className="btn btn-primary"
							disabled={isFinished || isSaving}
							onClick={handleSubmit}
						>
							{isSaving?'submitting':'SUBMIT'}
						</button>
						<button
						  type="button"
						  className="btn btn-white"
						  onClick={() => navigate(-1)}
						>
						  CANCEL
						</button>
					</div>

				</div>
			</div>
		</div>
	);
}