import axios from 'axios';
import React, { useState, useEffect } from 'react';
import jsPDF from 'jspdf';
import { PDFDocument } from 'pdf-lib';
import autoTable from 'jspdf-autotable';
import "jspdf-autotable";
import styles from './Validation.css';
import Select from "react-select";
import { useParams } from "react-router-dom";
import { API_BASE_URL } from "../../../config";
import viewIcon from "../../../assets/images/rfi/view.png";
import downloadIcon from "../../../assets/images/rfi/download-arrow.png"
import swrLogo from "../../../assets/images/rfi/swrlogo.png";

const getExtension = (filename) => {
    return filename?.split('.').pop()?.toLowerCase();
};
export default function Validation() {
    const [selectedInspection, setSelectedInspection] = useState(null);

    const [message, setMessage] = useState('');

	const { id } = useParams();


    const [editModeList, setEditModeList] = useState([]);
    const [checklistItems, setChecklistItems] = useState([]);
    const [enclosures, setEnclosures] = useState([]);
    const [Measurement, setMeasurement] = useState([]);
    const [workDetails, setWorkDetails] = useState([]);
    const [materialDetails, setMaterialDetails] = useState([]);
    const [validationList, setValidationList] = useState([]);
    const [rfiList, setRfiList] = useState([]);
    const [remarksList, setRemarksList] = useState([]);
    const [statusList, setStatusList] = useState([]);
    const [commentsList, setCommentList] = useState({});
    const [submittingList, setSubmittingList] = useState({});
	
	
//	const userRole = localStorage.getItem("userRoleNameFk")?.toLowerCase();
//	const userType = localStorage.getItem("userTypeFk")?.toLowerCase();
//	const designation = localStorage.getItem("designation")?.toLowerCase();
//	const department = localStorage.getItem("departmentFk")?.toLowerCase();
//	const isITAdmin = userRole === 'it admin';
//	const isDyHOD = userType === "dyhod";

    const [rfiCategoryOptions, setRfiCategoryOptions] = useState([]);
    const [projectOptions, setProjectOptions] = useState([]);
    const [contractOptions, setContractOptions] = useState([]);

	const [isValidator, setIsValidator] = useState(false);
	

	const canValidate = isValidator;
	const isReadOnlyUser = !isValidator;
	
    const [formState, setFormState] = useState({
        rfiCategory: "",
        projectId: "",
        contractId: ""
    });


    const buildFilterPayload = (filters = formState) => {
        return {
			rfiId: id ? Number(id) : null,
            projectId: filters.projectId || "",
            contractId: filters.contractId || "",
            rfiCategory: filters.rfiCategory || ""
        };
    };




	useEffect(() => {
	    const fetchValidationAccess = async () => {
	        try {
	            const response = await fetch(
	                `${API_BASE_URL}/api/validation/getValidationAccess`,
	                { credentials: "include" }
	            );

	            if (!response.ok) {
	                setIsValidator(false);
	                return;
	            }

	            const data = await response.json();
	            setIsValidator(data.validator === true);
	        } catch (error) {
	            console.error("Failed to fetch validation access:", error);
	            setIsValidator(false);
	        }
	    };

	    fetchValidationAccess();
	}, []);



    const handleCommentChange = (rowIndex, value) => {
        if (value.length <= 500) {
            setCommentList(prev => ({
                ...prev,
                [rowIndex]: value,
            }));
        }
    };


    const fetchValidations = async (filters = formState) => {

        try {

            const payload = buildFilterPayload(filters);

            console.log(
                "========== VALIDATION LIST PAYLOAD =========="
            );

            console.log(
                JSON.stringify(payload, null, 2)
            );

            const res = await axios.post(
                `${API_BASE_URL}/api/validation/getRfiValidations`,
                payload,
                {
                    withCredentials: true,
                    headers: {
                        "Content-Type": "application/json",
                        Accept: "application/json"
                    }
                }
            );

            const data = Array.isArray(res.data)
                ? res.data
                : [];

            setMessage("");

            setRfiList(data);

            setRemarksList(
                data.map(item => item.remarks || "")
            );

            setStatusList(
                data.map(item => item.status || "")
            );

            setCommentList(
                data.map(item => item.comment || "")
            );

            setEditModeList(
                data.map(() => false)
            );

            setSubmittedList(
                data.map(item => item.remarks && item.status)
            );

            if (data.length === 0) {
                setMessage("No RFI validations found.");
            }

        } catch (err) {

            console.error(
                "Error fetching RFI validations:",
                err
            );

            setRfiList([]);
            setRemarksList([]);
            setStatusList([]);
            setCommentList([]);
            setEditModeList([]);
            setSubmittedList([]);

            setMessage(
                "Error loading RFI validations."
            );
        }
    };



    useEffect(() => {
        fetchValidations();
    }, []);


    const loadRfiCategories = async (
        filters = formState
    ) => {

        try {

            const payload = buildFilterPayload(filters);

            console.log(
                "RFI CATEGORY FILTER PAYLOAD:",
                payload
            );

            const res = await axios.post(
                `${API_BASE_URL}/api/validation/filter-rfi-category`,
                payload,
                {
                    withCredentials: true,
                    headers: {
                        "Content-Type": "application/json",
                        Accept: "application/json"
                    }
                }
            );

            const result = Array.isArray(res.data)
                ? res.data
                : [];

            setRfiCategoryOptions(
                result.map(item => ({
                    value: item.rfiCategory,
                    label: item.rfiCategory
                }))
            );

        } catch (err) {

            console.error(
                "Error loading RFI categories:",
                err
            );

            setRfiCategoryOptions([]);
        }
    };



    const loadProjects = async (
        filters = formState
    ) => {

        try {

            const payload = buildFilterPayload(filters);

            console.log(
                "PROJECT FILTER PAYLOAD:",
                payload
            );

            const res = await axios.post(
                `${API_BASE_URL}/api/validation/filter-project`,
                payload,
                {
                    withCredentials: true,
                    headers: {
                        "Content-Type": "application/json",
                        Accept: "application/json"
                    }
                }
            );

            const result = Array.isArray(res.data)
                ? res.data
                : [];

            setProjectOptions(
                result.map(item => ({
                    value: item.projectId,
                    label: item.projectName
                }))
            );

        } catch (err) {

            console.error(
                "Error loading projects:",
                err
            );

            setProjectOptions([]);
        }
    };



    const loadContracts = async (
        filters = formState
    ) => {

        try {

            const payload = buildFilterPayload(filters);

            console.log(
                "CONTRACT FILTER PAYLOAD:",
                payload
            );

            const res = await axios.post(
                `${API_BASE_URL}/api/validation/filter-contract`,
                payload,
                {
                    withCredentials: true,
                    headers: {
                        "Content-Type": "application/json",
                        Accept: "application/json"
                    }
                }
            );

            const result = Array.isArray(res.data)
                ? res.data
                : [];

            setContractOptions(
                result.map(item => ({
                    value: item.contractId,
                    label: item.contractName
                }))
            );

        } catch (err) {

            console.error(
                "Error loading contracts:",
                err
            );

            setContractOptions([]);
        }
    };



    useEffect(() => {

        const initialLoad = async () => {

            const emptyFilters = {
                projectId: "",
                contractId: "",
                rfiCategory: ""
            };

            await Promise.all([
                loadRfiCategories(emptyFilters),
                loadProjects(emptyFilters),
                loadContracts(emptyFilters),
                fetchValidations(emptyFilters)
            ]);
        };

        initialLoad();

    }, []);




    const handleClearFilters = async () => {

        const emptyFilters = {
            projectId: "",
            contractId: "",
            rfiCategory: ""
        };

        setFormState(emptyFilters);

        setSearchText("");

        await Promise.all([
            loadRfiCategories(emptyFilters),
            loadProjects(emptyFilters),
            loadContracts(emptyFilters),
            fetchValidations(emptyFilters)
        ]);
    };

    const updateRemark = (idx, value) => {
        setRemarksList(prev => prev.map((item, i) => i === idx ? value : item));
    };


    const [submittedList, setSubmittedList] = useState([]);

    const submitValidation = async (rfi, idx, actionTaken) => {
        const remarks = (remarksList[idx] || "").trim();
        const comment = (commentsList[idx] || "").trim();

        // ✅ FIXED condition
        if (!remarks) {
            alert("Please select a remark before submitting.");
            return;
        }

        if (!actionTaken) {
            alert("Please select a status before submitting.");
            return;
        }

        if (actionTaken === "REJECTED" && !comment) {
            alert("Please enter a comment before rejecting.");
            return;
        }

        if (actionTaken === "Returned_For_Clarification" && !comment) {
            alert("Please enter a comment for clarification.");
            return;
        }

        try {
            // ✅ show submitting
            setSubmittingList(prev => ({ ...prev, [idx]: true }));

            // 🔥 allow UI to render "Submitting..."
            await new Promise(resolve => setTimeout(resolve, 0));

            const formData = new FormData();
            formData.append("long_rfi_id", rfi.longRfiId);
            formData.append("long_rfi_validate_id", rfi.longRfiValidateId);
            formData.append("remarks", remarks);
            formData.append("action", actionTaken);
            formData.append("comment", comment);

            const response = await axios.post(
                `${API_BASE_URL}/api/validation/validate`,
                formData,
                {
                    headers: { Accept: "application/json" },
                    withCredentials: true,
                }
            );

            alert(response.data || "Validation submitted successfully.");
            fetchValidations();

        } catch (err) {
            console.error("Validation error:", err);
            alert("Failed to validate RFI. Please try again.");
        } finally {
            setSubmittingList(prev => ({ ...prev, [idx]: false }));
        }
    };




    const fetchPreview = (rfiId) => {
        axios.get(`${API_BASE_URL}/api/validation/getRfiReportDetail/${rfiId}`, {
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            }
        })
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



    const getFilename = (path) => path?.split('\\').pop().replace(/^"|"$/g, '');
    const fileBaseURL = `${API_BASE_URL}/api/validation/previewFiles`;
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

        const safe = (value) => {
            if (
                value === null ||
                value === undefined ||
                String(value).trim() === ""
            ) {
                return "---";
            }

            return String(value).trim();
        };

        const pageWidth =
            doc.internal.pageSize.getWidth();

        const pageHeight =
            doc.internal.pageSize.getHeight();

        const margin = 10;
        const bottomMargin = 20;

        const imageWidth = 120;
        const imageHeight = 100;

        let rfiName = null;


        const hasNonEnglish = (text = "") =>
            /[^\x00-\x7F]/.test(
                String(text || "")
            );


        const getImageFormat = (data) => {

            if (
                !data ||
                typeof data !== "string"
            ) {
                return "JPEG";
            }

            const value =
                data.toLowerCase();

            if (
                value.startsWith(
                    "data:image/png"
                )
            ) {
                return "PNG";
            }

            if (
                value.startsWith(
                    "data:image/jpeg"
                ) ||
                value.startsWith(
                    "data:image/jpg"
                )
            ) {
                return "JPEG";
            }

            if (
                value.startsWith(
                    "data:image/webp"
                )
            ) {
                return "WEBP";
            }

            return "JPEG";
        };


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
                            () => resolve(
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


        let logo = null;

        try {

            logo =
                await toBase64(swrLogo);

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
               CATEGORY CONDITIONS
            ===================================================== */

            const category =
                (inspection.rfiCategory || "")
                    .trim()
                    .toUpperCase();

            const isWork =
                category === "WORK";

            const isMaterial =
                category === "MATERIAL";


            if (idx !== 0) {
                doc.addPage();
            }


            // ========================================================
            // PAGE 1 - HEADER
            // ========================================================

            let y = margin;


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

                try {

                    doc.addImage(
                        logo,
                        getImageFormat(logo),
                        5,
                        3,
                        logoSize,
                        logoSize
                    );

                } catch (error) {

                    console.error(
                        "Failed to add logo:",
                        error
                    );
                }
            }


            y += 18;


            doc.setFontSize(14);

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


            // ========================================================
            // STATUS
            // ========================================================

            const statusText =
                inspection.rfiStatus === "DELETED"
                    ? "Deleted"
                    : (
                        inspection.testStatus === "Rejected" ||
                        inspection.validationStatus === "REJECTED"
                    )
                        ? "Rejected"
                        : inspection.rfiStatus ===
                            "INSPECTION_DONE"
                            ? "Closed"
                            : "Active";


            const statusColor =
                statusText === "Rejected" ||
                    statusText === "Deleted"
                    ? [255, 0, 0]
                    : statusText === "Closed"
                        ? [0, 102, 204]
                        : [0, 128, 0];


            autoTable(doc, {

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

                didDrawCell(data) {

                    if (
                        data.section === "body" &&
                        data.column.index === 1
                    ) {

                        const x =
                            data.cell.x +
                            data.cell.width;

                        const statusY =
                            data.cell.y + 12;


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
                            x - 2,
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
            });


            y =
                doc.lastAutoTable.finalY + 5;


            // ========================================================
            // RFI FIELDS
            // ========================================================

            const fields = [

                [
                    "Consultant",
                    inspection.consultant
                ],

                [
                    "Contract",
                    inspection.contract
                ],

                [
                    "Contractor",
                    inspection.contractor
                ],

                [
                    "Contract ID",
                    inspection.contractId
                ],

                [
                    "RFI ID",
                    inspection.rfiId
                ],

                [
                    "Location",
                    inspection.location
                ],

                [
                    "Proposed Date",
                    inspection.proposedInspectionDate
                ],

                [
                    "Proposed Time",
                    inspection.proposedInspectionTime
                ],

                [
                    "Contractor Inspected On",
                    inspection.conInspectedOn
                ],

                [
                    "Client Inspected On",
                    inspection.enggInspectedOn
                ],

                [
                    "RFI Description",
                    inspection.rfiDescription
                ],

                [
                    "RFI Category",
                    inspection.rfiCategory
                ],

                [
                    "Enclosures",
                    inspection.enclosures
                ],

                [
                    "Contractor's Representative",
                    inspection.contractorRepresentative
                ],

                [
                    "Client Representative",
                    inspection.clientRepresentative
                ],

                [
                    "Engineer inspection approval",
                    inspection.testStatus
                ],

                [
                    "Description by Contractor",
                    inspection.descriptionByContractor
                ]

            ].map(
                ([label, value]) => [
                    label,
                    safe(value)
                ]
            );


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


            autoTable(doc, {

                startY: y,

                body: fields,

                theme: "plain",

                styles: {
                    fontSize: 9,
                    cellPadding: 2,
                    overflow: "linebreak"
                },

                columnStyles: {

                    0: {
                        fontStyle: "bold",
                        cellWidth: 55
                    },

                    1: {
                        cellWidth: 125
                    }
                },

                didParseCell(data) {

                    if (
                        data.section !== "body"
                    ) {
                        return;
                    }


                    const row =
                        data.row?.raw;

                    const label =
                        row?.[0];


                    if (
                        label === "Location" &&
                        data.column.index === 1 &&
                        hasNonEnglish(
                            data.cell.raw
                        )
                    ) {

                        data.cell.styles.font =
                            "NotoSans";
                    }
                }
            });


            y =
                doc.lastAutoTable.finalY + 8;


            // ========================================================
            // VALIDATION HISTORY
            // ========================================================

            const historyRows = Array.isArray(validationHistory)
                ? validationHistory
                : [];

            doc.setFont(undefined, "bold");
            doc.setFontSize(11);
            doc.text("RFI Validation Details:", margin, y);

            y += 5;

            if (historyRows.length > 0) {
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
                    body: historyRows.map((item, index) => [
                        index + 1,
                        safe(item?.validationType),
                        safe(item?.validatorName),
                        safe(item?.status).replaceAll("_", " "),
                        safe(item?.validatedOn),
                        safe(item?.remarks),
                        safe(item?.comment)
                    ]),
                    theme: "grid",
                    margin: { left: margin, right: margin, bottom: bottomMargin },
                    styles: {
                        fontSize: 7,
                        cellPadding: 2,
                        overflow: "linebreak",
                        valign: "top"
                    },
                    headStyles: {
                        fillColor: [0, 102, 153],
                        textColor: 255,
                        fontStyle: "bold"
                    },
                    columnStyles: {
                        0: { cellWidth: 8, halign: "center" },
                        1: { cellWidth: 23 },
                        2: { cellWidth: 24 },
                        3: { cellWidth: 22 },
                        4: { cellWidth: 28 },
                        5: { cellWidth: 35 },
                        6: { cellWidth: "auto" }
                    },
                    rowPageBreak: "avoid"
                });

                y = (doc.lastAutoTable?.finalY || y) + 5;
            } else {
                doc.setFont(undefined, "normal");
                doc.setFontSize(9);
                doc.text("No validation history found.", margin + 3, y + 2);
                y += 8;
            }

            // ========================================================
            // PAGE 2 - WORK / MATERIAL / MEASUREMENT + CHECKLIST
            // ========================================================

            doc.addPage();

            y = margin;


            // =====================================================
            // WORK DETAILS
            // ONLY FOR WORK CATEGORY
            // =====================================================

            if (
                isWork &&
                Array.isArray(workDetails) &&
                workDetails.length > 0
            ) {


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


            // =====================================================
            // MATERIAL DETAILS
            // ONLY FOR MATERIAL CATEGORY
            // =====================================================

            if (
                isMaterial &&
                Array.isArray(materialDetails) &&
                materialDetails.length > 0
            ) {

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


			const structureTypeLabel = String(
			    inspection.structureType ||
			    inspection.enclosures ||
			    inspection.rfiDescription ||
			    ""
			).trim();

			const normalizedStructureType = structureTypeLabel
			    .replace(/[^a-zA-Z0-9]/g, "")
			    .toLowerCase();

			const isEarthworkOrBlanketing =
			    normalizedStructureType.includes("earthwork") ||
			    normalizedStructureType.includes("blanket");

			const inspectionDetailRows = [
			    ["FDD Test Pit Nos.", inspection.fddTestPitNos],
			    [
			        "Field Compaction Percentage (%)",
			        inspection.fieldCompactionPercentage
			    ],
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

			if (showInspectionDetails && inspectionDetailRows.length > 0) {
			    const pageHeight = doc.internal.pageSize.getHeight();
			    const requiredSpace = 35;

			    if (y + requiredSpace > pageHeight - margin) {
			        doc.addPage();
			        y = margin;
			    }

			    doc.setFont(undefined, "bold");
			    doc.setFontSize(12);

			    doc.text(
			        `${structureTypeLabel || "Additional"} Inspection Details`,
			        pageWidth / 2,
			        y,
			        { align: "center" }
			    );

			    y += 5;

			    autoTable(doc, {
			        startY: y,

			        head: [["Field", "Details"]],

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
			            0: { cellWidth: 60 },
			            1: { cellWidth: "auto" }
			        }
			    });

			    y = (doc.lastAutoTable?.finalY || y) + 8;
			}



            // ========================================================
            // MEASUREMENT
            // ========================================================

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


                y += 7;


                autoTable(doc, {

                    startY: y,

                    head: [[
                        "Activity",
                        "Type",
                        "Length",
                        "Breadth",
                        "Height",
                        "Count",
                        "Total Quantity"
                    ]],

                    body:
                        measurementArray.map(
                            (m) => [
                                safe(
                                    m.activityName
                                ),
                                safe(
                                    m.measurementType
                                ),

                                safe(
                                    m.l
                                ),

                                safe(
                                    m.b
                                ),

                                safe(
                                    m.h
                                ),

                                safe(
                                    m.no
                                ),

                                safe(
                                    m.totalQty
                                )
                            ]
                        ),

                    theme: "grid",

                    styles: {
                        fontSize: 9,
                        cellPadding: 2
                    },

                    headStyles: {
                        fillColor: [
                            0,
                            102,
                            153
                        ],

                        textColor: 255,

                        fontStyle: "bold"
                    }
                });


                y =
                    (
                        doc.lastAutoTable
                            ?.finalY ||
                        y
                    ) + 10;
            }


            // ========================================================
            // CHECKLIST
            // ========================================================

            if (
                checklistItems &&
                checklistItems.length > 0
            ) {

                doc.setFont(
                    undefined,
                    "bold"
                );

                doc.setFontSize(12);


                doc.text(
                    "Checklist",
                    pageWidth / 2,
                    y,
                    {
                        align: "center"
                    }
                );


                y += 8;


                for (
                    const item
                    of checklistItems
                ) {

                    const validRows =
                        (
                            item.checklist ||
                            []
                        ).filter(
                            (row) =>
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


                    /*
                     * If the current page does not
                     * have enough room, continue
                     * checklist on another page.
                     */

                    if (
                        y >
                        pageHeight - 55
                    ) {

                        doc.addPage();

                        y = margin;
                    }


                    doc.setFont(
                        undefined,
                        "bold"
                    );

                    doc.setFontSize(10);


                    doc.text(
                        `${safe(item.rfiDescription)} / ${safe(item.enclosureName)}`,
                        margin,
                        y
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


                        y += 6;
                    }


                    autoTable(doc, {

                        startY: y,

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
                                (
                                    row,
                                    index
                                ) => [

                                        index + 1,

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

                        theme: "grid",

                        styles: {
                            fontSize: 8,
                            cellPadding: 2,
                            overflow:
                                "linebreak",
                            valign:
                                "middle"
                        },

                        headStyles: {
                            fillColor: [
                                0,
                                102,
                                153
                            ],

                            textColor: 255,

                            fontStyle:
                                "bold"
                        },

                        columnStyles: {

                            0: {
                                cellWidth: 8
                            },

                            1: {
                                cellWidth: 52
                            },

                            2: {
                                cellWidth: 30
                            },

                            3: {
                                cellWidth: 25
                            },

                            4: {
                                cellWidth: 35
                            },

                            5: {
                                cellWidth: 35
                            }
                        }
                    });


                    y =
                        doc.lastAutoTable.finalY +
                        8;
                }
            }


            // ========================================================
            // PAGE 3 - IMAGES / DOCUMENTS
            // ========================================================

            doc.addPage();

            y = margin;


            const imageSection = async (
                label,
                paths,
                options = {}
            ) => {

                if (
                    !paths ||
                    typeof paths !== "string" ||
                    !paths.trim()
                ) {
                    return;
                }

                const files =
                    paths
                        .split(",")
                        .map(file => file.trim())
                        .filter(Boolean);

                if (files.length === 0) {
                    return;
                }

                const align =
                    options.align || "left";

                // ============================================
                // PRINT LABEL ONLY ONCE
                // ============================================

                if (
                    y + 15 >
                    pageHeight - bottomMargin
                ) {
                    doc.addPage();
                    y = margin;
                }

                doc.setFont(
                    undefined,
                    "bold"
                );

                doc.setFontSize(11);

                if (align === "center") {

                    doc.text(
                        `${label}:`,
                        pageWidth / 2,
                        y,
                        {
                            align: "center"
                        }
                    );

                } else {

                    doc.text(
                        `${label}:`,
                        margin,
                        y
                    );
                }

                y += 7;


                // ============================================
                // PRINT ALL PHOTOS UNDER THE SAME LABEL
                // ============================================

                for (
                    const file of files
                ) {

                    const fileUrl =
                        `${fileBaseURL}?filepath=${encodeURIComponent(file)}`;

                    const isPdf =
                        file
                            .toLowerCase()
                            .endsWith(".pdf");

                    if (isPdf) {

                        try {

                            if (
                                !seenPdfUrls.has(fileUrl)
                            ) {

                                seenPdfUrls.add(fileUrl);

                                const response =
                                    await fetch(
                                        fileUrl,
                                        {
                                            credentials: "include"
                                        }
                                    );

                                if (response.ok) {

                                    const blob =
                                        await response.blob();

                                    if (
                                        blob.type ===
                                        "application/pdf"
                                    ) {

                                        externalPdfBlobs.push(
                                            blob
                                        );
                                    }
                                }
                            }

                        } catch (error) {

                            console.error(
                                "Error fetching PDF:",
                                fileUrl,
                                error
                            );
                        }

                        continue;
                    }


                    const imgData =
                        await safeToBase64(
                            fileUrl
                        );

                    if (!imgData) {
                        continue;
                    }


                    // ========================================
                    // CHECK SPACE BEFORE EACH PHOTO
                    // ========================================

                    if (
                        y +
                        imageHeight +
                        10 >
                        pageHeight -
                        bottomMargin
                    ) {

                        doc.addPage();

                        y = margin;
                    }


                    let imageX =
                        margin;

                    if (
                        align === "center"
                    ) {

                        imageX =
                            (
                                pageWidth -
                                imageWidth
                            ) / 2;
                    }


                    try {

                        doc.addImage(
                            imgData,
                            getImageFormat(imgData),
                            imageX,
                            y,
                            imageWidth,
                            imageHeight
                        );

                        y +=
                            imageHeight +
                            10;

                    } catch (error) {

                        console.error(
                            "Failed to add image:",
                            fileUrl,
                            error
                        );
                    }
                }
            };


            const parseFilePaths =
                (filePaths) => {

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


                    const value =
                        String(
                            filePaths
                        ).trim();


                    if (
                        value.startsWith("[")
                    ) {

                        try {

                            const parsed =
                                JSON.parse(value);


                            return parsed
                                .map(
                                    (item) =>
                                        item.filePath ||
                                        item.fileName ||
                                        item
                                )
                                .filter(Boolean);

                        } catch {

                            return [];
                        }
                    }


                    if (
                        value.includes("||")
                    ) {

                        return value
                            .split("||")
                            .map(
                                (item) =>
                                    item.trim()
                            )
                            .filter(Boolean);
                    }


                    return [
                        value
                    ];
                };


            const handlePdfOrImage =
                async (
                    label,
                    filePaths
                ) => {

                    const files =
                        parseFilePaths(
                            filePaths
                        );


                    for (
                        const file
                        of files
                    ) {

                        const fileUrl =
                            `${fileBaseURL}?filepath=${encodeURIComponent(file)}`;


                        const isPdf =
                            String(file)
                                .toLowerCase()
                                .endsWith(".pdf");


                        if (isPdf) {

                            try {

                                if (
                                    !seenPdfUrls.has(
                                        fileUrl
                                    )
                                ) {

                                    seenPdfUrls.add(
                                        fileUrl
                                    );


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

                                        const blob =
                                            await response.blob();


                                        if (
                                            blob.type ===
                                            "application/pdf"
                                        ) {

                                            externalPdfBlobs.push(
                                                blob
                                            );
                                        }
                                    }
                                }

                            } catch (error) {

                                console.error(
                                    "Error fetching PDF:",
                                    fileUrl,
                                    error
                                );
                            }


                            continue;
                        }


                        const imgData =
                            await safeToBase64(
                                fileUrl
                            );


                        if (!imgData) {
                            continue;
                        }


                        doc.addPage();

                        y = margin;


                        doc.setFont(
                            "helvetica",
                            "bold"
                        );

                        doc.setFontSize(14);


                        doc.text(
                            label,
                            pageWidth / 2,
                            y,
                            {
                                align:
                                    "center"
                            }
                        );


                        const imgWidth =
                            pageWidth * 0.8;

                        const imgHeight =
                            pageHeight * 0.6;


                        const imageX =
                            (
                                pageWidth -
                                imgWidth
                            ) / 2;


                        const imageY =
                            (
                                pageHeight -
                                imgHeight
                            ) / 2;


                        try {

                            doc.addImage(
                                imgData,
                                getImageFormat(
                                    imgData
                                ),
                                imageX,
                                imageY,
                                imgWidth,
                                imgHeight
                            );

                        } catch (error) {

                            console.error(
                                "Failed to add attachment image:",
                                error
                            );
                        }
                    }
                };


            const handlePdfOrImageForFileName =
                async (
                    label,
                    input,
                    dir
                ) => {

                    let files = [];


                    if (
                        Array.isArray(input)
                    ) {

                        files =
                            input
                                .map(
                                    (item) =>
                                        item?.fileName ||
                                        item?.filePath
                                )
                                .filter(Boolean);

                    } else {

                        files =
                            parseFilePaths(
                                input
                            );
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


                        const isPdf =
                            String(file)
                                .toLowerCase()
                                .endsWith(".pdf");


                        if (isPdf) {

                            try {

                                if (
                                    !seenPdfUrls.has(
                                        fileUrl
                                    )
                                ) {

                                    seenPdfUrls.add(
                                        fileUrl
                                    );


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

                                        const blob =
                                            await response.blob();


                                        if (
                                            blob.type ===
                                            "application/pdf"
                                        ) {

                                            externalPdfBlobs.push(
                                                blob
                                            );
                                        }
                                    }
                                }

                            } catch (error) {

                                console.error(
                                    "Error fetching PDF:",
                                    fileUrl,
                                    error
                                );
                            }


                            continue;
                        }


                        const imgData =
                            await safeToBase64(
                                fileUrl
                            );


                        if (!imgData) {
                            continue;
                        }


                        doc.addPage();

                        y = margin;


                        doc.setFont(
                            "helvetica",
                            "bold"
                        );

                        doc.setFontSize(14);


                        doc.text(
                            label,
                            pageWidth / 2,
                            y,
                            {
                                align:
                                    "center"
                            }
                        );


                        const imgWidth =
                            pageWidth * 0.8;

                        const imgHeight =
                            pageHeight * 0.6;


                        const imageX =
                            (
                                pageWidth -
                                imgWidth
                            ) / 2;


                        const imageY =
                            (
                                pageHeight -
                                imgHeight
                            ) / 2;


                        try {

                            doc.addImage(
                                imgData,
                                getImageFormat(
                                    imgData
                                ),
                                imageX,
                                imageY,
                                imgWidth,
                                imgHeight
                            );

                        } catch (error) {

                            console.error(
                                "Failed to add file image:",
                                error
                            );
                        }
                    }
                };


            // ========================================================
            // IMAGES
            // ========================================================

            await imageSection(
                "Contractor Selfie",
                inspection.selfieContractor,
                {
                    align: "center"
                }
            );


            await imageSection(
                "Contractor Site Images",
                inspection.imagesUploadedByContractor,
                {
                    align: "center"
                }
            );


            await imageSection(
                "Inspector Selfie",
                inspection.selfieClient,
                {
                    align: "center"
                }
            );


            await imageSection(
                "Inspector Site Images",
                inspection.imagesUploadedByClient,
                {
                    align: "center"
                }
            );


            // ========================================================
            // ENCLOSURES
            // ========================================================

            if (
                enclosures &&
                enclosures.length > 0
            ) {

                for (
                    const enclosure
                    of enclosures
                ) {

                    await handlePdfOrImage(
                        enclosure.enclosureName,
                        enclosure.file
                    );
                }
            }


            // ========================================================
            // SUPPORTING DOCUMENTS
            // ========================================================

            await handlePdfOrImageForFileName(
                "Supporting Docs uploaded_by Contractor",
                inspection.conSupportFilePaths,
                "support"
            );


            await handlePdfOrImageForFileName(
                "Supporting Docs uploaded_by Engineer",
                inspection.enggSupportFilePaths,
                "support"
            );


            // ========================================================
            // ATTACHMENTS
            // ========================================================

            await handlePdfOrImageForFileName(
                "Attached Files",
                inspection.attachments,
                "attachment"
            );


            // ========================================================
            // TEST DOCUMENTS
            // ========================================================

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


        // ============================================================
        // MERGE EXTERNAL PDFS
        // ============================================================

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
                    : `RfiReport_${Date.now()}.pdf`
        };
    };







    //handle download method for hte table download button
    const downloadPDFWithDetails = async (rfiId, idx) => {
        try {
            const res = await axios.get(
                `${API_BASE_URL}/api/validation/getRfiReportDetail/${rfiId}`,
                {
                    headers: {
                        "Content-Type": "application/json",
                        Accept: "application/json",
                    },
                }
            );

            if (!res.data?.reportDetails) {
                alert("No inspection details found.");
                return;
            }

            const inspection = res.data.reportDetails;

            inspection.remarks = remarksList[idx] || "";
            inspection.status = statusList[idx] || "";

            const { blob, fileName } = await generatePDF(
                [inspection],
                res.data.checklistItems || [],
                res.data.enclosures || [],
                res.data.measurementDetails
                    ? [res.data.measurementDetails]
                    : [],
                res.data.workDetails || [],
                res.data.materialDetails || [],
                Array.isArray(res.data.validationList) ? res.data.validationList : []
            );

            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = fileName;
            document.body.appendChild(link);
            link.click();

            document.body.removeChild(link);
            URL.revokeObjectURL(url);

        } catch (err) {
            console.error("Error fetching details for PDF:", err);
            alert("Failed to generate PDF. Please try again.");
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
                validationList
            );

            if (!result || !result.blob) {
                alert("Failed to generate PDF!");
                return;
            }

            const blobUrl =
                URL.createObjectURL(result.blob);

            const iframe =
                document.createElement("iframe");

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
                    document.body.removeChild(iframe);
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



    // Download handle method in the preview
    const handleDownload = async () => {

        if (!selectedInspection) {
            alert("No data available to generate PDF!");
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

            const blobUrl =
                URL.createObjectURL(result.blob);

            const link =
                document.createElement("a");

            link.href = blobUrl;
            link.download = result.fileName;

            document.body.appendChild(link);
            link.click();

            document.body.removeChild(link);

            URL.revokeObjectURL(blobUrl);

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



    const [pageIndex, setPageIndex] = useState(0);
    const [pageSize, setPageSize] = useState(5);






    const [searchText, setSearchText] = useState("");

    useEffect(() => {
        setPageIndex(0);
    }, [searchText]);



    const filteredRfiList = rfiList
        .map((rfi, index) => ({
            rfi,
            originalIndex: index
        }))
        .filter(({ rfi, originalIndex }) => {

            const remarks = (remarksList[originalIndex] || "").toLowerCase();
            const status = (statusList[originalIndex] || "").toLowerCase();
            const comments = (commentsList[originalIndex] || "").toLowerCase();
            const rfiId = (rfi.stringRfiId || "").toLowerCase();

            const rfiType = (rfi.rfiType || "").toLowerCase();
            const projectName = (rfi.projectName || "").toLowerCase();
            const contractName = (rfi.contractName || "").toLowerCase();

            const search = searchText.toLowerCase().trim();

            const matchesSearch =
                !search ||
                rfiId.includes(search) ||
                remarks.includes(search) ||
                status.includes(search) ||
                comments.includes(search);

            const matchesRfiType =
                !formState.rfiType ||
                rfiType === formState.rfiType.toLowerCase();

            const matchesProject =
                !formState.project ||
                projectName === formState.project.toLowerCase();

            const matchesContract =
                !formState.contract ||
                contractName === formState.contract.toLowerCase();

            return (
                matchesSearch &&
                matchesRfiType &&
                matchesProject &&
                matchesContract
            );
        });

    const totalEntries = filteredRfiList.length;
    const pageCount = Math.ceil(totalEntries / pageSize);









    return (
        <div className={`validation ${styles.container}`}>

            <div className="pageHeading">
                <h2 className="validation-heading">
                    {canValidate ? "RFI VALIDATION" : "RFI LIST"}
                </h2>

                <div className="rightBtns">
                    &nbsp;
                </div>
            </div>

            <div className="innerPage">
                <div className="filterRow">

                    <div className="filterOptions">

                        <label>RFI Category:</label>

                        <Select
                            options={rfiCategoryOptions}
                            isClearable
                            placeholder="Select RFI Category"

                            value={
                                formState.rfiCategory
                                    ? {
                                        value: formState.rfiCategory,
                                        label: formState.rfiCategory
                                    }
                                    : null
                            }

                            onChange={async (selected) => {

                                const rfiCategory =
                                    selected?.value || "";

                                const updatedFilters = {
                                    ...formState,
                                    rfiCategory
                                };

                                setFormState(updatedFilters);

                                /*
                                 * Category changes available
                                 * projects and contracts.
                                 */

                                await Promise.all([
                                    loadProjects(updatedFilters),
                                    loadContracts(updatedFilters),
                                    fetchValidations(updatedFilters)
                                ]);
                            }}
                        />

                    </div>


                    {/* Project */}
                    <div className="filterOptions">

                        <label>Project:</label>

                        <Select
                            options={projectOptions}
                            isClearable
                            placeholder="Select Project"

                            value={
                                formState.projectId
                                    ? {
                                        value: formState.projectId,
                                        label:
                                            projectOptions.find(
                                                option =>
                                                    option.value === formState.projectId
                                            )?.label || formState.projectId
                                    }
                                    : null
                            }

                            onChange={async (selected) => {

                                const projectId =
                                    selected?.value || "";

                                const updatedFilters = {
                                    ...formState,
                                    projectId
                                };

                                setFormState(updatedFilters);

                                /*
                                 * Project changes contracts.
                                 *
                                 * Category remains selected.
                                 */

                                await Promise.all([
                                    loadContracts(updatedFilters),
                                    loadRfiCategories(updatedFilters),
                                    fetchValidations(updatedFilters)
                                ]);
                            }}
                        />

                    </div>

                    {/* Contract */}
                    <div className="filterOptions">

                        <label>Contract:</label>

                        <Select
                            options={contractOptions}
                            isClearable
                            placeholder="Select Contract"

                            value={
                                formState.contractId
                                    ? {
                                        value: formState.contractId,
                                        label:
                                            contractOptions.find(
                                                option =>
                                                    option.value === formState.contractId
                                            )?.label || formState.contractId
                                    }
                                    : null
                            }

                            onChange={async (selected) => {

                                const contractId =
                                    selected?.value || "";

                                const updatedFilters = {
                                    ...formState,
                                    contractId
                                };

                                setFormState(updatedFilters);

                                /*
                                 * Contract changes projects.
                                 *
                                 * Category remains selected.
                                 */

                                await Promise.all([
                                    loadProjects(updatedFilters),
                                    loadRfiCategories(updatedFilters),
                                    fetchValidations(updatedFilters)
                                ]);
                            }}
                        />

                    </div>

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
                            Show{" "}
                            <select
                                value={pageSize}
                                onChange={(e) => {
                                    setPageSize(Number(e.target.value));
                                    setPageIndex(0);
                                }}
                            >
                                {[5, 10, 20, 50].map((size) => (
                                    <option key={size} value={size}>
                                        {size}
                                    </option>
                                ))}
                            </select>{" "}
                            entries
                        </label>
                    </div>

                    <div className="right-align">
                        <label>
                            Search:{" "}
                            <input
                                type="text"
                                placeholder="Search..."
                                value={searchText}
                                onChange={(e) => setSearchText(e.target.value)}
                            />
                        </label>
                    </div>
                </div>

                <div className="table-scroll-wrapper">

                    <table className="validation-table datatable" border={1} >
                        <thead>
                            <tr>
                                <th>Rfi Category</th>
                                <th>RFI ID</th>
                                <th>Preview</th>
                                <th>Download</th>
                                <th>Remarks</th>
                                <th>Comments</th>
                                <th>Action</th>
                            </tr>
                        </thead>

                        <tbody>
                            {filteredRfiList.length > 0 ? (
                                filteredRfiList
                                    .slice(
                                        pageIndex * pageSize,
                                        (pageIndex + 1) * pageSize
                                    )
                                    .map(({ rfi, originalIndex }) => {
                                        const globalIndex = originalIndex;
                                        const remarks = remarksList[globalIndex];
                                        const action = statusList[globalIndex];
                                        const comments = commentsList[globalIndex];
                                        const isValidated =
                                            submittedList[globalIndex];
                                        const isEditable =
                                            editModeList[globalIndex];

                                        return (
                                            <tr key={globalIndex}>
                                                <td>{rfi.rfiCategory}</td>
                                                <td>{rfi.stringRfiId}</td>

                                                <td>
                                                    <button
                                                        className="btn btn-transparent"
                                                        onClick={() =>
                                                            fetchPreview(
                                                                rfi.longRfiId
                                                            )
                                                        }
                                                    >
                                                        <img
                                                            src={viewIcon}
                                                            alt="View"
                                                            className="view-icon"
                                                        />
                                                    </button>
                                                </td>

                                                <td>
                                                    <button
                                                        className="btn btn-transparent"
                                                        onClick={() =>
                                                            downloadPDFWithDetails(
                                                                rfi.longRfiId,
                                                                globalIndex
                                                            )
                                                        }
                                                    >
                                                        <img
                                                            src={downloadIcon}
                                                            alt="Download"
                                                            className="download-icon"
                                                        />
                                                    </button>
                                                </td>

                                                <td>
                                                    {isReadOnlyUser ? (
                                                        remarks?.trim() ? (
                                                            remarks
                                                        ) : (
                                                            <span style={{ color: "#999" }}>
                                                                Validation Pending
                                                            </span>
                                                        )
                                                    ) : (
                                                        <select
                                                            value={remarks || ""}
                                                            onChange={(e) =>
                                                                updateRemark(globalIndex, e.target.value)
                                                            }
                                                            disabled={isValidated && !isEditable}
                                                        >
                                                            <option value="">-- Select --</option>
                                                            <option value="NONO">NONO</option>
                                                            <option value="NONOC(C)">NONOC(C)</option>
                                                            <option value="NOR">NOR</option>
                                                            <option value="OTHERS">OTHERS</option>
                                                        </select>
                                                    )}
                                                </td>

                                                <td style={{ position: "relative" }}>
                                                    {isReadOnlyUser ? (
                                                        comments?.trim() ? (
                                                            <span>{comments}</span>
                                                        ) : (
                                                            <span style={{ color: "#999" }}>
                                                                Validation Pending
                                                            </span>
                                                        )
                                                    ) : (
                                                        <>
                                                            <textarea
                                                                value={comments || ""}
                                                                onChange={(e) =>
                                                                    handleCommentChange(
                                                                        globalIndex,
                                                                        e.target.value
                                                                    )
                                                                }
                                                                disabled={isValidated && !isEditable}
                                                                placeholder="Enter your comment"
                                                                maxLength={500}
                                                                style={{
                                                                    width: "100%",
                                                                    minHeight: "60px",
                                                                    resize: "vertical",
                                                                    padding: "8px",
                                                                    borderRadius: "6px",
                                                                    border: "1px solid #ccc",
                                                                    fontSize: "14px",
                                                                    boxSizing: "border-box"
                                                                }}
                                                            />

                                                            <div
                                                                style={{
                                                                    position: "absolute",
                                                                    bottom: "1px",
                                                                    right: "10px",
                                                                    fontSize: "12px",
                                                                    color:
                                                                        (comments?.length || 0) >= 500
                                                                            ? "red"
                                                                            : "#888",
                                                                    pointerEvents: "none",
                                                                    backgroundColor: "#fff"
                                                                }}
                                                            >
                                                                {500 - (comments?.length || 0)} / 500
                                                            </div>
                                                        </>
                                                    )}
                                                </td>

                                                <td>
                                                    {isReadOnlyUser ? (
                                                        action ? (
                                                            <span
                                                                style={{
                                                                    color:
                                                                        action === "APPROVED"
                                                                            ? "green"
                                                                            : action === "REJECTED"
                                                                                ? "red"
                                                                                : "blue",
                                                                    fontWeight: "bold",
                                                                }}
                                                            >
                                                                {action}
                                                            </span>
                                                        ) : (
                                                            <span style={{ color: "#999" }}>
                                                                Validation Pending
                                                            </span>
                                                        )
                                                    ) : isValidated ? (
                                                        <span
                                                            style={{
                                                                color:
                                                                    action === "APPROVED"
                                                                        ? "green"
                                                                        : action === "REJECTED"
                                                                            ? "red"
                                                                            : "blue",
                                                                fontWeight: "bold",
                                                            }}
                                                        >
                                                            {action}
                                                        </span>
                                                    ) : submittingList[globalIndex] ? (
                                                        <span
                                                            style={{
                                                                fontWeight: "bold",
                                                                color: "#555",
                                                            }}
                                                        >
                                                            Submitting...
                                                        </span>
                                                    ) : (
                                                        <div className="validate-buttons">
                                                            <button
                                                                className="approve"
                                                                onClick={() =>
                                                                    submitValidation(
                                                                        rfi,
                                                                        globalIndex,
                                                                        "APPROVED"
                                                                    )
                                                                }
                                                            >
                                                                Approve
                                                            </button>

                                                            <button
                                                                className="reject"
                                                                onClick={() =>
                                                                    submitValidation(
                                                                        rfi,
                                                                        globalIndex,
                                                                        "REJECTED"
                                                                    )
                                                                }
                                                            >
                                                                Reject
                                                            </button>

                                                            <button
                                                                className="rectify"
                                                                onClick={() =>
                                                                    submitValidation(
                                                                        rfi,
                                                                        globalIndex,
                                                                        "Returned_For_Clarification"
                                                                    )
                                                                }
                                                            >
                                                                Rectify
                                                            </button>
                                                        </div>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })
                            ) : (
                                <tr>
                                    <td colSpan={7}>
                                        <div
                                            className="alert alert-info text-center"
                                            role="alert"
                                        >
                                            {message || "No RFI validations found."}
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>

                </div>

                <div className="paginationBar">
                    <span>
                        Showing{" "}
                        {filteredRfiList.length === 0
                            ? 0
                            : pageIndex * pageSize + 1}{" "}
                        to{" "}
                        {Math.min(
                            (pageIndex + 1) * pageSize,
                            filteredRfiList.length
                        )}{" "}
                        of {filteredRfiList.length} entries
                    </span>

                    <div className="paginationBtns">

                        <button
                            onClick={() =>
                                setPageIndex((prev) =>
                                    Math.max(prev - 1, 0)
                                )
                            }
                            disabled={pageIndex === 0}
                        >
                            &laquo;
                        </button>

                        <span style={{ margin: "0 10px" }}>
                            Page {pageIndex + 1} of {pageCount}
                        </span>



                        <button
                            onClick={() =>
                                setPageIndex((prev) =>
                                    Math.min(
                                        prev + 1,
                                        pageCount - 1
                                    )
                                )
                            }
                            disabled={pageIndex >= pageCount - 1}
                        >
                            &raquo;
                        </button>
                    </div>
                </div>
            </div>





            {selectedInspection && (
                <div className="popup-overlay" onClick={() => setSelectedInspection(null)}>
                    <div className="popup-content" onClick={(e) => e.stopPropagation()}>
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
                                <p style={{
                                    color: selectedInspection.rfiStatus === "INSPECTION_DONE" ? "red" : "green",
                                    fontWeight: "bold",
                                }}
                                >{selectedInspection.rfiStatus === "INSPECTION_DONE" ? "Closed" : "Active"}</p>
                            </div>
                        </div>


                        <div className="form-row align-start">
                            <div className="form-fields">
                                <label>Consultant:</label>
                                <p>N/A</p>
                            </div>

                            <div className="form-fields">
                                <label>Contract:</label>
                                <p>{selectedInspection.contract}</p>
                            </div>

                            <div className="form-fields">
                                <label>Contractor:</label>
                                <p>{selectedInspection.contractor}</p>
                            </div>

                            <div className="form-fields">
                                <label>Contract ID:</label>
                                <p>{selectedInspection.contractId}</p>
                            </div>

                            <div className="form-fields">
                                <label>RFI ID:</label>
                                <p>{selectedInspection.rfiId}</p>
                            </div>

                            <div className="form-fields">
                                <label>Location:</label>
                                <p>{selectedInspection.location}</p>
                            </div>

                            <div className="form-fields">
                                <label>Proposed Date:</label>
                                <p>{selectedInspection.proposedInspectionDate}</p>
                            </div>


                            <div className="form-fields">
                                <label>Proposed Time:</label>
                                <p>{selectedInspection.proposedInspectionTime}</p>
                            </div>

                            <div className="form-fields">
                                <label>Contractor Inspected On:</label>
                                <p>{selectedInspection.conInspectedOn}</p>
                            </div>

                            <div className="form-fields">
                                <label>Client Inspected On:</label>
                                <p>{selectedInspection.enggInspectedOn}</p>
                            </div>


                            <div className="form-fields">
                                <label>RfiDescription:</label>
                                <p>{selectedInspection.rfiDescription}</p>
                            </div>

                            <div className="form-fields">
                                <label>Enclosures:</label>
                                <p>{selectedInspection.enclosures}</p>
                            </div>


                            <div className="form-fields">
                                <label>Contractor's Representative:</label>
                                <p>{selectedInspection.contractorRepresentative}</p>
                            </div>

                            <div className="form-fields">
                                <label>Client Representative:</label>
                                <p>{selectedInspection.clientRepresentative}</p>
                            </div>

                            <div className="form-fields">
                                <label>RFI Categoryr:</label>
                                <p>{selectedInspection.rfiCategory}</p>
                            </div>

                            <div className="form-fields">
                                <label>Engineer inspection approval:</label>
                                <p>{selectedInspection.testStatus}</p>
                            </div>

                            <div className="form-fields">
                                <label>Description by Contractor:</label>
                                <p>{selectedInspection.descriptionByContractor}</p>
                            </div>


                        </div >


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

    // structureType is missing in the API response,
    // so fall back to enclosures and rfiDescription.
    const structureTypeLabel = String(
        details.structureType ||
        details.enclosures ||
        details.rfiDescription ||
        ""
    ).trim();

    const normalizedStructureType = structureTypeLabel
        .replace(/[^a-zA-Z0-9]/g, "")
        .toLowerCase();

    const isEarthworkOrBlanketing =
        normalizedStructureType.includes("earthwork") ||
        normalizedStructureType.includes("blanket");

    const showInspectionDetails =
        String(details.rfiCategory || "")
            .trim()
            .toUpperCase() === "WORK" &&
        String(details.rfiRequired || "")
            .trim()
            .toLowerCase() === "yes" &&
        isEarthworkOrBlanketing;

    const inspectionRows = [
        ["FDD Test Pit Nos.", details.fddTestPitNos],
        [
            "Field Compaction Percentage (%)",
            details.fieldCompactionPercentage
        ],
        ["Manpower Deployment", details.manpowerDeployment],
        ["M&P Deployment Details", details.mpDeploymentDetails]
    ].filter(([, value]) =>
        value !== null &&
        value !== undefined &&
        String(value).trim() !== ""
    );

    return (
        showInspectionDetails &&
        inspectionRows.length > 0 && (
            <div className="previewTable-section">
                <h3>
                    {structureTypeLabel || "Additional"} Inspection Details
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
        )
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
                            checklistItems.map((item, idx) => (
                                <div key={idx} className="previewTable-section">

                                    <h3>{item.enclosureName}</h3>

                                    <div style={{ marginBottom: "8px" }}>
                                        <strong>RFI Description:</strong>{" "}
                                        {item.rfiDescription || "---"}
                                    </div>

                                    <div style={{ marginBottom: "12px" }}>
                                        <strong>Grade Of Concrete:</strong>{" "}
                                        {item.gradeOfConcrete || "---"}
                                    </div>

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
                                            {(item.checklist || []).map((row, i) => (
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
                            <p>No checklist items found.</p>
                        )}



                        <div className="previewTable-section">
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
                                                <tr key={`${item.validationType || "validation"}-${item.validatedOn || index}-${index}`}>
                                                    <td>{index + 1}</td>
                                                    <td>{item.validationType || "---"}</td>
                                                    <td>{item.validatorName || "---"}</td>
                                                    <td>{String(item.status || "---").replaceAll("_", " ")}</td>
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
                                        <h4>Selfie</h4>
                                        <div className="image-gallery">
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
                                        <h4>Site Images</h4>
                                        <div className="image-gallery">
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
                                        <h4>Selfie</h4>
                                        <div className="image-gallery">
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
                                        <h4>Site Images</h4>
                                        <div className="image-gallery">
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
                                <h3>Enclosures Uploaded</h3>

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
                                            <div style={{ marginBottom: "10px" }}>
                                                <strong>RFI Description:</strong>{" "}
                                                {item.rfiDescription || "---"}
                                            </div>

                                            <div style={{ marginBottom: "10px" }}>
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
                                <h4>Support Docs Uploaded By Contractor</h4>

                                <div className="image-gallery">
                                    {JSON.parse(selectedInspection.conSupportFilePaths).map((doc, index) => {
                                        const path = doc.filePath;
                                        const description = doc.documentsDescription;

                                        const filename = getFilename(path);
                                        const extension = getExtension(filename);

                                        const fileUrl = `${fileBaseURLForFileName}?fileName=${encodeURIComponent(path)}&dir=support`;

                                        return (
                                            <div key={index} className="mb-3">
                                                <p><strong>Description:</strong> {description}</p>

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
                                <h4>Support Docs Uploaded By Engineer</h4>

                                <div className="image-gallery">
                                    {JSON.parse(selectedInspection.enggSupportFilePaths).map((doc, index) => {
                                        const path = doc.filePath;
                                        const description = doc.documentsDescription;

                                        const filename = getFilename(path);
                                        const extension = getExtension(filename);

                                        const fileUrl = `${fileBaseURLForFileName}?fileName=${encodeURIComponent(path)}&dir=support`;

                                        return (
                                            <div key={index} className="mb-3">
                                                <p><strong>Description:</strong> {description}</p>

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
                                <h4>Attached Documents</h4>

                                <div className="image-gallery">
                                    {selectedInspection.attachments.map((att, index) => {
                                        const filename = att.fileName;         // ✅ coming from backend
                                        const description = att.description;   // ✅ coming from backend

                                        const extension = getExtension(filename);

                                        // ✅ dir should be "attachment" as per your backend
                                        const fileUrl = `${fileBaseURLForFileName}?fileName=${encodeURIComponent(
                                            filename
                                        )}&dir=attachment`;

                                        return (
                                            <div key={index} className="mb-3">
                                                <p>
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
                                <h4>Test Result Uploaded By Engineer</h4>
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
                                <h4>Test Report Uploaded By Contractor</h4>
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


                        <div className='preview-popup-btn'>
                            <button onClick={() => setSelectedInspection(null)}>Close</button>
                            <button onClick={handlePrint}>Print</button>
                            <button onClick={handleDownload}>Download PDF</button>
                        </div>
                    </div>
                </div>
            )}

        </div >
    );
}