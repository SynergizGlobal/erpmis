import axios from 'axios';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import ReactDOM from "react-dom";
import jsPDF from 'jspdf';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import autoTable from 'jspdf-autotable';
import "jspdf-autotable";
import styles from './Validation.css';
import Select from "react-select";
import { useParams, useLocation } from "react-router-dom";
import { API_BASE_URL } from "../../../config";
import viewIcon from "../../../assets/images/rfi/view.png";
import downloadIcon from "../../../assets/images/rfi/download-arrow.png"
import swrLogo from "../../../assets/images/rfi/swrlogo.png";
import CameraCapture from '../CameraCapture/CameraCapture';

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


const getExtension = (filename) => {
    return filename?.split('.').pop()?.toLowerCase();
};

// Formats the uploadedAt value returned by /get-details (string or epoch)
const formatUploadedAt = (value) => {
    if (value === null || value === undefined || value === "") return "";

    let date;

    //Java LocalDateTime serialised as [y, m, d, h, mi, s, nanos] or "2026,12,17,14,24,58,565696000"
    const parts = Array.isArray(value)
        ? value
        : typeof value === "string" && /^\d{4}(,\d+){1,6}$/.test(value.trim())
            ? value.trim().split(",")
            : null;

    if (parts) {
        const [y, mo = 1, d = 1, h = 0, mi = 0, s = 0, nano = 0] = parts.map(Number);
        date = new Date(y, mo - 1, d, h, mi, s, Math.floor(nano / 1e6));
    } else {
        date = new Date(value);
    }

    if (Number.isNaN(date.getTime())) return String(value);

    const pad = (n) => String(n).padStart(2, "0");
    const hours12 = date.getHours() % 12 || 12;
    const ampm = date.getHours() >= 12 ? "PM" : "AM";

    // e.g. 17-12-2026 02:24 PM
    return `${pad(date.getDate())}-${pad(date.getMonth() + 1)}-${date.getFullYear()} ${pad(hours12)}:${pad(date.getMinutes())} ${ampm}`;
};

// Same colour convention that was used inline in the table
const getActionColor = (action) =>
    action === "APPROVED" ? "green" : action === "REJECTED" ? "red" : "blue";

const MAX_COMMENT_LENGTH = 500;

/* ============================================================
   Validation supporting-file description
   - up to 50 chars shown in full
   - longer text is cut with "..." and a "Show more" popup
   ============================================================ */
const VALIDATION_DESC_LIMIT = 50;

const ValidationFileDescription = ({ title, text }) => {
    const [showPopup, setShowPopup] = useState(false);

    const desc = (text || "").trim();
    if (!desc) return null;

    const isLong = desc.length > VALIDATION_DESC_LIMIT;

    return (
        <>
            <div style={{ fontSize: "12px", color: "#555", textAlign: "left", wordBreak: "break-word", whiteSpace: "pre-wrap", marginTop: "4px" }}>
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
                        onClick={() => setShowPopup(false)}
                        style={{
                            position: "fixed",
                            inset: 0,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            padding: "16px",
                            boxSizing: "border-box",
                            background: "rgba(0, 0, 0, 0.5)",
                            zIndex: 2000000
                        }}
                    >
                        <div
                            onClick={(e) => e.stopPropagation()}
                            style={{
                                display: "flex",
                                flexDirection: "column",
                                width: "500px",
                                maxWidth: "90vw",
                                maxHeight: "80vh",
                                boxSizing: "border-box",
                                background: "#fff",
                                padding: "20px",
                                borderRadius: "12px",
                                boxShadow: "0 5px 25px rgba(0, 0, 0, 0.3)",
                                textAlign: "left"
                            }}
                        >
                            <h2 style={{ margin: "0 0 12px", fontSize: "18px", wordBreak: "break-all" }}>
                                {title || "File Description"}
                            </h2>

                            <p style={{ flex: "1 1 auto", minHeight: 0, overflowY: "auto", margin: "0 0 16px", whiteSpace: "pre-wrap", overflowWrap: "anywhere", lineHeight: 1.6 }}>
                                {desc}
                            </p>

                            <div style={{ display: "flex", justifyContent: "flex-end" }}>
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

const formatFileSize = (bytes) => {
    if (!bytes && bytes !== 0) return "";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};
export default function Validation() {
    const [selectedInspection, setSelectedInspection] = useState(null);

    const [message, setMessage] = useState('');

	const { id } = useParams();


    const [editModeList, setEditModeList] = useState([]);
    const [checklistItems, setChecklistItems] = useState([]);
    const [enclosures, setEnclosures] = useState([]);
    const [Measurement, setMeasurement] = useState([]);
    const [measurementBoqDetails, setMeasurementBoqDetails] = useState([]);
    const [workDetails, setWorkDetails] = useState([]);
    const [materialDetails, setMaterialDetails] = useState([]);
    const [validationList, setValidationList] = useState([]);
    const [rfiList, setRfiList] = useState([]);
    const [remarksList, setRemarksList] = useState([]);
    const [statusList, setStatusList] = useState([]);
    const [commentsList, setCommentList] = useState({});
    const [submittingList, setSubmittingList] = useState({});

    /* ---------------- Validation popup state ---------------- */
    // { rfi, idx } of the row being validated, or null when closed
    const [validationPopup, setValidationPopup] = useState(null);
    const [siteImages, setSiteImages] = useState([]);
    const [validationFiles, setValidationFiles] = useState([]);
    const [attachmentsLoading, setAttachmentsLoading] = useState(false);
    const [attachmentMsg, setAttachmentMsg] = useState(null); // { type, text }
    const [uploadingImages, setUploadingImages] = useState(false);
    const [uploadingFiles, setUploadingFiles] = useState(false);
    const [deletingKey, setDeletingKey] = useState(null); // e.g. "image-12"
    const [fileDescription, setFileDescription] = useState("");
    const [popupTouched, setPopupTouched] = useState(false);
    const [descriptionTouched, setDescriptionTouched] = useState(false);
    const [validationDetails, setValidationDetails] = useState(null); // RFI details from /get-details
    const [pendingImages, setPendingImages] = useState([]); // selected, not uploaded yet
    const [pendingFiles, setPendingFiles] = useState([]);   // selected, not uploaded yet
    const [showCamera, setShowCamera] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(null); // { kind, id }
    const [decisionError, setDecisionError] = useState("");
    const [commentError, setCommentError] = useState(false);
    const [pageToast, setPageToast] = useState(null); // { type, text }
    const pendingIdRef = useRef(0);
    const [dragKind, setDragKind] = useState(null); // "image" | "file" while dragging over a drop zone
    const pendingImagesRef = useRef(null);
    const pendingFilesRef = useRef(null);

    // bring the "ready to upload" panel (with its Upload button) into view as soon as something is selected
    const hasPendingImages = pendingImages.length > 0;
    const hasPendingFiles = pendingFiles.length > 0;

    useEffect(() => {
        if (hasPendingImages) {
            pendingImagesRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
    }, [hasPendingImages]);

    useEffect(() => {
        if (hasPendingFiles) {
            pendingFilesRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
    }, [hasPendingFiles]);

    // auto-hide the success / error toast
    useEffect(() => {
        if (!pageToast) return;
        const timer = setTimeout(() => setPageToast(null), 6000);
        return () => clearTimeout(timer);
    }, [pageToast]);
    const siteImageInputRef = useRef(null);
    const supportFileInputRef = useRef(null);
    const attachmentsReqId = useRef(0);
	
	
//	const userRole = localStorage.getItem("userRoleNameFk")?.toLowerCase();
//	const userType = localStorage.getItem("userTypeFk")?.toLowerCase();
//	const designation = localStorage.getItem("designation")?.toLowerCase();
//	const department = localStorage.getItem("departmentFk")?.toLowerCase();
//	const isITAdmin = userRole === 'it admin';
//	const isDyHOD = userType === "dyhod";


	const [isValidator, setIsValidator] = useState(false);
	

	const canValidate = isValidator;
	const isReadOnlyUser = !isValidator;
	
    const [formState, setFormState] = useState({
        rfiCategory: "",
        projectId: "",
        contractId: ""
    });
	
	const location = useLocation();
	
	const [dashboardFilterStatus, setDashboardFilterStatus] = useState(
	    Array.isArray(location.state?.filterStatus)
	        ? location.state.filterStatus
	        : []
	);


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


    const EMPTY_FILTERS = {
        rfiCategory: "",
        projectId: "",
        contractId: ""
    };

    /* ------------------------------------------------------------------
     * ALL rows of the page, loaded ONCE from /getRfiValidations
     * (dashboard status filter already applied).
     * Table rows + dropdown options are derived from this list only -
     * changing a dropdown never calls the API again.
     * ------------------------------------------------------------------ */
    const [allRows, setAllRows] = useState([]);

    // id -> full display name, used only as dropdown labels
    const [projectLabels, setProjectLabels] = useState({});
    const [contractLabels, setContractLabels] = useState({});

    /* ------------------------------------------------------------------
     * Dashboard status filter
     * ------------------------------------------------------------------ */
    const applyDashboardFilter = (rows = []) => {
        if (dashboardFilterStatus.includes("VALIDATION_PENDING")) {
            return rows.filter(item =>
                item.rfiStatus === "VALIDATION_PENDING" &&
                (item.status == null || item.status.trim() === "")
            );
        }

        if (dashboardFilterStatus.length > 0) {
            return rows.filter(item =>
                dashboardFilterStatus.includes(item.rfiStatus)
            );
        }

        return rows;
    };

    /* ------------------------------------------------------------------
     * Client-side filter matching
     *
     * The table rows carry the IDs in projectName / contractName
     * (e.g. "P01", "P01EN01"), so they are matched with the dropdown
     * option VALUES (projectId / contractId).
     * `ignoreKey` skips one filter - used so a dropdown still lists
     * its sibling options while it has a selection.
     * ------------------------------------------------------------------ */
    const rowMatchesFilters = (row, filters, ignoreKey = null) => {
        if (
            ignoreKey !== "rfiCategory" &&
            filters.rfiCategory &&
            row.rfiCategory !== filters.rfiCategory
        ) {
            return false;
        }

        if (
            ignoreKey !== "projectId" &&
            filters.projectId &&
            row.projectName !== filters.projectId
        ) {
            return false;
        }

        if (
            ignoreKey !== "contractId" &&
            filters.contractId &&
            row.contractName !== filters.contractId
        ) {
            return false;
        }

        return true;
    };

    const buildOptions = (ignoreKey, field, labels = {}) => {
        const values = new Set();

        allRows.forEach(row => {
            if (row[field] && rowMatchesFilters(row, formState, ignoreKey)) {
                values.add(row[field]);
            }
        });

        return Array.from(values)
            .map(value => ({
                value,
                label: labels[value] || value
            }))
            .sort((a, b) => String(a.label).localeCompare(String(b.label)));
    };

    // Dropdown options = only what exists in the (dashboard-filtered) table data
    const rfiCategoryOptions = useMemo(
        () => buildOptions("rfiCategory", "rfiCategory"),
        [allRows, formState]
    );

    const projectOptions = useMemo(
        () => buildOptions("projectId", "projectName", projectLabels),
        [allRows, formState, projectLabels]
    );

    const contractOptions = useMemo(
        () => buildOptions("contractId", "contractName", contractLabels),
        [allRows, formState, contractLabels]
    );

    /* ------------------------------------------------------------------
     * Show rows in the table - no API call
     * ------------------------------------------------------------------ */
    const applyTableFilters = (rows, filters) => {

        const data = rows.filter(row =>
            rowMatchesFilters(row, filters)
        );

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

        setMessage(
            data.length === 0 ? "No RFI validations found." : ""
        );
    };

    /*
     * Apply a changed dropdown. If the combination no longer matches
     * any row, the other dropdowns are cleared so the table is never
     * empty because of a stale selection.
     */
    const commitFilters = (updatedFilters, changedKey) => {

        let finalFilters = updatedFilters;

        if (!allRows.some(row => rowMatchesFilters(row, updatedFilters))) {
            finalFilters = {
                ...EMPTY_FILTERS,
                [changedKey]: updatedFilters[changedKey]
            };
        }

        setFormState(finalFilters);
        applyTableFilters(allRows, finalFilters);
    };


    /* ------------------------------------------------------------------
     * The ONLY call to /getRfiValidations: page load, and refresh after
     * a validation is submitted.
     * ------------------------------------------------------------------ */
    const fetchValidations = async (filters = formState) => {

        try {

            setMessage("Loading RFI validations...");

            const payload = buildFilterPayload(EMPTY_FILTERS);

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

            const responseData = Array.isArray(res.data)
                ? res.data
                : [];

            // Apply dashboard status filter, keep the full list
            const rows = applyDashboardFilter(responseData);

            setAllRows(rows);

            // Show it in the table (re-applying any selected dropdowns)
            applyTableFilters(rows, filters);

        } catch (err) {

            console.error(
                "Error fetching RFI validations:",
                err
            );

            setAllRows([]);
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


    /*
     * Full project / contract names used only as dropdown labels.
     * Called once on page load. If these fail the dropdowns simply
     * show the ids (e.g. "P01").
     */
    const loadFilterLabels = async () => {

        const body = buildFilterPayload(EMPTY_FILTERS);

        const config = {
            withCredentials: true,
            headers: {
                "Content-Type": "application/json",
                Accept: "application/json"
            }
        };

        const [projectRes, contractRes] = await Promise.allSettled([
            axios.post(`${API_BASE_URL}/api/validation/filter-project`, body, config),
            axios.post(`${API_BASE_URL}/api/validation/filter-contract`, body, config)
        ]);

        if (projectRes.status === "fulfilled" && Array.isArray(projectRes.value.data)) {
            setProjectLabels(
                Object.fromEntries(
                    projectRes.value.data.map(item => [item.projectId, item.projectName])
                )
            );
        }

        if (contractRes.status === "fulfilled" && Array.isArray(contractRes.value.data)) {
            setContractLabels(
                Object.fromEntries(
                    contractRes.value.data.map(item => [item.contractId, item.contractName])
                )
            );
        }
    };


    // Page load - runs once (guard also stops the StrictMode double call)
    const didInitialLoad = useRef(false);

    useEffect(() => {

        if (didInitialLoad.current) return;
        didInitialLoad.current = true;

        loadFilterLabels();
        fetchValidations(EMPTY_FILTERS);

    }, []);


    const handleClearFilters = () => {

        setFormState(EMPTY_FILTERS);

        setSearchText("");

        applyTableFilters(allRows, EMPTY_FILTERS);
    };

    const updateRemark = (idx, value) => {
        setRemarksList(prev => prev.map((item, i) => i === idx ? value : item));
    };


    const [submittedList, setSubmittedList] = useState([]);

    const submitValidation = async (rfi, idx, actionTaken) => {
        const remarks = (remarksList[idx] || "").trim();
        const comment = (commentsList[idx] || "").trim();

        setDecisionError("");
        setCommentError(false);

        // validation messages are shown inside the popup (no browser alerts)
        if (!remarks) {
            setDecisionError("Please select a remark before submitting.");
            return;
        }

        if (!actionTaken) {
            setDecisionError("Please select a status before submitting.");
            return;
        }

        if (actionTaken === "REJECTED" && !comment) {
            setCommentError(true);
            setDecisionError("Please enter a comment before rejecting.");
            return;
        }

        if (actionTaken === "Returned_For_Clarification" && !comment) {
            setCommentError(true);
            setDecisionError("Please enter a comment for clarification.");
            return;
        }

        try {
            // show submitting
            setSubmittingList(prev => ({ ...prev, [idx]: true }));

            // allow UI to render "Submitting..."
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

            // close the popup, show a toast, refresh the table
            resetPopupState();
            setPageToast({
                type: "success",
                text:
                    typeof response.data === "string" && response.data
                        ? response.data
                        : "Validation submitted successfully."
            });
            fetchValidations();

        } catch (err) {
            console.error("Validation error:", err);
            setDecisionError(
                getApiErrorMessage(err, "Failed to validate RFI. Please try again.")
            );
        } finally {
            setSubmittingList(prev => ({ ...prev, [idx]: false }));
        }
    };


    /* ------------------------------------------------------------------
     * Validation popup - details, attachments (site images / file attachments)
     * ------------------------------------------------------------------ */
    const getApiErrorMessage = (err, fallback) =>
        err?.response?.data?.message ||
        (typeof err?.response?.data === "string" ? err.response.data : "") ||
        fallback;

    const revokePreviews = (list) =>
        list.forEach(item => item.previewUrl && URL.revokeObjectURL(item.previewUrl));

    // Closes the popup and clears everything that belongs to it
    const resetPopupState = () => {
        attachmentsReqId.current++;
        revokePreviews(pendingImages);

        setValidationPopup(null);
        setValidationDetails(null);
        setSiteImages([]);
        setValidationFiles([]);
        setPendingImages([]);
        setPendingFiles([]);
        setAttachmentMsg(null);
        setDecisionError("");
        setCommentError(false);
        setFileDescription("");
        setDescriptionTouched(false);
        setPopupTouched(false);
        setConfirmDelete(null);
        setShowCamera(false);
        setAttachmentsLoading(false);
    };

    const fetchAttachments = async (validationId, { showLoader = true } = {}) => {
        if (!validationId) return;

        const reqId = ++attachmentsReqId.current;

        try {
            if (showLoader) setAttachmentsLoading(true);

            const res = await axios.get(
                `${API_BASE_URL}/api/validation/get-details`,
                {
                    params: { validationId },
                    withCredentials: true,
                    headers: { Accept: "application/json" }
                }
            );

            // ignore a stale response (popup closed / another RFI opened)
            if (reqId !== attachmentsReqId.current) return;

            const data = res.data?.data || {};

            setValidationDetails({
                rfiNumber: data.rfiNumber,
                rfiCategory: data.rfiCategory,
                projectName: data.projectName,
                contractName: data.contractName,
                rfiReOpened: data.rfiReOpened,
                reopenReason: data.reopenReason
            });
            setSiteImages(Array.isArray(data.siteImages) ? data.siteImages : []);
            setValidationFiles(Array.isArray(data.files) ? data.files : []);
        } catch (err) {
            if (reqId !== attachmentsReqId.current) return;

            console.error("Error fetching validation attachments:", err);
            setSiteImages([]);
            setValidationFiles([]);
            setAttachmentMsg({
                type: "error",
                text: getApiErrorMessage(
                    err,
                    "Unable to load existing attachments. You can still continue with the validation."
                )
            });
        } finally {
            if (reqId === attachmentsReqId.current) setAttachmentsLoading(false);
        }
    };

    const openValidationPopup = (rfi, idx) => {
        if (!canValidate) return;

        resetPopupState();
        setValidationPopup({ rfi, idx });

        fetchAttachments(rfi.longRfiValidateId);
    };

    const closeValidationPopup = () => {
        // never close while the validation is being submitted
        if (validationPopup && submittingList[validationPopup.idx]) return;

        resetPopupState();
    };

    /* ---------------- selecting (staging) - nothing is uploaded yet ---------------- */

    const addPendingImages = (files) => {
        setAttachmentMsg(null);

        const images = files.filter(file => file.type && file.type.startsWith("image/"));

        if (images.length !== files.length) {
            setAttachmentMsg({ type: "error", text: "Only image files can be added as site images." });
        }

        if (images.length === 0) return;

        setPendingImages(prev => [
            ...prev,
            ...images.map(file => ({
                id: ++pendingIdRef.current,
                file,
                previewUrl: URL.createObjectURL(file)
            }))
        ]);
    };

    const handleSiteImagesSelected = (e) => {
        const selected = Array.from(e.target.files || []);
        e.target.value = ""; // allow selecting the same file again

        if (selected.length > 0) addPendingImages(selected);
    };

    const handleCameraCapture = async (dataUrl) => {
        setShowCamera(false);

        try {
            const blob = await (await fetch(dataUrl)).blob();
            const file = new File([blob], `site_image_${Date.now()}.jpg`, {
                type: blob.type || "image/jpeg"
            });
            addPendingImages([file]);
        } catch (err) {
            console.error("Camera capture error:", err);
            setAttachmentMsg({ type: "error", text: "Unable to use the captured photo. Please try again." });
        }
    };

    const addPendingFiles = (files) => {
        if (files.length === 0) return;

        setAttachmentMsg(null);
        setPendingFiles(prev => [
            ...prev,
            ...files.map(file => ({ id: ++pendingIdRef.current, file }))
        ]);
    };

    const handleSupportFilesSelected = (e) => {
        const selected = Array.from(e.target.files || []);
        e.target.value = "";

        addPendingFiles(selected);
    };

    const clearPending = (kind) => {
        if (kind === "image") {
            revokePreviews(pendingImages);
            setPendingImages([]);
        } else {
            setPendingFiles([]);
            setFileDescription("");
            setDescriptionTouched(false);
        }
    };

    // drag & drop onto the drop zones
    const handleDragOver = (kind, e) => {
        e.preventDefault();
        if (dragKind !== kind) setDragKind(kind);
    };

    const handleDrop = (kind, e) => {
        e.preventDefault();
        setDragKind(null);

        if (isSubmittingNow()) return;

        const dropped = Array.from(e.dataTransfer?.files || []);
        if (dropped.length === 0) return;

        if (kind === "image") addPendingImages(dropped);
        else addPendingFiles(dropped);
    };

    const isSubmittingNow = () =>
        !!(validationPopup && submittingList[validationPopup.idx]);

    const removePending = (kind, id) => {
        if (kind === "image") {
            setPendingImages(prev => {
                const removed = prev.find(item => item.id === id);
                if (removed) revokePreviews([removed]);
                return prev.filter(item => item.id !== id);
            });
        } else {
            setPendingFiles(prev => prev.filter(item => item.id !== id));
        }
    };

    /* ---------------- uploading the selected items ---------------- */

    const uploadPendingImages = async () => {
        if (!validationPopup || pendingImages.length === 0) return;

        const { rfi } = validationPopup;

        try {
            setUploadingImages(true);
            setAttachmentMsg(null);

            const formData = new FormData();
            formData.append("validationId", rfi.longRfiValidateId);
            formData.append("rfiId", rfi.longRfiId);
            pendingImages.forEach(item => formData.append("files", item.file));

            const res = await axios.post(
                `${API_BASE_URL}/api/validation/upload-site-img`,
                formData,
                { withCredentials: true, headers: { Accept: "application/json" } }
            );

            revokePreviews(pendingImages);
            setPendingImages([]);
            setAttachmentMsg({
                type: "success",
                text: res.data?.message || "Site images uploaded successfully."
            });

            await fetchAttachments(rfi.longRfiValidateId, { showLoader: false });
        } catch (err) {
            console.error("Site image upload error:", err);
            setAttachmentMsg({
                type: "error",
                text: getApiErrorMessage(err, "Failed to upload site images.")
            });
        } finally {
            setUploadingImages(false);
        }
    };

    const uploadPendingFiles = async () => {
        if (!validationPopup || pendingFiles.length === 0) return;

        // description is mandatory for file attachments
        if (!fileDescription.trim()) {
            setDescriptionTouched(true);
            setAttachmentMsg({ type: "error", text: "Please enter a description before uploading files." });
            return;
        }

        const { rfi } = validationPopup;

        try {
            setUploadingFiles(true);
            setAttachmentMsg(null);

            const formData = new FormData();
            formData.append("validationId", rfi.longRfiValidateId);
            formData.append("rfiId", rfi.longRfiId);
            pendingFiles.forEach(item => formData.append("files", item.file));
            formData.append("description", fileDescription.trim());

            const res = await axios.post(
                `${API_BASE_URL}/api/validation/upload-file`,
                formData,
                { withCredentials: true, headers: { Accept: "application/json" } }
            );

            setPendingFiles([]);
            setFileDescription("");
            setDescriptionTouched(false);
            setAttachmentMsg({
                type: "success",
                text: res.data?.message || "File attachments uploaded successfully."
            });

            await fetchAttachments(rfi.longRfiValidateId, { showLoader: false });
        } catch (err) {
            console.error("File attachment upload error:", err);
            setAttachmentMsg({
                type: "error",
                text: getApiErrorMessage(err, "Failed to upload file attachments.")
            });
        } finally {
            setUploadingFiles(false);
        }
    };

    /* ---------------- deleting uploaded items (confirmation is inline in the popup) ---------------- */

    const deleteAttachment = async (kind, id) => {
        if (!validationPopup) return;

        const isImage = kind === "image";
        const { rfi } = validationPopup;

        try {
            setConfirmDelete(null);
            setDeletingKey(`${kind}-${id}`);
            setAttachmentMsg(null);

            const res = await axios.delete(
                `${API_BASE_URL}/api/validation/${isImage ? "site-img-delete" : "file-delete"}`,
                {
                    params: { id },
                    withCredentials: true,
                    headers: { Accept: "application/json" }
                }
            );

            setAttachmentMsg({
                type: "success",
                text: res.data?.message || (isImage ? "Site image deleted." : "File deleted.")
            });

            await fetchAttachments(rfi.longRfiValidateId, { showLoader: false });
        } catch (err) {
            console.error("Attachment delete error:", err);
            setAttachmentMsg({
                type: "error",
                text: getApiErrorMessage(err, `Failed to delete ${isImage ? "site image" : "file"}.`)
            });
        } finally {
            setDeletingKey(null);
        }
    };

    // Authenticated view: fetch as a blob (session cookie is sent) and open it in a new tab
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
            setAttachmentMsg({
                type: "error",
                text: "Unable to open the file. Please try again."
            });
        }
    };

    // Approve / Reject / Rectify all go through the existing submitValidation()
    const handleDecision = (actionTaken) => {
        if (!validationPopup) return;

        setPopupTouched(true);
        setDecisionError("");

        // selected items that were never uploaded would be silently lost
        if (pendingImages.length > 0 || pendingFiles.length > 0) {
            setDecisionError(
                "You have selected images/files that are not uploaded yet. Upload or remove them before submitting."
            );
            return;
        }

        submitValidation(validationPopup.rfi, validationPopup.idx, actionTaken);
    };




	const fetchPreview = (rfiId, validationId) => {
	    axios.get(
	        `${API_BASE_URL}/api/validation/getRfiReportDetail/${rfiId}/${validationId}`,
	        {
	            headers: {
	                'Content-Type': 'application/json',
	                'Accept': 'application/json'
	            },
	            withCredentials: true
	        }
	    )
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
                "Eastern Railway",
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
			    statusText === "Deleted" || statusText === "Rejected"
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


            autoTable(doc, {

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
                    "Authority Engineer",
                    inspection.engineerAuthority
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
                    "RFI Category",
                    inspection.rfiCategory
                ],
				
				...(inspection.rfiCategory === "MATERIAL"
				    ? [
				        [
				            "Material",
				            inspection.material || "-"
				        ],
				        [
				            "Test Names",
				            inspection.materialTestNames || "-"
				        ]
				    ]
				    : []),

                [
                    "Enclosures",
                    inspection.enclosures
                ],
				
				[
				    "RFI Description",
				    inspection.rfiDescription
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
				    "RFI Description by Contractor",
				    inspection.descriptionByContractor
				],
				
				[
				    "Contractor inspection comments",
				    inspection.conInspRemarks
				],
				
				[
				    "Engineer inspection comments",
				    inspection.enggInspRemarks
				],


				[
				    "Reason for Clearing RFI from Activity",
				    inspection.clearActualsRejectedReason
				],
				[
				    "Cleared from Activity By",
				    inspection.clearActualsRejectedUserName
				],
				[
				    "Reason for Reopen",
				    inspection.reopenedReason
				],
				[
				    "Reopened By",
				    inspection.reopenedBy
				]

            ].filter(([label, value]) => {
                const optionalRows = [
                    "Reason for Clearing RFI from Activity",
                    "Cleared from Activity By",
                    "Reason for Reopen",
                    "Reopened By"
                ];

                if (!optionalRows.includes(label)) return true;

                return !(
                    value === null ||
                    value === undefined ||
                    String(value).trim() === ""
                );
            }).map(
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

            // ---------- helpers (validation section only) ----------

            const ensureSpace = (needed) => {
                if (y + needed > pageHeight - bottomMargin) {
                    doc.addPage();
                    y = margin;
                }
            };

            const printLine = (text, { bold = false, size = 9, indent = 3 } = {}) => {
                doc.setFont(undefined, bold ? "bold" : "normal");
                doc.setFontSize(size);

                const lines = doc.splitTextToSize(
                    String(text),
                    pageWidth - 2 * margin - indent
                );
                const lineHeight = size * 0.42;

                ensureSpace(lines.length * lineHeight + 3);
                doc.text(lines, margin + indent, y + 3);
                y += lines.length * lineHeight + 2;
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
                    doc.addImage(
                        dataUrl,
                        getImageFormat(dataUrl),
                        margin + 3,
                        y,
                        w,
                        h
                    );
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

            if (historyRows.length === 0) {
                doc.setFont(undefined, "normal");
                doc.setFontSize(9);
                doc.text("No validation history found.", margin + 3, y + 2);
                y += 8;
            }

            // ---------- one block per validation ----------

            let needNewPage = false;

            for (let i = 0;i < historyRows.length;i++) {
                const item = historyRows[i] || {};
                const total = historyRows.length;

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
                        safe(item.status).replaceAll("_", " ")
                    ]],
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
			        Array.isArray(measurements)
			            ? measurements.length > 0
			            : true
			    )
			) {
			    const measurementArray = Array.isArray(measurements)
			        ? measurements
			        : [measurements];

			    // Show Bill Item only for WORK RFIs when at least one row has a value.
			    const hasBillItem = isWork && measurementArray.some(
			        m => m.billItem?.trim()
			    );

			    doc.setFont(undefined, "bold");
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

			    // Component, Element and Activity are applicable only to WORK RFIs.
			    const measurementHeaders = [
			        ...(isWork ? ["Component", "Element", "Activity", "Description"] : []),
			        ...(hasBillItem ? ["Bill Item"] : []),
			        "Type",
			        "Units",
			        "Length",
			        "Breadth",
			        "Height",
			        "Weight",
			        "Count",
			        "Total Quantity"
			    ];

			    autoTable(doc, {
			        startY: y,
			        head: [measurementHeaders],
			        body: measurementArray.map(m => [
			            ...(isWork ? [
			                safe(m.component),
			                safe(m.element),
			                safe(m.activityName),
			                safe(m.description)
			            ] : []),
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
			        theme: "grid",
			        styles: {
			            fontSize: 9,
			            cellPadding: 2,
			            overflow: "linebreak",
			            valign: "middle"
			        },
			        headStyles: {
			            fillColor: [0, 102, 153],
			            textColor: 255,
			            fontStyle: "bold"
			        },
			        margin: {
			            left: margin,
			            right: margin
			        }
			    });

			    y = (
			        doc.lastAutoTable?.finalY || y
			    ) + 10;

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
                externalPdfBlobs,
                validationInserts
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
                res.data.measurementDetails || [],
                res.data.workDetails || [],
                res.data.materialDetails || [],
                Array.isArray(res.data.validationList) ? res.data.validationList : [],
                res.data.measurementBoqDetails || []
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
                validationList,
                measurementBoqDetails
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
                validationList,
                measurementBoqDetails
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
			    {dashboardFilterStatus.includes("VALIDATION_PENDING")
			        ? "VALIDATION PENDING RFIs"
			        : "RFI VALIDATION"}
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

                                // No API call - options and table come from the loaded list
                                commitFilters(updatedFilters, "rfiCategory");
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

                                // No API call - options and table come from the loaded list
                                commitFilters(updatedFilters, "projectId");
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

                                // No API call - options and table come from the loaded list
                                commitFilters(updatedFilters, "contractId");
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
                                        // Final action is shown only for validated rows
                                        const showFinalAction = isReadOnlyUser ? !!action : !!isValidated;

                                        return (
                                            <tr key={globalIndex}>
                                                <td>{rfi.rfiCategory}</td>
                                                <td>{rfi.stringRfiId}</td>

                                                <td>
                                                    <button
                                                        className="btn btn-transparent"
														onClick={() =>
														    fetchPreview(
														        rfi.longRfiId,
														        rfi.longRfiValidateId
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
                                                    {showFinalAction && remarks?.trim() ? remarks : "-"}
                                                </td>

                                                <td style={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                                                    {showFinalAction && comments?.trim() ? comments : "-"}
                                                </td>

                                                <td>
                                                    {showFinalAction ? (
                                                        <span
                                                            style={{
                                                                color: getActionColor(action),
                                                                fontWeight: "bold",
                                                            }}
                                                        >
                                                            {action}
                                                        </span>
                                                    ) : isReadOnlyUser ? (
                                                        <span style={{ color: "#999" }}>
                                                            Validation Pending
                                                        </span>
                                                    ) : submittingList[globalIndex] ? (
                                                        <span style={{ fontWeight: "bold", color: "#555" }}>
                                                            Submitting...
                                                        </span>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            className="validate-open-btn"
                                                            onClick={() => openValidationPopup(rfi, globalIndex)}
                                                        >
                                                            Validate
                                                        </button>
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






            {pageToast && (
                <div className={`vm-toast vm-toast-${pageToast.type}`} role="status">
                    <span>{pageToast.text}</span>
                    <button type="button" onClick={() => setPageToast(null)} aria-label="Dismiss message">
                        &times;
                    </button>
                </div>
            )}

            {validationPopup && canValidate && (() => {
                const { rfi: vRfi, idx: vIdx } = validationPopup;
                const isSubmitting = !!submittingList[vIdx];
                const vRemarks = remarksList[vIdx] || "";
                const vComment = commentsList[vIdx] || "";
                const attachmentBusy = uploadingImages || uploadingFiles || !!deletingKey;
                const controlsLocked = isSubmitting;

                const remarkMissing = popupTouched && !vRemarks.trim();
                const descriptionMissing = descriptionTouched && !fileDescription.trim();

                // RFI details come from /get-details; the table row is only a fallback while loading
                const d = validationDetails || {};
                const rfiNumber = d.rfiNumber || vRfi.stringRfiId || "-";
                const rfiCategory = d.rfiCategory || vRfi.rfiCategory || "-";
                const projectLabel =
                    d.projectName || projectLabels[vRfi.projectName] || vRfi.projectName || "-";
                const contractLabel =
                    d.contractName || contractLabels[vRfi.contractName] || vRfi.contractName || "-";
                const isReopened =
                    d.rfiReOpened === true || d.rfiReOpened === false
                        ? d.rfiReOpened
                        : vRfi.isRfiReOpened === true;
                const reopenReason = (d.reopenReason || "").trim();

                const renderAttachmentActions = (kind, id) => {
                    const isConfirming = confirmDelete?.kind === kind && confirmDelete?.id === id;

                    if (isConfirming) {
                        return (
                            <>
                                <span className="vm-confirm-text">Delete?</span>
                                <button
                                    type="button"
                                    className="vm-btn-delete"
                                    onClick={() => deleteAttachment(kind, id)}
                                    disabled={attachmentBusy || controlsLocked}
                                >
                                    Yes
                                </button>
                                <button
                                    type="button"
                                    className="vm-btn-view"
                                    onClick={() => setConfirmDelete(null)}
                                >
                                    No
                                </button>
                            </>
                        );
                    }

                    return (
                        <>
                            <button
                                type="button"
                                className="vm-btn-view"
                                onClick={() => viewAttachment(kind, id)}
                            >
                                View
                            </button>
                            <button
                                type="button"
                                className="vm-btn-delete"
                                onClick={() => setConfirmDelete({ kind, id })}
                                disabled={attachmentBusy || controlsLocked}
                            >
                                {deletingKey === `${kind}-${id}` ? "Deleting..." : "Delete"}
                            </button>
                        </>
                    );
                };

                return (
                    <>
                        <div className="validate-modal-overlay" onClick={closeValidationPopup}>
                            <div
                                className="validate-modal"
                                role="dialog"
                                aria-modal="true"
                                aria-labelledby="validate-modal-title"
                                onClick={(e) => e.stopPropagation()}
                            >
                                {/* ---------- Header ---------- */}
                                <div className="validate-modal-header">
                                    <h3 id="validate-modal-title">Validate RFI</h3>
                                    <button
                                        type="button"
                                        className="validate-modal-close"
                                        onClick={closeValidationPopup}
                                        disabled={isSubmitting}
                                        aria-label="Close"
                                        title={isSubmitting ? "Submitting, please wait" : "Close"}
                                    >
                                        &times;
                                    </button>
                                </div>

                                <div className="validate-modal-body">

                                    {/* ---------- A / B. RFI details + reopened indicator ---------- */}
                                    <section className="vm-section">
                                        <div className="vm-section-title">
                                            <span>RFI Details</span>
                                            {isReopened && (
                                                <span
                                                    className="reopened-badge"
                                                    title="This RFI was reopened and needs to be validated again"
                                                >
                                                    ↻ RFI REOPENED
                                                </span>
                                            )}
                                        </div>
                                        <div className="vm-details-grid">
                                            <div className="vm-detail">
                                                <span className="vm-label">RFI ID</span>
                                                <span className="vm-value">{rfiNumber}</span>
                                            </div>
                                            <div className="vm-detail">
                                                <span className="vm-label">RFI Category</span>
                                                <span className="vm-value">{rfiCategory}</span>
                                            </div>
                                            <div className="vm-detail vm-detail-full">
                                                <span className="vm-label">Project Name</span>
                                                <span className="vm-value">{projectLabel}</span>
                                            </div>
                                            <div className="vm-detail vm-detail-full">
                                                <span className="vm-label">Contract Name</span>
                                                <span className="vm-value">{contractLabel}</span>
                                            </div>
                                            {isReopened && (
                                                <div className="vm-detail vm-detail-full vm-detail-reopen">
                                                    <span className="vm-label">Reopen Reason</span>
                                                    <span className="vm-value">{reopenReason || "-"}</span>
                                                </div>
                                            )}
                                        </div>
                                    </section>

                                    {attachmentMsg && (
                                        <div className={`vm-message vm-message-${attachmentMsg.type}`} role="status">
                                            <span>{attachmentMsg.text}</span>
                                            <button
                                                type="button"
                                                onClick={() => setAttachmentMsg(null)}
                                                aria-label="Dismiss message"
                                            >
                                                &times;
                                            </button>
                                        </div>
                                    )}

                                    {/* ---------- C. Site images ---------- */}
                                    <section className="vm-section">
                                        <div className="vm-section-title">
                                            <span>
                                                Site Images <span className="vm-count">{siteImages.length}</span>
                                            </span>
                                        </div>

                                        <div
                                            className={`vm-dropzone${dragKind === "image" ? " vm-dropzone-active" : ""}`}
                                            onDragOver={(e) => handleDragOver("image", e)}
                                            onDragLeave={() => setDragKind(null)}
                                            onDrop={(e) => handleDrop("image", e)}
                                        >
                                            <div className="vm-dropzone-icon" aria-hidden="true">🖼️</div>
                                            <div className="vm-dropzone-text">
                                                Drag &amp; drop images here, or pick them below
                                            </div>
                                            <div className="vm-title-actions">
                                                <button
                                                    type="button"
                                                    className="vm-upload-btn"
                                                    onClick={() => siteImageInputRef.current?.click()}
                                                    disabled={uploadingImages || controlsLocked}
                                                >
                                                    Choose Images
                                                </button>
                                                <button
                                                    type="button"
                                                    className="vm-upload-btn vm-upload-btn-secondary"
                                                    onClick={() => setShowCamera(true)}
                                                    disabled={uploadingImages || controlsLocked}
                                                >
                                                    Use Camera
                                                </button>
                                            </div>
                                            <input
                                                ref={siteImageInputRef}
                                                type="file"
                                                accept="image/*"
                                                multiple
                                                hidden
                                                onChange={handleSiteImagesSelected}
                                            />
                                        </div>

                                        {pendingImages.length > 0 && (
                                            <div className="vm-pending" ref={pendingImagesRef}>
                                                <div className="vm-pending-header">
                                                    <span className="vm-pending-title">
                                                        {pendingImages.length} image{pendingImages.length > 1 ? "s" : ""} ready to upload
                                                    </span>
                                                    <button
                                                        type="button"
                                                        className="vm-link-btn"
                                                        onClick={() => clearPending("image")}
                                                        disabled={uploadingImages}
                                                    >
                                                        Clear all
                                                    </button>
                                                </div>

                                                <ul className="vm-attachment-list">
                                                    {pendingImages.map((item) => (
                                                        <li key={item.id} className="vm-attachment vm-attachment-pending">
                                                            <img
                                                                className="vm-thumb"
                                                                src={item.previewUrl}
                                                                alt={item.file.name}
                                                            />
                                                            <div className="vm-attachment-info">
                                                                <span className="vm-attachment-name" title={item.file.name}>
                                                                    {item.file.name}
                                                                </span>
                                                                <span className="vm-attachment-meta">
                                                                    {formatFileSize(item.file.size)}
                                                                </span>
                                                            </div>
                                                            <div className="vm-attachment-actions">
                                                                <button
                                                                    type="button"
                                                                    className="vm-btn-delete"
                                                                    onClick={() => removePending("image", item.id)}
                                                                    disabled={uploadingImages}
                                                                >
                                                                    Remove
                                                                </button>
                                                            </div>
                                                        </li>
                                                    ))}
                                                </ul>

                                                <div className="vm-pending-actions">
                                                    <span className="vm-pending-hint">Not saved until you upload.</span>
                                                    <button
                                                        type="button"
                                                        className="vm-upload-btn vm-upload-btn-primary vm-upload-btn-lg"
                                                        onClick={uploadPendingImages}
                                                        disabled={uploadingImages || controlsLocked}
                                                    >
                                                        {uploadingImages
                                                            ? "Uploading..."
                                                            : `⬆ Upload ${pendingImages.length} Image${pendingImages.length > 1 ? "s" : ""}`}
                                                    </button>
                                                </div>
                                            </div>
                                        )}

                                        {attachmentsLoading ? (
                                            <p className="vm-empty">Loading attachments...</p>
                                        ) : siteImages.length === 0 ? (
                                            <p className="vm-empty">No site images uploaded yet.</p>
                                        ) : (
                                            <ul className="vm-attachment-list">
                                                {siteImages.map((img) => {
                                                    const displayFileName =
                                                        img.originalFileName?.trim() ||
                                                        img.imageFileName ||
                                                        "Site Image";

                                                    return (
                                                        <li key={img.id} className="vm-attachment">
                                                            <span className="vm-file-ext vm-file-ext-img">IMG</span>
                                                            <div className="vm-attachment-info">
                                                                <span className="vm-attachment-name" title={displayFileName}>
                                                                    {displayFileName}
                                                                </span>
                                                                <span className="vm-attachment-meta">
                                                                    {[img.uploadedBy, formatUploadedAt(img.uploadedAt)]
                                                                        .filter(Boolean)
                                                                        .join(" • ")}
                                                                </span>
                                                            </div>
                                                            <div className="vm-attachment-actions">
                                                                {renderAttachmentActions("image", img.id)}
                                                            </div>
                                                        </li>
                                                    );
                                                })}
                                            </ul>
                                        )}
                                    </section>

                                    {/* ---------- D. File attachments ---------- */}
                                    <section className="vm-section">
                                        <div className="vm-section-title">
                                            <span>
                                                File Attachments <span className="vm-count">{validationFiles.length}</span>
                                            </span>
                                        </div>

                                        <div
                                            className={`vm-dropzone${dragKind === "file" ? " vm-dropzone-active" : ""}`}
                                            onDragOver={(e) => handleDragOver("file", e)}
                                            onDragLeave={() => setDragKind(null)}
                                            onDrop={(e) => handleDrop("file", e)}
                                        >
                                            <div className="vm-dropzone-icon" aria-hidden="true">📎</div>
                                            <div className="vm-dropzone-text">
                                                Drag &amp; drop files here, or pick them below
                                            </div>
                                            <div className="vm-title-actions">
                                                <button
                                                    type="button"
                                                    className="vm-upload-btn"
                                                    onClick={() => supportFileInputRef.current?.click()}
                                                    disabled={uploadingFiles || controlsLocked}
                                                >
                                                    Choose Files
                                                </button>
                                            </div>
                                            <input
                                                ref={supportFileInputRef}
                                                type="file"
												accept="image/*,.pdf"
                                                multiple
                                                hidden
                                                onChange={handleSupportFilesSelected}
                                            />
                                        </div>

                                        {pendingFiles.length > 0 && (
                                            <div className="vm-pending" ref={pendingFilesRef}>
                                                <div className="vm-pending-header">
                                                    <span className="vm-pending-title">
                                                        {pendingFiles.length} file{pendingFiles.length > 1 ? "s" : ""} ready to upload
                                                    </span>
                                                    <button
                                                        type="button"
                                                        className="vm-link-btn"
                                                        onClick={() => clearPending("file")}
                                                        disabled={uploadingFiles}
                                                    >
                                                        Clear all
                                                    </button>
                                                </div>

                                                <ul className="vm-attachment-list">
                                                    {pendingFiles.map((item) => (
                                                        <li key={item.id} className="vm-attachment vm-attachment-pending">
                                                            <span className="vm-file-ext">
                                                                {(getExtension(item.file.name) || "FILE").slice(0, 4).toUpperCase()}
                                                            </span>
                                                            <div className="vm-attachment-info">
                                                                <span className="vm-attachment-name" title={item.file.name}>
                                                                    {item.file.name}
                                                                </span>
                                                                <span className="vm-attachment-meta">
                                                                    {formatFileSize(item.file.size)}
                                                                </span>
                                                            </div>
                                                            <div className="vm-attachment-actions">
                                                                <button
                                                                    type="button"
                                                                    className="vm-btn-delete"
                                                                    onClick={() => removePending("file", item.id)}
                                                                    disabled={uploadingFiles}
                                                                >
                                                                    Remove
                                                                </button>
                                                            </div>
                                                        </li>
                                                    ))}
                                                </ul>

                                                <label className="vm-label" htmlFor="vm-file-description">
                                                    Description <span className="vm-required">*</span>
                                                </label>
                                                <input
                                                    id="vm-file-description"
                                                    type="text"
                                                    className={`vm-input${descriptionMissing ? " vm-input-error" : ""}`}
                                                    placeholder="Briefly describe these files"
                                                    value={fileDescription}
                                                    maxLength={200}
                                                    onChange={(e) => setFileDescription(e.target.value)}
                                                    disabled={uploadingFiles || controlsLocked}
                                                />
                                                {descriptionMissing && (
                                                    <span className="vm-error-text">
                                                        Description is required to upload files.
                                                    </span>
                                                )}

                                                <div className="vm-pending-actions">
                                                    <span className="vm-pending-hint">Not saved until you upload.</span>
                                                    <button
                                                        type="button"
                                                        className="vm-upload-btn vm-upload-btn-primary vm-upload-btn-lg"
                                                        onClick={uploadPendingFiles}
                                                        disabled={uploadingFiles || controlsLocked}
                                                    >
                                                        {uploadingFiles
                                                            ? "Uploading..."
                                                            : `⬆ Upload ${pendingFiles.length} File${pendingFiles.length > 1 ? "s" : ""}`}
                                                    </button>
                                                </div>
                                            </div>
                                        )}

                                        {attachmentsLoading ? (
                                            <p className="vm-empty">Loading attachments...</p>
                                        ) : validationFiles.length === 0 ? (
                                            <p className="vm-empty">No file attachments uploaded yet.</p>
                                        ) : (
                                            <ul className="vm-attachment-list">
                                                {validationFiles.map((file) => {
                                                    const displayFileName =
                                                        file.originalFileName?.trim() || file.fileName;

                                                    return (
                                                        <li key={file.id} className="vm-attachment">
                                                            <span className="vm-file-ext">
                                                                {(getExtension(displayFileName) || "FILE").slice(0, 4).toUpperCase()}
                                                            </span>
                                                            <div className="vm-attachment-info">
                                                                <span className="vm-attachment-name" title={displayFileName}>
                                                                    {displayFileName}
                                                                </span>
                                                                {file.description && (
                                                                    <span className="vm-attachment-desc">{file.description}</span>
                                                                )}
                                                                <span className="vm-attachment-meta">
                                                                    {[file.uploadedBy, formatUploadedAt(file.uploadedAt)]
                                                                        .filter(Boolean)
                                                                        .join(" • ")}
                                                                </span>
                                                            </div>
                                                            <div className="vm-attachment-actions">
                                                                {renderAttachmentActions("file", file.id)}
                                                            </div>
                                                        </li>
                                                    );
                                                })}
                                            </ul>
                                        )}
                                    </section>

                                    {/* ---------- E. Remarks ---------- */}
                                    <section className="vm-section">
                                        <div className="vm-section-title">
                                            <span>
                                                Remarks <span className="vm-required">*</span>
                                            </span>
                                        </div>
                                        <select
                                            className={`vm-input${remarkMissing ? " vm-input-error" : ""}`}
                                            value={vRemarks}
                                            onChange={(e) => {
                                                updateRemark(vIdx, e.target.value);
                                                setDecisionError("");
                                            }}
                                            disabled={isSubmitting}
                                        >
                                            <option value="">-- Select --</option>
                                            <option value="NONO">NONO</option>
                                            <option value="NONOC(C)">NONOC(C)</option>
                                            <option value="NOR">NOR</option>
                                            <option value="OTHERS">OTHERS</option>
                                        </select>
                                        {remarkMissing && (
                                            <span className="vm-error-text">Please select a remark.</span>
                                        )}
                                    </section>

                                    {/* ---------- F. Comments ---------- */}
                                    <section className="vm-section">
                                        <div className="vm-section-title">
                                            <span>Comments</span>
                                            <span className="vm-hint">Required for Reject and Rectify</span>
                                        </div>
                                        <div className="vm-textarea-wrap">
                                            <textarea
                                                className={`vm-input vm-textarea${commentError ? " vm-input-error" : ""}`}
                                                value={vComment}
                                                onChange={(e) => {
                                                    handleCommentChange(vIdx, e.target.value);
                                                    setCommentError(false);
                                                    setDecisionError("");
                                                }}
                                                disabled={isSubmitting}
                                                placeholder="Enter your comment"
                                                maxLength={MAX_COMMENT_LENGTH}
                                                rows={4}
                                            />
                                            <div
                                                className="vm-counter"
                                                style={{ color: vComment.length >= MAX_COMMENT_LENGTH ? "red" : "#888" }}
                                            >
                                                {MAX_COMMENT_LENGTH - vComment.length} / {MAX_COMMENT_LENGTH}
                                            </div>
                                        </div>
                                    </section>
                                </div>

                                {/* ---------- decision error (replaces browser alerts) ---------- */}
                                {decisionError && (
                                    <div className="vm-message vm-message-error vm-decision-error" role="alert">
                                        <span>{decisionError}</span>
                                        <button
                                            type="button"
                                            onClick={() => setDecisionError("")}
                                            aria-label="Dismiss message"
                                        >
                                            &times;
                                        </button>
                                    </div>
                                )}

                                {/* ---------- G. Validation decision ---------- */}
                                <div className="validate-modal-footer">
                                    {isSubmitting && <span className="vm-submitting">Submitting...</span>}
                                    <div className="validate-buttons">
                                        <button
                                            type="button"
                                            className="approve"
                                            onClick={() => handleDecision("APPROVED")}
                                            disabled={isSubmitting}
                                        >
                                            Approve
                                        </button>
                                        <button
                                            type="button"
                                            className="reject"
                                            onClick={() => handleDecision("REJECTED")}
                                            disabled={isSubmitting}
                                        >
                                            Reject
                                        </button>
                                        <button
                                            type="button"
                                            className="rectify"
                                            onClick={() => handleDecision("Returned_For_Clarification")}
                                            disabled={isSubmitting}
                                        >
                                            Rectify
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* camera sits outside the overlay so its clicks never close the popup */}
                        {showCamera && (
                            <div className="vm-camera-layer">
                                <CameraCapture
                                    facingMode="environment"
                                    onCapture={handleCameraCapture}
                                    onCancel={() => setShowCamera(false)}
                                />
                            </div>
                        )}
                    </>
                );
            })()}

            {selectedInspection && (
                <div className="popup-overlay validation-preview-overlay" onClick={() => setSelectedInspection(null)}>
                    <div className="popup-content validation-preview-content" onClick={(e) => e.stopPropagation()}>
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
							
							{selectedInspection.rfiCategory === "MATERIAL" && (
								<>
								<div className="form-fields">
								    <label>Material:</label>
								    <p>{selectedInspection.material || "-"}</p>
								</div>
							    <div className="form-fields">
							        <label>Test Names:</label>
							        <p>{selectedInspection.materialTestNames || "-"}</p>
							    </div>
								</>
							)}

                            <div className="form-fields">
                                <label>Enclosures:</label>
                                <p>{selectedInspection.enclosures}</p>
                            </div>

							<div className="form-fields">
							    <label>RfiDescription:</label>
							    <p>{selectedInspection.rfiDescription}</p>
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
							    <label>RFI Description by Contractor:</label>
							    <p>{selectedInspection.descriptionByContractor}</p>
							</div>
							
							<div className="form-fields">
							    <label>Contractor Inspection Comments:</label>
							    <p>{selectedInspection.conInspRemarks}</p>
							</div>
							
							<div className="form-fields">
							    <label>Engineer Inspection Comments:</label>
							    <p>{selectedInspection.enggInspRemarks}</p>
							</div>
							
							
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
                                                {String(selectedInspection.rfiCategory || "").trim().toUpperCase() === "WORK" && (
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
                                                    {String(selectedInspection.rfiCategory || "").trim().toUpperCase() === "WORK" && (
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
                                                    <td>{measurement.measurementType ?? "---"}</td>
                                                    <td>{measurement.units ?? "---"}</td>
                                                    <td>{measurement.l ?? "---"}</td>
                                                    <td>{measurement.b ?? "---"}</td>
                                                    <td>{measurement.h ?? "---"}</td>
                                                    <td>{measurement.weight ?? "---"}</td>
                                                    <td>{measurement.no ?? "---"}</td>
                                                    <td>{measurement.totalQty ?? "---"}</td>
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
							                    <th>Sent By</th>
							                    <th>Validated By</th>
							                    <th>Sent On</th>
							                    <th>Validated On</th>
							                    <th>Remarks</th>
							                    <th>Comment</th>
							                    <th>Site Images</th>
							                    <th>File Attachments</th>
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

							                        <td style={{ whiteSpace: "pre-wrap" }}>
							                            {item.remarks || "---"}
							                        </td>

							                        <td style={{ whiteSpace: "pre-wrap" }}>
							                            {item.comment || "---"}
							                        </td>

							                        {/* Site Images */}
							                        <td>
							                            {item.siteImages?.length > 0 ? (
							                                <div className="validation-history-attachments">
							                                    {item.siteImages.map((img) => (
							                                        <div
							                                            key={img.id}
							                                            className="validation-history-attachment"
							                                        >
							                                            <span
							                                                title={
							                                                    img.originalFileName ||
							                                                    img.imageFileName
							                                                }
							                                            >
							                                                {img.originalFileName ||
							                                                    img.imageFileName ||
							                                                    "Site Image"}
							                                            </span>

							                                            <button
							                                                type="button"
							                                                className="btn btn-sm btn-outline-primary"
							                                                onClick={() =>
							                                                    viewAttachment(
							                                                        "image",
							                                                        img.id
							                                                    )
							                                                }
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

							                        {/* Supporting Files */}
							                        <td>
							                            {item.files?.length > 0 ? (
							                                <div className="validation-history-attachments">
							                                    {item.files.map((file) => {
    const fileLabel = file.originalFileName || file.fileName || "Supporting File";

    return (
        <div key={file.id}>
            <div className="validation-history-attachment">
                <span title={file.originalFileName || file.fileName}>
                    {fileLabel}
                </span>

                <button
                    type="button"
                    className="btn btn-sm btn-outline-primary"
                    onClick={() => viewAttachment("file", file.id)}
                >
                    View
                </button>
            </div>

            <ValidationFileDescription title={fileLabel} text={file.description} />
        </div>
    );
})}
							                                </div>
							                            ) : (
							                                "---"
							                            )}
							                        </td>

							                        <td>
							                            {String(item.status || "---").replace(/_/g, " ")}
							                        </td>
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