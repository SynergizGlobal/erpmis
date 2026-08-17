import React, { useEffect, useMemo, useState, useRef } from 'react';
import ReactDOM from "react-dom";
import { PDFDocument } from 'pdf-lib';
import axios from 'axios';
import { useTable, usePagination, useGlobalFilter } from 'react-table';
import { useLocation } from 'react-router-dom';
import Select from 'react-select';
import './RfiLogList.css';
import jsPDF from 'jspdf';
import { API_BASE_URL } from "../../../config";


export default function RfiLogList() {
    const [data, setData] = useState([]);
    const [message, setMessage] = useState('');

    const [selectedInspection, setSelectedInspection] = useState(null);
    const [checklistItems, setChecklistItems] = useState([]);
    const [enclosures, setEnclosures] = useState([]);
    const [Measurement, setMeasurement] = useState([]);


    const [isDataLoading, setIsDataLoading] = useState(false);

    const location = useLocation();
    const { filterStatus } = location.state || {};


    const [formState, setFormState] = useState({
        rfiCategory: "",
        projectId: "",
        contractId: "",
        structureId: null,
        structureType: "",
        itemId: null,
        materialId: ""
    });

    const [rfiCategoryOptions, setRfiCategoryOptions] = useState([]);

    const [projectOptions, setProjectOptions] = useState([]);
    const [contractOptions, setContractOptions] = useState([]);

    const [structureTypeOptions, setStructureTypeOptions] = useState([]);
    const [structureOptions, setStructureOptions] = useState([]);

    const [itemOptions, setItemOptions] = useState([]);
    const [materialOptions, setMaterialOptions] = useState([]);


    const buildRfiLogFilterPayload = (filters = formState) => {
        return {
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
                    filters.materialId !== ""
                    ? String(filters.materialId)
                    : null
        };
    };







    const fetchRfiLogs = async (filters = formState) => {

        try {

            setIsDataLoading(true);

            const payload =
                buildRfiLogFilterPayload(filters);

            console.log(
                "========== RFI LOG FILTER PAYLOAD =========="
            );

            console.log(
                JSON.stringify(payload, null, 2)
            );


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
             * 204 No Content
             */
            if (res.status === 204 || !res.data) {

                setData([]);
                setMessage("No RFIs Found!");

                return;
            }


            const result =
                Array.isArray(res.data)
                    ? res.data
                    : [];


            /*
             * Dashboard status filter
             *
             * This is kept frontend-side because
             * filterStatus is coming from Dashboard.
             */
            let filteredData = result;


            if (
                filterStatus &&
                filterStatus.length > 0
            ) {

                if (
                    filterStatus.includes("APPROVED")
                ) {

                    filteredData = result.filter(
                        rfi =>
                            rfi.enggApproval === "Accepted"
                            &&
                            (
                                !rfi.validationStatus
                                ||
                                rfi.validationStatus === "APPROVED"
                            )
                            &&
                            rfi.status === "INSPECTION_DONE"
                    );

                }

                else if (
                    filterStatus.includes("REJECTED")
                ) {

                    filteredData = result.filter(
                        rfi =>
                            (
                                (
                                    rfi.enggApproval === "Rejected"
                                    &&
                                    !rfi.validationStatus
                                )
                                ||
                                (
                                    (
                                        rfi.enggApproval === "Rejected"
                                        ||
                                        rfi.enggApproval === "Accepted"
                                    )
                                    &&
                                    rfi.validationStatus === "REJECTED"
                                )
                            )
                            &&
                            rfi.status === "INSPECTION_DONE"
                    );

                }

                else if (
                    filterStatus.includes("CLOSED")
                ) {

                    filteredData = result.filter(
                        rfi =>
                            rfi.status === "INSPECTION_DONE"
                    );

                }

                else {

                    filteredData = result.filter(
                        rfi =>
                            filterStatus.includes(
                                rfi.status
                            )
                    );
                }
            }


            setData(filteredData);

            setMessage(
                filteredData.length === 0
                    ? "No RFIs Found!"
                    : ""
            );


        } catch (err) {

            /*
             * Axios treats 204 differently depending
             * on configuration, so simply handle all
             * errors here.
             */

            if (
                err.response &&
                err.response.status === 204
            ) {

                setData([]);
                setMessage("No RFIs Found!");

            } else {

                console.error(
                    "Error loading RFI Log:",
                    err
                );

                setData([]);
                setMessage(
                    "Error loading RFI data."
                );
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


    useEffect(() => {

        const loadInitialFilters = async () => {

            const emptyFilters = {
                rfiCategory: "",
                projectId: "",
                contractId: "",
                structureId: null,
                structureType: "",
                itemId: null,
                materialId: ""
            };


            await Promise.all([
                loadRfiCategories(emptyFilters),
                loadProjects(emptyFilters),
                loadContracts(emptyFilters),
                loadStructureTypes(emptyFilters),
                loadStructures(emptyFilters),
                loadItems(emptyFilters),
                loadMaterials(emptyFilters)
            ]);
        };


        loadInitialFilters();

    }, []);


    useEffect(() => {

        fetchRfiLogs({
            rfiCategory: "",
            projectId: "",
            contractId: "",
            structureId: null,
            structureType: "",
            itemId: null,
            materialId: ""
        });

    }, []);


    const handleClearFilters = async () => {

        const clearedFilters = {

            rfiCategory: "",

            projectId: "",

            contractId: "",

            structureId: null,

            structureType: "",

            itemId: null,

            materialId: ""
        };


        setFormState(
            clearedFilters
        );

        setGlobalFilter("");


        /*
         * Reset dependent options.
         */
        setStructureTypeOptions([]);
        setStructureOptions([]);
        setItemOptions([]);
        setMaterialOptions([]);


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

                } else if (row.enggApproval === 'Rejected') {
                    displayStatus = 'Rejected';
                    color = 'red';

                }
                else if (row.validationStatus === 'REJECTED') {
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

            requestAnimationFrame(check);

            const observer = new ResizeObserver(check);
            observer.observe(el);

            return () => observer.disconnect();
        }, [value]);

        if (!value) return null;

        const modalContent = (
            <div className="popup-modal-rfi-loglist bg-black bg-opacity-50 z-50">
                <div className="popup-modal-inner bg-white rounded-xl shadow-lg p-4 max-w-md w-full">
                    <h2 className="text-lg font-semibold mb-2">Notes</h2>
                    <p className="text-gray-700 whitespace-pre-wrap">{value}</p>
                    <div className='d-flex justify-content-end'>
                        <button
                            onClick={() => setShowPopup(false)}
                            className="btn btn-white"
                        >
                            Close
                        </button>
                    </div>
                </div>
            </div>
        );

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
                        modalContent,
                        document.querySelector(".dashboard")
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

        const result = await generatePDF(
            [selectedInspection],
            checklistItems,
            enclosures,
            Measurement
        );

        const blobUrl = URL.createObjectURL(result.blob);

        const iframe = document.createElement("iframe");
        iframe.style.display = "none";
        iframe.src = blobUrl;
        document.body.appendChild(iframe);

        iframe.onload = () => {
            iframe.contentWindow.focus();
            iframe.contentWindow.print();
        };

        const cleanup = () => {
            URL.revokeObjectURL(blobUrl);
            if (iframe.parentNode) {
                document.body.removeChild(iframe);
            }
            window.removeEventListener("focus", cleanup);
        };

        window.addEventListener("focus", cleanup);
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

    const generatePDF = async (inspectionList, checklistItems, enclosures, measurements,) => {
        const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
        const externalPdfBlobs = [];
        const seenPdfUrls = new Set();
        const safe = (val) => val || '---';
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        const margin = 10;
        const imageWidth = 120
        const imageHeight = 100;
        const lineHeight = 6;
        let rfiName = null;
        const hasNonEnglish = (txt = "") => /[^\x00-\x7F]/.test(String(txt || ""));

        const logoUrl = "/images/wcrlogo.png";

        let logo = null;

        try {
            logo = await toBase64(logoUrl);
        } catch (err) {
            console.error("Failed to load logo:", err);
        }


        for (let idx = 0;idx < inspectionList.length;idx++) {
            const inspection = inspectionList[idx];
            rfiName = inspection.rfiId;

            if (idx !== 0) doc.addPage();
            let y = margin;
            doc.setFontSize(14).setFont(undefined, 'bold');
            doc.text('West Central Railway', pageWidth / 2, y, { align: 'center' });
            const logoSize = 25;

            if (logo) {
                doc.addImage(
                    logo,
                    'PNG',
                    5,      // left side
                    3,      // move up
                    logoSize,
                    logoSize
                );
            }
            y += 18;
            doc.setFontSize(14).setFont(undefined, 'bold');
            doc.text('REQUEST FOR INSPECTION (RFI) REPORT', pageWidth / 2, y, { align: 'center' });
            y += 5;

            doc.setLineWidth(0.5);
            doc.line(margin, y, pageWidth - margin, y);

            y += 5;
            doc.setFontSize(10).setFont(undefined, 'normal');



            const bottomMargin = 20;

            const ensureSpace = (neededHeight) => {
                if (y + neededHeight > pageHeight - bottomMargin) {
                    doc.addPage();
                    y = margin;
                }
            };

            // ---------- TOP HEADER ROW ----------
            ensureSpace(15);

            const statusText =
                inspection.testStatus === "Rejected"
                    ? "Rejected"
                    : inspection.rfiStatus === "INSPECTION_DONE"
                        ? "Closed"
                        : "Active";

            const statusColor =
                statusText === "Rejected"
                    ? [255, 0, 0]
                    : statusText === "Closed"
                        ? [0, 102, 204]
                        : [0, 128, 0];



            doc.autoTable({
                startY: y,
                body: [[
                    { content: "Client:\nWest Central Railway", styles: { fontStyle: "bold" } },
                    {
                        content: "RFI Status:",
                        styles: {
                            fontStyle: "bold",
                            halign: "right",
                        },
                    },
                ]],
                theme: "plain",
                styles: { fontSize: 10, valign: "top" },
                columnStyles: {
                    0: { halign: "left" },
                    1: { halign: "right" },
                },
                didDrawCell: function(data) {
                    // RIGHT CELL ONLY
                    if (data.section === "body" && data.column.index === 1) {
                        const x = data.cell.x + data.cell.width;
                        const y = data.cell.y + 12;

                        doc.setFont("helvetica", "bold");
                        doc.setFontSize(10);
                        doc.setTextColor(...statusColor);

                        // Draw ONLY status value
                        doc.text(statusText, x - 2, y, { align: "right" });

                        // Reset color
                        doc.setTextColor(0, 0, 0);
                    }
                },
            });


            y = doc.lastAutoTable.finalY + 6;

            // ---------- DETAILS TABLE ----------
            const rows = [
                ["Consultant", "N/A", "RFI ID", inspection.rfiId],

                ["Project", inspection.project, "RFI Raised Date", inspection.dateOfCreation],

                ["Contract", inspection.contract, "Contract ID", inspection.contractId],

                ["Structure Type", inspection.structureType, "Structure", inspection.structure],

                ["Component", inspection.component, "Element", inspection.element],

                ["Activity", inspection.activity, "Type of RFI", inspection.typeOfRfi],

                ["RFI Description", inspection.rfiDescription, "Enclosures", inspection.enclosures],

                ["Contractor", inspection.contractor, "Client Representative", inspection.clientRepresentative],

                ["Contractor's Representative", inspection.contractorRepresentative, "DyHod", inspection.dyHodUserName],


                ["Proposed Time", inspection.proposedInspectionTime, "Contractor Inspection Time", inspection.conInspTime],

                ["Proposed Inspection Date", inspection.proposedDateOfInspection, "Contractor Inspection Date", inspection.conInspDate],

                ["Client Inspected Date", inspection.enggInspDate, "Chainage", inspection.chainage],

                ["Contractor Location", inspection.conLocation, "Client Location", inspection.clientLocation],

                ["Inspection Test Type", inspection.typeOfTest, "Test Approval By Inspector", inspection.testStatus],


                ["__FULL__", "Description", inspection.descriptionByContractor, "normal"],
            ];

            if (inspection.engineerRemarks) {
                ensureSpace(lineHeight);
                rows.push(["__FULL__", "Engineer Remarks", inspection.engineerRemarks, "info"]);
            }

            if (!cachedBase64) {
                cachedBase64 = await loadFontAsBase64("/fonts/NotoSansDevanagari-Regular.ttf");
            }

            doc.addFileToVFS("NotoSansDevanagari-Regular.ttf", cachedBase64);
            doc.addFont("NotoSansDevanagari-Regular.ttf", "NotoSans", "normal");



            doc.autoTable({
                startY: y,

                body: rows.map(r => {
                    if (r[0] === "__FULL__") {
                        return [{
                            content: `${r[1]}:\n${safe(r[2])}`,
                            colSpan: 4,
                            styles: { textColor: [255, 255, 255] },
                            contentType: r[3] || "normal",
                        }];
                    }

                    return [
                        { content: `${r[0]}:`, styles: { fontStyle: "bold" } },
                        safe(r[1]),
                        { content: `${r[2]}:`, styles: { fontStyle: "bold" } },
                        safe(r[3]),
                    ];
                }),

                didParseCell: function(data) {
                    if (data.section !== "body") return;

                    // Read the label text from col 0 and col 2 safely
                    const labelCell0 = data.row?.cells?.[0]?.raw;
                    const labelCell2 = data.row?.cells?.[2]?.raw;

                    const label1 =
                        typeof labelCell0 === "string" ? labelCell0 :
                            labelCell0?.content ? labelCell0.content.replace(":", "").trim() : "";

                    const label2 =
                        typeof labelCell2 === "string" ? labelCell2 :
                            labelCell2?.content ? labelCell2.content.replace(":", "").trim() : "";

                    // Apply font to Contractor Location value (col 1)
                    if (label1 === "Contractor Location" && data.column.index === 1 && hasNonEnglish(data.cell.raw)) {
                        data.cell.styles.font = "NotoSans";
                    }

                    // Apply font to Client Location value (col 3)
                    if (label2 === "Client Location" && data.column.index === 3 && hasNonEnglish(data.cell.raw)) {
                        data.cell.styles.font = "NotoSans";
                    }

                    // ? also handle FULL rows if value contains Hindi
                    if (data.cell.raw?.colSpan === 4 && hasNonEnglish(data.cell.raw?.content || "")) {
                        data.cell.styles.font = "NotoSans";
                    }
                },
                didDrawCell: function(data) {
                    // keep your FULL row renderer same
                    if (data.section === "body" && data.cell.raw?.colSpan === 4) {
                        const text = data.cell.text.join("\n");
                        const [label, ...rest] = text.split("\n");
                        const value = rest.join("\n");

                        const x = data.cell.x + 2;
                        const y = data.cell.y + 6;

                        doc.setFont("helvetica", "bold");
                        doc.setFontSize(9);
                        doc.setTextColor(0, 0, 0);
                        doc.text(label, x, y);

                        // ? If FULL row contains local language, use NotoSans
                        doc.setFont(hasNonEnglish(value) ? "NotoSans" : "helvetica", "normal");

                        doc.setTextColor(0, 0, 0);
                        doc.text(value, x, y + 6, { maxWidth: data.cell.width - 4 });

                        // switch back
                        doc.setFont("helvetica", "normal");
                    }
                },

                theme: "grid",
                styles: {
                    fontSize: 9,
                    cellPadding: 3,
                    valign: "top",
                    overflow: "linebreak",
                },
                columnStyles: {
                    0: { cellWidth: 38 },
                    1: { cellWidth: 52 },
                    2: { cellWidth: 38 },
                    3: { cellWidth: 52 },
                },
            });



            y = doc.lastAutoTable.finalY || (y + 20);
            ensureSpace(lineHeight);

            if (measurements && (Array.isArray(measurements) ? measurements.length > 0 : true)) {
                const measurementArray = Array.isArray(measurements) ? measurements : [measurements];

                y += 10;
                doc.setFont(undefined, "bold").setFontSize(12);
                ensureSpace(lineHeight);
                ensureSpace(30);
                doc.text("Measurement Details", pageWidth / 2, y, { align: "center" });

                doc.autoTable({
                    startY: y + 5,
                    head: [["Type", "Length", "Breadth", "Height", "Count", "Total Quantity"]],
                    body: measurementArray.map((m) => [
                        safe(m.measurementType),
                        safe(m.l),
                        safe(m.b),
                        safe(m.h),
                        safe(m.no),
                        safe(m.totalQty),
                    ]),
                    styles: { fontSize: 9 },
                    headStyles: { fillColor: [0, 102, 153], textColor: 255 },
                    theme: "grid",
                });
                y = doc.lastAutoTable.finalY || (y + 20);
                ensureSpace(lineHeight);
            }
            rfiName = inspection.rfiId;
            ensureSpace(lineHeight);






            if (checklistItems && checklistItems.length > 0) {

                ensureSpace(lineHeight);

                for (const item of checklistItems) {

                    y += 10;

                    doc.setFont(undefined, "bold");
                    doc.setFontSize(12);

                    doc.text(
                        `${safe(item.rfiDescription)} / ${safe(item.enclosureName)}`,
                        pageWidth / 2,
                        y,
                        { align: "center" }
                    );

                    y += 6;

                    if (item.gradeOfConcrete) {
                        doc.setFont(undefined, "normal");
                        doc.setFontSize(10);

                        doc.text(
                            `Grade Of Concrete : ${item.gradeOfConcrete}`,
                            15,
                            y
                        );

                        y += 5;
                    }

                    const validRows = (item.checklist || []).filter(
                        row =>
                            row.conStatus ||
                            row.aeStatus ||
                            row.contractorRemark ||
                            row.aeRemark
                    );

                    if (validRows.length === 0) {
                        continue;
                    }

                    doc.autoTable({
                        startY: y + 5,
                        head: [[
                            "#",
                            "Description",
                            "Contractor Status",
                            "AE Status",
                            "Contractor Remarks",
                            "AE Remarks"
                        ]],
                        body: validRows.map((row, i) => [
                            i + 1,
                            safe(row.checklistDescription),
                            safe(row.conStatus),
                            safe(row.aeStatus),
                            safe(row.contractorRemark),
                            safe(row.aeRemark)
                        ]),
                        styles: {
                            fontSize: 9
                        },
                        headStyles: {
                            fillColor: [0, 102, 153],
                            textColor: 255
                        },
                        theme: "grid"
                    });

                    y = doc.lastAutoTable.finalY + 10;
                }

                ensureSpace(lineHeight);
            }





            y += 15;
            ensureSpace(30);

            doc.setFont(undefined, "bold").setFontSize(11)
                .text("Validation Status & Remarks:", margin, y);

            y += lineHeight;

            doc.setFont(undefined, "bold").setFontSize(11)
                .text("Status:", margin + 10, y);

            doc.setFont(undefined, "normal").setFontSize(11)
                .text(safe(inspection.validationStatus), margin + 30, y);

            y += lineHeight;

            doc.setFont(undefined, "bold").setFontSize(11)
                .text("Remarks:", margin + 10, y);

            doc.setFont(undefined, "normal").setFontSize(11)
                .text(safe(inspection.remarks), margin + 30, y);

            y += lineHeight;
            ensureSpace(lineHeight);
            doc.setFont(undefined, "bold").setFontSize(11).text("Comment:", margin + 10, y);
            doc.setFont(undefined, "normal").setFontSize(9);

            const commentText = safe(inspection.validationComments) || "";


            const maxWidth = pageWidth - margin - (margin + 30);
            const wrappedText = doc.splitTextToSize(commentText, maxWidth);

            ensureSpace(wrappedText.length * 5);

            doc.text(wrappedText, margin + 30, y);
            y += wrappedText.length * 5;

            const imageSection = async (label, paths, x = margin, yPos = y, options = {}) => {
                if (!paths || !paths.trim()) return;
                const files = paths.split(',').map(f => f.trim()).filter(Boolean);
                if (!files.length) return;

                const align = options.align || "left";

                if (align === "center") {
                    doc.setFont(undefined, 'bold');
                    const textWidth = doc.getTextWidth(`${label}:`);
                    const centerX = (pageWidth - textWidth) / 2;
                    doc.text(`${label}:`, centerX, yPos);
                } else {
                    doc.setFont(undefined, 'bold').text(`${label}:`, margin, yPos);
                }
                yPos += 5;


                for (const file of files) {
                    if (!file) continue;

                    const fileUrl = `${fileBaseURL}?filepath=${encodeURIComponent(file)}`;

                    const isPdfFile =
                        typeof file === "string" &&
                        file.trim().toLowerCase().endsWith(".pdf");

                    if (isPdfFile) {
                        const response = await fetch(fileUrl);
                        if (response.ok) {
                            externalPdfBlobs.push(await response.blob());
                        }
                        continue;
                    }

                    const imgData = await toBase64(fileUrl);
                    if (imgData) {
                        if (yPos + imageHeight > pageHeight - 20) {
                            doc.addPage();
                            yPos = margin;
                        }

                        let imgX = margin;
                        if (align === "center") {
                            imgX = (pageWidth - imageWidth) / 2;
                        }

                        doc.addImage(imgData, "JPEG", imgX, yPos, imageWidth, imageHeight);
                        yPos += imageHeight + 5;
                    } else {
                        // placeholder
                        doc.rect(margin, yPos, imageWidth, imageHeight);
                        doc.text("Image not available", margin + 3, yPos + 20);
                        yPos += imageHeight + 5;
                    }
                }

                y = yPos;
            };

            ensureSpace(lineHeight);

            const parseFilePaths = (filePaths) => {
                if (!filePaths) return [];

                if (Array.isArray(filePaths)) return filePaths;

                const trimmed = filePaths.trim();

                if (trimmed.startsWith("[")) {
                    try {
                        const arr = JSON.parse(trimmed);
                        return arr.map(obj => obj.filePath || obj).filter(Boolean);
                    } catch {
                        return [];
                    }
                }

                if (trimmed.includes("||")) {
                    return trimmed.split("||").map(f => f.trim()).filter(Boolean);
                }

                return [trimmed];
            };
            const handlePdfOrImage = async (label, filePaths) => {
                const files = parseFilePaths(filePaths);
                if (!files.length) return;

                for (const file of files) {
                    const fileUrl = `${fileBaseURL}?filepath=${encodeURIComponent(file)}`;

                    const isPdfFile =
                        typeof file === "string" &&
                        file.trim().toLowerCase().endsWith(".pdf");

                    if (isPdfFile) {
                        if (!seenPdfUrls.has(fileUrl)) {
                            seenPdfUrls.add(fileUrl);
                            const response = await fetch(fileUrl);
                            if (response.ok) {
                                externalPdfBlobs.push(await response.blob());
                            }
                        }
                        continue;
                    }

                    const imgData = await toBase64(fileUrl);
                    if (imgData) {
                        doc.addPage();

                        const pageWidth = doc.internal.pageSize.getWidth();
                        const pageHeight = doc.internal.pageSize.getHeight();

                        doc.setFont("helvetica", "bold");
                        doc.setFontSize(16);
                        doc.text(label, pageWidth / 2, 20, { align: "center" });

                        const imgWidth = pageWidth * 0.8;
                        const imgHeight = pageHeight * 0.6;
                        const x = (pageWidth - imgWidth) / 2;
                        const y = (pageHeight - imgHeight) / 2;

                        doc.addImage(imgData, "JPEG", x, y, imgWidth, imgHeight);
                    }
                }
            };
            const handlePdfOrImageForFileName = async (label, input, dir) => {
                let files = [];

                // ? Case 1: input is array (attachments array)
                if (Array.isArray(input)) {
                    files = input
                        .map(a => a?.fileName)
                        .filter(f => typeof f === "string" && f.trim());
                }

                // ? Case 2: input is string (support file paths)
                else {
                    files = parseFilePaths(input);
                }

                if (!files.length) return;

                for (const file of files) {
                    const fileUrl =
                        `${fileBaseURLForFileName}` +
                        `?fileName=${encodeURIComponent(file)}` +
                        `&dir=${encodeURIComponent(dir || "")}`;

                    const isPdfFile =
                        typeof file === "string" &&
                        file.trim().toLowerCase().endsWith(".pdf");

                    // ? PDF add as blob
                    if (isPdfFile) {
                        if (!seenPdfUrls.has(fileUrl)) {
                            seenPdfUrls.add(fileUrl);

                            const response = await fetch(fileUrl, { credentials: "include" });
                            if (response.ok) {
                                externalPdfBlobs.push(await response.blob());
                            }
                        }
                        continue;
                    }

                    // ? Image add into jsPDF
                    const imgData = await toBase64(fileUrl);
                    if (imgData) {
                        doc.addPage();

                        const pageWidth = doc.internal.pageSize.getWidth();
                        const pageHeight = doc.internal.pageSize.getHeight();

                        doc.setFont("helvetica", "bold");
                        doc.setFontSize(16);
                        doc.text(label, pageWidth / 2, 20, { align: "center" });

                        const imgWidth = pageWidth * 0.8;
                        const imgHeight = pageHeight * 0.6;
                        const x = (pageWidth - imgWidth) / 2;
                        const y = (pageHeight - imgHeight) / 2;

                        doc.addImage(imgData, "JPEG", x, y, imgWidth, imgHeight);
                    }
                }
            };



            ensureSpace(lineHeight);
            await imageSection('Contractor Selfie', inspection.selfieContractor, margin, y, { align: "center" });
            y += 10;

            ensureSpace(lineHeight);
            await imageSection('Contractor Site Images', inspection.imagesUploadedByContractor, margin, y, { align: "center" });
            y += 15;

            ensureSpace(lineHeight);
            await imageSection('Inspector Selfie', inspection.selfieClient, margin, y, { align: "center" });
            y += 10;

            ensureSpace(lineHeight);
            await imageSection('Inspector Site Images', inspection.imagesUploadedByClient, margin, y, { align: "center" });
            y += 15;

            ensureSpace(lineHeight);
            if (enclosures && enclosures.length > 0) {
                for (const enc of enclosures) {
                    await handlePdfOrImage(enc.enclosureName, enc.file);
                }
            }
            ensureSpace(lineHeight);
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

            await handlePdfOrImageForFileName(
                "Attached Files",
                inspection.attachments,
                "attachment"
            );

            await handlePdfOrImage('Test Result uploaded_by Contractor', inspection.testResultContractor);
            await handlePdfOrImage('Test Result uploaded_by Engineer', inspection.testResultEngineer);
            await handlePdfOrImage('Test Report', inspection.testSiteDocumentsContractor);


        }

        const mergedBlob = await mergeWithExternalPdfs(doc, externalPdfBlobs);
        return {
            blob: mergedBlob,
            fileName: rfiName ? `${rfiName}_RfiReport.pdf` : "RfiReport.pdf"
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
        { Header: 'ID Of Structure', accessor: 'structure' },
        { Header: 'RFI Description', accessor: 'rfiDescription' },
        {
            Header: 'RFI Sent To',
            columns: [
                { Header: 'Contractor Representative', accessor: 'nameOfRepresentative' },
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
            Cell: ({ value }) => <NotesCell value={value} />
        },
        {
            Header: 'View',
            columns: [
                {
                    Header: 'Preview',
                    Cell: ({ row }) => (
                        <button className="icon-btn" onClick={() => fetchPreview(row.original.id)}>
                            <img src="/images/view.png" alt="View" className="view-icon" />
                        </button>
                    )
                },
                {
                    Header: 'Download',
                    Cell: ({ row }) =>
                        (row.original.txnId &&
                            (row.original.estatus === 'CON_SUCCESS' || row.original.estatus === 'ENGG_SUCCESS')) ? (
                            <button
                                className="icon-btn"
                                onClick={() =>
                                    downloadPDF(
                                        row.original.rfiId.replace(/\//g, "_"),
                                        row.original.txnId,
                                        row.index
                                    )
                                }
                            >
                                <img src="/images/download-arrow.png" alt="Download" className="download-icon" />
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


                            {/* RFI CATEGORY */}

                            <div className="filterOptions">

                                <label>RFI Category:</label>

                                <Select
                                    options={rfiCategoryOptions}
                                    isClearable
                                    placeholder="Select RFI Category"

                                    value={
                                        formState.rfiCategory
                                            ? {
                                                value:
                                                    formState.rfiCategory,
                                                label:
                                                    formState.rfiCategory
                                            }
                                            : null
                                    }

                                    onChange={async (selected) => {

                                        const rfiCategory =
                                            selected?.value || "";


                                        const nextFilters = {
                                            ...formState,

                                            rfiCategory,

                                            /*
                                             * Clear dependent filters.
                                             */
                                            projectId: "",
                                            contractId: "",
                                            structureId: null,
                                            structureType: "",
                                            itemId: null,
                                            materialId: ""
                                        };


                                        setFormState(nextFilters);


                                        /*
                                         * Reload dependent options.
                                         */
                                        await Promise.all([

                                            loadProjects(nextFilters),

                                            loadContracts(nextFilters),

                                            loadItems(nextFilters),

                                            loadMaterials(nextFilters)

                                        ]);


                                        /*
                                         * QUALITY / SAFETY
                                         * => no structure filters
                                         *
                                         * WORK / MATERIAL
                                         * => structure filters
                                         */
                                        if (
                                            rfiCategory === "QUALITY"
                                            ||
                                            rfiCategory === "SAFETY"
                                        ) {

                                            setStructureTypeOptions([]);
                                            setStructureOptions([]);

                                        } else {

                                            await Promise.all([

                                                loadStructureTypes(
                                                    nextFilters
                                                ),

                                                loadStructures(
                                                    nextFilters
                                                )

                                            ]);
                                        }


                                        /*
                                         * Get filtered RFI Log data.
                                         */
                                        await fetchRfiLogs(
                                            nextFilters
                                        );
                                    }}
                                />

                            </div>


                            {/* PROJECT */}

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

                                    onChange={async (selected) => {

                                        const projectId =
                                            selected?.value || "";


                                        const nextFilters = {
                                            ...formState,

                                            projectId,

                                            /*
                                             * Contract depends on project.
                                             */
                                            contractId: "",

                                            structureId: null,
                                            structureType: "",
                                            itemId: null,
                                            materialId: ""
                                        };


                                        setFormState(nextFilters);


                                        await loadContracts(
                                            nextFilters
                                        );


                                        if (
                                            nextFilters.rfiCategory !== "QUALITY"
                                            &&
                                            nextFilters.rfiCategory !== "SAFETY"
                                        ) {

                                            await Promise.all([

                                                loadStructureTypes(
                                                    nextFilters
                                                ),

                                                loadStructures(
                                                    nextFilters
                                                )

                                            ]);

                                        }


                                        await Promise.all([

                                            loadItems(nextFilters),

                                            loadMaterials(nextFilters)

                                        ]);


                                        await fetchRfiLogs(
                                            nextFilters
                                        );
                                    }}
                                />

                            </div>


                            {/* CONTRACT */}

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

                                    onChange={async (selected) => {

                                        const contractId =
                                            selected?.value || "";


                                        const nextFilters = {
                                            ...formState,

                                            contractId,

                                            structureId: null,
                                            structureType: "",
                                            itemId: null,
                                            materialId: ""
                                        };


                                        setFormState(nextFilters);


                                        await Promise.all([

                                            loadProjects(
                                                nextFilters
                                            ),

                                            loadItems(
                                                nextFilters
                                            ),

                                            loadMaterials(
                                                nextFilters
                                            )

                                        ]);


                                        if (
                                            nextFilters.rfiCategory !== "QUALITY"
                                            &&
                                            nextFilters.rfiCategory !== "SAFETY"
                                        ) {

                                            await Promise.all([

                                                loadStructureTypes(
                                                    nextFilters
                                                ),

                                                loadStructures(
                                                    nextFilters
                                                )

                                            ]);

                                        }


                                        await fetchRfiLogs(
                                            nextFilters
                                        );
                                    }}
                                />

                            </div>



                            {(formState.rfiCategory === "MATERIAL"
                                ||
                                formState.rfiCategory === "WORK")
                                &&
                                (
                                    <>
                                        {/* STRUCTURE TYPE */}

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
                                                                option.value ===
                                                                formState.structureType
                                                        ) || null
                                                        : null
                                                }

                                                onChange={async (selected) => {

                                                    const structureType =
                                                        selected?.value || "";


                                                    const nextFilters = {
                                                        ...formState,

                                                        structureType,

                                                        structureId: null,

                                                        itemId: null,

                                                        materialId: ""
                                                    };


                                                    setFormState(
                                                        nextFilters
                                                    );


                                                    await loadStructures(
                                                        nextFilters
                                                    );


                                                    await Promise.all([

                                                        loadItems(
                                                            nextFilters
                                                        ),

                                                        loadMaterials(
                                                            nextFilters
                                                        )

                                                    ]);


                                                    await fetchRfiLogs(
                                                        nextFilters
                                                    );
                                                }}
                                            />

                                        </div>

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
                                                                Number(formState.structureId)
                                                        ) || null
                                                        : null
                                                }

                                                onChange={async (selected) => {

                                                    const structureId =
                                                        selected?.value
                                                            ? Number(selected.value)
                                                            : null;


                                                    const nextFilters = {
                                                        ...formState,

                                                        structureId,

                                                        itemId: null,

                                                        materialId: ""
                                                    };


                                                    setFormState(
                                                        nextFilters
                                                    );


                                                    await Promise.all([

                                                        loadItems(
                                                            nextFilters
                                                        ),

                                                        loadMaterials(
                                                            nextFilters
                                                        )

                                                    ]);


                                                    await fetchRfiLogs(
                                                        nextFilters
                                                    );
                                                }}
                                            />

                                        </div>


                                    </>
                                )}





                            {(formState.rfiCategory === "QUALITY"
                                ||
                                formState.rfiCategory === "SAFETY")
                                &&
                                (
                                    <>
                                        {/* STRUCTURE TYPE */}

                                        {/* ITEM */}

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
                                                                Number(formState.itemId)
                                                        ) || null
                                                        : null
                                                }

                                                onChange={async (selected) => {

                                                    const itemId =
                                                        selected?.value
                                                            ? Number(selected.value)
                                                            : null;


                                                    const nextFilters = {
                                                        ...formState,

                                                        itemId,

                                                        materialId: ""
                                                    };


                                                    setFormState(
                                                        nextFilters
                                                    );


                                                    await loadMaterials(
                                                        nextFilters
                                                    );


                                                    await fetchRfiLogs(
                                                        nextFilters
                                                    );
                                                }}
                                            />

                                        </div>

                                        {/* MATERIAL */}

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
                                                                String(formState.materialId)
                                                        ) || null
                                                        : null
                                                }

                                                onChange={async (selected) => {

                                                    const materialId =
                                                        selected?.value || "";


                                                    const nextFilters = {
                                                        ...formState,

                                                        materialId
                                                    };


                                                    setFormState(
                                                        nextFilters
                                                    );


                                                    await fetchRfiLogs(
                                                        nextFilters
                                                    );
                                                }}
                                            />

                                        </div>


                                    </>
                                )}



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
                                            colSpan={columns.length + 2}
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
                                <h3>RFI Details Preview</h3>
                                <div className="d-flex justify-center">
                                    <h3 style={{ gridColumn: 'span 1' }}>Request For Inspection (RFI)</h3>
                                </div>
                                <div className="form-row" style={{ display: 'flex', justifyContent: 'space-between' }}>
                                    <div className="form-fields">
                                        <label>Client:</label>
                                        <p>West Central Railway</p>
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

                                    <div className="form-fields">
                                        <label>Structure Type:</label>
                                        <p>{selectedInspection.structureType}</p>
                                    </div>
                                    <div className="form-fields">
                                        <label>Structure:</label>
                                        <p>{selectedInspection.structure}</p>
                                    </div>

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

                                    <div className="form-fields">
                                        <label>Rfi Description:</label>
                                        <p>{selectedInspection.rfiDescription}</p>
                                    </div>

                                    <div className="form-fields">
                                        <label>Type of Rfi:</label>
                                        <p>{selectedInspection.typeOfRfi}</p>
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
                                        <p>{selectedInspection.contractorRepresentative}</p>
                                    </div>

                                    <div className="form-fields">
                                        <label>Client Representative:</label>
                                        <p>{selectedInspection.clientRepresentative}</p>
                                    </div>

                                    <div className="form-fields">
                                        <label>Chainage:</label>
                                        <p>{selectedInspection.chainage}</p>
                                    </div>

                                    <div className="form-fields">
                                        <label>Proposed Inspection Date:</label>
                                        <p>{selectedInspection.proposedDateOfInspection}</p>
                                    </div>

                                    <div className="form-fields">
                                        <label>Contractor Inspected Date:</label>
                                        <p>{selectedInspection.conInspDate}</p>
                                    </div>



                                    <div className="form-fields">
                                        <label>Client Inspection Date:</label>
                                        <p>{selectedInspection.enggInspDate}</p>
                                    </div>

                                    <div className="form-fields">
                                        <label>Proposed Time:</label>
                                        <p>{selectedInspection.proposedInspectionTime}</p>
                                    </div>

                                    <div className="form-fields">
                                        <label>Contractor Inspection Time:</label>
                                        <p>{selectedInspection.conInspTime}</p>
                                    </div>


                                    <div className="form-fields">
                                        <label>Description:</label>
                                        <p>{selectedInspection.descriptionByContractor}</p>
                                    </div>


                                    <div className="form-fields">
                                        <label>Contractor Location:</label>
                                        <p>{selectedInspection.conLocation}</p>
                                    </div>
                                    <div className="form-fields">
                                        <label>Client Location:</label>
                                        <p>{selectedInspection.clientLocation}</p>
                                    </div>


                                    <div className="form-fields">
                                        <label>Inspection Test Type:</label>
                                        <p>{selectedInspection.typeOfTest}</p>
                                    </div>

                                    <div className="form-fields">
                                        <label>Test Report Approval By Inspector:</label>
                                        <p>{selectedInspection.testStatus}</p>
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

                                {Measurement && (<div className='previewTable-section'>
                                    <h3> Measurement Details</h3>
                                    <div className='measurements-table-prev'>
                                        <table>
                                            <thead>
                                                <tr>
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
                                                <tr>
                                                    <td>{Measurement.measurementType ?? "---"}</td>
                                                    <td>{Measurement.units ?? "---"}</td>
                                                    <td>{Measurement.l ?? "---"}</td>
                                                    <td>{Measurement.b ?? "---"}</td>
                                                    <td>{Measurement.h ?? "---"}</td>
                                                    <td>{Measurement.weight ?? "---"}</td>
                                                    <td>{Measurement.no ?? "---"}</td>
                                                    <td>{Measurement.totalQty ?? "---"}</td>
                                                </tr>
                                            </tbody>

                                        </table>

                                    </div>
                                </div>)
                                }
                                {checklistItems && checklistItems.length > 0 ? (
                                    checklistItems.map((group, idx) => (
                                        <div key={idx} className="previewTable-section">

                                            <h3>{group.enclosureName}</h3>

                                            <div style={{ marginBottom: "10px" }}>
                                                <strong>RFI Description:</strong>{" "}
                                                {group.rfiDescription || "---"}
                                            </div>

                                            {group.gradeOfConcrete && (
                                                <div style={{ marginBottom: "10px" }}>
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
                                    <p>No checklist items found.</p>
                                )}



                                <div className='previewTable-section'>
                                    <h3>Validation Status & Remarks</h3>
                                    <p><strong> Status:</strong> {selectedInspection.validationStatus || '---'}</p>
                                    <p><strong>Remarks:</strong> {selectedInspection.remarks || '---'}</p>
                                    {selectedInspection.validationComments !== null &&
                                        <p><strong>Comments:</strong> {selectedInspection.validationComments || '---'}</p>}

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
                                                const filename = att.fileName;         // ? coming from backend
                                                const description = att.description;   // ? coming from backend

                                                const extension = getExtension(filename);

                                                // ? dir should be "attachment" as per your backend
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
