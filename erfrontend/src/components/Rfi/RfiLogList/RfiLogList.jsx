import React, { useEffect, useMemo, useState, useRef } from 'react';
import ReactDOM from "react-dom";
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import axios from 'axios';
import { useTable, usePagination, useGlobalFilter } from 'react-table';
import { useLocation } from 'react-router-dom';
import Select from 'react-select';
import './RfiLogList.css';
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { API_BASE_URL } from "../../../config";
import viewIcon from "../../../assets/images/rfi/view.png";
import downloadIcon from "../../../assets/images/rfi/download-arrow.png"
import swrLogo from "../../../assets/images/rfi/swrlogo.png";
import { useParams } from "react-router-dom";

// One BOQ row per measurement that has a bill item (same as the inspection form).
const buildBoqRows = (measurements, boqDetails) => {
    const key = (activity, billItem) =>
        `${String(activity ?? "").trim()}|${String(billItem ?? "").trim()}`;
    const byId = new Map((boqDetails || []).map(d => [String(d.id), d]));
    const byItem = new Map(
        (boqDetails || []).map(d => [key(d.activityName, d.billItemNo), d])
    );

    return (measurements || [])
        .filter(m => String(m?.billItem ?? "").trim() !== "")
        .map(m => {
            const info =
                byId.get(String(m.id)) ||
                byItem.get(key(m.activityName, m.billItem)) ||
                {};
            return [
                m.activityName || "-",
                m.billItem,
                info.billDescription || "-",
                m.units || info.unit || "-",
                info.scope || "-",
                info.approvedTillDate || "-",
                m.totalQty ?? "-"
            ].map(String);
        });
};

const BOQ_HEADERS = [
    "S. No.", "Activity", "Bill Item No.", "Bill Description",
    "Unit", "Scope", "Approved till Date", "Qty. Updated"
];


const EMPTY_FILTERS = {
    rfiCategory: "",
    projectId: "",
    contractId: "",
    structureId: null,
    structureType: "",
    componentId: "",
    elementId: "",
    materialId: "",
    testId: null,
    qualityOrSafetyId: null
};

// Filters whose "empty" value is null rather than "".
const NULLABLE_FILTER_FIELDS = ["structureId", "testId", "qualityOrSafetyId"];

// Max characters allowed in the "reason for reopening" box.
const REOPEN_REASON_MAX_LENGTH = 500;

// Custom three-dots action menu
const ACTION_MENU_WIDTH = 190;
const ACTION_MENU_ITEM_HEIGHT = 38;
const EMPTY_DROPDOWN = { rowId: null, top: 0, left: 0, rfi: null, canReopen: false, canUploadAttachment: false };

/* ============================================================
   Validation supporting-file description
   - up to 50 chars shown in full
   - longer text is cut with "..." and a "Show more" popup
   =========================================================== */
const VALIDATION_DESC_LIMIT = 50;

const ValidationFileDescription = ({ title, text }) => {
    const [showPopup, setShowPopup] = useState(false);

    const desc = (text || "").trim();
    if (!desc) return null;

    const isLong = desc.length > VALIDATION_DESC_LIMIT;

    return (
        <>
            <div style={{ fontSize: "12px", color: "#555", textAlign: "left", wordBreak: "break-word", whiteSpace: "pre-wrap" }}>
                <b>Description: </b>
                {isLong ? `${desc.slice(0, VALIDATION_DESC_LIMIT)}...` : desc}
                {isLong && (
                    <>
                        {" "}
                        <button
                            type="button"
                            onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                setShowPopup(true);
                            }}
                            style={{
                                display: "inline",
                                margin: 0,
                                padding: 0,
                                background: "none",
                                border: "none",
                                color: "#0d6efd",
                                cursor: "pointer",
                                textDecoration: "underline",
                                fontSize: "12px"
                            }}
                        >
                            Show more
                        </button>
                    </>
                )}
            </div>

            {showPopup &&
                ReactDOM.createPortal(
                    <div
                        className="popup-modal-rfi-loglist"
                        onClick={() => setShowPopup(false)}
                    >
                        <div
                            className="popup-modal-inner"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <h2>{title || "File Description"}</h2>

                            <p style={{ whiteSpace: "pre-wrap" }}>{desc}</p>

                            <div className="d-flex justify-content-end">
                                <button
                                    type="button"
                                    onClick={() => setShowPopup(false)}
                                    className="btn btn-white"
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

export default function RfiLogList() {
	
	const { id } = useParams();

	
    const [data, setData] = useState([]);
    const [message, setMessage] = useState('');

    const [selectedInspection, setSelectedInspection] = useState(null);
    const [checklistItems, setChecklistItems] = useState([]);
    const [enclosures, setEnclosures] = useState([]);
    const [Measurement, setMeasurement] = useState([]);
    const [measurementBoqDetails, setMeasurementBoqDetails] = useState([]);
	const [workDetails, setWorkDetails] = useState([]);
	const [materialDetails, setMaterialDetails] = useState([]);
    const [validationList, setValidationList] = useState([]);
	const [inspectionAccessByCategory, setInspectionAccessByCategory] = useState({});

	// Action dropdown
	const [openDropdownRow, setOpenDropdownRow] = useState(null);
	const [dropdownInfo, setDropdownInfo] = useState(EMPTY_DROPDOWN);

	// Reopen (permission comes from the server: Construction Site Office users only)
	const [canReopenAccess, setCanReopenAccess] = useState(false);
	const [reopenTarget, setReopenTarget] = useState(null);
	const [reopenReason, setReopenReason] = useState("");
	const [isReopening, setIsReopening] = useState(false);

	// Upload attachment
	const [selectedRfi, setSelectedRfi] = useState(null);
	const [showUploadPopupAttachDocs, setShowUploadPopupAttachDocs] = useState(false);
	const [attachmentDescription, setAttachmentDescription] = useState("");
	const [uploadedFile, setUploadedFile] = useState(null);
	const [isUploadingAttachment, setIsUploadingAttachment] = useState(false);


    const [isDataLoading, setIsDataLoading] = useState(false);

    const location = useLocation();
//    const { filterStatus } = location.state || {};


	const [formState, setFormState] = useState({
	    rfiCategory: "",
	    projectId: "",
	    contractId: "",
	    structureId: null,
	    structureType: "",
	    componentId: "",
	    elementId: "",
	    materialId: "",
	    testId: null,
	    qualityOrSafetyId: null
	});

    const [rfiCategoryOptions, setRfiCategoryOptions] = useState([]);

    const [projectOptions, setProjectOptions] = useState([]);
    const [contractOptions, setContractOptions] = useState([]);

    const [structureTypeOptions, setStructureTypeOptions] = useState([]);
    const [structureOptions, setStructureOptions] = useState([]);

    const [componentOptions, setComponentOptions] = useState([]);
    const [elementOptions, setElementOptions] = useState([]);

    const [testOptions, setTestOptions] = useState([]);
    const [materialOptions, setMaterialOptions] = useState([]);
	const [qualitySafetyOptions, setQualitySafetyOptions] = useState([]);

	
	const [dashboardFilterStatus, setDashboardFilterStatus] = useState(
	    Array.isArray(location.state?.filterStatus)
	        ? location.state.filterStatus
	        : []
	);


	const buildRfiLogFilterPayload = (filters = formState, statusFilter = dashboardFilterStatus) => {
	    return {
			
			rfiId: id ? Number(id) : null,
	        rfiCategory:
	            filters.rfiCategory
	                ? String(filters.rfiCategory).toUpperCase()
	                : null,

	        projectId:
	            filters.projectId?.trim()
	                ? filters.projectId.trim()
	                : null,

	        contractId:
	            filters.contractId?.trim()
	                ? filters.contractId.trim()
	                : null,

	        structureId:
	            filters.structureId !== null &&
	            filters.structureId !== undefined &&
	            filters.structureId !== ""
	                ? Number(filters.structureId)
	                : null,

	        structureType:
	            filters.structureType?.trim()
	                ? filters.structureType.trim()
	                : null,

	        componentId: Array.isArray(filters.componentId)
                ? filters.componentId.map(option => String(option)).join(",") || null
                : (filters.componentId ? String(filters.componentId) : null),

	        elementId: Array.isArray(filters.elementId)
                ? filters.elementId.map(option => String(option)).join(",") || null
                : (filters.elementId ? String(filters.elementId) : null),

	        testId:
	            filters.testId
	                ? Number(filters.testId)
	                : null,

	        materialId:
	            filters.materialId !== null &&
	            filters.materialId !== undefined &&
	            String(filters.materialId).trim() !== ""
	                ? String(filters.materialId).trim()
	                : null,

	        /*
	         * IMPORTANT:
	         * Send rfi_description.id,
	         * NOT description text.
	         */
	        qualityOrSafetyId:
	            filters.qualityOrSafetyId !== null &&
	            filters.qualityOrSafetyId !== undefined &&
	            filters.qualityOrSafetyId !== ""
	                ? Number(filters.qualityOrSafetyId)
	                : null,

		filterStatus: statusFilter
	    };
	};





	

	// Payload for ONE filter's option list. The filter's OWN selection is
	// removed, so every dropdown is filtered only by the OTHER filters and
	// never by itself (selecting a value must not hide the other choices).
	const buildFilterOptionsPayload = (filters, excludedField, statusFilter = dashboardFilterStatus) => {
	    const optionFilters = {
	        ...filters,
	        [excludedField]: NULLABLE_FILTER_FIELDS.includes(excludedField) ? null : ""
	    };
	    return buildRfiLogFilterPayload(optionFilters, statusFilter);
	};

	// Latest-request guards: older responses must never overwrite newer ones
	// (fast select / deselect / clear).
	const filterRequestRef = useRef(0);
	const logRequestRef = useRef(0);

	const fetchRfiLogs = async (filters = formState, statusFilter = dashboardFilterStatus) => {
	    const token = ++logRequestRef.current;
	    try {
	        setIsDataLoading(true);

	        // Build payload, including filterStatus
	        const payload = buildRfiLogFilterPayload(filters, statusFilter);

	        console.log("========== RFI LOG FILTER PAYLOAD ==========");
	        console.log(JSON.stringify(payload, null, 2));

	        const res = await axios.post(
	            `${API_BASE_URL}/api/rfiLog/getAllRfiLogDetails`,
	            payload,
	            {
	                withCredentials: true,
	                headers: {
	                    "Content-Type": "application/json",
	                    Accept: "application/json"
	                }
	            }
	        );

	        if (token !== logRequestRef.current) return;

	        /*
	         * Handle empty response
	         */
	        if (res.status === 204 || !res.data) {
	            setData([]);
	            setMessage("No RFIs Found!");
	            return;
	        }

	        /*
	         * Backend already applies all filters,
	         * including filterStatus.
	         */
	        const result = Array.isArray(res.data)
	            ? res.data
	            : [];

	        console.log("========== RFI LOG RESPONSE ==========");
	        console.log("Total RFIs received:", result.length);

	        setData(result);

	        setMessage(
	            result.length === 0
	                ? "No RFIs Found!"
	                : ""
	        );

	    } catch (err) {
	        if (token !== logRequestRef.current) return;
	        /*
	         * Handle empty response or other errors
	         */
	        if (err.response?.status === 204) {
	            setData([]);
	            setMessage("No RFIs Found!");
	        } else {
	            console.error("Error loading RFI Log:", err);

	            setData([]);
	            setMessage("Error loading RFI data.");
	        }
	    } finally {
	        if (token === logRequestRef.current) setIsDataLoading(false);
	    }
	};

	/*
	 * One entry per filter dropdown.
	 *   field  -> key in formState (also the field removed from its own options payload)
	 *   url    -> option-list endpoint
	 *   map    -> API row -> { value, label }
	 */
	const filterConfigs = {
	    rfiCategory: {
	        url: "filter-list-rfi-category",
	        setter: setRfiCategoryOptions,
	        map: item => ({
	            value: item.rfiCategory ?? item,
	            label: item.rfiCategory ?? item
	        })
	    },
	    projectId: {
	        url: "filter-list-project",
	        setter: setProjectOptions,
	        map: item => ({
	            value: item.projectId ?? item.projectName ?? item,
	            label: item.projectName ?? item
	        })
	    },
	    contractId: {
	        url: "filter-list-contract",
	        setter: setContractOptions,
	        map: item => ({
	            value: item.contractId ?? item.contractName ?? item,
	            label: item.contractName ?? item
	        })
	    },
	    structureType: {
	        url: "filter-list-structure-type",
	        setter: setStructureTypeOptions,
	        map: item => ({
	            value: item.structureType,
	            label: item.structureType
	        })
	    },
	    structureId: {
	        url: "filter-list-structure",
	        setter: setStructureOptions,
	        map: item => ({
	            value: item.structureId,
	            label: item.structure
	        })
	    },
	    componentId: {
	        url: "filter-list-component",
	        setter: setComponentOptions,
	        map: item => ({
	            value: String(item.componentId),
	            label: item.componentName
	        })
	    },
	    elementId: {
	        url: "filter-list-element",
	        setter: setElementOptions,
	        map: item => ({
	            value: String(item.elementId),
	            label: item.elementName
	        })
	    },
	    testId: {
	        url: "filter-list-test-names",
	        setter: setTestOptions,
	        map: item => ({
	            value: item.testId,
	            label: item.testName
	        })
	    },
	    materialId: {
	        url: "filter-list-material",
	        setter: setMaterialOptions,
	        map: item => ({
	            value: item.id ?? item.materialId,
	            label: item.name ?? item.materialName
	        })
	    },
	    qualityOrSafetyId: {
	        url: "filter-list-quality-safety",
	        setter: setQualitySafetyOptions,
	        map: item => ({
	            value: item.id,
	            label: item.description
	        })
	    }
	};

	// Which dropdowns are visible for the selected RFI category.
	const activeFilterFields = (filters) => {
	    const fields = ["rfiCategory", "projectId", "contractId"];
	    if (filters.rfiCategory === "WORK") {
	        fields.push("structureType", "structureId", "componentId", "elementId");
	    } else if (filters.rfiCategory === "MATERIAL") {
	        fields.push("materialId");
	        // Test names load only after a material is selected.
	        if (filters.materialId) fields.push("testId");
	    } else if (filters.rfiCategory === "QUALITY_OR_SAFETY") {
	        fields.push("structureType", "structureId", "qualityOrSafetyId");
	    }
	    return fields;
	};

	// Loads the options of ONE filter, each filtered by all the OTHER filters.
	// Returns the options, or null when the request failed.
	const loadFilterOptions = async (field, filters, statusFilter, token) => {
	    const { url, setter, map } = filterConfigs[field];
	    try {
	        const payload = buildFilterOptionsPayload(filters, field, statusFilter);
	        const res = await axios.post(
	            `${API_BASE_URL}/api/rfiLog/${url}`,
	            payload,
	            { withCredentials: true }
	        );
	        const options = (Array.isArray(res.data) ? res.data : []).map(map);
	        if (token === filterRequestRef.current) setter(options);
	        return options;
	    } catch (err) {
	        console.error(`${field} filter error:`, err);
	        if (token === filterRequestRef.current) setter([]);
	        return null;
	    }
	};

	// Reloads every visible dropdown; hidden (other-category) ones are emptied.
	const loadAllFilterOptions = async (filters, statusFilter, token) => {
	    const active = activeFilterFields(filters);
	    Object.keys(filterConfigs).forEach(field => {
	        if (!active.includes(field)) filterConfigs[field].setter([]);
	    });
	    const results = await Promise.all(
	        active.map(field => loadFilterOptions(field, filters, statusFilter, token))
	    );
	    const lists = {};
	    active.forEach((field, i) => { lists[field] = results[i]; });
	    return lists;
	};

	// Drops any selection that is no longer offered by its own (refreshed) list.
	// Returns the corrected filters, or null when nothing had to change.
	const pruneInvalidSelections = (filters, lists) => {
	    let changed = false;
	    const next = { ...filters };
	    Object.keys(lists).forEach(field => {
	        const options = lists[field];
	        const current = filters[field];
	        const hasSelection =
	            current !== null && current !== undefined && String(current).trim() !== "";
	        if (!options || !hasSelection) return;
	        const stillValid = options.some(o => String(o.value) === String(current));
	        if (!stillValid) {
	            next[field] = EMPTY_FILTERS[field];
	            changed = true;
	        }
	    });
	    return changed ? next : null;
	};

	// Single entry point for EVERY select / deselect / clear.
	const refreshFilters = async (nextFilters, statusFilter = dashboardFilterStatus) => {
	    const token = ++filterRequestRef.current;
	    // A test cannot stay selected without its material.
	    if (!nextFilters.materialId) nextFilters = { ...nextFilters, testId: null };
	    setFormState(nextFilters);

	    const logsPromise = fetchRfiLogs(nextFilters, statusFilter);
	    const lists = await loadAllFilterOptions(nextFilters, statusFilter, token);
	    await logsPromise;
	    if (token !== filterRequestRef.current) return;

	    const pruned = pruneInvalidSelections(nextFilters, lists);
	    if (pruned) {
	        if (!pruned.materialId) pruned.testId = null;
	        setFormState(pruned);
	        await Promise.all([
	            loadAllFilterOptions(pruned, statusFilter, token),
	            fetchRfiLogs(pruned, statusFilter)
	        ]);
	    }
	};

	useEffect(() => {
	    // Initial load: common filters + RFI log. Category-specific filters
	    // load only after the user selects an RFI category.
	    refreshFilters({ ...EMPTY_FILTERS });
	}, [id]);


	const handleClearFilters = async () => {
	    setGlobalFilter("");

	    // Preserve dashboardFilterStatus from navigation.
	    // Clear only the visible filters.
	    await refreshFilters({ ...EMPTY_FILTERS }, dashboardFilterStatus);
	};



	const processedData = useMemo(
	    () =>
	        data.map(row => {
	            let displayStatus = '';
	            let color = '';

	            // First check DELETED
	            if (row.status === 'DELETED') {
	                displayStatus = 'Deleted';
	                color = 'gray';
	            }

	            // Rejected by Activity Register > Clear Actuals (final status)
	            else if (row.status === 'REJECTED') {
	                displayStatus = 'Rejected (Actuals Cleared)';
	                color = 'red';
	            }

	            // Check CANCELLED
	            else if (row.status === 'CANCELLED') {
	                displayStatus = 'Cancelled';
	                color = 'gray';
	            }

	            // Check Reopened using boolean flag
	            else if (row.isRfiReOpened === true) {
	                displayStatus = 'REOPENED';
	                color = 'orange';
	            }

	            // Check Engineer Rejected
	            else if (
	                row.status === 'INSPECTION_DONE' &&
	                row.enggApproval?.toUpperCase() === 'REJECTED'
	            ) {
	                displayStatus = 'Rejected';
	                color = 'red';
	            }

	            // Check Engineer Approved
	            else if (
	                row.status === 'INSPECTION_DONE' &&
	                row.enggApproval?.toUpperCase() === 'ACCEPTED'
	            ) {
	                displayStatus = 'Approved';
	                color = 'green';
	            }

	            // Other completed RFIs
	            else if (row.status === 'INSPECTION_DONE') {
	                displayStatus = 'Closed';
	                color = 'blue';
	            }

	            // Remaining statuses
	            else {
	                displayStatus = 'Open';
	                color = 'green';
	            }

	            return {
	                ...row,
	                displayStatus,
	                displayColor: color,
	            };
	        }),
	    [data]
	);

	const NotesCell = ({ value }) => {
	    const [showPopup, setShowPopup] = useState(false);
	    const [isOverflowing, setIsOverflowing] = useState(false);
	    const textRef = useRef(null);

	    useEffect(() => {
	        const el = textRef.current;
	        if (!el) return;

	        const check = () => {
	            setIsOverflowing(el.scrollWidth > el.clientWidth);
	        };

	        check();

	        const observer = new ResizeObserver(check);
	        observer.observe(el);

	        window.addEventListener("resize", check);

	        return () => {
	            observer.disconnect();
	            window.removeEventListener("resize", check);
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
	                        className="popup-modal-rfi-loglist"
	                        onClick={() => setShowPopup(false)}
	                    >
	                        <div
	                            className="popup-modal-inner"
	                            onClick={(e) => e.stopPropagation()}
	                        >
	                            <h2>Notes</h2>

	                            <p style={{ whiteSpace: "pre-wrap" }}>
	                                {value}
	                            </p>

	                            <div className="d-flex justify-content-end">
	                                <button
	                                    type="button"
	                                    onClick={() => setShowPopup(false)}
	                                    className="btn btn-white"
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


    const getExtension = (filename) => {
        return filename?.split('.').pop()?.toLowerCase();
    };

    // opens a validation site image / supporting file in a new tab
    const viewAttachment = async (kind, id) => {
        const endpoint = kind === "image" ? "view-site-image" : "view-file";

        // open the tab synchronously so the browser does not block it
        const newTab = window.open("", "_blank");

        try {
            const res = await axios.get(
                `${API_BASE_URL}/api/validation/${endpoint}`,
                { params: { id }, responseType: "blob", withCredentials: true }
            );

            const blobUrl = URL.createObjectURL(res.data);

            if (newTab) {
                newTab.location.href = blobUrl;
            } else {
                window.open(blobUrl, "_blank");
            }

            setTimeout(() => URL.revokeObjectURL(blobUrl), 120000);
        } catch (err) {
            console.error("Attachment view error:", err);
            if (newTab) newTab.close();
            alert("Unable to open the file. Please try again.");
        }
    };

const handlePrint = async () => {
    if (!selectedInspection) {
        alert("No data available to print!");
        return;
    }

    try {
        const result = await generatePDF(
            [selectedInspection],
            checklistItems,
            enclosures,
            Measurement,
            workDetails,
            materialDetails,
            validationList,
            measurementBoqDetails
        );

        if (!result || !result.blob) {
            alert("Failed to generate PDF!");
            return;
        }

        const blobUrl = URL.createObjectURL(result.blob);

        const iframe = document.createElement("iframe");

        iframe.style.position = "fixed";
        iframe.style.right = "0";
        iframe.style.bottom = "0";
        iframe.style.width = "0";
        iframe.style.height = "0";
        iframe.style.border = "0";

        iframe.src = blobUrl;

        document.body.appendChild(iframe);

        iframe.onload = () => {
            setTimeout(() => {
                iframe.contentWindow.focus();
                iframe.contentWindow.print();
            }, 500);
        };

        const cleanup = () => {
            URL.revokeObjectURL(blobUrl);

            if (iframe.parentNode) {
                iframe.parentNode.removeChild(iframe);
            }

            window.removeEventListener(
                "focus",
                cleanup
            );
        };

        window.addEventListener(
            "focus",
            cleanup
        );

    } catch (error) {
        console.error(
            "Error generating PDF:",
            error
        );

        alert(
            "Failed to generate PDF. Please try again."
        );
    }
};


    const getFilename = (path) => path?.split('\\').pop().replace(/^"|"$/g, '');
    const fileBaseURL = `${API_BASE_URL}/api/rfiLog/previewFiles`;
    const fileBaseURLForFileName = `${API_BASE_URL}/api/rfiLog/previewFiles/file`;


    const toBase64 = async (url) => {
        const response = await fetch(url);
        const blob = await response.blob();
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result);
            reader.readAsDataURL(blob);
        });
    };



    // validationInserts: [{ afterPage, pdfBytesList, endText }]
    //   afterPage    -> 1-based page of the jsPDF doc after which the PDFs go
    //   pdfBytesList -> supporting PDFs that belong to that validation
    //   endText      -> "*** End of Validation n of N ***" stamped on the last
    //                   page of the attached PDFs
    // externalPdfBlobs are appended at the very end, exactly as before.
    async function mergeWithExternalPdfs(
        jsPDFDoc,
        externalPdfBlobs = [],
        validationInserts = []
    ) {
        const mainPdfBytes = jsPDFDoc.output("arraybuffer");
        const mainPdf = await PDFDocument.load(mainPdfBytes);

        let finalPdf = mainPdf;

        if (Array.isArray(validationInserts) && validationInserts.length > 0) {
            finalPdf = await PDFDocument.create();
            const stampFont = await finalPdf.embedFont(StandardFonts.HelveticaBold);

            const mainPages = await finalPdf.copyPages(
                mainPdf,
                mainPdf.getPageIndices()
            );

            const insertsByPage = {};
            validationInserts.forEach((ins) => {
                if (!insertsByPage[ins.afterPage]) insertsByPage[ins.afterPage] = [];
                insertsByPage[ins.afterPage].push(ins);
            });

            for (let i = 0;i < mainPages.length;i++) {
                finalPdf.addPage(mainPages[i]);

                const group = insertsByPage[i + 1];
                if (!group) continue;

                for (const ins of group) {
                    let lastPage = null;

                    for (const bytes of ins.pdfBytesList) {
                        try {
                            const ext = await PDFDocument.load(bytes, { ignoreEncryption: true });
                            const pages = await finalPdf.copyPages(ext, ext.getPageIndices());
                            pages.forEach((p) => {
                                finalPdf.addPage(p);
                                lastPage = p;
                            });
                        } catch (err) {
                            console.error("Unable to merge validation PDF:", err);
                        }
                    }

                    // stamp the end marker on the last page of this validation
                    const target = lastPage || mainPages[i];
                    const { width } = target.getSize();
                    const size = 9;
                    const textWidth = stampFont.widthOfTextAtSize(ins.endText, size);

                    target.drawText(ins.endText, {
                        x: Math.max((width - textWidth) / 2, 10),
                        y: 14,
                        size,
                        font: stampFont,
                        color: rgb(0.2, 0.2, 0.2)
                    });
                }
            }
        }

        if (!Array.isArray(externalPdfBlobs) || externalPdfBlobs.length === 0) {
            const finalBytes = await finalPdf.save();
            return new Blob([finalBytes], { type: "application/pdf" });
        }

        const seen = new Set();

        for (const fileBlob of externalPdfBlobs) {
            if (!fileBlob) continue;

            const key = `${fileBlob.size}_${fileBlob.type}`;
            if (seen.has(key)) continue;
            seen.add(key);

            const externalPdfBytes = await fileBlob.arrayBuffer();
            const externalPDF = await PDFDocument.load(externalPdfBytes);

            const pages = await finalPdf.copyPages(
                externalPDF,
                externalPDF.getPageIndices()
            );

            pages.forEach((page) => finalPdf.addPage(page));
        }

        const mergedPdfBytes = await finalPdf.save();
        return new Blob([mergedPdfBytes], { type: "application/pdf" });
    }


    let cachedBase64 = null;
    const loadFontAsBase64 = async (url) => {
        const res = await fetch(url);
        const buffer = await res.arrayBuffer();

        let binary = "";
        const bytes = new Uint8Array(buffer);
        for (let i = 0;i < bytes.byteLength;i++) {
            binary += String.fromCharCode(bytes[i]);
        }

        return btoa(binary);
    };

const generatePDF = async (
    inspectionList,
    checklistItems,
    enclosures,
    measurements,
    workDetails,
    materialDetails,
    validationHistory = [],
    boqDetails = []
) => {

    const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4"
    });

    const externalPdfBlobs = [];
    const seenPdfUrls = new Set();
    const validationInserts = [];

    const safe = (val) =>
        val === null ||
        val === undefined ||
        val === ""
            ? "---"
            : String(val);

    const pageWidth =
        doc.internal.pageSize.getWidth();

    const pageHeight =
        doc.internal.pageSize.getHeight();

    const margin = 10;

    const bottomMargin = 20;

    const imageWidth = 120;

    const imageHeight = 100;

    const lineHeight = 6;

    let rfiName = null;

    const hasNonEnglish = (txt = "") =>
        /[^\x00-\x7F]/.test(
            String(txt || "")
        );


    /* =========================================================
       IMAGE LOADER
    ========================================================= */

    const safeToBase64 = async (url) => {

        try {

            const response =
                await fetch(
                    url,
                    {
                        credentials: "include"
                    }
                );

            if (!response.ok) {

                console.error(
                    "Image request failed:",
                    response.status,
                    url
                );

                return null;
            }

            const blob =
                await response.blob();

            if (
                !blob.type ||
                !blob.type.startsWith("image/")
            ) {

                console.error(
                    "Expected image but received:",
                    blob.type,
                    url
                );

                return null;
            }

            return await new Promise(
                (resolve, reject) => {

                    const reader =
                        new FileReader();

                    reader.onloadend =
                        () =>
                            resolve(
                                reader.result
                            );

                    reader.onerror =
                        reject;

                    reader.readAsDataURL(
                        blob
                    );
                }
            );

        } catch (error) {

            console.error(
                "Error loading image:",
                url,
                error
            );

            return null;
        }
    };


    /* =========================================================
       LOGO
    ========================================================= */

    let logo = null;

    try {

        logo =
            await toBase64(
                swrLogo
            );

    } catch (error) {

        console.error(
            "Failed to load logo:",
            error
        );

        try {

            logo =
                await safeToBase64(
                    swrLogo
                );

        } catch (logoError) {

            console.error(
                "Logo fallback failed:",
                logoError
            );

            logo = null;
        }
    }


    /* =========================================================
       PROCESS EACH INSPECTION
    ========================================================= */

    for (
        let idx = 0;
        idx < inspectionList.length;
        idx++
    ) {

        const inspection =
            inspectionList[idx];

        rfiName =
            inspection.rfiId;


        /* =====================================================
           NEW PAGE FOR EACH INSPECTION
        ===================================================== */

        if (idx !== 0) {

            doc.addPage();
        }

        let y = margin;


        /* =====================================================
           HEADER
        ===================================================== */

        doc.setFontSize(14);

        doc.setFont(
            undefined,
            "bold"
        );

        doc.text(
            "Eastern Railway",
            pageWidth / 2,
            y,
            {
                align: "center"
            }
        );

        const logoSize = 25;

        if (logo) {

            doc.addImage(
                logo,
                "PNG",
                5,
                3,
                logoSize,
                logoSize
            );
        }

        y += 18;

        doc.setFontSize(14);

        doc.setFont(
            undefined,
            "bold"
        );

        doc.text(
            "REQUEST FOR INSPECTION (RFI) REPORT",
            pageWidth / 2,
            y,
            {
                align: "center"
            }
        );

        y += 5;

        doc.setLineWidth(0.5);

        doc.line(
            margin,
            y,
            pageWidth - margin,
            y
        );

        y += 5;


        /* =====================================================
           PAGE SPACE HELPER
        ===================================================== */

        const ensureSpace = (
            neededHeight = 10
        ) => {

            const availableBottom =
                pageHeight -
                bottomMargin;

            if (
                y + neededHeight >
                availableBottom
            ) {

                doc.addPage();

                y = margin;

                return true;
            }

            return false;
        };


        /* =====================================================
           STATUS
        ===================================================== */

        ensureSpace(20);

		const statusText =
		    inspection.rfiStatus === "REJECTED"
		        ? "Rejected (Actuals Cleared)"
		        : inspection.rfiStatus === "DELETED"
		        ? "Deleted"
		        : inspection.rfiStatus === "CANCELLED"
		            ? "Cancelled"
		            : inspection.isRfiReOpened === true
		                ? "REOPENED"
		                : inspection.rfiStatus === "INSPECTION_DONE" &&
		                    inspection.testStatus?.toUpperCase() === "REJECTED"
		                    ? "Rejected"
		                    : inspection.rfiStatus === "INSPECTION_DONE" &&
		                        inspection.testStatus?.toUpperCase() === "ACCEPTED"
		                        ? "Approved"
		                        : inspection.rfiStatus === "INSPECTION_DONE"
		                            ? "Closed"
		                            : "Active";

		const statusColor =
		    statusText === "Deleted" || statusText === "Rejected" || statusText === "Rejected (Actuals Cleared)"
		        ? [255, 0, 0]
		        : statusText === "Cancelled"
		            ? [128, 128, 128]
		            : statusText === "REOPENED"
		                ? [255, 165, 0]
		                : statusText === "Approved"
		                    ? [0, 128, 0]
		                    : statusText === "Closed"
		                        ? [0, 102, 204]
		                        : [0, 128, 0];


        /* =====================================================
           TOP HEADER TABLE
        ===================================================== */

        autoTable(
            doc,
            {

                startY: y,

                body: [[

                    {
                        content:
                            "Client:\nEastern Railway",

                        styles: {
                            fontStyle: "bold"
                        }
                    },

                    {
                        content:
                            "RFI Status:",

                        styles: {
                            fontStyle: "bold",
                            halign: "right"
                        }
                    }

                ]],

                theme: "plain",

                styles: {
                    fontSize: 10,
                    valign: "top"
                },

                columnStyles: {

                    0: {
                        halign: "left"
                    },

                    1: {
                        halign: "right"
                    }
                },

                didDrawCell: function (data) {

                    if (
                        data.section ===
                            "body" &&
                        data.column.index === 1
                    ) {

                        const statusX =
                            data.cell.x +
                            data.cell.width -
                            2;

                        const statusY =
                            data.cell.y +
                            12;

                        doc.setFont(
                            "helvetica",
                            "bold"
                        );

                        doc.setFontSize(10);

                        doc.setTextColor(
                            ...statusColor
                        );

                        doc.text(
                            statusText,
                            statusX,
                            statusY,
                            {
                                align: "right"
                            }
                        );

                        doc.setTextColor(
                            0,
                            0,
                            0
                        );
                    }
                }
            }
        );

        y =
            (
                doc.lastAutoTable?.finalY ||
                y
            ) + 6;


        /* =====================================================
           CATEGORY CONDITIONS - NEW FLOW
        ===================================================== */

        const category =
            (
                inspection.rfiCategory ||
                ""
            )
                .trim()
                .toUpperCase();

        const structureType =
            (
                inspection.structureType ||
                ""
            )
                .replace(/\s+/g, "")
                .toLowerCase();

        const isMaterial =
            category === "MATERIAL";

        const isWork =
            category === "WORK";

        const isEarthworkOrBlanketing =
            isWork &&
            [
                "earthwork",
                "blanketing"
            ].includes(
                structureType
            );


        /* =====================================================
           DETAILS
        ===================================================== */

        const rows = [

            /* -------------------------------------------------
               COMMON INITIAL FIELDS
            ------------------------------------------------- */

            [
                "Authority Engineer",
                inspection.engineerAuthority,
                "RFI ID",
                inspection.rfiId
            ],

            [
                "Date of Submission:",
                inspection.dateOfCreation,
                "Project",
                inspection.project
            ],

            [
                "Contract",
                inspection.contract,
                "Contract ID",
                inspection.contractId
            ]
        ];


        /* =====================================================
           MATERIAL FLOW
        ===================================================== */

        if (isMaterial) {

            rows.push(
                [
                    "Materials",
                    inspection.material,
                    "Test Names",
                    inspection.materialTestNames
                ]
            );

        }


        /* =====================================================
           NON-MATERIAL FLOW
        ===================================================== */

        if (!isMaterial) {

            rows.push(
                [
                    "Structure Type",
                    inspection.structureType,
                    "Structure",
                    inspection.structure
                ]
            );

        }


        /* =====================================================
           WORK FLOW
        ===================================================== */

        if (isWork) {

            rows.push(
                [
                    "Component",
                    inspection.component,
                    "Element",
                    inspection.element
                ]
            );

            rows.push(
                [
                    "Activity",
                    inspection.activity,
                    "RFI Description",
                    inspection.rfiDescription
                ]
            );

        }


        /* =====================================================
           EARTHWORK / BLANKETING FLOW
        ===================================================== */

        if (isEarthworkOrBlanketing) {

            rows.push(
                [
                    "Chainage From",
                    inspection.chainageFrom,
                    "Chainage To",
                    inspection.chainageTo
                ]
            );

            rows.push(
                [
                    "Layer",
                    inspection.layer,
                    "RFI Description",
                    inspection.rfiDescription
                ]
            );

        }


        /* =====================================================
           COMMON RFI FIELDS
        ===================================================== */

        rows.push(

            [
                "RFI Category",
                inspection.rfiCategory,
                "Type of RFI",
                inspection.typeOfRfi
            ],

            [
                "Enclosures",
                inspection.enclosures,
                "Contractor",
                inspection.contractor
            ],

            [
                "Contractor's Representative",
                inspection.contractorRepresentative,
                "Client Representative",
                inspection.clientRepresentative
            ],

            [
                "Chainage",
                inspection.chainage,
                "Proposed Inspection Date",
                inspection.proposedDateOfInspection
            ],

            [
                "Proposed Time",
                inspection.proposedInspectionTime,
                "Contractor Inspection Date",
                inspection.conInspDate
            ],

            [
                "Client Inspected Date",
                inspection.enggInspDate,
                "Contractor Inspection Time",
                inspection.conInspTime
            ],

            [
                "Contractor Location",
                inspection.conLocation,
                "Client Location",
                inspection.clientLocation
            ],

            [
                "Inspection Test Type",
                inspection.typeOfTest,
                "Inspection Status",
                inspection.testStatus
            ],

            [
                "DyHod",
                inspection.dyHodUserName,
                "Description",
                inspection.descriptionByContractor
            ],

            [
                "Created By",
                inspection.rfiRaisedByName,
                "Inspected By",
                inspection.inspectedByName
            ],

            [
                "Verified By",
                inspection.verifiedByName,
                "",
                ""
            ]
        );


        /* =====================================================
           ENGINEER REMARKS
        ===================================================== */
		
		if (
		    inspection.conInspComment
		) {

		    rows.push([
		        "__FULL__",
		        "Contractor Inspection Comment",
		        inspection.conInspComment,
		        "info"
		    ]);
		}
		
		if (
		    inspection.enggInspComment
		) {

		    rows.push([
		        "__FULL__",
		        "Engineer Inspection Comment",
		        inspection.enggInspComment,
		        "info"
		    ]);
		}

        if (
            inspection.engineerRemarks
        ) {

            rows.push([
                "__FULL__",
                "Engineer Remarks",
                inspection.engineerRemarks,
                "info"
            ]);
        }
		
		if (inspection.reopenedReason) {
		    rows.push([
		        "__FULL__",
		        "Reason for Reopen",
		        inspection.reopenedReason,
		        "info"
		    ]);
		}

		if (inspection.reopenedBy) {
		    rows.push([
		        "Reopened By",
		        inspection.reopenedBy
		    ]);
		}
		
		if (inspection.clearActualsRejectedReason) {
		    rows.push([
		        "__FULL__",
		        "Reason for Clearing RFI from Activity",
		        inspection.clearActualsRejectedReason,
		        "info"
		    ]);
		}

		if (inspection.clearActualsRejectedUserName) {
		    rows.push([
		        "Cleared from Activity By",
		        inspection.clearActualsRejectedUserName
		    ]);
		}


        /* =====================================================
           FONT
        ===================================================== */

        if (!cachedBase64) {

            cachedBase64 =
                await loadFontAsBase64(
                    "/fonts/NotoSansDevanagari-Regular.ttf"
                );
        }

        doc.addFileToVFS(
            "NotoSansDevanagari-Regular.ttf",
            cachedBase64
        );

        doc.addFont(
            "NotoSansDevanagari-Regular.ttf",
            "NotoSans",
            "normal"
        );


        /* =====================================================
           DETAILS TABLE
        ===================================================== */

        ensureSpace(30);

        autoTable(
            doc,
            {

                startY: y,

                body: rows.map(
                    r => {

                        if (
                            r[0] ===
                            "__FULL__"
                        ) {

                            return [
                                {
                                    content:
                                        `${r[1]}:\n${safe(r[2])}`,

                                    colSpan: 4,

                                    styles: {
                                        textColor:
                                            [255, 255, 255]
                                    },

                                    contentType:
                                        r[3] ||
                                        "normal"
                                }
                            ];
                        }

                        return [

                            {
                                content:
                                    `${r[0]}:`,

                                styles: {
                                    fontStyle:
                                        "bold"
                                }
                            },

                            safe(r[1]),

                            {
                                content:
                                    r[2]
                                        ? `${r[2]}:`
                                        : "",

                                styles: {
                                    fontStyle:
                                        "bold"
                                }
                            },

                            r[2]
                                ? safe(r[3])
                                : ""
                        ];
                    }
                ),

                didParseCell:
                    function (data) {

                        if (
                            data.section !==
                            "body"
                        ) {
                            return;
                        }

                        const labelCell0 =
                            data.row?.cells?.[0]
                                ?.raw;

                        const labelCell2 =
                            data.row?.cells?.[2]
                                ?.raw;

                        const label1 =
                            typeof labelCell0 ===
                            "string"

                                ? labelCell0

                                : labelCell0?.content
                                    ? labelCell0
                                        .content
                                        .replace(
                                            ":",
                                            ""
                                        )
                                        .trim()

                                    : "";

                        const label2 =
                            typeof labelCell2 ===
                            "string"

                                ? labelCell2

                                : labelCell2?.content
                                    ? labelCell2
                                        .content
                                        .replace(
                                            ":",
                                            ""
                                        )
                                        .trim()

                                    : "";


                        if (
                            label1 ===
                                "Contractor Location" &&
                            data.column.index === 1 &&
                            hasNonEnglish(
                                data.cell.raw
                            )
                        ) {

                            data.cell.styles.font =
                                "NotoSans";
                        }


                        if (
                            label2 ===
                                "Client Location" &&
                            data.column.index === 3 &&
                            hasNonEnglish(
                                data.cell.raw
                            )
                        ) {

                            data.cell.styles.font =
                                "NotoSans";
                        }


                        if (
                            data.cell.raw?.colSpan ===
                                4 &&
                            hasNonEnglish(
                                data.cell.raw
                                    ?.content || ""
                            )
                        ) {

                            data.cell.styles.font =
                                "NotoSans";
                        }
                    },


                didDrawCell:
                    function (data) {

                        if (
                            data.section ===
                                "body" &&
                            data.cell.raw
                                ?.colSpan === 4
                        ) {

                            const text =
                                data.cell.text.join(
                                    "\n"
                                );

                            const [
                                label,
                                ...rest
                            ] =
                                text.split(
                                    "\n"
                                );

                            const value =
                                rest.join(
                                    "\n"
                                );

                            const x =
                                data.cell.x + 2;

                            const textY =
                                data.cell.y + 6;


                            doc.setFont(
                                "helvetica",
                                "bold"
                            );

                            doc.setFontSize(9);

                            doc.setTextColor(
                                0,
                                0,
                                0
                            );

                            doc.text(
                                label,
                                x,
                                textY
                            );


                            doc.setFont(
                                hasNonEnglish(
                                    value
                                )
                                    ? "NotoSans"
                                    : "helvetica",
                                "normal"
                            );


                            const wrappedValue =
                                doc.splitTextToSize(
                                    value,
                                    data.cell.width -
                                        4
                                );

                            doc.text(
                                wrappedValue,
                                x,
                                textY + 6
                            );


                            doc.setFont(
                                "helvetica",
                                "normal"
                            );
                        }
                    },


                theme: "grid",

                styles: {
                    fontSize: 9,
                    cellPadding: 3,
                    valign: "top",
                    overflow: "linebreak"
                },

                columnStyles: {

                    0: {
                        cellWidth: 38
                    },

                    1: {
                        cellWidth: 52
                    },

                    2: {
                        cellWidth: 38
                    },

                    3: {
                        cellWidth: 52
                    }
                }
            }
        );


        y =
            (
                doc.lastAutoTable?.finalY ||
                y
            ) + 8;


        /* =====================================================
           WORK DETAILS
           ONLY FOR WORK CATEGORY
        ===================================================== */

        if (
            isWork &&
            Array.isArray(workDetails) &&
            workDetails.length > 0
        ) {

            ensureSpace(45);

            doc.setFont(
                undefined,
                "bold"
            );

            doc.setFontSize(12);

            doc.text(
                "Work Details",
                pageWidth / 2,
                y,
                {
                    align: "center"
                }
            );

            y += 5;


            autoTable(
                doc,
                {

                    startY: y,

                    head: [[
                        "Activity Name",
                        "Unit",
                        "Scope",
                        "Completed Till Date",
                        "Inspection Quantity"
                    ]],

                    body:
                        workDetails.map(
                            work => [

                                safe(
                                    work.activityName
                                ),

                                safe(
                                    work.unit
                                ),

                                safe(
                                    work.scope
                                ),

                                safe(
                                    work.completedTillDate
                                ),

                                safe(
                                    work.inspectionQuantity
                                )
                            ]
                        ),

                    styles: {
                        fontSize: 8,
                        cellPadding: 2.5,
                        valign: "top",
                        overflow:
                            "linebreak"
                    },

                    headStyles: {
                        fillColor:
                            [0, 102, 153],

                        textColor: 255,

                        fontSize: 8
                    },

                    theme: "grid",

                    margin: {
                        left: margin,
                        right: margin
                    },

                    columnStyles: {

                        0: {
                            cellWidth: 40
                        },

                        1: {
                            cellWidth: 25
                        },

                        2: {
                            cellWidth: 40
                        },

                        3: {
                            cellWidth: 35
                        },

                        4: {
                            cellWidth: 40
                        }
                    }
                }
            );


            y =
                (
                    doc.lastAutoTable
                        ?.finalY ||
                    y
                ) + 8;
        }


        /* =====================================================
           MATERIAL DETAILS
           ONLY FOR MATERIAL CATEGORY
        ===================================================== */

        if (
            isMaterial &&
            Array.isArray(materialDetails) &&
            materialDetails.length > 0
        ) {

            ensureSpace(35);

            doc.setFont(
                undefined,
                "bold"
            );

            doc.setFontSize(12);

            doc.text(
                "Material Details",
                pageWidth / 2,
                y,
                {
                    align: "center"
                }
            );

            y += 5;


            autoTable(
                doc,
                {

                    startY: y,

                    head: [[
                        "Material",
                        "Inspection Quantity"
                    ]],

                    body:
                        materialDetails.map(
                            material => [

                                safe(
                                    material.material
                                ),

                                safe(
                                    material.inspectionQuantity
                                )
                            ]
                        ),

                    styles: {
                        fontSize: 9,
                        cellPadding: 3,
                        valign: "top",
                        overflow:
                            "linebreak"
                    },

                    headStyles: {
                        fillColor:
                            [0, 102, 153],

                        textColor: 255
                    },

                    theme: "grid",

                    margin: {
                        left: margin,
                        right: margin
                    },

                    columnStyles: {

                        0: {
                            cellWidth: 100
                        },

                        1: {
                            cellWidth: 80
                        }
                    }
                }
            );


            y =
                (
                    doc.lastAutoTable
                        ?.finalY ||
                    y
                ) + 8;
        }
		
		
		
		/* =====================================================
		   ADDITIONAL INSPECTION DETAILS
		   PRINT BEFORE MEASUREMENT DETAILS
		   ===================================================== */

		const inspectionDetailRows = [
		    ["FDD Test Pit Nos.", inspection.fddTestPitNos],
		    ["Field Compaction Percentage (%)", inspection.fieldCompactionPercentage],
		    ["Manpower Deployment", inspection.manpowerDeployment],
		    ["M&P Deployment Details", inspection.mpDeploymentDetails]
		].filter(([, value]) =>
		    value !== null &&
		    value !== undefined &&
		    String(value).trim() !== ""
		);

		const showInspectionDetails =
		    isWork &&
		    isEarthworkOrBlanketing &&
		    String(inspection.rfiRequired ?? "")
		        .trim()
		        .toLowerCase() === "yes";

		if (
		    showInspectionDetails &&
		    inspectionDetailRows.length > 0
		) {
		    ensureSpace(35);

		    doc.setFont(undefined, "bold");
		    doc.setFontSize(12);

		    doc.text(
		        `${inspection.structureType || "Additional"} Inspection Details`,
		        pageWidth / 2,
		        y,
		        { align: "center" }
		    );

		    y += 5;

		    autoTable(doc, {
		        startY: y,

		        head: [[
		            "Field",
		            "Details"
		        ]],

		        body: inspectionDetailRows.map(([label, value]) => [
		            safe(label),
		            safe(value)
		        ]),

		        styles: {
		            fontSize: 9,
		            cellPadding: 3,
		            valign: "top",
		            overflow: "linebreak"
		        },

		        headStyles: {
		            fillColor: [0, 102, 153],
		            textColor: 255
		        },

		        theme: "grid",

		        margin: {
		            left: margin,
		            right: margin
		        },

		        columnStyles: {
		            0: {
		                cellWidth: 60
		            },
		            1: {
		                cellWidth: "auto"
		            }
		        }
		    });

		    y = (doc.lastAutoTable?.finalY || y) + 8;
		}
		
		


        /* =====================================================
           MEASUREMENTS
        ===================================================== */

        if (
            measurements &&
            (
                Array.isArray(
                    measurements
                )
                    ? measurements.length > 0
                    : true
            )
        ) {

            const measurementArray =
                Array.isArray(
                    measurements
                )
                    ? measurements
                    : [measurements];


            y += 5;

            ensureSpace(35);


            doc.setFont(
                undefined,
                "bold"
            );

            doc.setFontSize(12);

            doc.text(
                "Measurement Details",
                pageWidth / 2,
                y,
                {
                    align: "center"
                }
            );

            y += 5;
			
			const hasBillItem = isWork && measurementArray.some(m => m.billItem?.trim());

			autoTable(
			    doc,
			    {
			        startY: y,
			        head: [[
			            ...(isWork
			                ? ["Component", "Element", "Activity", "Description"]
			                : []),
			            ...(hasBillItem ? ["Bill Item"] : []),
			            "Type",
			            "Units",
			            "Length",
			            "Breadth",
			            "Height",
			            "Weight",
			            "Count",
			            "Total Quantity"
			        ]],
			        body: measurementArray.map(m => [
			            ...(isWork
			                ? [
			                    safe(m.component),
			                    safe(m.element),
			                    safe(m.activityName),
			                    safe(m.description),
			                ]
			                : []),
			            ...(hasBillItem ? [safe(m.billItem)] : []),
			            safe(m.measurementType),
			            safe(m.units),
			            safe(m.l),
			            safe(m.b),
			            safe(m.h),
			            safe(m.weight),
			            safe(m.no),
			            safe(m.totalQty)
			        ]),
			        styles: {
			            fontSize: 8,
			            cellPadding: 2.5,
			            valign: "middle",
			            overflow: "linebreak"
			        },
			        headStyles: {
			            fillColor: [0, 102, 153],
			            textColor: 255,
			            fontSize: 8
			        },
			        theme: "grid",
			        margin: {
			            left: margin,
			            right: margin
			        }
			    }
			);


            y =
                (
                    doc.lastAutoTable
                        ?.finalY ||
                    y
                ) + 8;

            const boqRows = buildBoqRows(measurementArray, boqDetails);

            if (boqRows.length > 0) {

                if (y > doc.internal.pageSize.getHeight() - 40) {
                    doc.addPage();
                    y = margin + 10;
                }

                doc.setFont(undefined, "bold");
                doc.setFontSize(12);
                doc.text("BOQ Details", pageWidth / 2, y, { align: "center" });

                autoTable(doc, {
                    startY: y + 3,
                    head: [BOQ_HEADERS],
                    body: boqRows.map((row, index) => [index + 1, ...row]),
                    theme: "grid",
                    styles: {
                        fontSize: 8,
                        cellPadding: 2,
                        overflow: "linebreak",
                        valign: "middle"
                    },
                    headStyles: {
                        fillColor: [0, 102, 153],
                        textColor: 255,
                        fontStyle: "bold"
                    },
                    columnStyles: { 0: { cellWidth: 10 }, 3: { cellWidth: 50 } },
                    margin: { left: margin, right: margin }
                });

                y = (doc.lastAutoTable?.finalY || y) + 8;
            }
        }


        /* =====================================================
           CHECKLIST
        ===================================================== */

        if (
            checklistItems &&
            checklistItems.length > 0
        ) {

            for (
                const item
                of checklistItems
            ) {

                const validRows =
                    (
                        item.checklist ||
                        []
                    ).filter(
                        row =>
                            row.conStatus ||
                            row.aeStatus ||
                            row.contractorRemark ||
                            row.aeRemark
                    );


                if (
                    validRows.length === 0
                ) {
                    continue;
                }


                ensureSpace(45);

                y += 8;


                doc.setFont(
                    undefined,
                    "bold"
                );

                doc.setFontSize(12);

                doc.text(
                    `${safe(item.rfiDescription)} / ${safe(item.enclosureName)}`,
                    pageWidth / 2,
                    y,
                    {
                        align: "center"
                    }
                );


                y += 6;


                if (
                    item.gradeOfConcrete
                ) {

                    doc.setFont(
                        undefined,
                        "normal"
                    );

                    doc.setFontSize(10);

                    doc.text(
                        `Grade Of Concrete : ${safe(item.gradeOfConcrete)}`,
                        margin,
                        y
                    );

                    y += 5;
                }


                autoTable(
                    doc,
                    {

                        startY: y + 3,

                        head: [[
                            "#",
                            "Description",
                            "Contractor Status",
                            "AE Status",
                            "Contractor Remarks",
                            "AE Remarks"
                        ]],

                        body:
                            validRows.map(
                                (row, i) => [

                                    i + 1,

                                    safe(
                                        row.checklistDescription
                                    ),

                                    safe(
                                        row.conStatus
                                    ),

                                    safe(
                                        row.aeStatus
                                    ),

                                    safe(
                                        row.contractorRemark
                                    ),

                                    safe(
                                        row.aeRemark
                                    )
                                ]
                            ),

                        styles: {
                            fontSize: 8,
                            cellPadding: 2.5,
                            valign: "top",
                            overflow:
                                "linebreak"
                        },

                        headStyles: {
                            fillColor:
                                [0, 102, 153],

                            textColor: 255,

                            fontSize: 8
                        },

                        theme: "grid",

                        margin: {
                            left: margin,
                            right: margin
                        },

                        columnStyles: {

                            0: {
                                cellWidth: 8
                            },

                            1: {
                                cellWidth: 40
                            },

                            2: {
                                cellWidth: 30
                            },

                            3: {
                                cellWidth: 25
                            },

                            4: {
                                cellWidth: 38
                            },

                            5: {
                                cellWidth: 38
                            }
                        }
                    }
                );


                y =
                    (
                        doc.lastAutoTable
                            ?.finalY ||
                        y
                    ) + 8;
            }
        }


        /* =====================================================
           VALIDATION HISTORY
        ===================================================== */

        const historyForPdf = Array.isArray(validationHistory)
            ? validationHistory
            : [];

        // ---------- helpers (validation section only) ----------

        const vGetImageFormat = (data) => {
            const value = String(data || "").toLowerCase();
            if (value.startsWith("data:image/png")) return "PNG";
            if (value.startsWith("data:image/webp")) return "WEBP";
            return "JPEG";
        };

        const printLine = (text, { bold = false, size = 9, indent = 3 } = {}) => {
            doc.setFont(undefined, bold ? "bold" : "normal");
            doc.setFontSize(size);

            const lines = doc.splitTextToSize(
                String(text),
                pageWidth - 2 * margin - indent
            );
            const lh = size * 0.42;

            ensureSpace(lines.length * lh + 3);
            doc.text(lines, margin + indent, y + 3);
            y += lines.length * lh + 2;
        };

        const blobToDataURL = (blob) =>
            new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onloadend = () => resolve(reader.result);
                reader.onerror = reject;
                reader.readAsDataURL(blob);
            });

        // same endpoints the "View" buttons use in the preview
        const fetchValidationAttachment = async (kind, id) => {
            if (id === null || id === undefined) return null;

            const endpoint =
                kind === "image" ? "view-site-image" : "view-file";

            try {
                const response = await fetch(
                    `${API_BASE_URL}/api/validation/${endpoint}?id=${encodeURIComponent(id)}`,
                    { credentials: "include" }
                );

                if (!response.ok) {
                    console.error("Validation attachment request failed:", response.status, kind, id);
                    return null;
                }

                return await response.blob();
            } catch (error) {
                console.error("Validation attachment error:", kind, id, error);
                return null;
            }
        };

        const drawAttachmentImage = async (dataUrl, caption) => {
            let w = imageWidth;
            let h = imageHeight;

            try {
                const props = doc.getImageProperties(dataUrl);
                const ratio = Math.min(
                    imageWidth / props.width,
                    imageHeight / props.height
                );
                w = props.width * ratio;
                h = props.height * ratio;
            } catch (error) {
                console.error("Unable to read image size:", error);
            }

            printLine(caption, { size: 8 });
            ensureSpace(h + 4);

            try {
                doc.addImage(dataUrl, vGetImageFormat(dataUrl), margin + 3, y, w, h);
                y += h + 4;
            } catch (error) {
                console.error("Unable to draw image:", error);
                printLine("(Unable to render this image)", { size: 8 });
            }
        };

        // ---------- heading ----------

        ensureSpace(60);

        doc.setFont(undefined, "bold");
        doc.setFontSize(11);
        doc.text("RFI Validation Details:", margin, y);
        y += 6;

        if (historyForPdf.length === 0) {
            doc.setFont(undefined, "normal");
            doc.setFontSize(9);
            doc.text("No validation history found.", margin + 3, y + 2);
            y += 8;
        }

        // ---------- one block per validation ----------

        let needNewPage = false;

        for (let i = 0;i < historyForPdf.length;i++) {
            const item = historyForPdf[i] || {};
            const total = historyForPdf.length;

            // a previous validation had PDFs merged right after its page,
            // so this validation must start on a fresh page
            if (needNewPage) {
                doc.addPage();
                y = margin;
                needNewPage = false;
            } else {
                ensureSpace(45);
            }

            // 1) validation details row
            autoTable(doc, {
                startY: y,
                head: [[
                    "No.",
                    "Validation Type",
                    "Sent By",
                    "Validated By",
                    "Sent On",
                    "Validated On",
                    "Remarks",
                    "Comment",
                    "Status"
                ]],
                body: [[
                    i + 1,
                    safe(item.validationType),
                    safe(item.senderName),
                    safe(item.validatorName),
                    safe(item.sentOn),
                    safe(item.validatedOn),
                    safe(item.remarks),
                    safe(item.comment),
                    safe(item.status).replace(/_/g, " ")
                ]],
                theme: "grid",
                styles: {
                    fontSize: 7,
                    cellPadding: 2,
                    valign: "top",
                    overflow: "linebreak"
                },
                headStyles: {
                    fillColor: [0, 102, 153],
                    textColor: 255,
                    fontStyle: "bold"
                },
                margin: {
                    left: margin,
                    right: margin,
                    bottom: bottomMargin
                },
                columnStyles: {
                    0: { cellWidth: 8 },
                    1: { cellWidth: 20 },
                    2: { cellWidth: 20 },
                    3: { cellWidth: 20 },
                    4: { cellWidth: 24 },
                    5: { cellWidth: 24 },
                    6: { cellWidth: 30 },
                    7: { cellWidth: 30 },
                    8: { cellWidth: "auto" }
                },
                rowPageBreak: "avoid"
            });

            y = (doc.lastAutoTable?.finalY || y) + 4;

            // 2) site images uploaded for this validation
            const siteImages = Array.isArray(item.siteImages) ? item.siteImages : [];

            if (siteImages.length > 0) {
                printLine(`Site Images (${siteImages.length}):`, { bold: true, indent: 0 });
            }

            for (let k = 0;k < siteImages.length;k++) {
                const img = siteImages[k];
                const name = img?.originalFileName || img?.imageFileName || "Site Image";

                const blob = await fetchValidationAttachment("image", img?.id);

                if (!blob || !blob.type || !blob.type.startsWith("image/")) {
                    printLine(`${k + 1}. ${name} - (unable to load image)`, { size: 8 });
                    continue;
                }

                try {
                    const dataUrl = await blobToDataURL(blob);
                    await drawAttachmentImage(dataUrl, `${k + 1}. ${name}`);
                } catch (error) {
                    console.error("Site image error:", error);
                    printLine(`${k + 1}. ${name} - (unable to load image)`, { size: 8 });
                }
            }

            // 3) supporting files uploaded for this validation
            const supportFiles = Array.isArray(item.files) ? item.files : [];
            const pdfBytesList = [];

            if (supportFiles.length > 0) {
                y += 1;
                printLine(`Supporting Files (${supportFiles.length}):`, { bold: true, indent: 0 });
            }

            for (let f = 0;f < supportFiles.length;f++) {
                const file = supportFiles[f];
                const name = file?.originalFileName || file?.fileName || "Supporting File";
                const label =
                    `${f + 1}. ${name}` +
                    (file?.description ? ` - ${file.description}` : "");

                const blob = await fetchValidationAttachment("file", file?.id);

                if (!blob) {
                    printLine(`${label} - (unable to load file)`, { size: 8 });
                    continue;
                }

                const isPdf =
                    blob.type === "application/pdf" ||
                    /\.pdf$/i.test(name);

                if (isPdf) {
                    try {
                        const bytes = await blob.arrayBuffer();
                        // make sure it is a readable PDF before promising it
                        await PDFDocument.load(bytes, { ignoreEncryption: true });
                        pdfBytesList.push(bytes);
                        printLine(`${label} (PDF attached on the following pages)`, { size: 8 });
                    } catch (error) {
                        console.error("Supporting PDF error:", error);
                        printLine(`${label} - (unable to attach PDF)`, { size: 8 });
                    }
                } else if (blob.type && blob.type.startsWith("image/")) {
                    try {
                        const dataUrl = await blobToDataURL(blob);
                        await drawAttachmentImage(dataUrl, label);
                    } catch (error) {
                        console.error("Supporting image error:", error);
                        printLine(`${label} - (unable to load image)`, { size: 8 });
                    }
                } else {
                    printLine(`${label} - (file type cannot be embedded)`, { size: 8 });
                }
            }

            // 4) end of this validation
            const endText = `*** End of Validation ${i + 1} of ${total} ***`;

            if (pdfBytesList.length > 0) {
                // PDFs are merged right after this page; the end marker is
                // stamped on the last page of those PDFs in mergeWithExternalPdfs
                validationInserts.push({
                    afterPage: doc.internal.getNumberOfPages(),
                    pdfBytesList,
                    endText
                });
                needNewPage = true;
            } else {
                ensureSpace(14);
                y += 2;
                doc.setDrawColor(150);
                doc.setLineWidth(0.3);
                doc.line(margin, y, pageWidth - margin, y);
                doc.setDrawColor(0);
                y += 5;
                doc.setFont(undefined, "bold");
                doc.setFontSize(9);
                doc.text(endText, pageWidth / 2, y, { align: "center" });
                y += 8;
            }
        }

        // the last validation had PDFs: the rest of the report must not share
        // that page, otherwise the PDFs would be merged in front of it
        if (needNewPage) {
            doc.addPage();
            y = margin;
        }


        /* =====================================================
           IMAGE SECTION
        ===================================================== */

        const imageSection = async (
            label,
            paths,
            x = margin,
            yPos = y,
            options = {}
        ) => {

            if (
                !paths ||
                !String(paths).trim()
            ) {
                return;
            }


            const files =
                String(paths)
                    .split(",")
                    .map(
                        f => f.trim()
                    )
                    .filter(Boolean);


            if (
                !files.length
            ) {
                return;
            }


            const align =
                options.align ||
                "left";


            if (
                yPos +
                15 >
                pageHeight -
                    bottomMargin
            ) {

                doc.addPage();

                yPos = margin;
            }


            doc.setFont(
                undefined,
                "bold"
            );


            if (
                align === "center"
            ) {

                const textWidth =
                    doc.getTextWidth(
                        `${label}:`
                    );

                const centerX =
                    (
                        pageWidth -
                        textWidth
                    ) / 2;

                doc.text(
                    `${label}:`,
                    centerX,
                    yPos
                );

            } else {

                doc.text(
                    `${label}:`,
                    margin,
                    yPos
                );
            }


            yPos += 5;


            for (
                const file
                of files
            ) {

                if (!file) {
                    continue;
                }


                const fileUrl =
                    `${fileBaseURL}?filepath=${encodeURIComponent(file)}`;


                const isPdfFile =
                    typeof file ===
                        "string" &&
                    file
                        .trim()
                        .toLowerCase()
                        .endsWith(".pdf");


                /* ---------------------------------------------
                   PDF
                --------------------------------------------- */

                if (isPdfFile) {

                    if (
                        !seenPdfUrls.has(
                            fileUrl
                        )
                    ) {

                        seenPdfUrls.add(
                            fileUrl
                        );

                        try {

                            const response =
                                await fetch(
                                    fileUrl,
                                    {
                                        credentials:
                                            "include"
                                    }
                                );


                            if (
                                response.ok
                            ) {

                                externalPdfBlobs.push(
                                    await response.blob()
                                );
                            }

                        } catch (error) {

                            console.error(
                                "Failed to load PDF:",
                                file,
                                error
                            );
                        }
                    }

                    continue;
                }


                /* ---------------------------------------------
                   IMAGE
                --------------------------------------------- */

                const imgData =
                    await toBase64(
                        fileUrl
                    );


                if (!imgData) {

                    console.warn(
                        "Image not available:",
                        file
                    );

                    continue;
                }


                if (
                    yPos +
                        imageHeight >
                    pageHeight -
                        bottomMargin
                ) {

                    doc.addPage();

                    yPos =
                        margin;
                }


                let imgX =
                    margin;


                if (
                    align ===
                    "center"
                ) {

                    imgX =
                        (
                            pageWidth -
                            imageWidth
                        ) / 2;
                }


                doc.addImage(
                    imgData,
                    "JPEG",
                    imgX,
                    yPos,
                    imageWidth,
                    imageHeight
                );


                yPos +=
                    imageHeight +
                    5;
            }


            y =
                yPos;
        };


        /* =====================================================
           PARSE FILE PATHS
        ===================================================== */

        const parseFilePaths = (
            filePaths
        ) => {

            if (!filePaths) {
                return [];
            }


            if (
                Array.isArray(
                    filePaths
                )
            ) {

                return filePaths;
            }


            const trimmed =
                String(
                    filePaths
                ).trim();


            if (
                trimmed.startsWith("[")
            ) {

                try {

                    const arr =
                        JSON.parse(
                            trimmed
                        );

                    return arr
                        .map(
                            obj =>
                                obj?.filePath ||
                                obj
                        )
                        .filter(Boolean);

                } catch {

                    return [];
                }
            }


            if (
                trimmed.includes("||")
            ) {

                return trimmed
                    .split("||")
                    .map(
                        f => f.trim()
                    )
                    .filter(Boolean);
            }


            if (
                trimmed.includes(",")
            ) {

                return trimmed
                    .split(",")
                    .map(
                        f => f.trim()
                    )
                    .filter(Boolean);
            }


            return [trimmed];
        };


        /* =====================================================
           PDF OR IMAGE
        ===================================================== */

        const handlePdfOrImage =
            async (
                label,
                filePaths
            ) => {

                const files =
                    parseFilePaths(
                        filePaths
                    );


                if (
                    !files.length
                ) {
                    return;
                }


                for (
                    const file
                    of files
                ) {

                    const fileUrl =
                        `${fileBaseURL}?filepath=${encodeURIComponent(file)}`;


                    const isPdfFile =
                        typeof file ===
                            "string" &&
                        file
                            .trim()
                            .toLowerCase()
                            .endsWith(".pdf");


                    /* -----------------------------------------
                       PDF
                    ----------------------------------------- */

                    if (isPdfFile) {

                        if (
                            !seenPdfUrls.has(
                                fileUrl
                            )
                        ) {

                            seenPdfUrls.add(
                                fileUrl
                            );

                            try {

                                const response =
                                    await fetch(
                                        fileUrl,
                                        {
                                            credentials:
                                                "include"
                                        }
                                    );


                                if (
                                    response.ok
                                ) {

                                    externalPdfBlobs.push(
                                        await response.blob()
                                    );
                                }

                            } catch (error) {

                                console.error(
                                    "Failed to load PDF:",
                                    file,
                                    error
                                );
                            }
                        }

                        continue;
                    }


                    /* -----------------------------------------
                       IMAGE
                    ----------------------------------------- */

                    const imgData =
                        await toBase64(
                            fileUrl
                        );


                    if (!imgData) {
                        continue;
                    }


                    doc.addPage();


                    const currentPageWidth =
                        doc.internal.pageSize
                            .getWidth();

                    const currentPageHeight =
                        doc.internal.pageSize
                            .getHeight();


                    doc.setFont(
                        "helvetica",
                        "bold"
                    );

                    doc.setFontSize(16);


                    doc.text(
                        label,
                        currentPageWidth / 2,
                        20,
                        {
                            align: "center"
                        }
                    );


                    const imgWidth =
                        currentPageWidth *
                        0.8;

                    const imgHeight =
                        currentPageHeight *
                        0.6;


                    const x =
                        (
                            currentPageWidth -
                            imgWidth
                        ) / 2;


                    const imageY =
                        (
                            currentPageHeight -
                            imgHeight
                        ) / 2;


                    doc.addImage(
                        imgData,
                        "JPEG",
                        x,
                        imageY,
                        imgWidth,
                        imgHeight
                    );


                    y =
                        margin;
                }
            };


        /* =====================================================
           FILE NAME BASED PDF / IMAGE
        ===================================================== */

        const handlePdfOrImageForFileName =
            async (
                label,
                input,
                dir
            ) => {

                let files = [];


                if (
                    Array.isArray(
                        input
                    )
                ) {

                    files =
                        input
                            .map(
                                a =>
                                    a?.fileName
                            )
                            .filter(
                                f =>
                                    typeof f ===
                                        "string" &&
                                    f.trim()
                            );

                } else {

                    files =
                        parseFilePaths(
                            input
                        );
                }


                if (
                    !files.length
                ) {
                    return;
                }


                for (
                    const file
                    of files
                ) {

                    const fileUrl =
                        `${fileBaseURLForFileName}` +
                        `?fileName=${encodeURIComponent(file)}` +
                        `&dir=${encodeURIComponent(
                            dir || ""
                        )}`;


                    const isPdfFile =
                        typeof file ===
                            "string" &&
                        file
                            .trim()
                            .toLowerCase()
                            .endsWith(".pdf");


                    /* -----------------------------------------
                       PDF
                    ----------------------------------------- */

                    if (
                        isPdfFile
                    ) {

                        if (
                            !seenPdfUrls.has(
                                fileUrl
                            )
                        ) {

                            seenPdfUrls.add(
                                fileUrl
                            );

                            try {

                                const response =
                                    await fetch(
                                        fileUrl,
                                        {
                                            credentials:
                                                "include"
                                        }
                                    );


                                if (
                                    response.ok
                                ) {

                                    externalPdfBlobs.push(
                                        await response.blob()
                                    );
                                }

                            } catch (error) {

                                console.error(
                                    "Failed to load PDF:",
                                    file,
                                    error
                                );
                            }
                        }

                        continue;
                    }


                    /* -----------------------------------------
                       IMAGE
                    ----------------------------------------- */

                    const imgData =
                        await toBase64(
                            fileUrl
                        );


                    if (!imgData) {
                        continue;
                    }


                    doc.addPage();


                    const currentPageWidth =
                        doc.internal.pageSize
                            .getWidth();

                    const currentPageHeight =
                        doc.internal.pageSize
                            .getHeight();


                    doc.setFont(
                        "helvetica",
                        "bold"
                    );

                    doc.setFontSize(16);


                    doc.text(
                        label,
                        currentPageWidth / 2,
                        20,
                        {
                            align: "center"
                        }
                    );


                    const imgWidth =
                        currentPageWidth *
                        0.8;

                    const imgHeight =
                        currentPageHeight *
                        0.6;


                    const x =
                        (
                            currentPageWidth -
                            imgWidth
                        ) / 2;


                    const imageY =
                        (
                            currentPageHeight -
                            imgHeight
                        ) / 2;


                    doc.addImage(
                        imgData,
                        "JPEG",
                        x,
                        imageY,
                        imgWidth,
                        imgHeight
                    );


                    y =
                        margin;
                }
            };


        /* =====================================================
           IMAGES
        ===================================================== */

        ensureSpace(20);

        await imageSection(
            "Contractor Selfie",
            inspection.selfieContractor,
            margin,
            y,
            {
                align: "center"
            }
        );


        y += 8;

        ensureSpace(20);

        await imageSection(
            "Contractor Site Images",
            inspection.imagesUploadedByContractor,
            margin,
            y,
            {
                align: "center"
            }
        );


        y += 8;

        ensureSpace(20);

        await imageSection(
            "Inspector Selfie",
            inspection.selfieClient,
            margin,
            y,
            {
                align: "center"
            }
        );


        y += 8;

        ensureSpace(20);

        await imageSection(
            "Inspector Site Images",
            inspection.imagesUploadedByClient,
            margin,
            y,
            {
                align: "center"
            }
        );


        /* =====================================================
           ENCLOSURES
        ===================================================== */

        if (
            enclosures &&
            enclosures.length > 0
        ) {

            for (
                const enc
                of enclosures
            ) {

                await handlePdfOrImage(
                    enc.enclosureName,
                    enc.file
                );
            }
        }


        /* =====================================================
           SUPPORTING DOCUMENTS - CONTRACTOR
        ===================================================== */

        await handlePdfOrImageForFileName(
            "Supporting Docs uploaded_by Contractor",
            inspection.conSupportFilePaths,
            "support"
        );


        /* =====================================================
           SUPPORTING DOCUMENTS - ENGINEER
        ===================================================== */

        await handlePdfOrImageForFileName(
            "Supporting Docs uploaded_by Engineer",
            inspection.enggSupportFilePaths,
            "support"
        );


        /* =====================================================
           ATTACHMENTS
        ===================================================== */

        await handlePdfOrImageForFileName(
            "Attached Files",
            inspection.attachments,
            "attachment"
        );


        /* =====================================================
           TEST RESULTS
        ===================================================== */

        await handlePdfOrImage(
            "Test Result uploaded_by Contractor",
            inspection.testResultContractor
        );


        await handlePdfOrImage(
            "Test Result uploaded_by Engineer",
            inspection.testResultEngineer
        );


        await handlePdfOrImage(
            "Test Report",
            inspection.testSiteDocumentsContractor
        );
    }


    /* =========================================================
       MERGE EXTERNAL PDFs
    ========================================================= */

    const mergedBlob =
        await mergeWithExternalPdfs(
            doc,
            externalPdfBlobs,
            validationInserts
        );


    return {

        blob: mergedBlob,

        fileName:
            rfiName
                ? `${rfiName}_RfiReport.pdf`
                : "RfiReport.pdf"
    };
};


    const fetchPreview = (rfiId) => {
        axios.get(`${API_BASE_URL}/api/rfiLog/getRfiReportDetails/${rfiId}`)
            .then((res) => {
                const data = res.data;
                setSelectedInspection(data.reportDetails);
                setChecklistItems(data.checklistItems);
                setEnclosures(data.enclosures);
                setMeasurement(data.measurementDetails);
                setMeasurementBoqDetails(data.measurementBoqDetails || []);
				setWorkDetails(data.workDetails || []);
				setMaterialDetails(data.materialDetails || []);
                setValidationList(
                    Array.isArray(data.validationList) ? data.validationList : []
                );
            })
            .catch((err) => console.error(err));
    };

    /*	const downloadPDFWithDetails = async (rfiId, idx) => {
            try {
                const res = await axios.get(`${API_BASE_URL}api/rfiLog/getRfiReportDetails/${rfiId}`);
	
                if (res.data?.reportDetails) {
                    const inspection = res.data.reportDetails;
	
                    inspection.remarks = remarksList[idx] || '';
                    inspection.status = statusList[idx] || '';
	
                    await generatePDF(
                        [inspection],
                        res.data.checklistItems || [],
                        res.data.enclosures || [],
                        res.data.measurementDetails ? [res.data.measurementDetails] : []
                    );
	
                } else {
                    alert("No inspection details found.");
                }
            } catch (err) {
                console.error("Error fetching details for PDF:", err);
                alert("Failed to generate PDF. Please try again.");
            }
        };*/


    const downloadPDF = async (rfiId, txnId) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/rfiLog/pdf/download/${rfiId}/${txnId}`);
            if (!response.ok) throw new Error("File not found");

            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);

            const a = document.createElement("a");
            a.href = url;
            a.download = `${rfiId}_Details_Pdf.pdf`;
            a.click();
            window.URL.revokeObjectURL(url);
        } catch (err) {
            alert(err.message);
        }
    };






	/* ============================================================
	   LATEST VALUES FOR THE ACTION COLUMN
	   The columns are memoised once, so the Action cell reads the
	   current values from this ref instead of a stale closure.
	   ============================================================ */
	const actionCtx = useRef({});
	actionCtx.current = { openDropdownRow, canReopenAccess };

	// Does the logged-in user have reopen access? (checked from the session on the server)
	useEffect(() => {
		axios
			.get(`${API_BASE_URL}/rfi/reopen-access`, { withCredentials: true })
			.then(res => setCanReopenAccess(res.data?.canReopen === true))
			.catch(() => setCanReopenAccess(false));
	}, []);

	// Close whichever popup is open on Escape
	useEffect(() => {
		if (!reopenTarget && !showUploadPopupAttachDocs) return;

		const onKeyDown = (e) => {
			if (e.key !== "Escape") return;
			if (reopenTarget) closeReopenPopup();
			else handleClosePopPupAttachement();
		};

		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [reopenTarget, showUploadPopupAttachDocs, isReopening, isUploadingAttachment]);

	/* ============================================================
	   CUSTOM THREE-DOTS ACTION MENU
	   Position is measured from the clicked button, so the menu
	   always opens right next to the dots.
	   ============================================================ */
	const closeActionMenu = () => {
		setOpenDropdownRow(null);
		setDropdownInfo(EMPTY_DROPDOWN);
	};

	const openActionMenu = (button, rowId, rfi, canReopen, canUploadAttachment) => {
		const rect = button.getBoundingClientRect();
		const itemCount = (canReopen ? 1 : 0) + (canUploadAttachment ? 1 : 0);
		const menuHeight = itemCount * ACTION_MENU_ITEM_HEIGHT + 8;

		// right edge of the menu lines up with the right edge of the dots button
		const left = Math.max(8, Math.min(rect.right - ACTION_MENU_WIDTH, window.innerWidth - ACTION_MENU_WIDTH - 8));

		// open below the dots; flip above when there is no room
		let top = rect.bottom + 4;
		if (top + menuHeight > window.innerHeight - 8) {
			top = Math.max(8, rect.top - menuHeight - 4);
		}

		setOpenDropdownRow(rowId);
		setDropdownInfo({ rowId, top, left, rfi, canReopen, canUploadAttachment });
	};

	useEffect(() => {
		if (openDropdownRow === null) return;

		const onMouseDown = (e) => {
			if (e.target.closest?.(".rfi-action-menu") || e.target.closest?.(".rfi-action-btn")) return;
			closeActionMenu();
		};
		const onKeyDown = (e) => {
			if (e.key === "Escape") closeActionMenu();
		};
		const onScrollOrResize = () => closeActionMenu();

		document.addEventListener("mousedown", onMouseDown);
		document.addEventListener("keydown", onKeyDown);
		window.addEventListener("scroll", onScrollOrResize, true);
		window.addEventListener("resize", onScrollOrResize);

		return () => {
			document.removeEventListener("mousedown", onMouseDown);
			document.removeEventListener("keydown", onKeyDown);
			window.removeEventListener("scroll", onScrollOrResize, true);
			window.removeEventListener("resize", onScrollOrResize);
		};
	}, [openDropdownRow]);

	/* ============================================================
	   PDF VALIDATION (same rules as the Inspection page)
	   ============================================================ */
	async function validatePdf(file) {
		if (!file) {
			return { valid: false, message: "No file selected." };
		}

		if (!file.name.toLowerCase().endsWith(".pdf")) {
			return { valid: false, message: "Please select a PDF file." };
		}

		if (file.type !== "application/pdf") {
			return { valid: false, message: "The selected file is not a valid PDF." };
		}

		if (file.size === 0) {
			return { valid: false, message: "The selected PDF is empty." };
		}

		try {
			const bytes = await file.arrayBuffer();
			const header = new TextDecoder().decode(bytes.slice(0, 20));

			if (!header.includes("%PDF-")) {
				return { valid: false, message: "The selected file is not a genuine PDF document." };
			}

			await PDFDocument.load(bytes);
			return { valid: true };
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

	/* ============================================================
	   REOPEN RFI (reason required, max 500 chars)
	   ============================================================ */
	const openReopenPopup = (rfi) => {
		setReopenReason("");
		setReopenTarget(rfi);
	};

	const closeReopenPopup = () => {
		if (isReopening) return;
		setReopenTarget(null);
		setReopenReason("");
	};

	const handleReopenRfi = async () => {
		const rfiId = reopenTarget?.id;
		const reason = reopenReason.trim();

		if (!rfiId) {
			alert("RFI ID is missing.");
			return;
		}

		if (!reason) {
			alert("Please enter the reason for reopening this RFI.");
			return;
		}

		if (reason.length > REOPEN_REASON_MAX_LENGTH) {
			alert(`Reason cannot exceed ${REOPEN_REASON_MAX_LENGTH} characters.`);
			return;
		}

		try {
			setIsReopening(true);

			const response = await fetch(
				`${API_BASE_URL}/rfi/reopen/${rfiId}?reason=${encodeURIComponent(reason)}`,
				{
					method: "POST",
					credentials: "include",
				}
			);

			const message = await response.text();

			if (!response.ok) {
				throw new Error(message || "Failed to reopen RFI.");
			}

			alert(message || "RFI reopened successfully.");

			setReopenTarget(null);
			setReopenReason("");

			// refresh the log so the new status shows
			await fetchRfiLogs(formState, dashboardFilterStatus);
		} catch (error) {
			console.error("RFI reopen failed:", error);
			alert(error.message || "Failed to reopen RFI.");
		} finally {
			setIsReopening(false);
		}
	};

	/* ============================================================
	   UPLOAD ATTACHMENT
	   ============================================================ */
	const handleClosePopPupAttachement = () => {
		if (isUploadingAttachment) return;

		setShowUploadPopupAttachDocs(false);
		setSelectedRfi(null);
		setUploadedFile(null);
		setAttachmentDescription("");

		const input = document.getElementById("uploadInputAttachment");
		if (input) input.value = "";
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

			const formData = new FormData();
			formData.append("rfiId", selectedRfi.id);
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

				setUploadedFile(null);
				setAttachmentDescription("");
				setShowUploadPopupAttachDocs(false);
				setSelectedRfi(null);

				const input = document.getElementById("uploadInputAttachment");
				if (input) input.value = "";
			} else {
				alert("Upload Failed: " + msg);
			}
		} catch (err) {
			console.error(err);
			alert("Upload Error: " + err.message);
		} finally {
			setIsUploadingAttachment(false);
		}
	};

    const columns = useMemo(() => [
        { Header: 'RFI Category', accessor: 'rfiCategory' },

        { Header: 'RFI ID', accessor: 'rfiId' },
        { Header: 'RFI Raised Date', accessor: 'dateRaised' },
		{
		  Header: 'ID Of Structure',
		  accessor: 'structure',
		  Cell: ({ value }) => value || 'N/A',
		},
		{ Header: 'RFI Description', accessor: 'rfiDescription' },
        {
            Header: 'RFI Sent To',
            columns: [
				{
				    Header: 'Contractor Representative',
				    accessor: 'nameOfRepresentative',
				    Cell: ({ value }) => value || 'NA'
				},
                { Header: "Employer's Engineer", accessor: 'person', Cell: ({ value }) => value || '-' }
            ]
        },
        {
            Header: 'Date Responded',
            columns: [
                {
                    Header: 'Contractor',
                    accessor: 'conRespondedDate',
                    Cell: ({ value }) => value?.trim() || '-'
                },
                {
                    Header: 'Engineer',
                    accessor: 'enggRespondedDate',
                    Cell: ({ value }) => value?.trim() || '-'
                }
            ]
        },
        {
            Header: 'Status',
            accessor: 'displayStatus',
            Cell: ({ row }) => (
                <span style={{ color: row.original.displayColor }}>
                    {row.original.displayStatus}
                </span>
            ),
        },
		{
		    Header: "Notes",
		    accessor: "notes",
		    Cell: ({ value }) => value?.trim() ? <NotesCell value={value} /> : "-"
		},
        {
            Header: 'View',
            columns: [
                {
                    Header: 'Preview',
                    Cell: ({ row }) => (
                        <button className="btn btn-transparent" onClick={() => fetchPreview(row.original.id)}>
                            <img
                                src={viewIcon}
                                alt="View"
                                className="view-icon"
                            />
                        </button>
                    )
                },
                {
                    Header: 'Download',
                    Cell: ({ row }) =>
                        (row.original.txnId &&
                            (row.original.estatus === 'CON_SUCCESS' || row.original.estatus === 'ENGG_SUCCESS')) ? (
                            <button
                                className="btn btn-transparent"
                                onClick={() =>
                                    downloadPDF(
                                        row.original.rfiId.replace(/\//g, "_"),
                                        row.original.txnId,
                                        row.index
                                    )
                                }
                            >
                                <img
                                    src={downloadIcon}
                                    alt="Download"
                                    className="download-icon"
                                />
                            </button>
                        ) : null
                }
            ]
        },
		{
							Header: 'Action',
							Cell: ({ row }) => {
								const { openDropdownRow, canReopenAccess } = actionCtx.current;
								const r = row.original;
								const isDropdownOpen = openDropdownRow === row.id;

								const isWorkRfi = String(r.rfiCategory ?? "").trim().toUpperCase() === "WORK";
								const isRfiRequiredNo =
									String(r.isRfiRequired ?? r.rfiRequired ?? "").trim().toLowerCase() === "no";
								const isInspectionDone = r.status === "INSPECTION_DONE";
								const isInspectionAccepted =
									String(r.enggApproval ?? r.approvalStatus ?? "").trim().toLowerCase() === "accepted";

								// Reopen: only users with reopen access, only INSPECTION_DONE, isInspectionAccepted
								// and No optoin available for WORK RFIs where isRfiRequired = No.
								const canReopen =
									canReopenAccess &&
									isInspectionDone &&
									isInspectionAccepted &&
									!(isWorkRfi && isRfiRequiredNo);

								// Upload attachment: anyone, but only INSPECTION_DONE + Accepted.
								const canUploadAttachment = isInspectionDone && isInspectionAccepted;

								if (!canReopen && !canUploadAttachment) {
									return '-';
								}

								return (
									<div className="action-dropdown">
										<button
											type="button"
											className="action-button rfi-action-btn"
											aria-haspopup="menu"
											aria-expanded={isDropdownOpen}
											onClick={(e) => {
												e.stopPropagation();
												if (isDropdownOpen) {
													closeActionMenu();
												} else {
													openActionMenu(e.currentTarget, row.id, r, canReopen, canUploadAttachment);
												}
											}}
										>
											&#8942;
										</button>
									</div>
								);
							}
						}

			    ], []);
			
			    const {
			        getTableProps,
			        getTableBodyProps,
			        headerGroups,
			        visibleColumns,
			        page,
			        rows,
			        prepareRow,
			        nextPage,
			        previousPage,
			        canNextPage,
			        canPreviousPage,
			        pageOptions,
			        state,
			        setGlobalFilter,
			        setPageSize
			    } = useTable(
			        { columns, data: processedData, initialState: { pageSize: 5 } },
			        useGlobalFilter,
			        usePagination
			    );

    const { pageIndex, pageSize, globalFilter } = state;

    return (
        <div className="dashboard">
            <div className="dashboard-main">
                <div className="rfi-table-container">
				<h2 className="section-heading">
				    {dashboardFilterStatus.includes("APPROVED")
				        ? "APPROVED RFIs - RFI LOG"
				        : dashboardFilterStatus.includes("REJECTED")
				            ? "REJECTED RFIs - RFI LOG"
				            : dashboardFilterStatus.includes("CLOSED")
				                ? "CLOSED RFIs - RFI LOG"
				                : dashboardFilterStatus.includes("REOPENED")
				                    ? "REOPENED RFIs - RFI LOG"
				                    : dashboardFilterStatus.includes("VALIDATION_PENDING")
				                        ? "VALIDATION PENDING RFIs - RFI LOG"
				                        : "REQUEST FOR INSPECTION LOG (RFI LOG)"}
				</h2>
					<div className="filterRow">

					    {/* ============================================================
					        RFI CATEGORY
					       ============================================================ */}

					    <div className="filterOptions">
					        <label>RFI Category:</label>

					        <Select
					            options={rfiCategoryOptions}
					            isClearable
					            placeholder="Select"

					            value={
					                formState.rfiCategory
					                    ? rfiCategoryOptions.find(
					                          option =>
					                              String(option.value) ===
					                              String(formState.rfiCategory)
					                      ) || null
					                    : null
					            }

					            onChange={selected => refreshFilters({
    ...formState,
    rfiCategory: selected?.value || "",
    // Filters of the previous category group no longer apply.
    structureType: "",
    structureId: null,
    componentId: "",
    elementId: "",
    materialId: "",
    testId: null,
    qualityOrSafetyId: null
})}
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
					            placeholder="Select"

					            value={
					                formState.projectId
					                    ? projectOptions.find(
					                          option =>
					                              String(option.value) ===
					                              String(formState.projectId)
					                      ) || null
					                    : null
					            }

					            onChange={selected => refreshFilters({ ...formState, projectId: selected?.value || "" })}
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
					            placeholder="Select"

					            value={
					                formState.contractId
					                    ? contractOptions.find(
					                          option =>
					                              String(option.value) ===
					                              String(formState.contractId)
					                      ) || null
					                    : null
					            }

					            onChange={selected => refreshFilters({ ...formState, contractId: selected?.value || "" })}
					        />
					    </div>


					    {/* ============================================================
					        STRUCTURE TYPE
					        WORK + QUALITY_OR_SAFETY
					       ============================================================ */}

					    {(
					        formState.rfiCategory === "WORK" ||
					        formState.rfiCategory ===
					            "QUALITY_OR_SAFETY"
					    ) && (

					        <div className="filterOptions">

					            <label>Structure Type:</label>

					            <Select
					                options={structureTypeOptions}
					                isClearable
					                placeholder="Select"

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

					                onChange={selected => refreshFilters({ ...formState, structureType: selected?.value || "" })}
					            />

					        </div>
					    )}


					    {/* ============================================================
					        STRUCTURE
					        WORK + QUALITY_OR_SAFETY
					       ============================================================ */}

					    {(
					        formState.rfiCategory === "WORK" ||
					        formState.rfiCategory ===
					            "QUALITY_OR_SAFETY"
					    ) && (

					        <div className="filterOptions">

					            <label>Structure:</label>

					            <Select
					                options={structureOptions}
					                isClearable
					                placeholder="Select"

					                value={
					                    formState.structureId !== null
					                        ? structureOptions.find(
					                              option =>
					                                  Number(option.value) ===
					                                  Number(
					                                      formState.structureId
					                                  )
					                          ) || null
					                        : null
					                }

					                onChange={selected => refreshFilters({ ...formState, structureId: selected?.value !== undefined ? Number(selected.value) : null })}
					            />

					        </div>
					    )}


					    {/* ============================================================
					        COMPONENT
					        WORK ONLY
					       ============================================================ */}

					    {formState.rfiCategory === "WORK" && (
    <>
        <div className="filterOptions">
            <label>Component:</label>
            <Select
                options={componentOptions}
                isClearable
                placeholder="Select"
                value={
                    formState.componentId
                        ? componentOptions.find(option =>
                            String(option.value) === String(formState.componentId)
                        ) || null
                        : null
                }
                onChange={selected => refreshFilters({ ...formState, componentId: selected?.value ? String(selected.value) : "" })}
            />
        </div>

        <div className="filterOptions">
            <label>Element:</label>
            <Select
                options={elementOptions}
                isClearable
                placeholder="Select"
                value={
                    formState.elementId
                        ? elementOptions.find(option =>
                            String(option.value) === String(formState.elementId)
                        ) || null
                        : null
                }
                onChange={selected => refreshFilters({ ...formState, elementId: selected?.value ? String(selected.value) : "" })}
            />
        </div>
    </>
)}
{/* ============================================================
					        MATERIAL
					        MATERIAL ONLY
					       ============================================================ */}

					    {formState.rfiCategory === "MATERIAL" && (

					        <div className="filterOptions">

					            <label>Material:</label>

					            <Select
					                options={materialOptions}
					                isClearable
					                placeholder="Select"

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

					                onChange={selected => refreshFilters({ ...formState, materialId: selected?.value || "", testId: null })}
					            />

					        </div>
					    )}


					    {/* ============================================================
					        TEST NAME
					        MATERIAL ONLY
					       ============================================================ */}

					    {formState.rfiCategory === "MATERIAL" && (

					        <div className="filterOptions">

					            <label>Test Name:</label>

					            <Select
					                options={testOptions}
					                isClearable
					                isDisabled={!formState.materialId}
					                placeholder="Select"
					                value={
					                    testOptions.find(
					                        option => String(option.value) === String(formState.testId)
					                    ) || null
					                }
					                onChange={selected => refreshFilters({ ...formState, testId: selected?.value ?? null })}
					            />

					        </div>
					    )}


					    {/* ============================================================
					        QUALITY / SAFETY
					        QUALITY_OR_SAFETY ONLY
					       ============================================================ */}

					    {formState.rfiCategory ===
					        "QUALITY_OR_SAFETY" && (

					        <div className="filterOptions">

					            <label>Quality / Safety:</label>

					            <Select
					                options={qualitySafetyOptions}
					                isClearable
					                placeholder="Select"

					                value={
					                    formState.qualityOrSafetyId !== null
					                        ? qualitySafetyOptions.find(
					                              option =>
					                                  Number(option.value) ===
					                                  Number(
					                                      formState
					                                          .qualityOrSafetyId
					                                  )
					                          ) || null
					                        : null
					                }

					                onChange={selected => refreshFilters({ ...formState, qualityOrSafetyId: selected?.value !== undefined ? Number(selected.value) : null })}
					            />

					        </div>
					    )}


					    {/* ============================================================
					        CLEAR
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
                                <select value={pageSize} onChange={e => setPageSize(Number(e.target.value))}>
                                    {[5, 10, 20, 50].map(size => (
                                        <option key={size} value={size}>{size}</option>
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
                                value={globalFilter || ''}
                                onChange={e => setGlobalFilter(e.target.value)}
                                placeholder="Search RFI..."
                            />
							</label>
						
                        </div>


                    </div>


                    <div className="table-scroll-wrapper">
                        <table {...getTableProps()} className="validation-table datatable" border={1}>
                            <thead>
                                {headerGroups.map((group, i) => (
                                    <tr {...group.getHeaderGroupProps()} key={i}>
                                        {group.headers.map((column, idx) => (
                                            <th {...column.getHeaderProps()} key={idx}>{column.render('Header')}</th>
                                        ))}
                                    </tr>
                                ))}
                            </thead>
                            <tbody {...getTableBodyProps()}>
                                {isDataLoading ? (
                                    <tr>
                                        <td
                                            colSpan={visibleColumns.length}
                                            className="message-cell"
                                        >
                                            <i className="fa fa-spinner fa-spin"></i> Loading...
                                        </td>
                                    </tr>
                                ) : message ? (
                                    <tr>
                                        <td
                                            colSpan={visibleColumns.length}
                                            className="message-cell"
                                        >
                                            {message}
                                        </td>
                                    </tr>
                                ) : page.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={visibleColumns.length}
                                            className="message-cell"
                                        >
                                            No RFIs Found
                                        </td>
                                    </tr>
                                ) : (
                                    page.map((row, i) => {
                                        prepareRow(row);

                                        return (
                                            <tr {...row.getRowProps()} key={i}>
                                                {row.cells.map((cell, idx) => (
                                                    <td {...cell.getCellProps()} key={idx}>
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
                    {selectedInspection && (
                        <div className="popup-overlay" onClick={() => setSelectedInspection(null)}>
                            <div className="popup-content" id="printable-area" onClick={(e) => e.stopPropagation()}>
							<div style={{ textAlign: "center" }}>
							    <h3>RFI Details Preview</h3>
							    <h3>Request For Inspection (RFI)</h3>
							</div>
                                <div className="form-row" style={{ display: 'flex', justifyContent: 'space-between' }}>
                                    <div className="form-fields">
                                        <label>Client:</label>
                                        <p>Eastern Railway</p>
                                    </div>
									<div style={{ textAlign: 'right' }}>
									    <label style={{ color: '#636363' }}>RFI Status:</label>

									    <p
									        style={{
									            color:
									                (selectedInspection.rfiStatus === "DELETED" || selectedInspection.rfiStatus === "REJECTED")
									                    ? "red"
									                    : selectedInspection.rfiStatus === "CANCELLED"
									                        ? "gray"
									                        : selectedInspection.isRfiReOpened === true
									                            ? "orange"
									                            : selectedInspection.rfiStatus === "INSPECTION_DONE" &&
									                                selectedInspection.testStatus?.toUpperCase() === "REJECTED"
									                                ? "red"
									                                : selectedInspection.rfiStatus === "INSPECTION_DONE" &&
									                                    selectedInspection.testStatus?.toUpperCase() === "ACCEPTED"
									                                    ? "green"
									                                    : selectedInspection.rfiStatus === "INSPECTION_DONE"
									                                        ? "blue"
									                                        : "green",
									            fontWeight: "bold",
									        }}
									    >
									        {selectedInspection.rfiStatus === "REJECTED"
									            ? "Rejected (Actuals Cleared)"
									            : selectedInspection.rfiStatus === "DELETED"
									            ? "Deleted"
									            : selectedInspection.rfiStatus === "CANCELLED"
									                ? "Cancelled"
									                : selectedInspection.isRfiReOpened === true
									                    ? "REOPENED"
									                    : selectedInspection.rfiStatus === "INSPECTION_DONE" &&
									                        selectedInspection.testStatus?.toUpperCase() === "REJECTED"
									                        ? "Rejected"
									                        : selectedInspection.rfiStatus === "INSPECTION_DONE" &&
									                            selectedInspection.testStatus?.toUpperCase() === "ACCEPTED"
									                            ? "Approved"
									                            : selectedInspection.rfiStatus === "INSPECTION_DONE"
									                                ? "Closed"
									                                : "Active"}
									    </p>
									</div>
                                </div>


                                <div className="form-row align-start">

                                    <div className="form-fields">
                                        <label>Authority Engineer:</label>
                                        <p>{selectedInspection.engineerAuthority}</p>
                                    </div>


                                    <div className="form-fields">
                                        <label>RFI ID:</label>
                                        <p>{selectedInspection.rfiId}</p>
                                    </div>

                                    <div className="form-fields">
                                        <label>Date of Submission:</label>
                                        <p>{selectedInspection.dateOfCreation}</p>
                                    </div>


                                    <div className="form-fields">
                                        <label>Project:</label>
                                        <p>{selectedInspection.project}</p>
                                    </div>

                                    <div className="form-fields">
                                        <label>Contract:</label>
                                        <p>{selectedInspection.contract}</p>
                                    </div>

                                    <div className="form-fields">
                                        <label>Contract ID:</label>
                                        <p>{selectedInspection.contractId}</p>
                                    </div>

									{selectedInspection.rfiCategory?.toUpperCase() === "MATERIAL" && (
									    <>
									        <div className="form-fields">
									            <label>Materials:</label>
									            <p>{selectedInspection.material}</p>
									        </div>

									        <div className="form-fields">
									            <label>Test Names:</label>
									            <p>{selectedInspection.materialTestNames}</p>
									        </div>
									    </>
									)}	
									{selectedInspection.rfiCategory?.toUpperCase() !== "MATERIAL" && (
									    <>
									        <div className="form-fields">
									            <label>Structure Type:</label>
									            <p>{selectedInspection.structureType}</p>
									        </div>

									        <div className="form-fields">
									            <label>Structure:</label>
									            <p>{selectedInspection.structure}</p>
									        </div>
									    </>
									)}

									{selectedInspection.rfiCategory?.toUpperCase() === "WORK" && (
									    <>
									        <div className="form-fields">
									            <label>Component:</label>
									            <p>{selectedInspection.component}</p>
									        </div>

									        <div className="form-fields">
									            <label>Element:</label>
									            <p>{selectedInspection.element}</p>
									        </div>

									        <div className="form-fields">
									            <label>Activity:</label>
									            <p>{selectedInspection.activity}</p>
									        </div>
									    </>
									)}
									{selectedInspection.rfiCategory?.toUpperCase() === "WORK" &&
									    ["earthwork", "blanketing"].includes(
									        (selectedInspection.structureType || "")
									            .replace(/\s+/g, "")
									            .toLowerCase()
									    ) && (
									        <>
									            <div className="form-fields">
									                <label>Chainage From:</label>
									                <p>{selectedInspection.chainageFrom || "---"}</p>
									            </div>

									            <div className="form-fields">
									                <label>Chainage To:</label>
									                <p>{selectedInspection.chainageTo || "---"}</p>
									            </div>

									            <div className="form-fields">
									                <label>Layer:</label>
									                <p>{selectedInspection.layer || "---"}</p>
									            </div>
									        </>
									    )}

                                    <div className="form-fields">
                                        <label>Rfi Description:</label>
                                        <p>{selectedInspection.rfiDescription}</p>
                                    </div>
									
									<div className="form-fields">
									    <label>Rfi Category:</label>
									    <p>{selectedInspection.rfiCategory}</p>
									</div>

                                    <div className="form-fields">
                                        <label>Type of Rfi:</label>
                                        <p>{selectedInspection.typeOfRfi || "NA"}</p>
                                    </div>

                                    <div className="form-fields">
                                        <label>Enclosures:</label>
                                        <p>{selectedInspection.enclosures}</p>
                                    </div>

                                    <div className="form-fields">
                                        <label>Contractor:</label>
                                        <p>{selectedInspection.contractor}</p>
                                    </div>


									<div className="form-fields">
									    <label>Contractor's Representative:</label>
									    <p>{selectedInspection.contractorRepresentative || "NA"}</p>
									</div>

                                    <div className="form-fields">
                                        <label>Client Representative:</label>
                                        <p>{selectedInspection.clientRepresentative || "NA"}</p>
                                    </div>

                                    <div className="form-fields">
                                        <label>Chainage:</label>
                                        <p>{selectedInspection.chainage || "NA"}</p>
                                    </div>

                                    <div className="form-fields">
                                        <label>Proposed Inspection Date:</label>
                                        <p>{selectedInspection.proposedDateOfInspection || "NA"}</p>
                                    </div>
									
									<div className="form-fields">
									    <label>Proposed Time:</label>
									    <p>{selectedInspection.proposedInspectionTime || "NA"}</p>
									</div>

                                    <div className="form-fields">
                                        <label>Contractor Inspected Date:</label>
                                        <p>{selectedInspection.conInspDate || "NA"}</p>
                                    </div>
									
									<div className="form-fields">
									     <label>Contractor Inspection Time:</label>
									     <p>{selectedInspection.conInspTime || "NA"}</p>
									 </div>

                                    <div className="form-fields">
                                        <label>Client Inspection Date:</label>
                                        <p>{selectedInspection.enggInspDate || "NA"}</p>
                                    </div>

                                    <div className="form-fields">
                                        <label>Description:</label>
                                        <p>{selectedInspection.descriptionByContractor}</p>
                                    </div>


                                    <div className="form-fields">
                                        <label>Contractor Location:</label>
                                        <p>{selectedInspection.conLocation || "NA"}</p>
                                    </div>
                                    <div className="form-fields">
                                        <label>Client Location:</label>
                                        <p>{selectedInspection.clientLocation || "NA"}</p>
                                    </div>


                                    <div className="form-fields">
                                        <label>Inspection Test Type:</label>
                                        <p>{selectedInspection.typeOfTest || "NA"}</p>
                                    </div>

                                    <div className="form-fields">
                                        <label>Inspection Status:</label>
                                        <p>{selectedInspection.testStatus || "---"}</p>
                                    </div>
                                    <div className="form-fields">
                                        <label>DyHod:</label>
                                        <p>{selectedInspection.dyHodUserName}</p>
                                    </div>
									
									{selectedInspection.rfiRaisedByName && (
									    <div className="form-fields">
									        <label>RFI Raised By:</label>
									        <p>{selectedInspection.rfiRaisedByName}</p>
									    </div>
									)}
									{selectedInspection.inspectedByName && (
									    <div className="form-fields">
									        <label>RFI Inspected By:</label>
									        <p>{selectedInspection.inspectedByName}</p>
									    </div>
									)}
									{selectedInspection.verifiedByName && (
									    <div className="form-fields">
									        <label>RFI Verified By:</label>
									        <p>{selectedInspection.verifiedByName}</p>
									    </div>
									)}
									
									{selectedInspection.conInspComment && (
									    <div className="form-fields">
									        <label>Contractor Inspection Comment:</label>
									        <p>{selectedInspection.conInspComment}</p>
									    </div>
									)}
									
									{selectedInspection.enggInspComment && (
									    <div className="form-fields">
									        <label>Engineer Inspection Comment:</label>
									        <p>{selectedInspection.enggInspComment}</p>
									    </div>
									)}
									
									
									{selectedInspection.reopenedReason && (
									    <div className="form-fields">
									        <label>Reason for Reopened:</label>
									        <p>{selectedInspection.reopenedReason}</p>
									    </div>
									)}

									{selectedInspection.reopenedBy && (
									    <div className="form-fields">
									        <label>Reopened By:</label>
									        <p>{selectedInspection.reopenedBy}</p>
									    </div>
									)}

									{selectedInspection.clearActualsRejectedReason && (
									    <div className="form-fields">
									        <label>Reason for Clearing RFI from Activity:</label>
									        <p>{selectedInspection.clearActualsRejectedReason}</p>
									    </div>
									)}

									{selectedInspection.clearActualsRejectedUserName && (
									    <div className="form-fields">
									        <label>Cleared from Activity By:</label>
									        <p>{selectedInspection.clearActualsRejectedUserName}</p>
									    </div>
									)}
                                </div >
								
								{/* WORK DETAILS */}
								{selectedInspection.rfiCategory?.toUpperCase() === "WORK" &&
								    workDetails &&
								    workDetails.length > 0 && (

								        <div className="previewTable-section">

								            <h3>Work Details</h3>

								            <div className="measurements-table-prev">

								                <table>
								                    <thead>
								                        <tr>
								                            <th>Activity Name</th>
								                            <th>Unit</th>
								                            <th>Scope</th>
								                            <th>Completed Till Date</th>
								                            <th>Inspection Quantity</th>
								                        </tr>
								                    </thead>

								                    <tbody>
								                        {workDetails.map((work, index) => (
								                            <tr key={index}>
								                                <td>{work.activityName ?? "---"}</td>
								                                <td>{work.unit ?? "---"}</td>
								                                <td>{work.scope ?? "---"}</td>
								                                <td>{work.completedTillDate ?? "---"}</td>
								                                <td>{work.inspectionQuantity ?? "---"}</td>
								                            </tr>
								                        ))}
								                    </tbody>

								                </table>

								            </div>

								        </div>
								)}

								{/* MATERIAL DETAILS */}
								{selectedInspection.rfiCategory?.toUpperCase() === "MATERIAL" &&
								    materialDetails &&
								    materialDetails.length > 0 && (

								        <div className="previewTable-section">

								            <h3>Material Details</h3>

								            <div className="measurements-table-prev">

								                <table>
								                    <thead>
								                        <tr>
								                            <th>Material</th>
								                            <th>Inspection Quantity</th>
								                        </tr>
								                    </thead>

								                    <tbody>
								                        {materialDetails.map((material, index) => (
								                            <tr key={index}>
								                                <td>{material.material ?? "---"}</td>
								                                <td>{material.inspectionQuantity ?? "---"}</td>
								                            </tr>
								                        ))}
								                    </tbody>

								                </table>

								            </div>

								        </div>
								)}
								
								
								{(() => {
								    const details = selectedInspection || {};

								    const showInspectionDetails =
								        details.rfiCategory === "WORK" &&
								        String(details.rfiRequired || "").trim().toLowerCase() === "yes" &&
								        ["earthwork", "blanketing"].includes(
								            String(details.structureType || "").trim().toLowerCase()
								        );

								    const inspectionRows = [
								        ["FDD Test Pit Nos.", details.fddTestPitNos],
								        ["Field Compaction Percentage (%)", details.fieldCompactionPercentage],
								        ["Manpower Deployment", details.manpowerDeployment],
								        ["M&P Deployment Details", details.mpDeploymentDetails]
								    ].filter(([, value]) =>
								        value !== null &&
								        value !== undefined &&
								        String(value).trim() !== ""
								    );

								    return showInspectionDetails && inspectionRows.length > 0 && (
								        <div className="previewTable-section">
								            <h3>
								                {details.structureType} Inspection Details
								            </h3>

								            <div className="measurements-table-prev">
								                <table>
								                    <thead>
								                        <tr>
								                            <th>Field</th>
								                            <th>Details</th>
								                        </tr>
								                    </thead>

								                    <tbody>
								                        {inspectionRows.map(([label, value]) => (
								                            <tr key={label}>
								                                <td>{label}</td>
								                                <td>{String(value)}</td>
								                            </tr>
								                        ))}
								                    </tbody>
								                </table>
								            </div>
								        </div>
								    );
								})()}

								{Array.isArray(Measurement) && Measurement.length > 0 && (
								    <div className="previewTable-section">

								        <h3>Measurement Details</h3>

								        <div className="measurements-table-prev">

								            <table>
								                <thead>
								                    <tr>
														{selectedInspection.rfiCategory?.toUpperCase() === "WORK" && (
														    <>
														        <th>Component</th>
														        <th>Element</th>
														        <th>Activity</th>
														        <th>Description</th>
																{Measurement.some(m => m.billItem) && (
																    <th>Bill Item</th>
																)}
														    </>
														)}
								                        <th>Type</th>
								                        <th>Units</th>
								                        <th>Length</th>
								                        <th>Breadth</th>
								                        <th>Height</th>
								                        <th>Weight</th>
								                        <th>Count</th>
								                        <th>Total Quantity</th>
								                    </tr>
								                </thead>

								                <tbody>
								                    {Measurement.map((measurement, index) => (
								                        <tr key={index}>
														{selectedInspection.rfiCategory?.toUpperCase() === "WORK" && (
														    <>
														        <td>{measurement.component ?? "---"}</td>
														        <td>{measurement.element ?? "---"}</td>
														        <td>{measurement.activityName ?? "---"}</td>
														        <td>{measurement.description ?? "---"}</td>
																{Measurement.some(m => m.billItem) && (
																    <td>{measurement.billItem ?? "---"}</td>
																)}
														    </>
														)}
								                            <td>
								                                {measurement.measurementType ?? "---"}
								                            </td>

								                            <td>
								                                {measurement.units ?? "---"}
								                            </td>

								                            <td>
								                                {measurement.l ?? "---"}
								                            </td>

								                            <td>
								                                {measurement.b ?? "---"}
								                            </td>

								                            <td>
								                                {measurement.h ?? "---"}
								                            </td>

								                            <td>
								                                {measurement.weight ?? "---"}
								                            </td>

								                            <td>
								                                {measurement.no ?? "---"}
								                            </td>

								                            <td>
								                                {measurement.totalQty ?? "---"}
								                            </td>
								                        </tr>
								                    ))}
								                </tbody>

								            </table>

								        </div>
								    </div>
								)}

								{buildBoqRows(Measurement, measurementBoqDetails).length > 0 && (
								    <div className="previewTable-section">
								        <h3>BOQ Details</h3>
								        <div className="measurements-table-prev">
								            <table>
								                <thead>
								                    <tr>
								                        {BOQ_HEADERS.map(header => <th key={header}>{header}</th>)}
								                    </tr>
								                </thead>
								                <tbody>
								                    {buildBoqRows(Measurement, measurementBoqDetails).map((row, index) => (
								                        <tr key={index}>
								                            <td>{index + 1}</td>
								                            {row.map((value, i) => <td key={i}>{value}</td>)}
								                        </tr>
								                    ))}
								                </tbody>
								            </table>
								        </div>
								    </div>
								)}
                                {checklistItems && checklistItems.length > 0 ? (
                                    checklistItems.map((group, idx) => (
                                        <div key={idx} className="previewTable-section">

                                            <h3>{group.enclosureName}</h3>

                                            <div style={{ marginBottom: "10px", textAlign: "center" }}>
                                                <strong>RFI Description:</strong>{" "}
                                                {group.rfiDescription || "---"}
                                            </div>

                                            {group.gradeOfConcrete && (
                                                <div style={{ marginBottom: "10px", textAlign: "center" }}>
                                                    <strong>Grade Of Concrete:</strong>{" "}
                                                    {group.gradeOfConcrete}
                                                </div>
                                            )}

                                            <table className="measurements-table-prev">
                                                <thead>
                                                    <tr>
                                                        <th>ID</th>
                                                        <th>Description</th>
                                                        <th>Contractor Status</th>
                                                        <th>AE Status</th>
                                                        <th>Contractor Remarks</th>
                                                        <th>AE Remarks</th>
                                                    </tr>
                                                </thead>

                                                <tbody>
                                                    {group.checklist?.map((row, i) => (
                                                        <tr key={i}>
                                                            <td>{i + 1}</td>
                                                            <td>{row.checklistDescription || "---"}</td>
                                                            <td>{row.conStatus || "---"}</td>
                                                            <td>{row.aeStatus || "---"}</td>
                                                            <td>{row.contractorRemark || "---"}</td>
                                                            <td>{row.aeRemark || "---"}</td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    ))
                                ) : (
									<div style={{ textAlign: "center", padding: "20px" }}>
									    <p>No checklist items found.</p>
									</div>
								)}



                                <div className='previewTable-section'>
                                    <h3>RFI Validation Details</h3>
                                    {validationList.length > 0 ? (
                                        <div style={{ overflowX: "auto" }}>
                                            <table className="measurements-table-prev">
											<thead>
											    <tr>
											        <th>No.</th>
											        <th>Validation Type</th>
											        <th>Sent By</th>
											        <th>Validated By</th>
											        <th>Sent On</th>
											        <th>Validated On</th>
											        <th>Remarks</th>
											        <th>Comment</th>
											        <th>Site Images</th>
											        <th>Supporting Files</th>
											        <th>Status</th>
											    </tr>
											</thead>

											<tbody>
											    {validationList.map((item, index) => (
											        <tr key={item.id ?? index}>
											            <td>{index + 1}</td>
											            <td>{item.validationType || "---"}</td>
											            <td>{item.senderName || "---"}</td>
											            <td>{item.validatorName || "---"}</td>
											            <td>{item.sentOn || "---"}</td>
											            <td>{item.validatedOn || "---"}</td>
											            <td style={{ whiteSpace: "pre-wrap" }}>{item.remarks || "---"}</td>
											            <td style={{ whiteSpace: "pre-wrap" }}>{item.comment || "---"}</td>
											            <td>
											                {item.siteImages?.length > 0 ? (
											                    <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
											                        {item.siteImages.map((att) => (
											                            <div
											                                key={att.id}
											                                style={{ display: "flex", alignItems: "center", gap: "6px", justifyContent: "space-between" }}
											                            >
											                                <span
											                                    style={{ wordBreak: "break-all" }}
											                                    title={att.originalFileName || att.imageFileName}
											                                >
											                                    {att.originalFileName || att.imageFileName || "Site Image"}
											                                </span>
											                                <button
											                                    type="button"
											                                    className="btn btn-sm btn-outline-primary"
											                                    onClick={() => viewAttachment("image", att.id)}
											                                >
											                                    View
											                                </button>
											                            </div>
											                        ))}
											                    </div>
											                ) : (
											                    "---"
											                )}
											            </td>
											            <td>
											                {item.files?.length > 0 ? (
											                    <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
											                        {item.files.map((att) => {
    const fileLabel = att.originalFileName || att.fileName || "Supporting File";

    return (
        <div
            key={att.id}
            style={{ display: "flex", flexDirection: "column", gap: "4px" }}
        >
            <div style={{ display: "flex", alignItems: "center", gap: "6px", justifyContent: "space-between" }}>
                <span
                    style={{ wordBreak: "break-all" }}
                    title={att.originalFileName || att.fileName}
                >
                    {fileLabel}
                </span>
                <button
                    type="button"
                    className="btn btn-sm btn-outline-primary"
                    onClick={() => viewAttachment("file", att.id)}
                >
                    View
                </button>
            </div>

            <ValidationFileDescription title={fileLabel} text={att.description} />
        </div>
    );
})}
											                    </div>
											                ) : (
											                    "---"
											                )}
											            </td>
											            <td>{String(item.status || "---").replace(/_/g, " ")}</td>
											        </tr>
											    ))}
											</tbody>
                                            </table>
                                        </div>
                                    ) : (
                                        <p>No validation history found.</p>
                                    )}
                                </div>

                                <div className="inspection-comparison-preview">

                                    {/* Contractor Column */}
                                    <div className="inspection-column-preview">
                                        <h3 className="section-title-preview">Contractor Inspection</h3>

                                        {selectedInspection.selfieContractor && (
                                            <>
                                                <h4 style={{ textAlign: "center" }}>Selfie</h4>
                                                <div className="image-gallery-img">
                                                    {selectedInspection.selfieContractor.split(',').map((img, idx) => {
                                                        const fileUrl = `${fileBaseURL}?filepath=${encodeURIComponent(img.trim())}`;

                                                        return (
                                                            <a key={idx} href={fileUrl} target="_blank" rel="noopener noreferrer">
                                                                <img
                                                                    src={fileUrl}
                                                                    alt={`Contractor Selfie ${idx + 1}`}
                                                                    className="preview-image"
                                                                />
                                                            </a>
                                                        );
                                                    })}
                                                </div>
                                            </>
                                        )}

                                        {selectedInspection.imagesUploadedByContractor && (
                                            <>
                                                <h4 style={{ textAlign: "center" }}>Site Images</h4>
                                                <div className="image-gallery-img">
                                                    {selectedInspection.imagesUploadedByContractor.split(',').map((img, idx) => {
                                                        const fileUrl = `${fileBaseURL}?filepath=${encodeURIComponent(img.trim())}`;

                                                        return (
                                                            <a key={idx} href={fileUrl} target="_blank" rel="noopener noreferrer">
                                                                <img
                                                                    src={fileUrl}
                                                                    alt={`Contractor Site ${idx + 1}`}
                                                                    className="preview-image"
                                                                />
                                                            </a>
                                                        );
                                                    })}
                                                </div>
                                            </>
                                        )}
                                    </div>

                                    {/* Inspector Column */}
                                    <div className="inspection-column-preview">
                                        <h3 className="section-title-preview">Client Inspection</h3>

                                        {selectedInspection.selfieClient && (
                                            <>
                                                <h4 style={{ textAlign: "center" }}>Selfie</h4>
                                                <div className="image-gallery-img">
                                                    {selectedInspection.selfieClient.split(',').map((img, idx) => {
                                                        const fileUrl = `${fileBaseURL}?filepath=${encodeURIComponent(img.trim())}`;

                                                        return (
                                                            <a key={idx} href={fileUrl} target="_blank" rel="noopener noreferrer">
                                                                <img
                                                                    src={fileUrl}
                                                                    alt={`Inspector Selfie ${idx + 1}`}
                                                                    className="preview-image"
                                                                />
                                                            </a>
                                                        );
                                                    })}
                                                </div>
                                            </>
                                        )}

                                        {selectedInspection.imagesUploadedByClient && (
                                            <>
                                                <h4 style={{ textAlign: "center" }}>Site Images</h4>
                                                <div className="image-gallery-img">
                                                    {selectedInspection.imagesUploadedByClient.split(',').map((img, idx) => {
                                                        const fileUrl = `${fileBaseURL}?filepath=${encodeURIComponent(img.trim())}`;

                                                        return (
                                                            <a key={idx} href={fileUrl} target="_blank" rel="noopener noreferrer">
                                                                <img
                                                                    src={fileUrl}
                                                                    alt={`Inspector Site ${idx + 1}`}
                                                                    className="preview-image"
                                                                />
                                                            </a>
                                                        );
                                                    })}
                                                </div>
                                            </>
                                        )}
                                    </div>

                                </div>


                                {enclosures && enclosures.length > 0 ? (
                                    <>
                                        <h3 style={{ textAlign: "center" }} >Enclosures Uploaded</h3>

                                        {enclosures.map((item, idx) => {
                                            const path = item.file?.trim();

                                            if (!path) return null;

                                            const fileUrl =
                                                `${fileBaseURL}?filepath=${encodeURIComponent(path)}`;

                                            const extension = getExtension(path);

                                            return (
                                                <div
                                                    key={idx}
                                                    className="previewTable-section"
                                                    style={{ marginBottom: "25px" }}
                                                >
												<div style={{ marginBottom: "10px", textAlign: "center" }}>
												    <strong>RFI Description:</strong>{" "}
												    {item.rfiDescription || "---"}
												</div>

												<div style={{ marginBottom: "10px", textAlign: "center" }}>
												    <strong>Enclosure:</strong>{" "}
												    {item.enclosureName || "---"}
												</div>

                                                    <div className="image-gallery">
                                                        <a
                                                            href={fileUrl}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                        >
                                                            {extension === "pdf" ? (
                                                                <embed
                                                                    src={fileUrl}
                                                                    type="application/pdf"
                                                                    width="100%"
                                                                    height="500px"
                                                                    className="preview-pdf w-100"
                                                                />
                                                            ) : (
                                                                <img
                                                                    src={fileUrl}
                                                                    alt={item.enclosureName}
                                                                    className="preview-image"
                                                                    style={{
                                                                        width: "100%",
                                                                        height: "100%",
                                                                        objectFit: "contain"
                                                                    }}
                                                                    onError={() =>
                                                                        console.error(
                                                                            "Image load error:",
                                                                            fileUrl
                                                                        )
                                                                    }
                                                                />
                                                            )}
                                                        </a>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </>
                                ) : (
                                    <p>No enclosures uploaded.</p>
                                )}








                                {selectedInspection.conSupportFilePaths && (
                                    <>
                                        <h4 style={{ textAlign: "center" }}>Support Docs Uploaded By Contractor</h4>

                                        <div className="image-gallery">
                                            {JSON.parse(selectedInspection.conSupportFilePaths).map((doc, index) => {
                                                const path = doc.filePath;
                                                const description = doc.documentsDescription;

                                                const filename = getFilename(path);
                                                const extension = getExtension(filename);

                                                const fileUrl = `${fileBaseURLForFileName}?fileName=${encodeURIComponent(path)}&dir=support`;

                                                return (
                                                    <div key={index} className="mb-3">
													<p style={{ textAlign: "center" }}>
													    <strong>Description:</strong> {description}
													</p>
                                                        <a href={fileUrl} target="_blank" rel="noopener noreferrer">
                                                            {extension === "pdf" ? (
                                                                <embed
                                                                    src={fileUrl}
                                                                    type="application/pdf"
                                                                    width="100%"
                                                                    height="500px"
                                                                    className="preview-pdf w-100"
                                                                />
                                                            ) : (
                                                                <img
                                                                    src={fileUrl}
                                                                    alt={description || "Supporting Document"}
                                                                    className="preview-image"
                                                                    style={{ width: "100%", height: "100%", objectFit: "contain" }}
                                                                />
                                                            )}
                                                        </a>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </>
                                )}



                                {selectedInspection.enggSupportFilePaths && (
                                    <>
                                        <h4 style={{ textAlign: "center" }} >Support Docs Uploaded By Engineer</h4>

                                        <div className="image-gallery">
                                            {JSON.parse(selectedInspection.enggSupportFilePaths).map((doc, index) => {
                                                const path = doc.filePath;
                                                const description = doc.documentsDescription;

                                                const filename = getFilename(path);
                                                const extension = getExtension(filename);

                                                const fileUrl = `${fileBaseURLForFileName}?fileName=${encodeURIComponent(path)}&dir=support`;

                                                return (
                                                    <div key={index} className="mb-3">
													<p style={{ textAlign: "center" }}>
													    <strong>Description:</strong> {description}
													</p>
                                                        <a href={fileUrl} target="_blank" rel="noopener noreferrer">
                                                            {extension === "pdf" ? (
                                                                <embed
                                                                    src={fileUrl}
                                                                    type="application/pdf"
                                                                    width="100%"
                                                                    height="500px"
                                                                    className="preview-pdf w-100"
                                                                />
                                                            ) : (
                                                                <img
                                                                    src={fileUrl}
                                                                    alt={description || "Supporting Document"}
                                                                    className="preview-image"
                                                                    style={{ width: "100%", height: "100%", objectFit: "contain" }}
                                                                />
                                                            )}
                                                        </a>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </>
                                )}



                                {selectedInspection.attachments?.length > 0 && (
                                    <>
                                        <h4 style={{ textAlign: "center" }}>Attached Documents</h4>

                                        <div className="image-gallery">
                                            {selectedInspection.attachments.map((att, index) => {
                                                const filename = att.fileName;         // ? coming from backend
                                                const description = att.description;   // ? coming from backend

                                                const extension = getExtension(filename);

                                                // ? dir should be "attachment" as per your backend
                                                const fileUrl = `${fileBaseURLForFileName}?fileName=${encodeURIComponent(
                                                    filename
                                                )}&dir=attachment`;

                                                return (
                                                    <div key={index} className="mb-3">
													<p style={{ textAlign: "center" }}>
													    <strong>Description:</strong> {description || "-"}
													</p>

                                                        <a href={fileUrl} target="_blank" rel="noopener noreferrer">
                                                            {extension === "pdf" ? (
                                                                <embed
                                                                    src={fileUrl}
                                                                    type="application/pdf"
                                                                    width="100%"
                                                                    height="500px"
                                                                    className="preview-pdf w-100"
                                                                />
                                                            ) : (
                                                                <img
                                                                    src={fileUrl}
                                                                    alt={description || "Attachment"}
                                                                    className="preview-image"
                                                                    style={{
                                                                        width: "100%",
                                                                        height: "100%",
                                                                        objectFit: "contain",
                                                                    }}
                                                                />
                                                            )}
                                                        </a>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </>
                                )}


                                {selectedInspection.testResultContractor && (
                                    <>
                                        <h4>Test Result Uploaded By Contractor</h4>
                                        <div className="image-gallery">

                                            {(() => {
                                                const path = selectedInspection.testResultContractor.trim();
                                                const filename = getFilename(path);
                                                const extension = getExtension(filename);
                                                const fileUrl = `${fileBaseURL}?filepath=${encodeURIComponent(path)}`;

                                                return (
                                                    <a href={fileUrl} target="_blank" rel="noopener noreferrer">
                                                        {extension === 'pdf' ? (
                                                            <embed
                                                                src={fileUrl}
                                                                type="application/pdf"
                                                                width="100%"
                                                                height="500px"
                                                                className="preview-pdf w-100"
                                                            />
                                                        ) : (
                                                            <img
                                                                src={fileUrl}
                                                                alt="Test Report"
                                                                className="preview-image"
                                                                style={{ width: "100%", height: "100%", objectFit: "contain" }}
                                                                onError={() => console.error("Image load error:", fileUrl)}
                                                            />
                                                        )}
                                                    </a>
                                                );
                                            })()}
                                        </div>
                                    </>
                                )}



                                {selectedInspection.testResultEngineer && (
                                    <>
                                        <h4 style={{ textAlign: "center" }}>Test Result Uploaded By Engineer</h4>
                                        <div className="image-gallery">

                                            {(() => {
                                                const path = selectedInspection.testResultEngineer.trim();
                                                const filename = getFilename(path);
                                                const extension = getExtension(filename);
                                                const fileUrl = `${fileBaseURL}?filepath=${encodeURIComponent(path)}`;

                                                return (
                                                    <a href={fileUrl} target="_blank" rel="noopener noreferrer">
                                                        {extension === 'pdf' ? (
                                                            <embed
                                                                src={fileUrl}
                                                                type="application/pdf"
                                                                width="100%"
                                                                height="500px"
                                                                className="preview-pdf w-100"
                                                            />
                                                        ) : (
                                                            <img
                                                                src={fileUrl}
                                                                alt="Test Report"
                                                                className="preview-image"
                                                                style={{ width: "100%", height: "100%", objectFit: "contain" }}
                                                                onError={() => console.error("Image load error:", fileUrl)}
                                                            />
                                                        )}
                                                    </a>
                                                );
                                            })()}
                                        </div>
                                    </>
                                )}





                                {selectedInspection.testSiteDocumentsContractor && (
                                    <>
                                        <h4 style={{ textAlign: "center" }}>Test Report Uploaded By Contractor</h4>
                                        <div className="image-gallery">

                                            {(() => {
                                                const path = selectedInspection.testSiteDocumentsContractor.trim();
                                                const filename = getFilename(path);
                                                const extension = getExtension(filename);
                                                const fileUrl = `${fileBaseURL}?filepath=${encodeURIComponent(path)}`;

                                                return (
                                                    <a href={fileUrl} target="_blank" rel="noopener noreferrer">
                                                        {extension === 'pdf' ? (
                                                            <embed
                                                                src={fileUrl}
                                                                type="application/pdf"
                                                                width="100%"
                                                                height="500px"
                                                                className="preview-pdf w-100"
                                                            />
                                                        ) : (
                                                            <img
                                                                src={fileUrl}
                                                                alt="Test Report"
                                                                className="preview-image"
                                                                style={{ width: "100%", height: "100%", objectFit: "contain" }}
                                                                onError={() => console.error("Image load error:", fileUrl)}
                                                            />
                                                        )}
                                                    </a>
                                                );
                                            })()}
                                        </div>
                                    </>
                                )}


                                <div className="preview-popup-btn">
                                    <button onClick={() => setSelectedInspection(null)}>Close</button>
                                    <button onClick={handlePrint}>Print</button>
                                </div>
                            </div>
                        </div>
                    )}

					{/* ============================================================
					    ACTION MENU (opens beside the three dots)
					   ============================================================ */}
					{openDropdownRow !== null && dropdownInfo.rfi && ReactDOM.createPortal(
						<div
							className="rfi-action-menu"
							role="menu"
							style={{ top: dropdownInfo.top, left: dropdownInfo.left, width: ACTION_MENU_WIDTH }}
						>
							{dropdownInfo.canReopen && (
								<button
									type="button"
									role="menuitem"
									className="rfi-action-menu-item"
									onClick={() => {
										const rfi = dropdownInfo.rfi;
										closeActionMenu();
										openReopenPopup(rfi);
									}}
								>
									Reopen RFI
								</button>
							)}

							{dropdownInfo.canUploadAttachment && (
								<button
									type="button"
									role="menuitem"
									className="rfi-action-menu-item"
									onClick={() => {
										const rfi = dropdownInfo.rfi;
										closeActionMenu();
										setSelectedRfi(rfi);
										setShowUploadPopupAttachDocs(true);
									}}
								>
									Upload Attachments
								</button>
							)}
						</div>,
						document.body
					)}

					{/* ============================================================
					    REOPEN RFI POPUP
					   ============================================================ */}
					{reopenTarget && ReactDOM.createPortal(
						<div className="rfi-modal-overlay" onClick={closeReopenPopup}>
							<div
								className="rfi-modal"
								role="dialog"
								aria-modal="true"
								aria-labelledby="reopenModalTitle"
								onClick={(e) => e.stopPropagation()}
							>
								<div className="rfi-modal-header">
									<h3 id="reopenModalTitle" className="rfi-modal-title">Reopen RFI</h3>
									<button
										type="button"
										className="rfi-modal-close"
										aria-label="Close"
										onClick={closeReopenPopup}
										disabled={isReopening}
									>
										&times;
									</button>
								</div>

								<div className="rfi-modal-body">
									<div className="rfi-modal-info">
										<span className="rfi-modal-info-label">RFI ID</span>
										<span className="rfi-modal-info-value">{reopenTarget.rfiId || "-"}</span>
									</div>

									<label htmlFor="reopenReason" className="rfi-modal-label">
										Reason for reopening <span className="rfi-modal-required">*</span>
									</label>
									<textarea
										id="reopenReason"
										className="rfi-modal-textarea"
										rows={5}
										maxLength={REOPEN_REASON_MAX_LENGTH}
										value={reopenReason}
										placeholder="Enter the reason for reopening this RFI"
										onChange={(e) => setReopenReason(e.target.value.slice(0, REOPEN_REASON_MAX_LENGTH))}
										disabled={isReopening}
										autoFocus
									/>
									<div
										className={
											"rfi-modal-counter" +
											(reopenReason.length >= REOPEN_REASON_MAX_LENGTH ? " rfi-modal-counter-limit" : "")
										}
									>
										{reopenReason.length} / {REOPEN_REASON_MAX_LENGTH}
									</div>
								</div>

								<div className="rfi-modal-footer">
									<button
										type="button"
										className="rfi-modal-btn rfi-modal-btn-secondary"
										onClick={closeReopenPopup}
										disabled={isReopening}
									>
										Cancel
									</button>
									<button
										type="button"
										className="rfi-modal-btn rfi-modal-btn-primary"
										onClick={handleReopenRfi}
										disabled={isReopening || !reopenReason.trim()}
									>
										{isReopening ? "Reopening..." : "Reopen RFI"}
									</button>
								</div>
							</div>
						</div>,
						document.body
					)}

					{/* ============================================================
					    UPLOAD ATTACHMENT POPUP
					   ============================================================ */}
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
										<span className="rfi-modal-info-value">{selectedRfi?.rfiId || "-"}</span>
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

                    <div className="paginationBar">
                        <span>
                            Showing {rows.length === 0 ? 0 : pageIndex * pageSize + 1} to{" "}
                            {Math.min((pageIndex + 1) * pageSize, rows.length)} of {rows.length} entries
                        </span>
                        <div className="paginationBtns">
                            <button onClick={() => previousPage()} disabled={!canPreviousPage}>&laquo;</button>
                            <span>Page <strong>{pageIndex + 1} of {pageOptions.length}</strong></span>
                            <button onClick={() => nextPage()} disabled={!canNextPage}>&raquo;</button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}