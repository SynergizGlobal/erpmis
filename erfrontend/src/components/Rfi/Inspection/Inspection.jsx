import React, { useMemo, useState, useEffect, useRef } from 'react';
import { useTable, usePagination } from 'react-table';
import { useNavigate, useLocation } from 'react-router-dom';
import './Inspection.css';
import DropdownPortal from '../DropdownPortal/DropdownPortal';
import axios from 'axios';
import ReactDOM from "react-dom";
import Select from "react-select";
import { PDFDocument } from "pdf-lib"
import { jsPDF } from "jspdf";
import { API_BASE_URL } from "../../../config";
import { useParams } from "react-router-dom";








const EMPTY_INSPECTION_FILTERS = {
	rfiCategory: "",
	projectId: "",
	contractId: "",
	structureType: "",
	structureId: "",
	itemId: "",
	materialId: "",
	qualityOrSafetyId: ""
};

const inspectionFilterStorageKey = () =>
	`inspectionListFilters_${localStorage.getItem("userId") || "anon"}`;

const readSavedInspectionFilters = () => {
	try {
		const raw = sessionStorage.getItem(inspectionFilterStorageKey());
		if (!raw) return null;
		const parsed = JSON.parse(raw);
		return {
			filters: { ...EMPTY_INSPECTION_FILTERS, ...(parsed.filters || {}) },
			searchText: parsed.searchText || "",
			pageSize: Number(parsed.pageSize) || 5
		};
	} catch (e) {
		return null;
	}
};

const Inspection = () => {
	const [savedView] = useState(() => readSavedInspectionFilters());
	const [selectedRfi, setSelectedRfi] = useState(null);
	const [error, setError] = useState(null);
	const [assignedPersons, setAssignedPersons] = useState({});
	const [pageSize, setPageSize] = useState(savedView?.pageSize ?? 5);
	const [openDropdownRow, setOpenDropdownRow] = useState(null);
	const [dropdownInfo, setDropdownInfo] = useState({ rowId: null, targetRef: null });
	const buttonRefs = useRef({});
	const navigate = useNavigate();
	const [data, setData] = useState([]);
	const [confirmPopupData, setConfirmPopupData] = useState(null);
	const [isDataLoading,setIsDataLoading] = useState(false);
	const [showUploadPopup, setShowUploadPopup] = useState(false);
	const [showUploadPopupAttachDocs, setShowUploadPopupAttachDocs] = useState(false);
	const [attachmentDescription, setAttachmentDescription] = useState("");

	const [selectedTestType, setSelectedTestType] = useState('');
	const [uploadedFile, setUploadedFile] = useState(null);

	const userRole = localStorage.getItem("userRoleNameFk")?.toLowerCase();
	const userType = localStorage.getItem("userTypeFk")?.toLowerCase();
	
	const [showAssignPopup, setShowAssignPopup] = useState(false);
	const [selectedPerson, setSelectedPerson] = useState('');
	const [engineerOptions, setEngineerOptions] = useState([]);
	const [selectedRfiForAssign, setSelectedRfiForAssign] = useState(null);

	// Send-for-validation popup state
	const [showValidationPopup, setShowValidationPopup] = useState(false);
	const [validationOptions, setValidationOptions] = useState([]);
	const [selectedValidator, setSelectedValidator] = useState(null);
	const [isFetchingValidators, setIsFetchingValidators] = useState(false);
	const [isSending, setIsSending] = useState(false);
	const [selectedRfiForValidation, setSelectedRfiForValidation] = useState(null);

	const [isUploadingAttachment, setIsUploadingAttachment] = useState(false);
	const [isUploadingTestRep, setIsUploadingTestRep] = useState(false);
	
	const [isFetchingEngineers, setIsFetchingEngineers] = useState(false);
	const [inspectionAccessByCategory, setInspectionAccessByCategory] = useState({});
	const [isInspectionAccessLoading, setIsInspectionAccessLoading] = useState(true);


	const { id } = useParams();

	
	
	const [searchText, setSearchText] = useState(savedView?.searchText ?? "");
	
	const isITAdmin = userRole === "it admin";
	const isDataAdmin = userRole === "data admin";
	const isDyHOD = userType === "dyhod";
	
	
	const accessToAssignExecutive = isITAdmin || isDataAdmin || isDyHOD ;

	const [formState, setFormState] = useState(savedView?.filters ?? { ...EMPTY_INSPECTION_FILTERS });

	const [rfiCategoryOptions, setRfiCategoryOptions] = useState([]);
	const [projectOptions, setProjectOptions] = useState([]);
	const [contractOptions, setContractOptions] = useState([]);
	const [structureTypeOptions, setStructureTypeOptions] = useState([]);
	const [structureOptions, setStructureOptions] = useState([]);
	const [itemOptions, setItemOptions] = useState([]);
	const [materialOptions, setMaterialOptions] = useState([]);
	const [qualitySafetyOptions, setQualitySafetyOptions] = useState([]);
	


	const location = useLocation();
	
	
//	const { filterStatus } = location.state || {};
	
	const [dashboardFilterStatus, setDashboardFilterStatus] = useState(
	    Array.isArray(location.state?.filterStatus)
	        ? location.state.filterStatus
	        : []
	);

	const changeExecutiveAllowedStatuses = [
		"CREATED",
		"UPDATED",
		"RESCHEDULED",
		"REASSIGNED",
		"REOPENED",
		"CON_INSP_ONGOING",
		"INSPECTED_BY_CON",
		"AE_INSP_PENDING"
	];
	
	
	const [bulkSubmitting, setBulkSubmitting] = useState(false);

	// DSC is requested only when the inspection type requires it.
	const [showDscModal, setShowDscModal] = useState(false);
	const [dscLoading, setDscLoading] = useState(false);
	const [esignLoading, setEsignLoading] = useState(false);
	const [pendingInspection, setPendingInspection] = useState(null);
	
	
const handleNoRfiBulkSubmission = async () => {
    if (bulkSubmitting) return;

    const confirmed = window.confirm(
        "Generate and submit the next 50 RFI Required = NO RFIs that are pending from Engineer side?"
    );

    if (!confirmed) return;

    try {
        setBulkSubmitting(true);

        const response = await axios.post(
            `${API_BASE_URL}/rfi/bulkSubmitNoRfiRequired`,
            {},
            {
                withCredentials: true
            }
        );

        const result = response.data;

        console.log(
            "No RFI bulk submission result:",
            result
        );

        // =====================================================
        // SESSION EXPIRED / NOT LOGGED IN
        // =====================================================

        if (
            result?.success === false &&
            result?.message
        ) {
            alert(result.message);
            return;
        }

        // =====================================================
        // NORMAL SUCCESS RESPONSE
        // =====================================================

        const submittedRfiNumbers =
            result.submittedRfiNumbers || [];

        const failedRfiNumbers =
            result.failedRfiNumbers || [];

        let message =
            `Bulk submission completed.\n\n` +
            `Total Found: ${result.totalFound || 0}\n` +
            `Successfully Submitted: ${result.success || 0}\n` +
            `Skipped - No Measurement: ${result.skippedNoMeasurement || 0}\n` +
            `Failed: ${result.failed || 0}\n\n`;

        if (submittedRfiNumbers.length > 0) {
            message +=
                `Submitted RFI No:\n` +
                submittedRfiNumbers.join("\n") +
                `\n\n`;
        }

        if (failedRfiNumbers.length > 0) {
            message +=
                `Failed RFI No:\n` +
                failedRfiNumbers.join("\n");
        }

        alert(message);

        await fetchRfiDetails();

    } catch (error) {

        console.error(
            "No RFI bulk submission failed:",
            error
        );

        // =====================================================
        // HTTP 401 - SESSION EXPIRED
        // =====================================================

        if (error?.response?.status === 401) {

            const loginMessage =
                error?.response?.data?.message ||
                "Session expired. Please login again.";

            alert(loginMessage);

            return;
        }

        // =====================================================
        // OTHER ERROR
        // =====================================================

        const errorMessage =
            error?.response?.data?.message ||
            (
                typeof error?.response?.data === "string"
                    ? error.response.data
                    : null
            ) ||
            error?.message ||
            "Bulk submission failed.";

        alert(
            `Bulk submission failed.\n\n${errorMessage}`
        );

    } finally {

        setBulkSubmitting(false);
    }
};
	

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
	
	
	
	
	
		const buildFilterPayload = (
		    filters,
		    statusFilter = dashboardFilterStatus
		) => {
		    return {
		        rfiId: id ? Number(id) : null,
		
		        rfiCategory: filters.rfiCategory || null,
		        projectId: filters.projectId || null,
		        contractId: filters.contractId || null,
		        structureType: filters.structureType || null,
		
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
		
		        materialId: filters.materialId || null,
		
		        qualityOrSafetyId:
		            filters.qualityOrSafetyId !== "" &&
		            filters.qualityOrSafetyId !== null &&
		            filters.qualityOrSafetyId !== undefined
		                ? Number(filters.qualityOrSafetyId)
		                : null,
		
		        filterStatus: statusFilter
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

	    const initialFilters = savedView?.filters ?? {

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

	}, [id]);
	
	
	
	
	
	useEffect(() => {
	    try {
	        sessionStorage.setItem(
	            inspectionFilterStorageKey(),
	            JSON.stringify({ filters: formState, searchText, pageSize })
	        );
	    } catch (e) {
	    }
	}, [formState, searchText, pageSize]);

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


	
	
	
	
	const normalizeRfiCategory = (rfiCategory) => {
	    const category = String(rfiCategory || "").trim().toUpperCase();
	    return ["QUALITY", "SAFETY", "QUALITY_OR_SAFETY"].includes(category)
	        ? "QUALITY_OR_SAFETY"
	        : category;
	};

	const checkInspectionAccess = async (rfiCategory) => {
	    const category = normalizeRfiCategory(rfiCategory);
	    try {
	        const response = await axios.get(
	            `${API_BASE_URL}/inspection-access`,
	            {
	                params: { rfiCategory: category },
	                withCredentials: true
	            }
	        );
	        return response.data;
	    } catch (error) {
	        console.error(`Inspection permission check failed for ${category}:`, error);
	        return {
	            hasAccess: false,
	            accessType: "NO_ACCESS",
	            message: error?.response?.data?.message ||
	                "Unable to verify inspection permission."
	        };
	    }
	};

	// Load role-based inspection access for every supported RFI category on page load.
	useEffect(() => {
	    let cancelled = false;

	    const loadInspectionAccess = async () => {
	        setIsInspectionAccessLoading(true);
	        const categories = ["WORK", "MATERIAL", "QUALITY_OR_SAFETY"];

	        try {
	            const results = await Promise.all(
	                categories.map(async (category) => ({
	                    category,
	                    access: await checkInspectionAccess(category)
	                }))
	            );

	            if (cancelled) return;

	            const accessMap = {};
	            results.forEach(({ category, access }) => {
	                accessMap[category] = access;
	            });

	            setInspectionAccessByCategory(accessMap);
	            console.log("Inspection access by category:", accessMap);
	        } finally {
	            if (!cancelled) setIsInspectionAccessLoading(false);
	        }
	    };

	    loadInspectionAccess();
	    return () => {
	        cancelled = true;
	    };
	}, []);

	const getInspectionAccessForCategory = async (rfiCategory) => {
	    const category = normalizeRfiCategory(rfiCategory);
	    const cachedAccess = inspectionAccessByCategory[category];

	    if (cachedAccess) return cachedAccess;

	    const access = await checkInspectionAccess(category);
	    setInspectionAccessByCategory((previous) => ({
	        ...previous,
	        [category]: access
	    }));
	    return access;
	};



	const isDscRequired = (rfi) => {
	    const category = rfi?.rfiCategory?.trim()?.toUpperCase() || "";
	    const rfiRequired = rfi?.isRfiRequired?.trim()?.toLowerCase() || "";

	    // WORK RFI: DSC required only when isRfiRequired is YES.
	    if (category === "WORK") {
	        return rfiRequired === "yes";
	    }

	    // MATERIAL RFI: DSC is always required.
	    if (category === "MATERIAL") {
	        return true;
	    }
		
		// MATERIAL RFI: DSC is always required.
		if (category === "QUALITY_OR_SAFETY") {
		    return true;
		}

	    // Other categories: DSC required by default.
	    return true;
	};

	const closeInspectionDropdown = () => {
	    setOpenDropdownRow(null);
	    setDropdownInfo({
	        rowId: null,
	        targetRef: null
	    });
	};

	const navigateToInspectionForm = ({
	    rfiId,
	    inspectionMode,
	    accessType
	}) => {
	    navigate("/rfi/inspection-form", {
	        state: {
	            rfi: rfiId,
            ...(inspectionMode === "OFFLINE" ? { skipSelfie: true } : {}),
            inspectionMode,
            accessType
        }
	    });

	    closeInspectionDropdown();
	};

	const openDscForInspection = ({
	    rfiId,
	    inspectionMode,
	    accessType,
	    rfi
	}) => {
	    setPendingInspection({
	        rfiId,
        inspectionMode,
        accessType,
        rfi
    });
    setShowDscModal(true);
	};

	const generateUniqueTxnId = () => {
	    const timestamp = Date.now();
	    const randomSuffix = Math.floor(Math.random() * 1000)
	        .toString()
	        .padStart(3, "0");

	    return `${timestamp}${randomSuffix}`;
	};

	const navigateAfterSignature = (inspection) => {
	    if (!inspection) {
	        alert("Inspection details not found.");
	        return;
	    }

	    setShowDscModal(false);
	    setPendingInspection(null);

	    navigateToInspectionForm(inspection);
	};

	const startCDACSign = async (userId) => {
	    try {
	        const doc = new jsPDF();

	        doc.setFontSize(16);
        doc.text("User DSC Placeholder PDF", 20, 30);
        doc.text(
	            "Generated for first-time Aadhaar/DSC signing",
	            20,
	            40
	        );
        doc.text(`User ID: ${userId || ""}`, 20, 50);
        doc.text(
	            `Date: ${new Date().toLocaleString()}`,
	            20,
	            60
	        );

	        const pdfBlob = doc.output("blob");
	        const signY = 80;
	        const txnId = generateUniqueTxnId();

	        const formData = new FormData();

	        formData.append("pdfBlob", pdfBlob, "dummy.pdf");
	        formData.append("sc", "Y");
	        formData.append("txnId", txnId);
	        formData.append("signerName", userId || "");
	        formData.append("contractorName", "M V");
	        formData.append("signY", Math.floor(signY));

	        const signRes = await fetch(
	            `${API_BASE_URL}/rfi/getSignedXmlRequestSimple`,
	            {
	                method: "POST",
	                body: formData,
	                credentials: "include"
	            }
	        );

	        if (!signRes.ok) {
	            const errorText = await signRes.text();
            throw new Error(
	                errorText || "Failed to get signed XML"
	            );
	        }

	        const response = await signRes.json();

	        console.log("eSign request response:", response);

	        if (
	            !response?.signedXmlRequest ||
	            !response?.txnId
	        ) {
	            throw new Error(
	                "Invalid response from eSign server."
	            );
	        }

	        const esignWindow = window.open(
	            "",
	            "esignPortal",
	            "width=800,height=600,resizable=yes,scrollbars=yes"
	        );

	        if (!esignWindow) {
	            throw new Error(
	                "Please allow pop-ups for this site."
	            );
	        }

	        const form = document.createElement("form");

	        form.method = "POST";
        form.action =
	            "https://es-staging.cdac.in/esignlevel2/2.1/form/signdoc";
        form.target = "esignPortal";
        form.style.display = "none";

	        const signedXmlInput =
	            document.createElement("input");

	        signedXmlInput.type = "hidden";
	        signedXmlInput.name = "eSignRequest";
        signedXmlInput.value =
	            response.signedXmlRequest;

	        form.appendChild(signedXmlInput);

	        const txnIdInput =
	            document.createElement("input");

	        txnIdInput.type = "hidden";
	        txnIdInput.name = "aspTxnID";
        txnIdInput.value = response.txnId;

	        form.appendChild(txnIdInput);

	        const contentTypeInput =
	            document.createElement("input");

	        contentTypeInput.type = "hidden";
	        contentTypeInput.name = "Content-Type";
        contentTypeInput.value = "application/xml";

	        form.appendChild(contentTypeInput);

	        document.body.appendChild(form);
        form.submit();

	        localStorage.setItem("askForDSC", "false");

	        console.log(
	            "eSign request submitted successfully."
	        );

	        return true;
	    } catch (error) {
	        console.error("CDAC Sign Error:", error);

	        alert(
	            error?.message ||
	            "eSign failed. Check console for details."
	        );

	        return false;
	    }
	};

	const handleEsign = async () => {
	    if (!pendingInspection || esignLoading) {
	        return;
	    }

	    try {
	        setEsignLoading(true);

	        const userId =
	            localStorage.getItem("userId");

	        await startCDACSign(userId);
    } finally {
	        setEsignLoading(false);
			setShowDscModal(false);
	    }
	};

	const handleDSCSign = async () => {
	    if (!pendingInspection || dscLoading) {
	        return;
	    }

	    try {
	        setDscLoading(true);

	        const ports = [
	            1585,
	            2095,
	            2015,
	            2568
	        ];

	        let workingPort = null;

	        for (const port of ports) {
	            try {
	                const res = await fetch(
	                    `https://127.0.0.1:${port}/getVersion`,
	                    {
	                        method: "GET"
	                    }
	                );

	                if (res.ok) {
	                    workingPort = port;
	                    break;
	                }
	            } catch (error) {
	                console.log(
	                    `emSigner not available on port ${port}`
	                );
	            }
	        }

	        if (!workingPort) {
	            alert(
	                "Please start emSigner and connect DSC token."
	            );
	            return;
	        }

	        console.log(
	            "emSigner running on port:",
	            workingPort
	        );

	        const userId =
	            localStorage.getItem("userId");

	        /*
	         * Keep the same DSC response format currently used
	         * by the application backend.
	         */
	        const signedXml = `
<SignedXML>
    <userId>${userId || ""}</userId>
    <signedAt>${new Date().toISOString()}</signedAt>
    <port>${workingPort}</port>
    <status>SIGNED</status>
</SignedXML>`;

	        const saveRes = await fetch(
	            `${API_BASE_URL}/rfi/saveDSCResponse`,
	            {
	                method: "POST",
	                headers: {
	                    "Content-Type":
	                        "application/json"
	                },
	                credentials: "include",
	                body: JSON.stringify({
	                    userId,
	                    signedResponse: signedXml
	                })
	            }
	        );

	        const contentType =
	            saveRes.headers.get("Content-Type") || "";

	        const responseData =
	            contentType.includes("application/json")
	                ? await saveRes.json()
	                : await saveRes.text();

	        if (!saveRes.ok) {
	            const message =
	                typeof responseData === "string"
	                    ? responseData
	                    : responseData?.message ||
	                      "DSC response could not be saved.";

	            throw new Error(message);
	        }

	        console.log(
	            "DSC response saved:",
	            responseData
	        );

	        const inspection = pendingInspection;

	        navigateAfterSignature(inspection);
    } catch (error) {
	        console.error(
	            "DSC signing failed:",
	            error
	        );

	        alert(
	            error?.message ||
	            "DSC signing failed."
	        );
    } finally {
	        setDscLoading(false);
			setShowDscModal(false);
	    }
	};

	useEffect(() => {
	    const handleEsignComplete = (event) => {
	        if (event.data === "esign-completed") {
	            console.log(
	                "eSign completed."
	            );

	            if (pendingInspection) {
	                navigateAfterSignature(
	                    pendingInspection
	                );
	            }
	        }
	    };

	    window.addEventListener(
	        "message",
	        handleEsignComplete
	    );

	    return () => {
	        window.removeEventListener(
	            "message",
	            handleEsignComplete
	        );
	    };
	}, [pendingInspection]);
	
	

	const startInspectionAfterValidation = async ({
	    rfiId,
	    inspectionMode,
	    accessType,
	    r
	}) => {
	    // ------------------------------------------------
	    // 7. DSC / eSign decision
	    // ------------------------------------------------

	    if (!isDscRequired(r)) {
	        // Work RFI with rfi_required = NO
	        // No signature required. Start inspection directly.
	        navigateToInspectionForm({
	            rfiId,
	            inspectionMode,
	            accessType
	        });
	        return;
	    }

	    // ------------------------------------------------
	    // 8. Check whether user already has a signature
	    // ------------------------------------------------

	    const userId = localStorage.getItem("userId");

	    try {
	        const response = await fetch(
	            `${API_BASE_URL}/api/checkUserSignature?userId=${userId}`,
	            {
	                method: "GET",
	                credentials: "include"
	            }
	        );

	        if (!response.ok) {
	            throw new Error(
	                "Unable to check digital signature status."
	            );
	        }

	        const data = await response.json();



	        // ------------------------------------------------
	        // Signature already exists
	        // ------------------------------------------------

	        if (data?.exists === true) {
	            navigateToInspectionForm({
	                rfiId,
	                inspectionMode,
	                accessType
	            });

	            return;
	        }


	        openDscForInspection({
	            rfiId,
	            inspectionMode,
	            accessType,
	            r
	        });

	    } catch (error) {
	        console.error(
	            "Error checking user signature:",
	            error
	        );

	        alert(
	            error?.message ||
	            "Unable to verify digital signature status."
	        );
	    }
	};


	const handleInspectionComplete = async (
	    rfi,
	    status,
	    dateOfInspection,
	    timeOfInspection,
	    inspectionStatus,
	    rfiCategory,
	    rfiRow
	) => {

	    // ------------------------------------------------
	    // 1. CHECK USER PERMISSION FIRST
	    // ------------------------------------------------

	    const access = await getInspectionAccessForCategory(rfiCategory);

	    console.log("RFI Category:", rfiCategory);
	    console.log("Inspection Access:", access);

	    if (!access?.hasAccess) {
	        alert(
	            access?.message ||
	            "You do not have permission to perform inspection."
	        );
	        return;
	    }

	    // ------------------------------------------------
	    // 2. IDENTIFY ENGINEER / CONTRACTOR
	    // ------------------------------------------------

	    const isEngineer = access.accessType === "ENGINEER";
	    const isContractor = access.accessType === "CONTRACTOR";

	    // Use complete RFI row to identify rfi_required.
	    const rawRfiRequired =
	        rfiRow?.isRfiRequired ??
	        rfiRow?.rfiRequired ??
	        rfiRow?.rfi_required;

	    const isRfiNotRequired =
	        String(rawRfiRequired ?? "")
	            .trim()
	            .toUpperCase() === "NO";

	    console.log("Raw rfi_required value:", rawRfiRequired);
	    console.log("Is RFI Required NO:", isRfiNotRequired);
	    console.log("Access Type:", access.accessType);
	    console.log("RFI Status:", status);

	    // ------------------------------------------------
	    // 3. CONTRACTOR + RFI_REQUIRED = NO
	    // Contractor inspection is skipped.
	    // ------------------------------------------------

	    if (isContractor && isRfiNotRequired) {
	        alert(
	            "This RFI does not require contractor inspection. It is already submitted and is awaiting engineer inspection."
	        );
	        return;
	    }

	    // ------------------------------------------------
	    // 4. SCHEDULED DATE/TIME VALIDATION
	    // Only contractors must follow the schedule.
	    // Engineers can start without this validation.
	    // ------------------------------------------------

	    if (isContractor && !isRfiNotRequired) {

	        if (
	            !isInspectionTimeValid(
	                dateOfInspection,
	                timeOfInspection
	            )
	        ) {
	            alert(
	                "Inspection cannot be started before the scheduled date and time."
	            );
	            return;
	        }
	    }

	    // ------------------------------------------------
	    // 5. INSPECTION ALREADY COMPLETED
	    // ------------------------------------------------

	    if (status === "INSPECTION_DONE") {
	        alert(
	            "Inspection is already closed. Further inspection not allowed."
	        );
	        return;
	    }

	    // ------------------------------------------------
	    // 6. VALIDATION PENDING
	    // ------------------------------------------------

	    if (status === "VALIDATION_PENDING") {
	        alert(
	            "Inspection is under validation process. Further inspection not allowed."
	        );
	        return;
	    }

	    // ------------------------------------------------
	    // 7. ENGINEER WORKFLOW
	    // ------------------------------------------------

	    if (isEngineer) {

	        // Engineer has already submitted inspection.
	        if (status === "INSPECTED_BY_AE") {
	            alert(
	                "Inspection Submitted. Further inspection not allowed."
	            );
	            return;
	        }

	        // Normal engineer inspection statuses.
	        const allowedEngineerStatuses = [
	            "INSPECTED_BY_CON",
	            "AE_INSP_PENDING",
	            "AE_INSP_ONGOING",
	            "UPDATED",
	            "RESCHEDULED",
	            "REASSIGNED",
	            "UNDER_ENGG_RECTIFICATION"
	        ];

	        if (!isRfiNotRequired) {

	            // Normal RFI workflow.
	            if (!allowedEngineerStatuses.includes(status)) {
	                alert(
	                    "Inspection not allowed until Contractor completes inspection."
	                );
	                return;
	            }

	        } else {

	            // RFI Required = NO
	            // Contractor inspection is skipped.
	            const allowedEngineerStatusesForNoRfi = [
	                "AE_INSP_PENDING",
	                "AE_INSP_ONGOING",
	                "UPDATED",
	                "RESCHEDULED",
	                "REASSIGNED",
	                "UNDER_ENGG_RECTIFICATION"
	            ];

	            if (!allowedEngineerStatusesForNoRfi.includes(status)) {
	                alert(
	                    "Inspection cannot be started in the current status."
	                );
	                return;
	            }
	        }

	    }

	    // ------------------------------------------------
	    // 8. CONTRACTOR WORKFLOW
	    // ------------------------------------------------

	    else if (isContractor) {

	        // Contractor has already submitted inspection.
	        if (status === "INSPECTED_BY_CON") {
	            alert(
	                "Inspection Submitted. Further inspection not allowed."
	            );
	            return;
	        }

	        const allowedContractorStatuses = [
	            "CREATED",
	            "CON_INSP_ONGOING",
	            "UPDATED",
	            "RESCHEDULED",
	            "REASSIGNED",
	            "UNDER_CON_RECTIFICATION"
	        ];

	        if (!allowedContractorStatuses.includes(status)) {
	            alert(
	                "Inspection Submitted. Further inspection not allowed."
	            );
	            return;
	        }

	    } else {
	        alert("Invalid inspection access type.");
	        return;
	    }

	    // ------------------------------------------------
	    // 9. START ONLINE INSPECTION / DSC DECISION
	    // ------------------------------------------------

	    startInspectionAfterValidation({
	        rfiId: rfi,
	        inspectionMode: "ONLINE",
	        accessType: access.accessType,
	        r: rfiRow || {
	            id: rfi,
	            rfiCategory
	        }
	    });

	};


const handleOfflineInspection = async (r) => {
    // ------------------------------------------------
    // 1. CHECK USER PERMISSION FIRST
    // ------------------------------------------------
    const access = await getInspectionAccessForCategory(r.rfiCategory);

    console.log("RFI Category:", r.rfiCategory);
    console.log("Inspection Access:", access);
    console.log("RFI Required:", r.rfiRequired ?? r.rfi_required);

    if (!access?.hasAccess) {
        alert(
            access?.message ||
            "You do not have permission to perform inspection."
        );
        return;
    }

    // ------------------------------------------------
    // 2. IDENTIFY ENGINEER / CONTRACTOR
    // ------------------------------------------------
    const isEngineer = access.accessType === "ENGINEER";
    const isContractor = access.accessType === "CONTRACTOR";

    // Normalize the RFI required value
	const rawRfiRequired =
	    r.isRfiRequired ?? r.rfiRequired ?? r.rfi_required;
    const isRfiNotRequired =
        String(rawRfiRequired ?? "")
            .trim()
            .toUpperCase() === "NO";

    console.log("Raw rfi_required value:", rawRfiRequired);
    console.log("Is RFI Required NO:", isRfiNotRequired);
    console.log("Access Type:", access.accessType);
    console.log("RFI Status:", r.status);

    // ------------------------------------------------
    // 3. CONTRACTOR + RFI_REQUIRED = NO
    // Already considered submitted when the RFI is created.
    // Contractor must not start inspection.
    // ------------------------------------------------
    if (isContractor && isRfiNotRequired) {
        alert(
            "This RFI does not require contractor inspection. It is already submitted and is awaiting engineer inspection."
        );
        return;
    }

    // ------------------------------------------------
    // 4. SCHEDULED DATE/TIME
    // Only contractors must follow the schedule.
    // Engineers do not require scheduled date/time validation.
    // ------------------------------------------------
    if (isContractor && !isRfiNotRequired) {
        if (
            !isInspectionTimeValid(
                r.dateOfInspection,
                r.timeOfInspection
            )
        ) {
            alert(
                "Inspection cannot be started before the scheduled date and time."
            );
            return;
        }
    }

    // ------------------------------------------------
    // 5. INSPECTION COMPLETED
    // ------------------------------------------------
    if (r.status === "INSPECTION_DONE") {
        alert(
            "Inspection is already closed. Further inspection not allowed."
        );
        return;
    }

    // ------------------------------------------------
    // 6. VALIDATION PENDING
    // ------------------------------------------------
    if (r.status === "VALIDATION_PENDING") {
        alert(
            "Inspection is under validation process. Further inspection not allowed."
        );
        return;
    }

    // ------------------------------------------------
    // 7. ENGINEER WORKFLOW
    // ------------------------------------------------
    if (isEngineer) {
        // Inspection has already been submitted by the engineer.
        if (r.status === "INSPECTED_BY_AE") {
            alert(
                "Inspection Submitted. Further inspection not allowed."
            );
            return;
        }

        // Engineer-eligible statuses when contractor inspection
        // has been completed or the RFI is not required.
        const allowedEngineerStatuses = [
            "INSPECTED_BY_CON",
            "AE_INSP_PENDING",
            "AE_INSP_ONGOING",
            "UNDER_ENGG_RECTIFICATION"
        ];

        if (!isRfiNotRequired) {
            // For normal RFIs, follow the existing engineer status rules.
            if (!allowedEngineerStatuses.includes(r.status)) {
                alert(
                    "Inspection not allowed until Contractor completes inspection."
                );
                return;
            }
        } else {
            // For rfi_required = NO, contractor inspection is skipped.
            // Engineer can proceed only from these statuses.
            const allowedEngineerStatusesForNoRfi = [
                "AE_INSP_PENDING",
                "AE_INSP_ONGOING",
                "UPDATED",
                "RESCHEDULED",
                "REASSIGNED",
                "UNDER_ENGG_RECTIFICATION"
            ];

            if (!allowedEngineerStatusesForNoRfi.includes(r.status)) {
                alert(
                    "Inspection cannot be started in the current status."
                );
                return;
            }
        }
    }

    // ------------------------------------------------
    // 8. CONTRACTOR WORKFLOW
    // ------------------------------------------------
    else if (isContractor) {
        // An already-submitted contractor inspection cannot
        // be started again.
        if (r.status === "INSPECTED_BY_CON") {
            alert(
                "Inspection Submitted. Further inspection not allowed."
            );
            return;
        }

        const allowedContractorStatuses = [
            "CREATED",
            "CON_INSP_ONGOING",
            "UPDATED",
            "RESCHEDULED",
            "REASSIGNED",
            "UNDER_CON_RECTIFICATION"
        ];

        if (!allowedContractorStatuses.includes(r.status)) {
            alert(
                "Inspection Submitted. Further inspection not allowed."
            );
            return;
        }
    }

    // ------------------------------------------------
    // 9. START INSPECTION / DSC DECISION
    // ------------------------------------------------
    startInspectionAfterValidation({
        rfiId: r.id,
        inspectionMode: "OFFLINE",
        accessType: access.accessType,
        r
    });
};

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
	        fetchEngineersForRfiCategory(
	            selectedRfiForAssign.rfiCategory
	        );
	    }
	}, [selectedRfiForAssign]);
	
		const fetchEngineersForRfiCategory = async (
		    rfiCategory,
		    contractId
		) => {
		    if (!rfiCategory || !contractId) {
		        console.error("RFI category or contract ID is missing");
		
		        setEngineerOptions([]);
		        return;
		    }
		
		    try {
		        setIsFetchingEngineers(true);
		
		        const params = new URLSearchParams({
		            rfiCategory,
		            contractId: String(contractId)
		        });
		
		        const response = await fetch(
		            `${API_BASE_URL}/rfi/engineer-names?${params.toString()}`,
		            {
		                credentials: "include"
		            }
		        );
		
		        const contentType = response.headers.get("Content-Type");
		
		        const body =
		            contentType && contentType.includes("application/json")
		                ? await response.json()
		                : await response.text();
		
		        if (!response.ok) {
		            console.error("Backend error:", body);
		
		            throw new Error(
		                `Failed to fetch engineers for ${rfiCategory}`
		            );
		        }
		
		        setEngineerOptions(
		            Array.isArray(body) ? body : []
		        );
		
		    } catch (err) {
		        console.error("Fetch engineers error:", err);
		        setEngineerOptions([]);
		
		    } finally {
		        setIsFetchingEngineers(false);
		    }
		};
	
	

		const openSendValidationPopup = async (rfi) => {
				setSelectedRfiForValidation(rfi);
				setSelectedValidator(null);
				setValidationOptions([]);
				setShowValidationPopup(true);
		
				const contractId =
					rfi?.contractId ??
					rfi?.contract_id ??
					rfi?.contractFk ??
					rfi?.contractIdFk ??
					rfi?.contract?.contractId ??
					formState.contractId;
		
				if (!contractId) {
					alert("Contract ID is missing for this RFI. Check the RFI details API response or select a contract filter.");
					setShowValidationPopup(false);
					return;
				}
				if (!rfi?.rfiCategory || !rfi?.id) {
					alert("RFI category or RFI ID is missing.");
					setShowValidationPopup(false);
					return;
				}
		
				try {
					setIsFetchingValidators(true);
					const params = new URLSearchParams({
						contractId: String(contractId),
						rfiCategory: String(rfi.rfiCategory),
						rfiId: String(rfi.id)
					});
					const response = await fetch(
						`${API_BASE_URL}/api/validation/get-validators-list?${params.toString()}`,
						{ method: "GET", credentials: "include" }
					);
					const contentType = response.headers.get("Content-Type") || "";
					const result = contentType.includes("application/json")
						? await response.json()
						: await response.text();
					if (!response.ok) {
						throw new Error(typeof result === "string" ? result : result?.message || "Failed to load validators.");
					}
					setValidationOptions(Array.isArray(result) ? result : []);
					if (!Array.isArray(result) || result.length === 0) alert("No validators are available for this RFI.");
				} catch (error) {
					console.error("Failed to fetch validators:", error);
					alert(error?.message || "Failed to load validators.");
					setShowValidationPopup(false);
				} finally {
					setIsFetchingValidators(false);
				}
			};
		
			const handleSendForValidation = async () => {
				if (isSending) return;
				if (!selectedRfiForValidation?.id) return alert("Please select an RFI.");
				if (!selectedValidator?.userId || !selectedValidator?.validateType) return alert("Please select a validator and validation type.");
		
				try {
					setIsSending(true);
					const params = new URLSearchParams({
						sentToUserId: String(selectedValidator.userId),
						sentToUserName: String(selectedValidator.userName || ""),
						validationType: String(selectedValidator.validateType)
					});
					const response = await fetch(
						`${API_BASE_URL}/api/validation/send-for-validation/${selectedRfiForValidation.id}?${params.toString()}`,
						{ method: "POST", credentials: "include" }
					);
					const message = await response.text();
					if (!response.ok) throw new Error(message || "Failed to send RFI for validation.");
		
					alert(message || "RFI sent for validation successfully.");
					setShowValidationPopup(false);
					setSelectedValidator(null);
					setSelectedRfiForValidation(null);
					await fetchRfiDetails();
					navigate('/rfi/validation');
				} catch (error) {
					console.error("Send for validation failed:", error);
					alert(error?.message || "Something went wrong while sending RFI for validation.");
				} finally {
					setIsSending(false);
				}
			};
		
			const handleSelectPerson = (e) => {
		
		    const userId = e.target.value;
		
		    if (!userId) {
		        setSelectedPerson(null);
		        return;
		    }
		
		    const person = engineerOptions.find(
		        item => String(item.userId) === String(userId)
		    );
		
		    setSelectedPerson(person || null);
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
	


	const handleClosePopPupAttachement = () => {
		if (isUploadingAttachment) return;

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

			if (!attachmentDescription?.trim()) {
				alert("Please enter a description!");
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

	        const checkOverflow = () => {
	            setIsOverflowing(el.scrollWidth > el.clientWidth);
	        };

	        checkOverflow();

	        const observer = new ResizeObserver(checkOverflow);
	        observer.observe(el);

	        window.addEventListener("resize", checkOverflow);

	        return () => {
	            observer.disconnect();
	            window.removeEventListener("resize", checkOverflow);
	        };
	    }, [value]);

	    if (!value) return null;

	    return (
	        <>
	            <div className="rfi-desc-cell">
	                <span
	                    ref={textRef}
	                    className="truncate-text"
	                >
	                    {value}
	                </span>

	                {isOverflowing && (
	                    <button
	                        type="button"
	                        className="view-more-text"
	                        onClick={(e) => {
	                            e.preventDefault();
	                            e.stopPropagation();
	                            setShowPopup(true);
	                        }}
	                    >
	                        more
	                    </button>
	                )}
	            </div>

	            {showPopup &&
	                ReactDOM.createPortal(
	                    <div
	                        className="popup-modal-rfi-description"
	                        onClick={() => setShowPopup(false)}
	                    >
	                        <div
	                            className="popup-modal-rfi-description-inner"
	                            onClick={(e) => e.stopPropagation()}
	                        >
	                            <h2>RFI Description</h2>

	                            <p>
	                                {value}
	                            </p>

	                            <div className="popup-description-close">
	                                <button
	                                    type="button"
	                                    onClick={() => setShowPopup(false)}
	                                >
	                                    Close
	                                </button>
	                            </div>
	                        </div>
	                    </div>,
	                    document.body
	                )}
	        </>
	    );
	};

	const columns = useMemo(() => [
	    {
	        Header: 'RFI Category',
	        accessor: 'rfiCategory',
	        Cell: ({ value }) => value || 'NA'
	    },
	    {
	        Header: 'RFI ID',
	        accessor: 'rfi_Id',
	        Cell: ({ value }) => value || 'NA'
	    },
	    {
	        Header: 'Raised Date',
	        accessor: 'dateOfSubmission',
	        Cell: ({ value }) => value || 'NA'
	    },
	    {
	        Header: 'Scheduled On',
	        Cell: ({ row }) => {
	            const date = row.original.dateOfInspection;
	            const time = row.original.timeOfInspection;

	            if (!date && !time) return 'NA';

	            return `${date || 'NA'} ${time || ''}`.trim();
	        }
	    },
	    {
	        Header: 'Contractor Submitted on',
	        accessor: 'contractorSubmittedOn',
	        Cell: ({ value }) => value || 'NA'
	    },
	    {
	        Header: 'RFI Description',
	        accessor: 'rfiDescription',
	        Cell: ({ value }) => value ? <RfiDescCell value={value} /> : '-'
	    },
	    {
	        Header: 'Assigned Contractor',
	        accessor: 'nameOfRepresentative',
	        Cell: ({ value }) => value || 'NA'
	    },
	    {
	        Header: "Assigned Employer's Engineer",
	        Cell: ({ row }) => {
	            const assignedEngineer =
	                assignedPersons[row.original.id] ||
	                row.original.assignedPersonClient;

	            return <span>{assignedEngineer || '-'}</span>;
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
	        accessor: 'status',
	        Cell: ({ value }) => value || 'NA'
	    },
		{
			Header: 'Action',
			Cell: ({ row }) => {
				const btnRef = useRef(null);

				useEffect(() => {
					buttonRefs.current[row.id] = btnRef.current;
				}, [row.id]);

				const isDropdownOpen = openDropdownRow === row.id;
				const rowCategory = normalizeRfiCategory(row.original.rfiCategory);
				const rowInspectionAccess = inspectionAccessByCategory[rowCategory];
				const isEngineer = rowInspectionAccess?.accessType === "ENGINEER";
				const isContractor = rowInspectionAccess?.accessType === "CONTRACTOR";
				const isAdmin = isITAdmin || isDataAdmin;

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

							{row.original.inspectionMode?.toUpperCase() !== "OFFLINE" && (
							    <button
							        type="button"
							        disabled={isInspectionAccessLoading || !rowInspectionAccess?.hasAccess}
							        onClick={() => {
							            console.log("Full Row Data:", row.original);

							            handleInspectionComplete(
							                row.original.id,
							                row.original.status,
							                row.original.dateOfInspection,
							                row.original.timeOfInspection,
							                row.original.inspectionStatus,
							                row.original.rfiCategory,
							                row.original
							            );
							        }}
							    >
							        Start Inspection Online
							    </button>
							)}
							
							
							{row.original.inspectionMode?.toUpperCase() !== "ONLINE" && (

							    <button
							        type="button"
							        disabled={isInspectionAccessLoading || !rowInspectionAccess?.hasAccess || row.original.status === "CANCELLED"}
							        onClick={() => {

							            const r = row.original;

							            console.log("Full Row Data:", r);

							            handleOfflineInspection(r);
							        }}


							        style={
							            row.original.status === "CANCELLED"
							                ? {
							                    opacity: 0.5,
							                    cursor: "not-allowed"
							                }
							                : {}
							        }
							    >
							        Start Inspection Offline
							    </button>

							)}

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


								{(isEngineer || isITAdmin) &&
									row.original.status === 'INSPECTED_BY_AE' &&
									row.original.approvalStatus?.toLowerCase() === 'accepted' && (
										<button onClick={() => openSendValidationPopup(row.original)}>
											Send for Validation
										</button>
									)}

									{accessToAssignExecutive &&
									    changeExecutiveAllowedStatuses.includes(row.original.status) && (
									        <div>
									            <button
									                onClick={() => {
									                    setSelectedRfiForAssign(row.original);
									                    setShowAssignPopup(true);

									                    fetchEngineersForRfiCategory(
									                        row.original.rfiCategory,
									                        row.original.contractId
									                    );
									                }}
									            >
									                {assignedPersons[row.original.id]
									                    ? "Change Executive"
									                    : "Assign Executive"}
									            </button>
									        </div>
									    )}



								{(isEngineer || isAdmin) &&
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

								{(isAdmin || (
									isEngineer &&
									[
										'INSPECTED_BY_AE',
										'AE_INSP_ONGOING',
										'VALIDATION_PENDING',
										'UNDER_ENGG_RECTIFICATION',
										'INSPECTION_DONE'
									].includes(row.original.status)
								) || (
									isContractor && row.original.status !== 'CREATED'
								)) && (
									<button
										type="button"
										className="inspection-dropdown-item"
										onClick={() => {
											navigate('/rfi/inspection-form', {
												state: { rfi: row.original.id, skipSelfie: true, viewMode: true },
											});
											setOpenDropdownRow(null);
											setDropdownInfo({ rowId: null, targetRef: null });
										}}
									>
										View
									</button>
								)}


								{isEngineer && row.original.status === "INSPECTION_DONE" &&
									(row.original.testResEngg == null || row.original.testResEngg === "") && (
									<button
									 type="button"
									 onClick={() => {
										setSelectedRfi(row.original);
										setShowUploadPopup(true);
									}}
									>
									Upload Test Results
								</button>
								)}

								{isContractor && row.original.status === "INSPECTION_DONE" &&
									row.original.testResCon == null && (
									<button
									 type="button"
									 onClick={() => {
										setSelectedRfi(row.original);
										setShowUploadPopup(true);
									}}
									>
									Upload Test Results
								</button>
								)}


							</DropdownPortal>
						)}
					</div>
				);
			}
		}
	], [openDropdownRow, data, inspectionAccessByCategory, isInspectionAccessLoading, isITAdmin, isDataAdmin]);
	
	
	

	
	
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

	useEffect(() => {
	    tableSetPageSize(pageSize);
	    gotoPage(0);
	}, [pageSize, tableSetPageSize, gotoPage]);
	
	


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
							
							{(isITAdmin || isDataAdmin) && (
							    <button
							        type="button"
							        className="btn btn-2 btn-primary"
							        onClick={handleNoRfiBulkSubmission}
							        disabled={bulkSubmitting}
							    >
								{bulkSubmitting
								    ? "Submitting..."
								    : "Submit Next 50 Ready RFIs"}
							    </button>
							)}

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
						<h3>Confirmation</h3>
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

				{showValidationPopup && (
					<div className="popup-overlay" onClick={() => !isSending && setShowValidationPopup(false)}>
						<div className="popup" onClick={(e) => e.stopPropagation()}>
							<h3>Send for Validation</h3>
							<p>Select the validator and validation type.</p>
							{isFetchingValidators ? (
								<p style={{ textAlign: "center", marginBottom: "10px", color: "#007A7A", fontWeight: "600" }}>
									<i className="fa fa-spinner fa-spin"></i>{" "}Loading validators...
								</p>
							) : (
								<select
									value={selectedValidator ? `${selectedValidator.userId}::${selectedValidator.validateType}` : ""}
									onChange={(e) => {
										const selected = validationOptions.find(
											(item) => `${item.userId}::${item.validateType}` === e.target.value
										);
										setSelectedValidator(selected || null);
									}}
									disabled={isSending || validationOptions.length === 0}
								>
									<option value="">Select validator</option>
									{validationOptions.map((validator, index) => (
										<option key={`${validator.userId}-${validator.validateType}-${index}`} value={`${validator.userId}::${validator.validateType}`}>
											{validator.userName} - {validator.validateType}
										</option>
									))}
								</select>
							)}
							<div className="popup-buttons">
								<button type="button" disabled={isSending} onClick={() => {
									setShowValidationPopup(false);
									setSelectedValidator(null);
									setSelectedRfiForValidation(null);
								}}>Cancel</button>
								<button type="button" disabled={isFetchingValidators || isSending || !selectedValidator} onClick={handleSendForValidation}>
									{isSending ? (<><i className="fa fa-spinner fa-spin"></i>{" "}Sending...</>) : "Send for Validation"}
								</button>
							</div>
						</div>
					</div>
				)}

				{showAssignPopup && (
					<div className="popup-overlay">
						<div className="popup">

							<h3>Select Person to Assign</h3>

							{isFetchingEngineers && (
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
							    disabled={isFetchingEngineers}
							    value={
							        selectedPerson
							            ? selectedPerson.userId
							            : ""
							    }
							>
							    <option value="">
							        {isFetchingEngineers
							            ? "Loading Engineers..."
							            : "Select"}
							    </option>

							    {!isFetchingEngineers &&
							        engineerOptions.map((person) => (
							            <option
							                key={person.userId}
							                value={person.userId}
							            >
							                {person.userId} - {person.username}
							            </option>
							        ))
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
										isFetchingEngineers ||
										!selectedPerson
									}
								>
									{isFetchingEngineers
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


				{showUploadPopupAttachDocs && ReactDOM.createPortal(
					<div className="rfi-modal-overlay" onClick={handleClosePopPupAttachement}>
						<div
							className="rfi-modal"
							role="dialog"
							aria-modal="true"
							aria-labelledby="uploadModalTitle"
							onClick={(e) => e.stopPropagation()}
						>
							<div className="rfi-modal-header">
								<h3 id="uploadModalTitle" className="rfi-modal-title">Upload Attachment</h3>
								<button
									type="button"
									className="rfi-modal-close"
									aria-label="Close"
									onClick={handleClosePopPupAttachement}
									disabled={isUploadingAttachment}
								>
									&times;
								</button>
							</div>

							<div className="rfi-modal-body">
								<div className="rfi-modal-info">
									<span className="rfi-modal-info-label">RFI ID</span>
									<span className="rfi-modal-info-value">{selectedRfi?.rfi_Id || "-"}</span>
								</div>

								<label htmlFor="attachmentDescription" className="rfi-modal-label">
									Description <span className="rfi-modal-required">*</span>
								</label>
								<input
									id="attachmentDescription"
									type="text"
									className="rfi-modal-input"
									value={attachmentDescription}
									placeholder="Enter description"
									onChange={(e) => setAttachmentDescription(e.target.value)}
									disabled={isUploadingAttachment}
								/>

								<label className="rfi-modal-label">
									Attach File <span className="rfi-modal-required">*</span>
								</label>
								<div className="rfi-modal-file">
									<button
										type="button"
										className="rfi-modal-btn rfi-modal-btn-secondary rfi-modal-file-btn"
										onClick={() => document.getElementById("uploadInputAttachment").click()}
										disabled={isUploadingAttachment}
									>
										Choose PDF
									</button>
									<span className="rfi-modal-file-name">
										{uploadedFile ? uploadedFile.name : "No file selected"}
									</span>
									<input
										type="file"
										id="uploadInputAttachment"
										style={{ display: "none" }}
										accept=".pdf,application/pdf"
										onChange={(e) => handlePdfSelection(e, setUploadedFile)}
									/>
								</div>
							</div>

							<div className="rfi-modal-footer">
								<button
									type="button"
									className="rfi-modal-btn rfi-modal-btn-secondary"
									onClick={handleClosePopPupAttachement}
									disabled={isUploadingAttachment}
								>
									Cancel
								</button>
								<button
									type="button"
									className="rfi-modal-btn rfi-modal-btn-primary"
									onClick={handleUploadAttachment}
									disabled={isUploadingAttachment || !uploadedFile || !attachmentDescription.trim()}
								>
									{isUploadingAttachment ? "Uploading..." : "Upload"}
								</button>
							</div>
						</div>
					</div>,
					document.body
				)}




			
				{showDscModal && (
				    <div
				        className="popup-overlay"
				        onClick={() => {
				            if (!dscLoading && !esignLoading) {
				                setShowDscModal(false);
				                setPendingInspection(null);
				            }
				        }}
				        style={{
				            position: "fixed",
				            top: 0,
				            left: 0,
				            right: 0,
				            bottom: 0,
				            backgroundColor: "rgba(0, 0, 0, 0.5)",
				            display: "flex",
				            justifyContent: "center",
				            alignItems: "center",
				            zIndex: 9999
				        }}
				    >
				        <div
				            className="upload-popup"
				            onClick={(e) => e.stopPropagation()}
				            style={{
				                width: "90%",
				                maxWidth: "500px",
				                backgroundColor: "#fff",
				                borderRadius: "8px",
				                padding: "25px",
				                boxShadow: "0 4px 20px rgba(0, 0, 0, 0.25)"
				            }}
				        >
				            <h3
				                style={{
				                    marginTop: 0,
				                    marginBottom: "12px",
				                    fontSize: "20px",
				                    fontWeight: "600",
				                    color: "#333"
				                }}
				            >
				                Digital Signature Required
				            </h3>

				            <p
				                style={{
				                    marginBottom: "25px",
				                    fontSize: "14px",
				                    lineHeight: "1.5",
				                    color: "#555"
				                }}
				            >
				                Please choose a digital signature method before starting
				                the inspection.
				            </p>

				            <div
				                style={{
				                    display: "flex",
				                    justifyContent: "flex-end",
				                    alignItems: "center",
				                    gap: "10px",
				                    flexWrap: "wrap"
				                }}
				            >
				                {/* Cancel */}
				                <button
				                    type="button"
				                    disabled={dscLoading || esignLoading}
				                    onClick={() => {
				                        setShowDscModal(false);
				                        setPendingInspection(null);
				                    }}
				                    style={{
				                        minWidth: "100px",
				                        height: "40px",
				                        padding: "8px 16px",
				                        border: "1px solid #6c757d",
				                        borderRadius: "5px",
				                        backgroundColor: "#fff",
				                        color: "#6c757d",
				                        fontSize: "14px",
				                        fontWeight: "500",
				                        cursor:
				                            dscLoading || esignLoading
				                                ? "not-allowed"
				                                : "pointer",
				                        opacity:
				                            dscLoading || esignLoading ? 0.6 : 1,
				                        transition: "all 0.2s ease"
				                    }}
				                >
				                    Cancel
				                </button>

				                {/* Proceed to eSign */}
				                <button
				                    type="button"
				                    disabled={dscLoading || esignLoading}
				                    onClick={handleEsign}
				                    style={{
				                        minWidth: "145px",
				                        height: "40px",
				                        padding: "8px 16px",
				                        border: "none",
				                        borderRadius: "5px",
				                        backgroundColor: "#007bff",
				                        color: "#fff",
				                        fontSize: "14px",
				                        fontWeight: "500",
				                        cursor:
				                            dscLoading || esignLoading
				                                ? "not-allowed"
				                                : "pointer",
				                        opacity:
				                            dscLoading || esignLoading ? 0.6 : 1,
				                        transition: "all 0.2s ease"
				                    }}
				                >
				                    {esignLoading
				                        ? "Opening eSign..."
				                        : "Proceed to eSign"}
				                </button>

				                {/* Proceed with DSC */}
								{false && (
				                <button
				                    type="button"
				                    disabled={dscLoading || esignLoading}
				                    onClick={handleDSCSign}
				                    style={{
				                        minWidth: "145px",
				                        height: "40px",
				                        padding: "8px 16px",
				                        border: "none",
				                        borderRadius: "5px",
				                        backgroundColor: "#28a745",
				                        color: "#fff",
				                        fontSize: "14px",
				                        fontWeight: "500",
				                        cursor:
				                            dscLoading || esignLoading
				                                ? "not-allowed"
				                                : "pointer",
				                        opacity:
				                            dscLoading || esignLoading ? 0.6 : 1,
				                        transition: "all 0.2s ease"
				                    }}
				                >
				                    {dscLoading
				                        ? "Signing..."
				                        : "Proceed with DSC"}
				                </button>
								)}
				            </div>
				        </div>
				    </div>
				)}

			</div>
		</div>
	);
};

export default Inspection;