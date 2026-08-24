import React, { useMemo, useState, useEffect, useRef } from 'react';
import { useTable, usePagination } from 'react-table';
import { useNavigate, useLocation } from 'react-router-dom';
import './Inspection.css';
import DropdownPortal from '../DropdownPortal/DropdownPortal';
import axios from 'axios';
import { getAllOfflineInspections, removeOfflineInspection, clearOfflineEnclosures, getOfflineEnclosures } from '../../../utils/offlineStorage';
import { generateOfflineInspectionPdf } from "../../../utils/pdfGenerate";
import ReactDOM from "react-dom";
import Select from "react-select";
import { PDFDocument } from "pdf-lib"
import { API_BASE_URL } from "../../../config";







const Inspection = () => {
	const [selectedRfi, setSelectedRfi] = useState(null);
	const [error, setError] = useState(null);
	const [assignedPersons, setAssignedPersons] = useState({});
	const [pageSize, setPageSize] = useState(5);
	const [openDropdownRow, setOpenDropdownRow] = useState(null);
	const [dropdownInfo, setDropdownInfo] = useState({ rowId: null, targetRef: null });
	const buttonRefs = useRef({});
	const navigate = useNavigate();
	const [data, setData] = useState([]);
	const [confirmPopupData, setConfirmPopupData] = useState(null);
	const [completedOfflineInspections, setCompletedOfflineInspections] = useState({});
	const [isDataLoading,setIsDataLoading] = useState(false);
	const [showUploadPopup, setShowUploadPopup] = useState(false);
	const [showUploadPopupAttachDocs, setShowUploadPopupAttachDocs] = useState(false);
	const [attachmentDescription, setAttachmentDescription] = useState("");

	const [selectedTestType, setSelectedTestType] = useState('');
	const [uploadedFile, setUploadedFile] = useState(null);

	const userRole = localStorage.getItem("userRoleNameFk")?.toLowerCase();
	const userType = localStorage.getItem("userTypeFk")?.toLowerCase();
	const deptFK = localStorage.getItem("departmentFk")?.toLowerCase();
	
	
	console.log("========== USER ROLE DEBUG ==========");
	console.log("userRole:", userRole);
	console.log("userType:", userType);
	console.log("deptFK:", deptFK);
	console.log("localStorage departmentFk:", localStorage.getItem("departmentFk"));
	console.log("localStorage userRoleNameFk:", localStorage.getItem("userRoleNameFk"));
	console.log("=====================================");

	const [showAssignPopup, setShowAssignPopup] = useState(false);
	const [selectedPerson, setSelectedPerson] = useState('');
	const [engineerOptions, setEngineerOptions] = useState([]);
	const [selectedRfiForAssign, setSelectedRfiForAssign] = useState(null);

	const [isUploadingAttachment, setIsUploadingAttachment] = useState(false);
	const [isUploadingTestRep, setIsUploadingTestRep] = useState(false);
	
	const [isFetchingEngineer, setIsFetchingEngineers] = useState(false);



	
	
	const [searchText, setSearchText] = useState("");
	
	const isITAdmin = userRole === "it admin";
	const isDataAdmin = userRole === "data admin";
	const isDyHOD = userType === "dyhod";
	
	
	const accessToAssignExecutive = isITAdmin || isDataAdmin || isDyHOD ;

	const [formState, setFormState] = useState({
	    rfiCategory: "",
	    projectId: "",
	    contractId: "",
	    structureType: "",
	    structureId: "",
	    itemId: "",
	    materialId: "",
	    qualityOrSafetyId: ""
	});

	const [rfiCategoryOptions, setRfiCategoryOptions] = useState([]);
	const [projectOptions, setProjectOptions] = useState([]);
	const [contractOptions, setContractOptions] = useState([]);
	const [structureTypeOptions, setStructureTypeOptions] = useState([]);
	const [structureOptions, setStructureOptions] = useState([]);
	const [itemOptions, setItemOptions] = useState([]);
	const [materialOptions, setMaterialOptions] = useState([]);
	const [qualitySafetyOptions, setQualitySafetyOptions] = useState([]);
	


	const location = useLocation();
	const { filterStatus } = location.state || {};

	const changeExecutiveAllowedStatuses = [
		"CREATED",
		"UPDATED",
		"RESCHEDULED",
		"REASSIGNED",
		"CON_INSP_ONGOING",
		"INSPECTED_BY_CON",
	];
	
	
	
	
	

	async function validatePdf(file) {

	    if (!file) {
	        return {
	            valid: false,
	            message: "No file selected."
	        };
	    }

	    // Extension Check
	    if (!file.name.toLowerCase().endsWith(".pdf")) {
	        return {
	            valid: false,
	            message: "Please select a PDF file."
	        };
	    }

	    // MIME Type Check
	    if (file.type !== "application/pdf") {
	        return {
	            valid: false,
	            message: "The selected file is not a valid PDF."
	        };
	    }

	    // Empty File Check
	    if (file.size === 0) {
	        return {
	            valid: false,
	            message: "The selected PDF is empty."
	        };
	    }

	    try {

	        const bytes = await file.arrayBuffer();

	        // Quick Header Validation
	        const header = new TextDecoder()
	            .decode(bytes.slice(0, 20));

	        if (!header.includes("%PDF-")) {
	            return {
	                valid: false,
	                message: "The selected file is not a genuine PDF document."
	            };
	        }

	        // Deep PDF Validation
	        await PDFDocument.load(bytes);

	        return {
	            valid: true
	        };

	    } catch (err) {

	        console.error("PDF Validation Error:", err);

	        return {
	            valid: false,
	            message: "The selected PDF is corrupted, damaged, or unreadable. Please upload a valid PDF."
	        };

	    }

	}

	
	
	
	
	async function handlePdfSelection(event, setter) {

	    const file = event.target.files?.[0];

	    if (!file) return;

	    const result = await validatePdf(file);

	    if (!result.valid) {

	        alert(result.message);

	        event.target.value = "";

	        setter(null);

	        return;
	    }

	    setter(file);

	}
	
	


//	useEffect(() => {
//
//		setIsDataLoading(true);
//
//		fetch(`${API_BASE_URL}/rfi/rfi-details?requestedFormName=Inspection`, {
//			method: "GET",
//			headers: { "Content-Type": "application/json" },
//			credentials: "include",
//		})
//			.then((res) => {
//				if (!res.ok) {
//					throw new Error("Network error");
//				}
//				return res.json();
//			})
//			.then((data) => {
//
//				let filteredData = data;
//
//				// Apply status filter from Dashboard
//				if (filterStatus && filterStatus.length > 0) {
//					
//					
//					if (filterStatus.includes("RESCHEDULED")) {
//
//						filteredData = data.filter(
//							(rfi) =>
//
//								rfi.status === "RESCHEDULED"
//						);
//
//					}
//
//				else if (filterStatus.includes("APPROVED")) {
//
//						filteredData = data.filter(
//							(rfi) =>
//								(rfi.approvalStatus === "Accepted" &&
//									(!rfi.validationStatus ||
//										rfi.validationStatus === "APPROVED")) &&
//								rfi.status === "INSPECTION_DONE"
//						);
//
//					} else if (filterStatus.includes("REJECTED")) {
//
//						filteredData = data.filter(
//							(rfi) =>
//								(
//									(rfi.approvalStatus === "Rejected" &&
//										!rfi.validationStatus)
//
//									||
//
//									(
//										(rfi.approvalStatus === "Rejected" ||
//											rfi.approvalStatus === "Accepted") &&
//										rfi.validationStatus === "REJECTED"
//									)
//								)
//								&& rfi.status === "INSPECTION_DONE"
//						);
//
//					} else if (filterStatus.includes("CLOSED")) {
//
//						filteredData = data.filter(
//							(rfi) => rfi.status === "INSPECTION_DONE"
//						);
//
//					} else {
//
//						filteredData = data.filter(
//							(rfi) => filterStatus.includes(rfi.status)
//						);
//					}
//				}
//
//				if (filterStatus && filterStatus.length > 0) {
//
//					// Project options
//					const projects = [...new Set(filteredData.map(item => item.projectName).filter(Boolean))];
//					setProjectOptions(
//						projects.map(projectName => ({
//							value: projectName,
//							label: projectName,
//						}))
//					);
//
//					// Contract options
//					const contracts = [...new Set(filteredData.map(item => item.contractName).filter(Boolean))];
//					setContractOptions(
//						contracts.map(contractName => ({
//							value: contractName,
//							label: contractName,
//						}))
//					);
//
//				}
//
//				setData(filteredData);
//
//			})
//			.catch((err) => {
//				console.error(err);
//				setError("Failed to load RFI data");
//			})
//			.finally(() => {
//				setIsDataLoading(false);
//				console.log(filterStatus);
//						});
//
//	}, [filterStatus, API_BASE_URL]);




//	const fetchUpdatedRfiData = async () => {
//
//		try {
//
//			setIsDataLoading(true);
//
//			const res = await fetch(
//			    `${API_BASE_URL}/rfi/rfi-details?requestedFormName=Inspection`,
//			    {
//			        method: "GET",
//			        headers: {
//			            "Content-Type": "application/json",
//			        },
//			        credentials: "include",
//			    }
//			);
//
//			if (!res.ok) {
//				throw new Error("Network error");
//			}
//
//			const data = await res.json();
//
//			let filteredData = data;
//
//			// Apply same filtering logic
//			if (filterStatus && filterStatus.length > 0) {
//
//				if (filterStatus.includes("RESCHEDULED")) {
//
//					filteredData = data.filter(
//						(rfi) =>
//
//							rfi.status === "RESCHEDULED"
//					);
//
//				}
//				
//
//				else if (filterStatus.includes("APPROVED")) {
//
//					filteredData = data.filter(
//						(rfi) =>
//							(rfi.approvalStatus === "Accepted" &&
//								(!rfi.validationStatus ||
//									rfi.validationStatus === "APPROVED")) &&
//							rfi.status === "INSPECTION_DONE"
//					);
//
//				} else if (filterStatus.includes("REJECTED")) {
//
//					filteredData = data.filter(
//						(rfi) =>
//							(
//								(rfi.approvalStatus === "Rejected" &&
//									!rfi.validationStatus)
//
//								||
//
//								(
//									(rfi.approvalStatus === "Rejected" ||
//										rfi.approvalStatus === "Accepted") &&
//									rfi.validationStatus === "REJECTED"
//								)
//							)
//							&& rfi.status === "INSPECTION_DONE"
//					);
//
//				} else if (filterStatus.includes("CLOSED")) {
//
//					filteredData = data.filter(
//						(rfi) => rfi.status === "INSPECTION_DONE"
//					);
//
//				} else {
//
//					filteredData = data.filter(
//						(rfi) => filterStatus.includes(rfi.status)
//					);
//				}
//			}
//
//			if (filterStatus && filterStatus.length > 0) {
//
//								// Project options
//								const projects = [...new Set(filteredData.map(item => item.projectName).filter(Boolean))];
//								setProjectOptions(
//									projects.map(projectName => ({
//										value: projectName,
//										label: projectName,
//									}))
//								);
//
//								// Contract options
//								const contracts = [...new Set(filteredData.map(item => item.contractName).filter(Boolean))];
//								setContractOptions(
//									contracts.map(contractName => ({
//										value: contractName,
//										label: contractName,
//									}))
//								);
//
//							}
//
//			setData(filteredData);
//
//		} catch (err) {
//
//			console.error("Error fetching updated RFI data:", err);
//			setError("Failed to load RFI data");
//
//		} finally {
//
//			setIsDataLoading(false);
//			console.log(filterStatus);
//		}
//	};

	
	

	const fetchRfiDetails = async (filters = formState) => {

	    try {

	        setIsDataLoading(true);

	        const payload = buildFilterPayload(filters);

	        console.log(
	            "========== RFI DETAILS PAYLOAD =========="
	        );

	        console.log(
	            JSON.stringify(payload, null, 2)
	        );

	        const response = await axios.post(
	            `${API_BASE_URL}/rfi/rfi-details`,
	            payload,
	            {
	                withCredentials: true
	            }
	        );

	        const result = response.data || [];

	        setData(
	            Array.isArray(result)
	                ? result
	                : []
	        );

	    } catch (error) {

	        console.error(
	            "RFI Details API Error:",
	            error
	        );

	        setData([]);

	        setError(
	            "Failed to load RFI data"
	        );

	    } finally {

	        setIsDataLoading(false);
	    }
	};
	
	
	
	
	
	const buildFilterPayload = (filters) => {

	    return {
	        rfiCategory:
	            filters.rfiCategory || null,

	        projectId:
	            filters.projectId || null,

	        contractId:
	            filters.contractId || null,

	        structureType:
	            filters.structureType || null,

	        structureId:
	            filters.structureId !== "" &&
	            filters.structureId !== null &&
	            filters.structureId !== undefined
	                ? Number(filters.structureId)
	                : null,

	        itemId:
	            filters.itemId !== "" &&
	            filters.itemId !== null &&
	            filters.itemId !== undefined
	                ? Number(filters.itemId)
	                : null,

	        materialId:
	            filters.materialId || null,

	        qualityOrSafetyId:
	            filters.qualityOrSafetyId !== "" &&
	            filters.qualityOrSafetyId !== null &&
	            filters.qualityOrSafetyId !== undefined
	                ? Number(filters.qualityOrSafetyId)
	                : null
	    };
	};
	
	
	const loadRfiCategories = async (filters = formState) => {

	    try {

	        const payload = buildFilterPayload({
	            ...filters,
	            rfiCategory: ""
	        });

	        const response = await axios.post(
	            `${API_BASE_URL}/rfi/filter-rfi-category`,
	            payload,
	            {
	                withCredentials: true
	            }
	        );

	        const categories = response.data || [];

	        setRfiCategoryOptions(
	            categories.map(category => ({
	                value:
	                    typeof category === "string"
	                        ? category
	                        : category.value ?? category.rfiCategory,
	                label:
	                    typeof category === "string"
	                        ? category
	                        : category.label ??
	                          category.rfiCategory
	            }))
	        );

	    } catch (error) {

	        console.error(
	            "RFI Category filter error:",
	            error
	        );

	        setRfiCategoryOptions([]);
	    }
	};
	
	
	
	
	
	const loadProjects = async (filters = formState) => {

	    try {

	        const payload = buildFilterPayload(filters);

	        const response = await axios.post(
	            `${API_BASE_URL}/rfi/filter-project`,
	            payload,
	            {
	                withCredentials: true
	            }
	        );

	        const values = response.data || [];

	        setProjectOptions(
	            values.map(value => ({
	                value: value.projectId ?? "",
	                label: value.projectName ?? ""
	            }))
	        );

	    } catch (error) {

	        console.error(
	            "Project filter error:",
	            error
	        );

	        setProjectOptions([]);
	    }
	};



	const loadContracts = async (filters = formState) => {

	    try {

	        const payload = buildFilterPayload(filters);

	        const response = await axios.post(
	            `${API_BASE_URL}/rfi/filter-contract`,
	            payload,
	            {
	                withCredentials: true
	            }
	        );

	        const values = response.data || [];

	        setContractOptions(
	            values.map(value => ({
	                value: value.contractId ,
	                label: value.contractName
	            }))
	        );

	    } catch (error) {

	        console.error(
	            "Contract filter error:",
	            error
	        );

	        setContractOptions([]);
	    }
	};
	
	
	

	const loadStructureTypes = async (filters = formState) => {

	    try {

	        const payload = buildFilterPayload(filters);

	        const response = await axios.post(
	            `${API_BASE_URL}/rfi/filter-structure-type`,
	            payload,
	            {
	                withCredentials: true
	            }
	        );

            const values = response.data || [];

            setStructureTypeOptions(
                values.map(value => ({
                    value:
                        value.structureType??
                        value.structureType,
                    label:
                        value.structureType ??
                        value.structureType
                }))
            );

	    } catch (error) {

	        console.error(
	            "Structure Type filter error:",
	            error
	        );

	        setStructureTypeOptions([]);
	    }
	};
	
	
	

	const loadStructures = async (filters = formState) => {

	    try {

	        const payload = buildFilterPayload(filters);

	        const response = await axios.post(
	            `${API_BASE_URL}/rfi/filter-structure`,
	            payload,
	            {
	                withCredentials: true
	            }
	        );

	        const values = response.data || [];

	        setStructureOptions(
	            values.map(item => ({
	                value:
	                    item.structureId ??
	                    "",
	                label:
	                    item.structure ??
	                    ""
	            }))
	        );

	    } catch (error) {

	        console.error(
	            "Structure filter error:",
	            error
	        );

	        setStructureOptions([]);
	    }
	};
	
	
	
	
	

	const loadItems = async (filters = formState) => {

	    try {

	        const payload = buildFilterPayload(filters);

	        const response = await axios.post(
	            `${API_BASE_URL}/rfi/filter-item`,
	            payload,
	            {
	                withCredentials: true
	            }
	        );

	        const values = response.data || [];

	        setItemOptions(
	            values.map(item => ({
	                value:
	                    item.itemId ??
	                    item.id,
	                label:
	                    item.itemName ??
	                    item.name
	            }))
	        );

	    } catch (error) {

	        console.error(
	            "Item filter error:",
	            error
	        );

	        setItemOptions([]);
	    }
	};
	
	
	

	const loadMaterials = async (filters = formState) => {

	    try {

	        const payload = buildFilterPayload(filters);

	        const response = await axios.post(
	            `${API_BASE_URL}/rfi/filter-material`,
	            payload,
	            {
	                withCredentials: true
	            }
	        );

	        const values = response.data || [];

	        setMaterialOptions(
	            values.map(item => ({
	                value:
	                    item.materialId ??
	                    item.id,
	                label:
	                    item.materialName ??
	                    item.name
	            }))
	        );

	    } catch (error) {

	        console.error(
	            "Material filter error:",
	            error
	        );

	        setMaterialOptions([]);
	    }
	};
	
	const loadQualitySafety = async (filters = formState) => {

	    try {

	        const payload = buildFilterPayload(filters);

	        console.log(
	            "QUALITY / SAFETY FILTER PAYLOAD:",
	            payload
	        );

	        const response = await axios.post(
	            `${API_BASE_URL}/rfi/filter-quality-safety`,
	            payload,
	            {
	                withCredentials: true,
	                headers: {
	                    "Content-Type": "application/json"
	                }
	            }
	        );

	        const values = Array.isArray(response.data)
	            ? response.data
	            : [];

	        setQualitySafetyOptions(
	            values.map(item => ({
	                value: item.id,
	                label: item.description
	            }))
	        );

	    } catch (error) {

	        console.error(
	            "Quality/Safety filter error:",
	            error
	        );

	        setQualitySafetyOptions([]);
	    }
	};
	


	
	const reloadAllFiltersAndData = async (filters) => {

	    console.log(
	        "========== FILTER CHANGE =========="
	    );

	    console.log(
	        JSON.stringify(
	            buildFilterPayload(filters),
	            null,
	            2
	        )
	    );

	    try {

	        await Promise.all([

	            loadRfiCategories(filters),

	            loadProjects(filters),

	            loadContracts(filters),

	            loadStructureTypes(filters),

	            loadStructures(filters),

	            loadItems(filters),

	            loadMaterials(filters),

	            loadQualitySafety(filters),

	            fetchRfiDetails(filters)

	        ]);

	    } catch (error) {

	        console.error(
	            "Error reloading filters:",
	            error
	        );
	    }
	};
	
	
	
	
	
	
	useEffect(() => {

	    const initialFilters = {

	        rfiCategory: "",

	        projectId: "",

	        contractId: "",

	        structureType: "",

	        structureId: "",

	        itemId: "",

	        materialId: "",

	        qualityOrSafetyId: ""

	    };

	    setFormState(initialFilters);

	    const initializeData = async () => {

	        setIsDataLoading(true);

	        try {

	            await Promise.all([

	                loadRfiCategories(
	                    initialFilters
	                ),

	                loadProjects(
	                    initialFilters
	                ),

	                loadContracts(
	                    initialFilters
	                ),

	                loadStructureTypes(
	                    initialFilters
	                ),

	                loadStructures(
	                    initialFilters
	                ),

	                loadItems(
	                    initialFilters
	                ),

	                loadMaterials(
	                    initialFilters
	                ),

	                loadQualitySafety(
	                    initialFilters
	                ),

	                fetchRfiDetails(
	                    initialFilters
	                )

	            ]);

	        } catch (error) {

	            console.error(
	                "Initial inspection loading failed:",
	                error
	            );

	            setError(
	                "Failed to load inspection data"
	            );

	        } finally {

	            setIsDataLoading(false);
	        }
	    };

	    initializeData();

	}, []);
	
	
	
	
	
	const handleClearFilters = async () => {

	    const clearedFilters = {

	        rfiCategory: "",

	        projectId: "",

	        contractId: "",

	        structureType: "",

	        structureId: "",

	        itemId: "",

	        materialId: "",

	        qualityOrSafetyId: ""

	    };

	    setFormState(clearedFilters);

	    setSearchText("");

	    await reloadAllFiltersAndData(
	        clearedFilters
	    );
	};
	

	
	

	useEffect(() => {
		const stored = JSON.parse(localStorage.getItem("completedOfflineInspections") || "{}");
		setCompletedOfflineInspections(stored);
	}, [data]);

	useEffect(() => {
		const handleClickOutside = (e) => {
			const portalEl = document.querySelector('.inspection-dropdown');
			const isInsidePortal = portalEl && portalEl.contains(e.target);
			const isInsideButton = Object.values(buttonRefs.current).some((ref) => ref?.contains(e.target));
			if (!isInsidePortal && !isInsideButton) {
				setDropdownInfo({ rowId: null, targetRef: null });
				setOpenDropdownRow(null);
			}
		};
		document.addEventListener('mousedown', handleClickOutside);
		return () => document.removeEventListener('mousedown', handleClickOutside);
	}, []);


	const generateUniqueTxnId = () => {
		const timestamp = Date.now();
		const randomSuffix = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
		return `${timestamp}${randomSuffix}`;
	};

	const handleUploadTestReport = async () => {
		if (!selectedRfi) {
			alert("?? No RFI selected.");
			return;
		}

		if (!selectedTestType) {
			alert("?? Please select a test type (Site/Lab).");
			return;
		}

		if (!uploadedFile) {
			alert("?? Please choose a file to upload.");
			return;
		}

		try {
			setIsUploadingTestRep(true);
			const formData = new FormData();
			formData.append("rfiId", selectedRfi.id);
			formData.append("testType", selectedTestType);
			formData.append("file", uploadedFile);

			console.log("Uploading test report for RFI:", selectedRfi.id);

			const response = await fetch(`${API_BASE_URL}/rfi/uploadPostTestReport`, {
				method: "POST",
				body: formData,
				credentials: "include",
			});

			const text = await response.text();
			if (!response.ok) {
				alert("? Upload failed: " + text);
				return;
			}

			alert("? " + text);

			// Reset states after success
			setShowUploadPopup(false);
			setSelectedTestType("");
			setUploadedFile(null);

			// Refresh table data (if provided)
			if (typeof fetchUpdatedRfiData === "function") {
				fetchRfiDetails();
			}
		} catch (err) {
			console.error("Upload error:", err);
			alert(" Failed to upload: " + err.message);
		}
		finally{
			setIsUploadingTestRep(false);
		}
	};

	const isInspectionTimeValid = (rowDate, rowTime) => {
		if (!rowDate || !rowTime) return false;

		const [dd, mm, yyyy] = rowDate.split("-");

		const cleanTime =
			rowTime.split(".")[0].length === 5 ? `${rowTime}:00` : rowTime.split(".")[0];

		const formatted = `${yyyy}-${mm}-${dd}T${cleanTime}`;

		const scheduled = new Date(formatted);
		const now = new Date();

		console.log("Formatted:", formatted);
		console.log("Scheduled:", scheduled);
		console.log("Now:", now);

		if (isNaN(scheduled.getTime())) return false;

		return now >= scheduled;
	};



	const handleInspectionComplete = (rfi, status, dateOfInspection, timeOfInspection,inspectionStatus) => {

		if (!isInspectionTimeValid(dateOfInspection, timeOfInspection)) {
			alert("? Inspection cannot be started before the scheduled date and time.");
			return;
		}


		if (status === "INSPECTION_DONE") {
			alert("Inspection is already closed. Further inspection not allowed.");
			return;
		}
		if (status === "VALIDATION_PENDING") {
			alert("Inspection is under validation process. Further inspection not allowed");
			return;
		}
		if (deptFK === "engg") {
			if (status === "INSPECTED_BY_AE") {
				alert("Inspection Submitted . Further inspection not allowed.");
				return;
			}
			const allowedStatuses = ["INSPECTED_BY_CON", "AE_INSP_ONGOING", "UPDATED", "RESCHEDULED", "REASSIGNED","UNDER_ENGG_RECTIFICATION"];

			if (status === "RESCHEDULED" ||  status === "UPDATED" || status === "REASSIGNED") {
				
				if (!inspectionStatus) {
					alert("Inspection not allowed until Contractor completes inspection.");
					return;
				}

			}
			if (!allowedStatuses.includes(status)) {
				alert("Inspection not allowed until Contractor completes inspection.");
				return;
			}
		}
		else {
			if (status === "INSPECTED_BY_CON") {
				alert("Inspection Submitted . Further inspection not allowed.");
				return;
			}
			const allowedStatuses = ["CREATED", "CON_INSP_ONGOING", "UPDATED", "RESCHEDULED", "REASSIGNED","UNDER_CON_RECTIFICATION"];
			if (!allowedStatuses.includes(status)) {
				alert("Inspection Submitted . Further inspection not allowed.");
				return;
			}
		}
		navigate(`/rfi/rfi-inspection-form`, { state: { rfi } });
	};


	const [downloadingId, setDownloadingId] = useState(null);


	//	const handleDownloadSiteImagesPdf = async (id, uploadedBy, rfiId) => {
	//		const isContractor = uploadedBy?.toLowerCase() === "contractor";
	//		const uniqueId = isContractor ? id : `client-${id}`;
	//		const fileNameGenerated = `${rfiId}_${isContractor ? "Contractor" : "Client"}_SiteImages.pdf`;
	//		try {
	//			setDownloadingId(uniqueId);
	//
	//			const response = await fetch(
	//				`${API_BASE_URL}rfi/downloadSiteImagesPdf?id=${id}&uploadedBy=${uploadedBy}`
	//			);
	//
	//			if (!response.ok) {
	//				alert("No images found or failed to generate PDF.");
	//				return;
	//			}
	//			const blob = await response.blob();
	//			const url = window.URL.createObjectURL(blob);
	//			const link = document.createElement("a");
	//			link.href = url;
	//			const filename = fileNameGenerated;
	//			link.setAttribute("download", filename);
	//			document.body.appendChild(link);
	//			link.click();
	//			link.remove();
	//		} catch (err) {
	//			console.error("PDF download error:", err);
	//			alert("Failed to download PDF.");
	//		} finally {
	//			setDownloadingId(null);
	//		}
	//	};





	// Initialize assignedPersons from fetched data
	useEffect(() => {
		if (data && data.length > 0) {
			const assignedMap = {};
			data.forEach(rfi => {
				if (rfi.assignedPersonClient) {
					assignedMap[rfi.id] = rfi.assignedPersonClient;
				}
			});
			setAssignedPersons(assignedMap);
		}
	}, [data]);

	// Fetch engineers whenever RFI selection changes
	useEffect(() => {
		if (selectedRfiForAssign) {
			fetchEngineersForContract(selectedRfiForAssign.contractId);
		}
	}, [selectedRfiForAssign]);
	
	const fetchEngineersForContract = async (contractId) => {
	    if (!contractId) {
	        console.error("No contractId provided to fetch engineers");
	        return;
	    }
	    try {
	        setIsFetchingEngineers(true);
	        const response = await fetch(
	            `${API_BASE_URL}/rfi/engineer-names?contractId=${encodeURIComponent(contractId)}`,
	            { credentials: "include" }
	        );

	        console.log("Response OK?", response.ok, "Status:", response.status);

	        const contentType = response.headers.get("Content-Type");
	        const body = contentType && contentType.includes("application/json")
	            ? await response.json()
	            : await response.text();

	        if (!response.ok) {
	            console.error("Backend error:", body);
	            throw new Error(`Failed to fetch engineers for ${contractId}`);
	        }

	        console.log("Engineers:", body);
	        setEngineerOptions(Array.isArray(body) ? body : []);
	    } catch (err) {
	        console.error("Fetch error:", err);
	    } finally {
	        setIsFetchingEngineers(false);
	    }
	};
	
	
	

	const handleSelectPerson = (e) => {

		const value = e.target.value;

		if (!value) {
			setSelectedPerson(null);
			return;
		}

		const [userId, username, department] = value.split(",");

		setSelectedPerson({
			userId,
			username,
			department
		});
	};
	
	

	const handleAssignSubmit = async () => {

		if (!selectedRfiForAssign || !selectedPerson) {
			return;
		}

		try {

			const response = await fetch(
				`${API_BASE_URL}/rfi/assign-client-person`,
				{
					method: "POST",
					headers: {
						"Content-Type": "application/json",
					},
					body: JSON.stringify({
						rfi_Id: selectedRfiForAssign.rfi_Id,
						clientUserId: selectedPerson.userId,
						assignedPersonClient: selectedPerson.username,
						clientDepartment: selectedPerson.department,
					}),
					credentials: "include",
				}
			);

			console.log("Submitting Assignment:", {
				rfi_Id: selectedRfiForAssign.rfi_Id,
				clientUserId: selectedPerson.userId,
				assignedPersonClient: selectedPerson.username,
				clientDepartment: selectedPerson.department,
			});

			if (response.ok) {

				setAssignedPersons(prev => ({
					...prev,
					[selectedRfiForAssign.id]:
						selectedPerson.username
				}));

				setShowAssignPopup(false);
				setSelectedPerson(null);

				await fetchRfiDetails();

			} else {
				alert("Assignment failed: " + await response.text());
			}

		} catch (err) {
			console.error(err);
			alert("Error assigning person");
		}
	};
	
	
	
	
	

	function showConfirmationModal(message) {
		return new Promise((resolve) => {
			// Create modal elements
			const modal = document.createElement("div");
			modal.style.position = "fixed";
			modal.style.top = "0";
			modal.style.left = "0";
			modal.style.width = "100%";
			modal.style.height = "100%";
			modal.style.backgroundColor = "rgba(0,0,0,0.5)";
			modal.style.display = "flex";
			modal.style.alignItems = "center";
			modal.style.justifyContent = "center";
			modal.style.zIndex = "9999";

			const popup = document.createElement("div");
			popup.style.backgroundColor = "#fff";
			popup.style.padding = "20px";
			popup.style.borderRadius = "8px";
			popup.style.width = "500px";
			popup.style.textAlign = "left";

			const checkbox = document.createElement("input");
			checkbox.type = "checkbox";
			checkbox.id = "confirmationCheck";

			const label = document.createElement("label");
			label.htmlFor = "confirmationCheck";
			label.innerText = message;
			label.style.marginLeft = "10px";

			const btnDiv = document.createElement("div");
			btnDiv.style.marginTop = "20px";
			btnDiv.style.textAlign = "right";

			const btnOk = document.createElement("button");
			btnOk.innerText = "Confirm";
			btnOk.disabled = true;
			btnOk.style.marginRight = "10px";

			const btnCancel = document.createElement("button");
			btnCancel.innerText = "Cancel";

			btnDiv.appendChild(btnOk);
			btnDiv.appendChild(btnCancel);
			popup.appendChild(checkbox);
			popup.appendChild(label);
			popup.appendChild(btnDiv);
			modal.appendChild(popup);
			document.body.appendChild(modal);

			checkbox.addEventListener("change", () => {
				btnOk.disabled = !checkbox.checked;
			});

			btnOk.addEventListener("click", () => {
				document.body.removeChild(modal);
				resolve(true);
			});

			btnCancel.addEventListener("click", () => {
				document.body.removeChild(modal);
				resolve(false);
			});
		});
	}



	function dataURLtoFile(dataUrl, filename) {
		if (!dataUrl || typeof dataUrl !== "string" || !dataUrl.startsWith("data:image/")) {
			console.warn("?? Invalid data URL, skipping:", dataUrl);
			return null;
		}

		try {
			const arr = dataUrl.split(",");
			const mimeMatch = arr[0].match(/:(.*?);/);
			const mime = mimeMatch ? mimeMatch[1] : "image/jpeg";
			const bstr = atob(arr[1]);
			let n = bstr.length;
			const u8arr = new Uint8Array(n);

			while (n--) {
				u8arr[n] = bstr.charCodeAt(n);
			}

			return new File([u8arr], filename, { type: mime });
		} catch (error) {
			console.error("? Failed to convert dataURL to File:", error);
			return null;
		}
	}

	const handleClosePopPupAttachement = () => {
		setShowUploadPopupAttachDocs(false);
		setUploadedFile(null);
		setAttachmentDescription("");

		const input = document.getElementById("uploadInputAttachment");
		if (input) {
			input.value = "";
		}
	};

	const handleClosePopPupTestResult = () => {
		setShowUploadPopup(false);
		setUploadedFile(null);
		setSelectedTestType("");

		const input = document.getElementById("uploadInput");
		if (input) {
			input.value = "";
		}
	};

	const handleUploadAttachment = async () => {
		try {
			if (!selectedRfi?.id) {
				alert("No RFI selected!");
				return;
			}

			if (!uploadedFile) {
				alert("Please select a file!");
				return;
			}

			setIsUploadingAttachment(true);

			const rfiId = selectedRfi.id;

			const formData = new FormData();
			formData.append("rfiId", rfiId);
			formData.append("description", attachmentDescription?.trim() || "");
			formData.append("file", uploadedFile);

			const res = await fetch(`${API_BASE_URL}/rfi/upload-attachment`, {
				method: "POST",
				body: formData,
				credentials: "include",
			});

			const msg = await res.text();

			if (res.ok) {
				alert(msg);

				//  reset
				setUploadedFile(null);
				setAttachmentDescription("");
				setShowUploadPopupAttachDocs(false);


			} else {
				alert("Upload Failed: " + msg);
			}
		} catch (err) {
			console.error(err);
			alert("Upload Error: " + err.message);
		}
		finally {
			setIsUploadingAttachment(false);
		}
	};

	const RfiDescCell = ({ value }) => {
		const [showPopup, setShowPopup] = useState(false);
		const [isOverflowing, setIsOverflowing] = useState(false);
		const textRef = useRef(null);

		useEffect(() => {
			const el = textRef.current;
			if (!el) return;

			const check = () => {
				setIsOverflowing(el.scrollWidth > el.clientWidth);
			};

			// initial check (after render)
			requestAnimationFrame(check);

			// observe size changes
			const observer = new ResizeObserver(check);
			observer.observe(el);

			return () => observer.disconnect();
		}, [value]);

		if (!value) return null;

		return (
			<>
				<div className="rfi-desc-cell" style={{ display: "flex", gap: "2px" }}>
					<span ref={textRef} className="truncate-text">
						{value}
					</span>

					{isOverflowing && (
						<span
							className="view-more-text"
							onClick={() => setShowPopup(true)}
							style={{ whiteSpace: "nowrap", cursor: "pointer" }}
						>
							more
						</span>
					)}
				</div>

				{showPopup &&
					ReactDOM.createPortal(
						<div className="popup-modal-rfi-loglist bg-black bg-opacity-50 z-50">
							<div className="popup-modal-inner bg-white rounded-xl shadow-lg p-4 max-w-md w-full">
								<h2 className="text-lg font-semibold mb-2">
									RFI Description
								</h2>

								<p className="text-gray-700 whitespace-pre-wrap">
									{value}
								</p>

								<div className="d-flex justify-content-end">
									<button
										onClick={() => setShowPopup(false)}
										className="btn btn-white"
									>
										Close
									</button>
								</div>
							</div>
						</div>,
						document.querySelector(".dashboard")
					)}
			</>
		);
	};


	const columns = useMemo(() => [
		{ Header: 'RFI Category', accessor: 'rfiCategory' },
		{ Header: 'RFI ID', accessor: 'rfi_Id' },
		{ Header: 'Raised Date', accessor: 'dateOfSubmission' },
		{	
		    Header: 'Scheduled On',
		    Cell: ({ row }) =>
		        `${row.original.dateOfInspection} ${row.original.timeOfInspection}`
		},
		{
		    Header: 'Contractor Submitted on',
		    accessor: 'contractorSubmittedOn',
		    Cell: ({ value }) => value || '-'
		},	
		{
			Header: 'RFI Description',
			accessor: 'rfiDescription',
			Cell: ({ value }) => <RfiDescCell value={value} />
		},
		
		{ Header: 'Assigned Contractor', accessor: 'nameOfRepresentative' },
		{
			Header: "Assigned Employer's Engineer",
			Cell: ({ row }) => {
				const assignedEngineer = assignedPersons[row.original.id] || row.original.assignedPersonClient || '-';
				return <span>{assignedEngineer}</span>; // Only display name
			}
		},

		{
		    Header: 'Measurement Type',
		    accessor: 'measurementType',
		    Cell: ({ value }) => value || '-'
		},
		{
		    Header: 'Inspection Qty',
		    accessor: 'totalQty',
		    Cell: ({ value }) => value ?? '-'
		},
		{
			Header: 'Inspection Status',
			accessor: 'status'
		},
		{
			Header: 'Action',
			Cell: ({ row }) => {
				const btnRef = useRef(null);

				useEffect(() => {
					buttonRefs.current[row.id] = btnRef.current;
				}, [row.id]);

				const isDropdownOpen = openDropdownRow === row.id;

				return (
					<div className="action-dropdown">
						<button
							ref={btnRef}
							className="action-button"
							onClick={(e) => {
								e.stopPropagation();
								const target = btnRef.current;
								if (isDropdownOpen) {
									setOpenDropdownRow(null);
									setDropdownInfo({ rowId: null, targetRef: null });
								} else {
									setOpenDropdownRow(row.id);
									setDropdownInfo({ rowId: row.id, targetRef: target });
								}
							}}
						>
						&#8942;
						</button>

						{isDropdownOpen && dropdownInfo.targetRef && (
							<DropdownPortal
								targetRef={dropdownInfo.targetRef}
								onClose={() => {
									setOpenDropdownRow(null);
									setDropdownInfo({ rowId: null, targetRef: null });
								}}
							>
								<button
									onClick={() => {

										console.log("Full Row Data:", row.original);

										console.log("Row Date:", row.original.dateOfInspection);
										console.log("Row Time:", row.original.timeOfInspection);

										if (!isInspectionTimeValid(row.original.dateOfInspection, row.original.timeOfInspection)) {
											alert("Inspection cannot be started before the scheduled date and time.");
											return;
										}
										handleInspectionComplete(
											row.original.id,
											row.original.status,
											row.original.dateOfInspection,
											row.original.timeOfInspection,
											row.original.inspectionStatus
										);
									}}
								>
									Start Inspection Online
								</button>

								<button
									onClick={() => {

										const r = row.original;

										// 1) Scheduled time check
										if (!isInspectionTimeValid(r.dateOfInspection, r.timeOfInspection)) {
											alert("Inspection cannot be started before the scheduled date and time.");
											return;
										}

										// 2) Common conditions
										if (r.status === "INSPECTION_DONE") {
											alert("Inspection is already closed. Further inspection not allowed.");
											return;
										}
										if (r.status === "VALIDATION_PENDING") {
											alert("Inspection is under validation process. Further inspection not allowed.");
											return;
										}


										// 3) ENGINEERING CHECK (AE/Client)
										if (deptFK === "engg") {

											if (r.status === "INSPECTED_BY_AE") {
												alert("Inspection Submitted. Further inspection not allowed.");
												return;
											}

											const allowedStatuses = [
												"INSPECTED_BY_CON",
												"AE_INSP_ONGOING",
												"UPDATED",
												"RESCHEDULED",
												"REASSIGNED",
												"UNDER_ENGG_RECTIFICATION"];

											if (!allowedStatuses.includes(r.status)) {
												alert("Inspection not allowed until Contractor completes inspection.");
												return;
											}
										}

										// 4) CONTRACTOR CHECK
										else {

											if (r.status === "INSPECTED_BY_CON") {
												alert("Inspection Submitted. Further inspection not allowed.");
												return;
											}

											const allowedStatuses = [
												"CREATED",
												"CON_INSP_ONGOING",
												"UPDATED",
												"RESCHEDULED",
												"REASSIGNED"
											];

											if (!allowedStatuses.includes(r.status)) {
												alert("Inspection Submitted. Further inspection not allowed.");
												return;
											}
										}

										// 5) If all conditions are satisfied ? Start Offline
										navigate('/rfi/rfi-inspection-form', {
											state: { rfi: r.id, skipSelfie: false, offlineMode: true }
										});

										setOpenDropdownRow(null);
										setDropdownInfo({ rowId: null, targetRef: null });
									}}
									disabled={row.original.status === "CANCELLED"}
									style={row.original.status === "CANCELLED" ? { opacity: 0.5, cursor: "not-allowed" } : {}}
								>
									Start Inspection Offline
								</button>

								{row.original.approvalStatus?.toLowerCase() === 'accepted' &&  (row.original.status === "INSPECTED_BY_AE"
									|| row.original.status === "VALIDATION_PENDING" || row.original.status === "INSPECTION_DONE"
								) && (
									<button
										onClick={() => {
											setSelectedRfi(row.original);
											setShowUploadPopupAttachDocs(true);
										}}
									>
										Upload Attachments
									</button>
								)}


								{(deptFK === 'engg' || userRole === 'it admin') &&
									row.original.status === 'INSPECTED_BY_AE' &&
									row.original.approvalStatus?.toLowerCase() === 'accepted' && (
										<button
											onClick={() => {
												setConfirmPopupData({
													message: "Are you sure you want to send this RFI for validation?",
													rfiId: row.original.id,
													onConfirm: (id) => {
														fetch(`${API_BASE_URL}/api/validation/send-for-validation/${id}`, {
															method: "POST",
															headers: { "Content-Type": "application/json" },
															credentials: "include"
														})
															.then(async (res) => {
																const text = await res.text();
																console.log("?? API response status:", res.status, "body:", text);

																if (!res.ok) {
																	alert(text);
																} else {
																	alert(text);
																	await fetchRfiDetails();
																	navigate('/rfi/rfi-validation');
																}
																setConfirmPopupData(null);
																
															})
															.catch((err) => {
																console.error("? API error:", err);
																alert("?? Something went wrong while sending RFI.");
																setConfirmPopupData(null);
															});
													},
												});
											}}
										>
											Send for Validation
										</button>
									)}

								{accessToAssignExecutive  &&
									changeExecutiveAllowedStatuses.includes(row.original.status) && (
										<div>
											<button
												onClick={() => {
													setSelectedRfiForAssign(row.original);
													setShowAssignPopup(true);
													fetchEngineersForContract(row.original.contractId);
												}}
											>
												{assignedPersons[row.original.id]
													? "Change Executive"
													: "Assign Executive"}
											</button>
										</div>
									)}



								{(deptFK === 'engg' || userRole === 'it admin' || userRole === 'data admin') &&
									row.original.status === 'INSPECTED_BY_AE' &&
									row.original.approvalStatus?.toLowerCase() === 'accepted' && (
										<button
											onClick={() => {
												setConfirmPopupData({
													message: "Are you sure you want to close RFI?",
													rfiId: row.original.id,
													onConfirm: (id) => {
														fetch(`${API_BASE_URL}/rfi/close/rfi/${id}`, {
															method: "POST",
															headers: { "Content-Type": "application/json" },
														})
															.then(async (res) => {
																const text = await res.text();
																console.log("?? API response status:", res.status, "body:", text);

																if (!res.ok) {
																	alert(text);
																} else {
																	alert(text);
																	await fetchRfiDetails();
																}
																setConfirmPopupData(null);
															})
															.catch((err) => {
																console.error("? API error:", err);
																alert("?? Something went wrong while closing the RFI.");
																setConfirmPopupData(null);
															});
													},
												});
											}}
										>
											Close RFI
										</button>
									)}

								{(userRole === 'it admin') ? (
									// ? Show only this button for IT Admin
									<button
										onClick={() => {
											navigate('/rfi/rfi-inspection-form', {
												state: { rfi: row.original.id, skipSelfie: true, viewMode: true },
											});
											setOpenDropdownRow(null);
											setDropdownInfo({ rowId: null, targetRef: null });
										}}
									>
										View
									</button>
								) : (
									<>
										{deptFK === 'engg' &&
											(row.original.status === 'INSPECTED_BY_AE' ||
												row.original.status === 'AE_INSP_ONGOING' ||
												row.original.status === 'VALIDATION_PENDING' ||
												row.original.status === 'UNDER_ENGG_RECTIFICATION' ||
												row.original.status === 'INSPECTION_DONE') && (
												<button
													onClick={() => {
														navigate('/rfi/rfi-inspection-form', {
															state: { rfi: row.original.id, skipSelfie: true, viewMode: true },
														});
														setOpenDropdownRow(null);
														setDropdownInfo({ rowId: null, targetRef: null });
													}}
												>
													View
												</button>
											)}

										{deptFK !== 'engg' && row.original.status !== 'CREATED' && (
											<button
												onClick={() => {
													navigate('/rfi/rfi-inspection-form', {
														state: { rfi: row.original.id, skipSelfie: true, viewMode: true },
													});
													setOpenDropdownRow(null);
													setDropdownInfo({ rowId: null, targetRef: null });
												}}
											>
												View
											</button>
										)}
									</>
								)}


								{userRole !== 'engg' && (

									<button
										disabled={!completedOfflineInspections[row.original.id]}
										onClick={async () => {
											try {
												const confirmed = await showConfirmationModal(
													"I hereby confirm that the information submitted in this RFI is accurate and complete to the best of my knowledge. I authorize the use of my E-Sign solely for identity verification (KYC) for submission authentication."
												);

												if (!confirmed) {
													alert("Submission cancelled.");
													return;
												}

												const rfiId = row.original.id;
												if (!rfiId) throw new Error("Invalid RFI");

												// ================= OFFLINE DATA =================
												const offlineDataArr = await getAllOfflineInspections(rfiId);
												const offlineData = offlineDataArr[0];
												const enclosures = await getOfflineEnclosures(rfiId);

												const pdfDoc = await generateOfflineInspectionPdf({
													selfieImage: offlineData.selfieImage,
													galleryImages: offlineData.galleryImages,
													testReportFile: offlineData.testReportFile,
													enclosureImages: enclosures
												});

												const pdfBlob = pdfDoc.output("blob");

												// ================= CONTRACTOR =================
												if (deptFK !== "engg") {
													const pdfFormData = new FormData();
													pdfFormData.append("pdf", pdfBlob, `${rfiId}.pdf`);
													pdfFormData.append("rfiId", rfiId);

													// Upload contractor PDF
													const uploadRes = await fetch(`${API_BASE_URL}/rfi/uploadPdfContractor`, {
														method: "POST",
														body: pdfFormData,
														credentials: "include"
													});
													if (!uploadRes.ok) throw new Error("Contractor PDF upload failed");

													// Stamp contractor PDF
													const stampForm = new FormData();
													stampForm.append("rfiId", rfiId);
													stampForm.append("txnId", generateUniqueTxnId());

													const stampRes = await fetch(`${API_BASE_URL}/rfi/stampPdfFromXml`, {
														method: "POST",
														body: stampForm,
														credentials: "include"
													});
													const stampData = await stampRes.json();
													if (!stampRes.ok || stampData.status === "error") {
														throw new Error(stampData.message || "Contractor PDF stamping failed");
													}

													alert("Contractor PDF stamped successfully");
												}

												// ================= ENGINEER =================
												else {
													const pdfFormData = new FormData();
													pdfFormData.append("pdf", pdfBlob, `${rfiId}.pdf`);
													pdfFormData.append("rfiId", rfiId);

													// Upload engineer PDF
													const uploadRes = await fetch(`${API_BASE_URL}/rfi/rfi/uploadPdf/Engg`, {
														method: "POST",
														body: pdfFormData,
														credentials: "include"
													});
													if (!uploadRes.ok) throw new Error("Engineer PDF upload failed");

													// Stamp engineer PDF
													const stampForm = new FormData();
													stampForm.append("rfiId", rfiId);

													const stampRes = await fetch(`${API_BASE_URL}/rfi/stampEnggPdfFromXml`, {
														method: "POST",
														body: stampForm,
														credentials: "include"
													});
													const stampData = await stampRes.json();
													if (!stampRes.ok || stampData.status === "error") {
														throw new Error(stampData.message || "Engineer PDF stamping failed");
													}

													alert("Engineer PDF stamped successfully");
												}

												// ================= LOCK =================
												/*												setInspectionStatusMode("SUBMITTED");
																								localStorage.setItem(`inspectionLocked_${rfiId}`, "true");
												*/
												/*												navigate("/inspection");
												*/
												// Clear offline cache
												await removeOfflineInspection(rfiId);
												await clearOfflineEnclosures(rfiId);

											} catch (err) {
												console.error(err);
												alert(err.message || "Submit failed");
											}
										}}
									>
										Submit
									</button>


									/*<button
										disabled={!completedOfflineInspections[row.original.id]}
										onClick={async () => {
											try {
												const offlineDataArr = await getAllOfflineInspections(row.original.id);
												const offlineData = offlineDataArr[0]; // ? Get the actual object

												console.log("?? Offline Data object:", offlineData);
												console.log("?? Selfie:", offlineData.selfieImage);
												console.log("?? Gallery:", offlineData.galleryImages);
												const enclosures = await getOfflineEnclosures(row.original.id);
												console.log("?? Enclosures fetched from DB:", enclosures);
												const doc = await generateOfflineInspectionPdf({
													selfieImage: offlineData.selfieImage,
													galleryImages: offlineData.galleryImages,
													testReportFile: offlineData.testReportFile,
													enclosureImages: enclosures,
												});


												// 3?? Save locally for user confirmation
												doc.save(`Offline_Inspection_${row.original.id}.pdf`);

												// 4?? Convert PDF to Blob
												const pdfBlob = doc.output("blob");

												// 5?? Upload to backend
												const pdfFormData = new FormData();
												pdfFormData.append("pdf", pdfBlob, `${row.original.id}.pdf`);
												pdfFormData.append("rfiId", row.original.id);

												const uploadRes = await fetch(`${API_BASE_URL}rfi/uploadPdf`, {
													method: "POST",
													body: pdfFormData,
													credentials: "include",
												});

												if (!uploadRes.ok) throw new Error("Failed to upload offline PDF");

												// 6?? Trigger DSC sign request
												const txnId = generateUniqueTxnId();
												const signForm = new FormData();
												signForm.append("pdfBlob", pdfBlob);
												signForm.append("sc", "Y");
												signForm.append("txnId", txnId);
												signForm.append("rfiId", row.original.id);
												signForm.append("signerName", "Swathi");
												signForm.append("contractorName", "M V");
												signForm.append("signY", 100);

												const signRes = await fetch(`${API_BASE_URL}rfi/getSignedXmlRequest`, {
													method: "POST",
													body: signForm,
													credentials: "include",
												});

												const response = await signRes.json();

												// 7?? Auto-submit DSC form
												const form = document.createElement("form");
												form.method = "POST";
												form.action = "https://es-staging.cdac.in/esignlevel2/2.1/form/signdoc";
												form.style.display = "none";

												const signedXmlRequest = document.createElement("input");
												signedXmlRequest.type = "hidden";
												signedXmlRequest.name = "eSignRequest";
												signedXmlRequest.value = response.signedXmlRequest;
												form.appendChild(signedXmlRequest);

												const aspTxnID = document.createElement("input");
												aspTxnID.type = "hidden";
												aspTxnID.name = "aspTxnID";
												aspTxnID.value = txnId;
												form.appendChild(aspTxnID);

												const contentType = document.createElement("input");
												contentType.type = "hidden";
												contentType.name = "Content-Type";
												contentType.value = "application/xml";
												form.appendChild(contentType);

												document.body.appendChild(form);
												form.submit();

												// 8?? Clear offline cache
												await removeOfflineInspection(row.original.id);
												await clearOfflineEnclosures(row.original.id);

												alert("? Offline inspection submitted successfully with images + DSC!");
											} catch (err) {
												console.error("? Offline submit failed:", err);
												alert("Failed to submit offline inspection: " + err.message);
											}
										}}

									>
										Submit
									</button>
*/


								)}




								{deptFK === 'engg' ? (
									row.original.status === "INSPECTION_DONE" && (row.original.testResEngg === null || row.original.testResEngg === "") && (
										<button
											onClick={() => {
												setSelectedRfi(row.original);
												setShowUploadPopup(true);
											}}
										>
											Upload Test Results
										</button>
									)
								) : (
									row.original.status === "INSPECTION_DONE" && row.original.testResCon === null && (
										<button
											onClick={() => {
												setSelectedRfi(row.original);
												setShowUploadPopup(true);
											}}
										>
											Upload Test Results
										</button>
									)
								)}


							</DropdownPortal>
						)}
					</div>
				);
			}
		}
	], [openDropdownRow, data]);
	
	
	

	
	
	const searchedData = useMemo(() => {

	    if (!searchText) {
	        return data;
	    }

	    const search = searchText.toLowerCase();

	    return data.filter(item =>
	        JSON.stringify(item)
	            .toLowerCase()
	            .includes(search)
	    );

	}, [data, searchText]);
	
	

	const {
	    getTableProps,
	    getTableBodyProps,
	    headerGroups,
	    page,
	    prepareRow,
	    rows,
	    state: { pageIndex },
	    nextPage,
	    previousPage,
	    canNextPage,
	    canPreviousPage,
	    pageOptions,
	    gotoPage,
	    setPageSize: tableSetPageSize,
	} = useTable(
	    {
	        columns,
	        data: searchedData,
	        initialState: {
	            pageIndex: 0,
	            pageSize
	        },
	        getRowId: row => row.rfi_Id,
	    },
	    usePagination
	);
	
	


	return (
		<div className="dashboard credted-rfi inspection">
			<div className="right">
				<div className="dashboard-main">
					<div className="rfi-table-container">
						<h2 className="section-heading">INSPECTION LIST</h2>
						
						<div className="filterRow">

						    {/* ============================================================
						        RFI CATEGORY
						       ============================================================ */}

						    <div className="filterOptions">
						        <label>RFI Category:</label>

						        <Select
						            options={rfiCategoryOptions}
						            isClearable
						            placeholder="Select RFI Category"

						            value={
						                formState.rfiCategory
						                    ? rfiCategoryOptions.find(
						                          option =>
						                              String(option.value) ===
						                              String(formState.rfiCategory)
						                      ) || {
						                          value: formState.rfiCategory,
						                          label: formState.rfiCategory
						                      }
						                    : null
						            }

						            onChange={async selected => {

						                const rfiCategory =
						                    selected?.value || "";

						                /*
						                 * Category is the only filter which changes
						                 * the visible filter group.
						                 *
						                 * Clear category-specific filters because
						                 * they belong to the previous category.
						                 */
						                const updatedFilters = {
						                    ...formState,

						                    rfiCategory,

						                    structureType: "",
						                    structureId: "",

						                    itemId: "",
						                    materialId: "",

						                    qualityOrSafetyId: ""
						                };

						                setFormState(updatedFilters);

						                await reloadAllFiltersAndData(
						                    updatedFilters
						                );
						            }}
						        />
						    </div>


						    {/* ============================================================
						        PROJECT
						       ============================================================ */}

						    <div className="filterOptions">
						        <label>Project:</label>

						        <Select
						            options={projectOptions}
						            isClearable
						            placeholder="Select Project"

						            value={
						                formState.projectId
						                    ? projectOptions.find(
						                          option =>
						                              String(option.value) ===
						                              String(formState.projectId)
						                      ) || null
						                    : null
						            }

						            onChange={async selected => {

						                const updatedFilters = {
						                    ...formState,

						                    projectId:
						                        selected?.value || ""
						                };

						                setFormState(updatedFilters);

						                /*
						                 * DO NOT clear Contract,
						                 * Structure, Item, Material, etc.
						                 *
						                 * All selected filters must remain active.
						                 */
						                await reloadAllFiltersAndData(
						                    updatedFilters
						                );
						            }}
						        />
						    </div>


						    {/* ============================================================
						        CONTRACT
						       ============================================================ */}

						    <div className="filterOptions">
						        <label>Contract:</label>

						        <Select
						            options={contractOptions}
						            isClearable
						            placeholder="Select Contract"

						            value={
						                formState.contractId
						                    ? contractOptions.find(
						                          option =>
						                              String(option.value) ===
						                              String(formState.contractId)
						                      ) || null
						                    : null
						            }

						            onChange={async selected => {

						                const updatedFilters = {
						                    ...formState,

						                    contractId:
						                        selected?.value || ""
						                };

						                setFormState(updatedFilters);

						                /*
						                 * Keep Project and all other selected
						                 * filters.
						                 */
						                await reloadAllFiltersAndData(
						                    updatedFilters
						                );
						            }}
						        />
						    </div>


						    {/* ============================================================
						        WORK
						        STRUCTURE TYPE + STRUCTURE
						       ============================================================ */}

						    {formState.rfiCategory === "WORK" && (
						        <>

						            {/* ================= STRUCTURE TYPE ================= */}

						            <div className="filterOptions">
						                <label>Structure Type:</label>

						                <Select
						                    options={structureTypeOptions}
						                    isClearable
						                    placeholder="Select Structure Type"

						                    value={
						                        formState.structureType
						                            ? structureTypeOptions.find(
						                                  option =>
						                                      String(option.value) ===
						                                      String(
						                                          formState.structureType
						                                      )
						                              ) || null
						                            : null
						                    }

						                    onChange={async selected => {

						                        const updatedFilters = {
						                            ...formState,

						                            structureType:
						                                selected?.value || ""
						                        };

						                        /*
						                         * IMPORTANT:
						                         * Do NOT clear structureId.
						                         *
						                         * Backend will filter Structure based
						                         * on the complete current combination.
						                         */
						                        setFormState(updatedFilters);

						                        await reloadAllFiltersAndData(
						                            updatedFilters
						                        );
						                    }}
						                />
						            </div>


						            {/* ================= STRUCTURE ================= */}

						            <div className="filterOptions">
						                <label>Structure:</label>

						                <Select
						                    options={structureOptions}
						                    isClearable
						                    placeholder="Select Structure"

						                    value={
						                        formState.structureId
						                            ? structureOptions.find(
						                                  option =>
						                                      String(option.value) ===
						                                      String(
						                                          formState.structureId
						                                      )
						                              ) || null
						                            : null
						                    }

						                    onChange={async selected => {

						                        const updatedFilters = {
						                            ...formState,

						                            structureId:
						                                selected?.value || ""
						                        };

						                        /*
						                         * Keep Structure Type selected.
						                         */
						                        setFormState(updatedFilters);

						                        await reloadAllFiltersAndData(
						                            updatedFilters
						                        );
						                    }}
						                />
						            </div>

						        </>
						    )}


						    {/* ============================================================
						        QUALITY / SAFETY
						        STRUCTURE TYPE + STRUCTURE + QUALITY/SAFETY
						       ============================================================ */}

						    {formState.rfiCategory === "QUALITY_OR_SAFETY" && (
						        <>

						            {/* ================= STRUCTURE TYPE ================= */}

						            <div className="filterOptions">
						                <label>Structure Type:</label>

						                <Select
						                    options={structureTypeOptions}
						                    isClearable
						                    placeholder="Select Structure Type"

						                    value={
						                        formState.structureType
						                            ? structureTypeOptions.find(
						                                  option =>
						                                      String(option.value) ===
						                                      String(
						                                          formState.structureType
						                                      )
						                              ) || null
						                            : null
						                    }

						                    onChange={async selected => {

						                        const updatedFilters = {
						                            ...formState,

						                            structureType:
						                                selected?.value || ""
						                        };

						                        /*
						                         * Do NOT clear Structure.
						                         * Do NOT clear Quality/Safety.
						                         */
						                        setFormState(updatedFilters);

						                        await reloadAllFiltersAndData(
						                            updatedFilters
						                        );
						                    }}
						                />
						            </div>


						            {/* ================= STRUCTURE ================= */}

						            <div className="filterOptions">
						                <label>Structure:</label>

						                <Select
						                    options={structureOptions}
						                    isClearable
						                    placeholder="Select Structure"

						                    value={
						                        formState.structureId
						                            ? structureOptions.find(
						                                  option =>
						                                      String(option.value) ===
						                                      String(
						                                          formState.structureId
						                                      )
						                              ) || null
						                            : null
						                    }

						                    onChange={async selected => {

						                        const updatedFilters = {
						                            ...formState,

						                            structureId:
						                                selected?.value || ""
						                        };

						                        /*
						                         * Keep Structure Type and
						                         * Quality/Safety selected.
						                         */
						                        setFormState(updatedFilters);

						                        await reloadAllFiltersAndData(
						                            updatedFilters
						                        );
						                    }}
						                />
						            </div>


						            {/* ================= QUALITY / SAFETY ================= */}

						            <div className="filterOptions">
						                <label>Quality/Safety:</label>

						                <Select
						                    options={qualitySafetyOptions}
						                    isClearable
						                    placeholder="Select Quality/Safety"

						                    value={
						                        formState.qualityOrSafetyId
						                            ? qualitySafetyOptions.find(
						                                  option =>
						                                      String(option.value) ===
						                                      String(
						                                          formState
						                                              .qualityOrSafetyId
						                                      )
						                              ) || null
						                            : null
						                    }

						                    onChange={async selected => {

						                        const updatedFilters = {
						                            ...formState,

						                            qualityOrSafetyId:
						                                selected?.value || ""
						                        };

						                        /*
						                         * Keep Project, Contract,
						                         * Structure Type and Structure.
						                         */
						                        setFormState(updatedFilters);

						                        await reloadAllFiltersAndData(
						                            updatedFilters
						                        );
						                    }}
						                />
						            </div>

						        </>
						    )}


						    {/* ============================================================
						        MATERIAL
						        ITEM + MATERIAL
						       ============================================================ */}

						    {formState.rfiCategory === "MATERIAL" && (
						        <>

						            {/* ================= ITEM ================= */}

						            <div className="filterOptions">
						                <label>Item:</label>

						                <Select
						                    options={itemOptions}
						                    isClearable
						                    placeholder="Select Item"

						                    value={
						                        formState.itemId
						                            ? itemOptions.find(
						                                  option =>
						                                      String(option.value) ===
						                                      String(
						                                          formState.itemId
						                                      )
						                              ) || null
						                            : null
						                    }

						                    onChange={async selected => {

						                        const updatedFilters = {
						                            ...formState,

						                            itemId:
						                                selected?.value || ""
						                        };

						                        /*
						                         * IMPORTANT:
						                         * Do NOT clear Material.
						                         *
						                         * Item + Material are both filters.
						                         */
						                        setFormState(updatedFilters);

						                        await reloadAllFiltersAndData(
						                            updatedFilters
						                        );
						                    }}
						                />
						            </div>


						            {/* ================= MATERIAL ================= */}

						            <div className="filterOptions">
						                <label>Material:</label>

						                <Select
						                    options={materialOptions}
						                    isClearable
						                    placeholder="Select Material"

						                    value={
						                        formState.materialId
						                            ? materialOptions.find(
						                                  option =>
						                                      String(option.value) ===
						                                      String(
						                                          formState.materialId
						                                      )
						                              ) || null
						                            : null
						                    }

						                    onChange={async selected => {

						                        const updatedFilters = {
						                            ...formState,

						                            materialId:
						                                selected?.value || ""
						                        };

						                        /*
						                         * Keep Item selected.
						                         */
						                        setFormState(updatedFilters);

						                        await reloadAllFiltersAndData(
						                            updatedFilters
						                        );
						                    }}
						                />
						            </div>

						        </>
						    )}


						    {/* ============================================================
						        CLEAR FILTERS
						       ============================================================ */}

						    <button
						        type="button"
						        className="btn btn-2 btn-primary"
						        onClick={handleClearFilters}
						    >
						        Clear Filters
						    </button>

						</div>

						<div className="table-header">
							<div className="left-align">
								<label>
									Show{' '}
									<select
										value={pageSize}
										onChange={(e) => setPageSize(Number(e.target.value))}
									>
										{[5, 10, 20, 50].map((size) => (
											<option key={size} value={size}>
												{size}
											</option>
										))}
									</select>{' '}
									entries
								</label>
							</div>
                            <div className="right-align">
                                <label>
								Search:{" "}
                                    <input
                                        className="search-input"
                                        value={searchText}
                                        onChange={(e) => setSearchText(e.target.value)}
                                        placeholder="Search RFI.."
                                    /></label>
                            </div>
                        </div>

						<div className="table-section">
							<div className="table-wrapper">
								<table {...getTableProps()} className="responsive-table">
									<thead>
										{headerGroups.map((group) => (
											<tr {...group.getHeaderGroupProps()}>
												{group.headers.map((col) => (
													<th {...col.getHeaderProps()}>
														{col.render('Header')}
													</th>
												))}
											</tr>
										))}
									</thead>

									<tbody {...getTableBodyProps()}>
										{isDataLoading ? (
											<tr>
												<td
													colSpan={columns.length}
													className="message-cell"
												>
													<i className="fa fa-spinner fa-spin"></i>{" "}
													Loading...
												</td>
											</tr>
										) : page.length === 0 ? (
											<tr>
												<td
													colSpan={columns.length}
													className="message-cell"
												>
													No RFIs Found
												</td>
											</tr>
										) : (
											page.map((row) => {
												prepareRow(row);

												return (
													<tr {...row.getRowProps()}>
														{row.cells.map((cell) => (
															<td {...cell.getCellProps()}>
																{cell.render('Cell')}
															</td>
														))}
													</tr>
												);
											})
										)}
									</tbody>
								</table>
							</div>
						</div>

						<div className="paginationBar">
							<span>
								Showing {rows.length === 0 ? 0 : pageIndex * pageSize + 1} to{" "}
								{Math.min((pageIndex + 1) * pageSize, rows.length)} of {rows.length} entries
							</span>

							<div className="paginationBtns">
								<button onClick={previousPage} disabled={!canPreviousPage}>
								&laquo;
								</button>

								{/* Current Page / Total Pages */}
								<span style={{ fontWeight: 'bold' }}>
									Page {pageIndex + 1} of {pageOptions.length}
								</span>


								{/* Next Button */}
								<button onClick={nextPage} disabled={!canNextPage}>
								&raquo;
								</button>
							</div>
						</div>
					</div>
				</div>
				{confirmPopupData && (
					<div className="popup">
						<h3>Send for Validation</h3>
						<p>{confirmPopupData.message}</p>
						<div className="popup-actions">
							<div className='sendForValidation-popup-btn'>
								<button onClick={() => setConfirmPopupData(null)}>Cancel</button>
								<button onClick={() => confirmPopupData.onConfirm(confirmPopupData.rfiId)}>
									Yes
								</button>
							</div>
						</div>
					</div>
				)}

				{showAssignPopup && (
					<div className="popup-overlay">
						<div className="popup">

							<h3>Select Person to Assign</h3>

							{isFetchingEngineer && (
								<p
									style={{
										textAlign: "center",
										marginBottom: "10px",
										color: "#007A7A",
										fontWeight: "600"
									}}
								>
									<i className="fa fa-spinner fa-spin"></i>{" "}
									Loading Engineers...
								</p>
							)}

							<select
								onChange={handleSelectPerson}
								disabled={isFetchingEngineer}
								value={
									selectedPerson
										? `${selectedPerson.userId},${selectedPerson.username},${selectedPerson.department}`
										: ""
								}
							>
								<option value="">
									{isFetchingEngineer
										? "Loading Engineers..."
										: "Select"}
								</option>

								{!isFetchingEngineer &&
									engineerOptions.map((person, idx) => {

										const [userId, username] = person.split(",");

										return (
											<option
												key={idx}
												value={person}
											>
												{userId} - {username}
											</option>
										);
									})
								}
							</select>

							<div className="popup-buttons">
								<button
									type="button"
									onClick={() => {
										setShowAssignPopup(false);
										setSelectedPerson(null);
									}}
								>
									Cancel
								</button>

								<button
									type="button"
									onClick={handleAssignSubmit}
									disabled={
										isFetchingEngineer ||
										!selectedPerson
									}
								>
									{isFetchingEngineer
										? "Loading..."
										: "Done"}
								</button>
							</div>

						</div>
					</div>
				)}

				{showUploadPopup && (
					<div className="inspection popup-overlay" onClick={() => setShowUploadPopup(false)}>
						<div className="upload-popup" onClick={(e) => e.stopPropagation()}>
							<button
								type="button"
								className="close-btn"
								onClick={handleClosePopPupTestResult}
							>
								&times;
							</button>
							<h3>Upload Test Results</h3>

							<div className="form-group">
								<label>Tests in Site/Lab:</label>
								<select
									value={selectedTestType}
									onChange={(e) => setSelectedTestType(e.target.value)}
								>
									<option value="">-- Select --</option>
									<option value="Site">Site</option>
									<option value="Lab">Lab</option>
								</select>
							</div>

							<div className="form-group">
								<label>Tests in Lab/Site:</label>
								<a
									href="#"
									className="upload-link"
									onClick={(e) => {
										e.preventDefault();
										document.getElementById("uploadInput").click();
									}}
								>
									Upload Documents ??
								</a>
								<input
									type="file"
									id="uploadInput"
									style={{ display: "none" }}
									accept=".pdf,application/pdf"
									onChange={(e) => handlePdfSelection(e, setUploadedFile)}
								/>
								{uploadedFile && <p>Uploaded: {uploadedFile.name}</p>}
							</div>

							<button className="done-btn"
								onClick={handleUploadTestReport}
								disabled={isUploadingTestRep}>
								{isUploadingTestRep ? "Uploading.." : "Upload"}
							</button>
						</div>
					</div>
				)}


				{showUploadPopupAttachDocs && (
					<div
						className="inspection popup-overlay"
						onClick={() => setShowUploadPopupAttachDocs(false)}   // ? correct close
					>
						<div className="upload-popup" onClick={(e) => e.stopPropagation()}>
						<button
							type="button"
							className="close-btn"
							onClick={handleClosePopPupAttachement}
						>
							&times;
						</button>
							<h3>Upload Attachment</h3>

							{/* ? DESCRIPTION */}
							<div className="form-group">
								<label>Description:</label>
								<input
									type="text"
									value={attachmentDescription}
									onChange={(e) => setAttachmentDescription(e.target.value)}
									placeholder="Enter description"
								/>
							</div>

							{/* ? FILE */}
							<div className="form-group">
								<label>Attach File:</label>

								<a
									href="#"
									className="upload-link"
									onClick={(e) => {
										e.preventDefault();
										document.getElementById("uploadInputAttachment").click();
									}}
								>
									Upload Documents ??
								</a>

								<input
									type="file"
									id="uploadInputAttachment"
									style={{ display: "none" }}
									accept=".pdf,application/pdf"
									onChange={(e) => handlePdfSelection(e, setUploadedFile)}
								/>

								{uploadedFile && <p style={{ text: "none" }}><strong>Selected File:</strong> {uploadedFile.name}</p>}
							</div>

							<button className="done-btn"
							 onClick={handleUploadAttachment}
							 disabled={isUploadingAttachment}>
								{isUploadingAttachment ? "Uploading..." : "Upload"}
							</button>
						</div>
					</div>
				)}




			</div>
		</div>
	);
};

export default Inspection;