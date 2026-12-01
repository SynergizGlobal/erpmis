import React, { useEffect, useMemo, useState, useRef } from 'react';
import ReactDOM from "react-dom";
import { PDFDocument } from 'pdf-lib';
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


export default function RfiLogList() {
	
	const { id } = useParams();

	
    const [data, setData] = useState([]);
    const [message, setMessage] = useState('');

    const [selectedInspection, setSelectedInspection] = useState(null);
    const [checklistItems, setChecklistItems] = useState([]);
    const [enclosures, setEnclosures] = useState([]);
    const [Measurement, setMeasurement] = useState([]);
	const [workDetails, setWorkDetails] = useState([]);
	const [materialDetails, setMaterialDetails] = useState([]);
    const [validationList, setValidationList] = useState([]);


    const [isDataLoading, setIsDataLoading] = useState(false);

    const location = useLocation();
//    const { filterStatus } = location.state || {};


	const [formState, setFormState] = useState({
	    rfiCategory: "",
	    projectId: "",
	    contractId: "",
	    structureId: null,
	    structureType: "",
	    itemId: null,
	    materialId: "",
	    qualityOrSafetyId: null
	});

    const [rfiCategoryOptions, setRfiCategoryOptions] = useState([]);

    const [projectOptions, setProjectOptions] = useState([]);
    const [contractOptions, setContractOptions] = useState([]);

    const [structureTypeOptions, setStructureTypeOptions] = useState([]);
    const [structureOptions, setStructureOptions] = useState([]);

    const [itemOptions, setItemOptions] = useState([]);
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

	        itemId:
	            filters.itemId !== null &&
	            filters.itemId !== undefined &&
	            filters.itemId !== ""
	                ? Number(filters.itemId)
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





	
	const fetchRfiLogs = async (filters = formState) => {
	    try {
	        setIsDataLoading(true);

	        // Build payload, including filterStatus
	        const payload = buildRfiLogFilterPayload(filters);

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
	        setIsDataLoading(false);
	    }
	};





    const loadRfiCategories = async (
        filters = formState
    ) => {

        try {

            const payload =
                buildRfiLogFilterPayload(filters);

            const res = await axios.post(
                `${API_BASE_URL}/api/rfiLog/filter-list-rfi-category`,
                payload,
                {
                    withCredentials: true
                }
            );

            setRfiCategoryOptions(
                (res.data || []).map(item => ({
                    value:
                        item.rfiCategory ??
                        item,
                    label:
                        item.rfiCategory ??
                        item
                }))
            );

        } catch (err) {

            console.error(
                "RFI Category filter error:",
                err
            );

            setRfiCategoryOptions([]);
        }
    };

    const loadProjects = async (
        filters = formState
    ) => {

        try {

            const payload =
                buildRfiLogFilterPayload(filters);

            const res = await axios.post(
                `${API_BASE_URL}/api/rfiLog/filter-list-project`,
                payload,
                {
                    withCredentials: true
                }
            );


            setProjectOptions(
                (res.data || []).map(item => ({
                    value:
                        item.projectId ??
                        item.projectName ??
                        item,
                    label:
                        item.projectName ??
                        item
                }))
            );

        } catch (err) {

            console.error(
                "Project filter error:",
                err
            );

            setProjectOptions([]);
        }
    };


    const loadContracts = async (
        filters = formState
    ) => {

        try {

            const payload =
                buildRfiLogFilterPayload(filters);

            const res = await axios.post(
                `${API_BASE_URL}/api/rfiLog/filter-list-contract`,
                payload,
                {
                    withCredentials: true
                }
            );


            setContractOptions(
                (res.data || []).map(item => ({
                    value:
                        item.contractId ??
                        item.contractName ??
                        item,
                    label:
                        item.contractName ??
                        item
                }))
            );

        } catch (err) {

            console.error(
                "Contract filter error:",
                err
            );

            setContractOptions([]);
        }
    };


    const loadStructureTypes = async (
        filters = formState
    ) => {

        try {

            const payload =
                buildRfiLogFilterPayload(filters);

            const res = await axios.post(
                `${API_BASE_URL}/api/rfiLog/filter-list-structure-type`,
                payload,
                {
                    withCredentials: true
                }
            );


            setStructureTypeOptions(
                (res.data || []).map(item => ({
                    value:
                        item.structureType,
                    label:
                        item.structureType
                }))
            );

        } catch (err) {

            console.error(
                "Structure Type filter error:",
                err
            );

            setStructureTypeOptions([]);
        }
    };



    const loadStructures = async (
        filters = formState
    ) => {

        try {

            const payload =
                buildRfiLogFilterPayload(filters);

            const res = await axios.post(
                `${API_BASE_URL}/api/rfiLog/filter-list-structure`,
                payload,
                {
                    withCredentials: true
                }
            );


            setStructureOptions(
                (res.data || []).map(item => ({
                    value:
                        item.structureId,
                    label:
                        item.structure
                }))
            );

        } catch (err) {

            console.error(
                "Structure filter error:",
                err
            );

            setStructureOptions([]);
        }
    };


    const loadItems = async (
        filters = formState
    ) => {

        try {

            const payload =
                buildRfiLogFilterPayload(filters);

            const res = await axios.post(
                `${API_BASE_URL}/api/rfiLog/filter-list-item`,
                payload,
                {
                    withCredentials: true
                }
            );


            setItemOptions(
                (res.data || []).map(item => ({
                    value:
                        item.itemId,
                    label:
                        item.itemName
                }))
            );

        } catch (err) {

            console.error(
                "Item filter error:",
                err
            );

            setItemOptions([]);
        }
    };



    const loadMaterials = async (
        filters = formState
    ) => {

        try {

            const payload =
                buildRfiLogFilterPayload(filters);

            const res = await axios.post(
                `${API_BASE_URL}/api/rfiLog/filter-list-material`,
                payload,
                {
                    withCredentials: true
                }
            );


            setMaterialOptions(
                (res.data || []).map(item => ({
                    value:
                        item.id ??
                        item.materialId,
                    label:
                        item.name ??
                        item.materialName
                }))
            );

        } catch (err) {

            console.error(
                "Material filter error:",
                err
            );

            setMaterialOptions([]);
        }
    };
	
	
	const loadQualitySafety = async (filters = formState) => {

	    try {

	        const payload =
	            buildRfiLogFilterPayload(filters);

	        console.log(
	            "========== QUALITY / SAFETY FILTER =========="
	        );

	        console.log(
	            JSON.stringify(payload, null, 2)
	        );

	        const res = await axios.post(
	            `${API_BASE_URL}/api/rfiLog/filter-list-quality-safety`,
	            payload,
	            {
	                withCredentials: true,
	                headers: {
	                    "Content-Type": "application/json",
	                    Accept: "application/json"
	                }
	            }
	        );

	        const options =
	            Array.isArray(res.data)
	                ? res.data
	                : [];

	        setQualitySafetyOptions(
	            options.map(item => ({
	                value: item.id,
	                label: item.description
	            }))
	        );

	    } catch (err) {

	        console.error(
	            "Error loading Quality/Safety:",
	            err
	        );

	        setQualitySafetyOptions([]);
	    }
	};
	
	
		


	useEffect(() => {

	    const loadInitialFilters = async () => {

	        const emptyFilters = {

	            rfiCategory: "",

	            projectId: "",

	            contractId: "",

	            structureId: null,

	            structureType: "",

	            itemId: null,

	            materialId: "",

	            qualityOrSafety: ""
	        };

	        await Promise.all([

	            loadRfiCategories(emptyFilters),

	            loadProjects(emptyFilters),

	            loadContracts(emptyFilters),

	            loadStructureTypes(emptyFilters),

	            loadStructures(emptyFilters),

	            loadItems(emptyFilters),

	            loadMaterials(emptyFilters),

	            loadQualitySafety(emptyFilters)
	        ]);
	    };

	    loadInitialFilters();

	}, [id]);


	useEffect(() => {

	    const initialFilters = {

	        rfiCategory: "",

	        projectId: "",

	        contractId: "",

	        structureId: null,

	        structureType: "",

	        itemId: null,

	        materialId: "",

	        qualityOrSafety: ""
	    };

	    fetchRfiLogs(initialFilters);

	}, []);


	const handleClearFilters = async () => {

	    const clearedFilters = {

	        rfiCategory: "",

	        projectId: "",

	        contractId: "",

	        structureId: null,

	        structureType: "",

	        itemId: null,

	        materialId: "",

	        qualityOrSafety: ""
	    };

	    setFormState(clearedFilters);

	    setGlobalFilter("");

	    /*
	     * Reset dependent options.
	     */
	    setStructureTypeOptions([]);

	    setStructureOptions([]);

	    setItemOptions([]);

	    setMaterialOptions([]);

	    setQualitySafetyOptions([]);


	    /*
	     * Reload all filter options.
	     */
	    await Promise.all([

	        loadRfiCategories(
	            clearedFilters
	        ),

	        loadProjects(
	            clearedFilters
	        ),

	        loadContracts(
	            clearedFilters
	        ),

	        loadStructureTypes(
	            clearedFilters
	        ),

	        loadStructures(
	            clearedFilters
	        ),

	        loadItems(
	            clearedFilters
	        ),

	        loadMaterials(
	            clearedFilters
	        ),

	        loadQualitySafety(
	            clearedFilters
	        )
	    ]);


	    /*
	     * Reload complete RFI Log.
	     */
	    await fetchRfiLogs(
	        clearedFilters
	    );
	};



    const processedData = useMemo(
        () =>
            data.map(row => {
                let displayStatus = '';
                let color = '';

                // ? FIRST CHECK DELETED
                if (row.status === 'DELETED') {
                    displayStatus = 'Deleted';
                    color = 'gray';

                }
				// ? FIRST CHECK DELETED
				if (row.status === 'CANCELLED') {
				    displayStatus = 'CANCELLED';
				    color = 'gray';

				} else if (row.enggApproval === 'Rejected') {
                    displayStatus = 'Rejected';
                    color = 'red';

                }
                else if (row.validationStatus === 'REJECTED' && row.status === 'INSPECTION_DONE') {
                    displayStatus = 'Rejected';
                    color = 'red';

                } else if (row.status === 'INSPECTION_DONE') {
                    displayStatus = 'Closed';
                    color = 'blue';

                } else {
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
            validationList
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



    async function mergeWithExternalPdfs(jsPDFDoc, externalPdfBlobs = []) {
        const mainPdfBytes = jsPDFDoc.output("arraybuffer");
        const mainPdf = await PDFDocument.load(mainPdfBytes);

        if (!Array.isArray(externalPdfBlobs) || externalPdfBlobs.length === 0) {
            const finalBytes = await mainPdf.save();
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

            const pages = await mainPdf.copyPages(
                externalPDF,
                externalPDF.getPageIndices()
            );

            pages.forEach((page) => mainPdf.addPage(page));
        }

        const mergedPdfBytes = await mainPdf.save();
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
    validationHistory = []
) => {

    const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4"
    });

    const externalPdfBlobs = [];
    const seenPdfUrls = new Set();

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
            "Godda-Mahagama Eastern Railway",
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
            inspection.rfiStatus === "DELETED"
                ? "Deleted"
                : (
                    inspection.testStatus === "Rejected" ||
                    inspection.validationStatus === "REJECTED"
                )
                    ? "Rejected"
                    : inspection.rfiStatus === "INSPECTION_DONE"
                        ? "Closed"
                        : "Active";

        const statusColor =
            statusText === "Rejected" ||
            statusText === "Deleted"
                ? [255, 0, 0]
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
                            "Client:\nGodda-Mahagama Eastern Railway",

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
                "Consultant",
                "N/A",
                "RFI ID",
                inspection.rfiId
            ],

            [
                "RFI Raised Date",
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
                    "Item",
                    inspection.item,
                    "Materials",
                    inspection.material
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
                "Test Report Approval By Inspector",
                inspection.testStatus
            ],

            [
                "DyHod",
                inspection.dyHodUserName,
                "Description",
                inspection.descriptionByContractor
            ]
        );


        /* =====================================================
           ENGINEER REMARKS
        ===================================================== */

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
                                    `${r[2]}:`,

                                styles: {
                                    fontStyle:
                                        "bold"
                                }
                            },

                            safe(r[3])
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


            autoTable(
                doc,
                {

                    startY: y,

                    head: [[
						"Activity",
                        "Type",
                        "Units",
                        "Length",
                        "Breadth",
                        "Height",
                        "Weight",
                        "Count",
                        "Total Quantity"
                    ]],

                    body:
                        measurementArray.map(
                            m => [
								safe(
								    m.activityName
								),

                                safe(
                                    m.measurementType
                                ),

                                safe(
                                    m.units
                                ),

                                safe(m.l),

                                safe(m.b),

                                safe(m.h),

                                safe(
                                    m.weight
                                ),

                                safe(m.no),

                                safe(
                                    m.totalQty
                                )
                            ]
                        ),

                    styles: {
                        fontSize: 8,
                        cellPadding: 2.5,
                        valign: "middle",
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

        ensureSpace(25);

        doc.setFont(undefined, "bold");
        doc.setFontSize(11);
        doc.text("RFI Validation Details:", margin, y);
        y += 4;

        autoTable(doc, {
            startY: y,
            head: [[
                "No.",
                "Validation Type",
                "Validated By",
                "Status",
                "Validated On",
                "Remarks",
                "Comment"
            ]],
            body: historyForPdf.length > 0
                ? historyForPdf.map((item, index) => [
                    index + 1,
                    safe(item.validationType),
                    safe(item.validatorName),
                    safe(item.status).replace(/_/g, " "),
                    safe(item.validatedOn),
                    safe(item.remarks),
                    safe(item.comment)
                ])
                : [["---", "---", "---", "---", "---", "No validation history found", "---"]],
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
                0: { cellWidth: 9 },
                1: { cellWidth: 25 },
                2: { cellWidth: 27 },
                3: { cellWidth: 20 },
                4: { cellWidth: 24 },
                5: { cellWidth: 35 },
                6: { cellWidth: "auto" }
            }
        });

        y = (doc.lastAutoTable?.finalY || y) + 8;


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
            externalPdfBlobs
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
        }

    ], []);

    const {
        getTableProps,
        getTableBodyProps,
        headerGroups,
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
                    <h2 className="section-heading">REQUEST FOR INSPECTION LOG-(RFI LOG)</h2>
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
					                      ) || null
					                    : null
					            }

					            onChange={async selected => {

					                const rfiCategory =
					                    selected?.value || "";

					                /*
					                 * Category changes the visible filter group,
					                 * so old category-specific values must be removed.
					                 */
					                const nextFilters = {
					                    ...formState,
					                    rfiCategory,
					                    projectId: "",
					                    contractId: "",
					                    structureType: "",
					                    structureId: null,
					                    itemId: null,
					                    materialId: "",
					                    qualityOrSafetyId: null
					                };

					                setFormState(nextFilters);

					                setProjectOptions([]);
					                setContractOptions([]);
					                setStructureTypeOptions([]);
					                setStructureOptions([]);
					                setItemOptions([]);
					                setMaterialOptions([]);
					                setQualitySafetyOptions([]);

					                /*
					                 * PROJECT + CONTRACT are visible for all categories.
					                 */
					                await Promise.all([
					                    loadProjects(nextFilters),
					                    loadContracts(nextFilters)
					                ]);

					                /*
					                 * WORK
					                 */
					                if (rfiCategory === "WORK") {

					                    await Promise.all([
					                        loadStructureTypes(nextFilters),
					                        loadStructures(nextFilters)
					                    ]);
					                }

					                /*
					                 * MATERIAL
					                 */
					                if (rfiCategory === "MATERIAL") {

					                    await Promise.all([
					                        loadItems(nextFilters),
					                        loadMaterials(nextFilters)
					                    ]);
					                }

					                /*
					                 * QUALITY / SAFETY
					                 */
					                if (
					                    rfiCategory ===
					                    "QUALITY_OR_SAFETY"
					                ) {

					                    await Promise.all([
					                        loadStructureTypes(nextFilters),
					                        loadStructures(nextFilters),
					                        loadQualitySafety(nextFilters)
					                    ]);
					                }

					                await fetchRfiLogs(nextFilters);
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

					                const nextFilters = {
					                    ...formState,
					                    projectId: selected?.value || ""
					                };

					                setFormState(nextFilters);

					                /*
					                 * FILTER ALL OTHER VISIBLE FILTERS
					                 */
					                await Promise.all([
					                    loadProjects(nextFilters),
					                    loadContracts(nextFilters)
					                ]);

					                if (
					                    nextFilters.rfiCategory === "WORK"
					                ) {

					                    await Promise.all([
					                        loadStructureTypes(nextFilters),
					                        loadStructures(nextFilters)
					                    ]);
					                }

					                if (
					                    nextFilters.rfiCategory === "MATERIAL"
					                ) {

					                    await Promise.all([
					                        loadItems(nextFilters),
					                        loadMaterials(nextFilters)
					                    ]);
					                }

					                if (
					                    nextFilters.rfiCategory ===
					                    "QUALITY_OR_SAFETY"
					                ) {

					                    await Promise.all([
					                        loadStructureTypes(nextFilters),
					                        loadStructures(nextFilters),
					                        loadQualitySafety(nextFilters)
					                    ]);
					                }

					                await fetchRfiLogs(nextFilters);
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

					                const nextFilters = {
					                    ...formState,
					                    contractId: selected?.value || ""
					                };

					                setFormState(nextFilters);

					                /*
					                 * FILTER ALL OTHER VISIBLE FILTERS
					                 */
					                await Promise.all([
					                    loadProjects(nextFilters),
					                    loadContracts(nextFilters)
					                ]);

					                if (
					                    nextFilters.rfiCategory === "WORK"
					                ) {

					                    await Promise.all([
					                        loadStructureTypes(nextFilters),
					                        loadStructures(nextFilters)
					                    ]);
					                }

					                if (
					                    nextFilters.rfiCategory === "MATERIAL"
					                ) {

					                    await Promise.all([
					                        loadItems(nextFilters),
					                        loadMaterials(nextFilters)
					                    ]);
					                }

					                if (
					                    nextFilters.rfiCategory ===
					                    "QUALITY_OR_SAFETY"
					                ) {

					                    await Promise.all([
					                        loadStructureTypes(nextFilters),
					                        loadStructures(nextFilters),
					                        loadQualitySafety(nextFilters)
					                    ]);
					                }

					                await fetchRfiLogs(nextFilters);
					            }}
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

					                    const nextFilters = {
					                        ...formState,
					                        structureType:
					                            selected?.value || ""
					                    };

					                    setFormState(nextFilters);

					                    /*
					                     * FILTER EVERY OTHER VISIBLE FILTER
					                     */
					                    await Promise.all([
					                        loadProjects(nextFilters),
					                        loadContracts(nextFilters),
					                        loadStructureTypes(nextFilters),
					                        loadStructures(nextFilters)
					                    ]);

					                    if (
					                        nextFilters.rfiCategory ===
					                        "QUALITY_OR_SAFETY"
					                    ) {

					                        await loadQualitySafety(
					                            nextFilters
					                        );
					                    }

					                    await fetchRfiLogs(nextFilters);
					                }}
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
					                placeholder="Select Structure"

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

					                onChange={async selected => {

					                    const nextFilters = {
					                        ...formState,
					                        structureId:
					                            selected?.value !== undefined
					                                ? Number(selected.value)
					                                : null
					                    };

					                    setFormState(nextFilters);

					                    /*
					                     * FILTER EVERY OTHER VISIBLE FILTER
					                     */
					                    await Promise.all([
					                        loadProjects(nextFilters),
					                        loadContracts(nextFilters),
					                        loadStructureTypes(nextFilters),
					                        loadStructures(nextFilters)
					                    ]);

					                    if (
					                        nextFilters.rfiCategory ===
					                        "QUALITY_OR_SAFETY"
					                    ) {

					                        await loadQualitySafety(
					                            nextFilters
					                        );
					                    }

					                    await fetchRfiLogs(nextFilters);
					                }}
					            />

					        </div>
					    )}


					    {/* ============================================================
					        ITEM
					        MATERIAL ONLY
					       ============================================================ */}

					    {formState.rfiCategory === "MATERIAL" && (

					        <div className="filterOptions">

					            <label>Item:</label>

					            <Select
					                options={itemOptions}
					                isClearable
					                placeholder="Select Item"

					                value={
					                    formState.itemId !== null
					                        ? itemOptions.find(
					                              option =>
					                                  Number(option.value) ===
					                                  Number(
					                                      formState.itemId
					                                  )
					                          ) || null
					                        : null
					                }

					                onChange={async selected => {

					                    const nextFilters = {
					                        ...formState,
					                        itemId:
					                            selected?.value !== undefined
					                                ? Number(selected.value)
					                                : null
					                    };

					                    setFormState(nextFilters);

					                    /*
					                     * FILTER EVERY OTHER VISIBLE FILTER
					                     */
					                    await Promise.all([
					                        loadProjects(nextFilters),
					                        loadContracts(nextFilters),
					                        loadItems(nextFilters),
					                        loadMaterials(nextFilters)
					                    ]);

					                    await fetchRfiLogs(nextFilters);
					                }}
					            />

					        </div>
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

					                    const nextFilters = {
					                        ...formState,
					                        materialId:
					                            selected?.value || ""
					                    };

					                    setFormState(nextFilters);

					                    /*
					                     * FILTER EVERY OTHER VISIBLE FILTER
					                     */
					                    await Promise.all([
					                        loadProjects(nextFilters),
					                        loadContracts(nextFilters),
					                        loadItems(nextFilters),
					                        loadMaterials(nextFilters)
					                    ]);

					                    await fetchRfiLogs(nextFilters);
					                }}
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
					                placeholder="Select Quality / Safety"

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

					                onChange={async selected => {

					                    const nextFilters = {
					                        ...formState,
					                        qualityOrSafetyId:
					                            selected?.value !== undefined
					                                ? Number(selected.value)
					                                : null
					                    };

					                    setFormState(nextFilters);

					                    /*
					                     * FILTER EVERY OTHER VISIBLE FILTER
					                     */
					                    await Promise.all([
					                        loadProjects(nextFilters),
					                        loadContracts(nextFilters),
					                        loadStructureTypes(nextFilters),
					                        loadStructures(nextFilters),
					                        loadQualitySafety(nextFilters)
					                    ]);

					                    await fetchRfiLogs(nextFilters);
					                }}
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
                                            colSpan={columns.length + 3}
                                            className="message-cell"
                                        >
                                            <i className="fa fa-spinner fa-spin"></i> Loading...
                                        </td>
                                    </tr>
                                ) : message ? (
                                    <tr>
                                        <td
                                            colSpan={columns.length + 2}
                                            className="message-cell"
                                        >
                                            {message}
                                        </td>
                                    </tr>
                                ) : page.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={columns.length + 2}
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
                                        <p>Godda-Mahagama Eastern Railway</p>
                                    </div>
                                    <div style={{ textAlign: 'right' }}>
                                        <label style={{ color: '#636363' }}>RFI Status:</label>
                                        <p
                                            style={{
                                                color:
                                                    selectedInspection.rfiStatus === "DELETED"
                                                        ? "red"
                                                        : (selectedInspection.testStatus === "Rejected" || selectedInspection.validationStatus === 'REJECTED')
                                                            ? "red"
                                                            : selectedInspection.rfiStatus === "INSPECTION_DONE"
                                                                ? "blue"
                                                                : "green",
                                                fontWeight: "bold",
                                            }}
                                        >
                                            {selectedInspection.rfiStatus === "DELETED"
                                                ? "Deleted"
                                                : (selectedInspection.testStatus === "Rejected" || selectedInspection.validationStatus === 'REJECTED')
                                                    ? "Rejected"
                                                    : selectedInspection.rfiStatus === "INSPECTION_DONE"
                                                        ? "Closed"
                                                        : "Active"}
                                        </p>
                                    </div>
                                </div>


                                <div className="form-row align-start">

                                    <div className="form-fields">
                                        <label>Consultant:</label>
                                        <p>N/A</p>
                                    </div>


                                    <div className="form-fields">
                                        <label>RFI ID:</label>
                                        <p>{selectedInspection.rfiId}</p>
                                    </div>

                                    <div className="form-fields">
                                        <label>RFI Raised Date:</label>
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
									            <label>Item:</label>
									            <p>{selectedInspection.item}</p>
									        </div>

									        <div className="form-fields">
									            <label>Materials:</label>
									            <p>{selectedInspection.material}</p>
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
                                        <label>Test Report Approval By Inspector:</label>
                                        <p>{selectedInspection.testStatus || "NA"}</p>
                                    </div>
                                    <div className="form-fields">
                                        <label>DyHod:</label>
                                        <p>{selectedInspection.dyHodUserName}</p>
                                    </div>

                                    {selectedInspection.engineerRemarks && (
                                        <div className="form-fields">
                                            <label>Engineer Remarks:</label>
                                            <p>{selectedInspection.engineerRemarks}</p>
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
														<th>Activity</th>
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
														
														<td>
														    {measurement.activityName ?? "---"}
														</td>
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
                                                        <th>Validated By</th>
                                                        <th>Status</th>
                                                        <th>Validated On</th>
                                                        <th>Remarks</th>
                                                        <th>Comment</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {validationList.map((item, index) => (
                                                        <tr key={item.id ?? index}>
                                                            <td>{index + 1}</td>
                                                            <td>{item.validationType || "---"}</td>
                                                            <td>{item.validatorName || "---"}</td>
                                                            <td>{String(item.status || "---").replace(/_/g, " ")}</td>
                                                            <td>{item.validatedOn || "---"}</td>
                                                            <td style={{ whiteSpace: "pre-wrap" }}>{item.remarks || "---"}</td>
                                                            <td style={{ whiteSpace: "pre-wrap" }}>{item.comment || "---"}</td>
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
