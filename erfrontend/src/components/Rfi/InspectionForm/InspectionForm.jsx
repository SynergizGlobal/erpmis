import React, { useEffect, useState, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import CameraCapture from '../CameraCapture/CameraCapture';
import axios from "axios"
import DataTable from "react-data-table-component"
import './InspectionForm.css';
import { saveOfflineInspection, saveOfflineEnclosure, getAllOfflineEnclosures, getAllOfflineInspections } from '../../../utils/offlineStorage';
import { useNavigate } from "react-router-dom";
import {
    generateInspectionPdf,
    mergeWithExternalPdfs,
    toBase64
} from '../../../utils/pdfUtils';

import {
    generateInspectionPdfRfiNo, mergeWithExternalPdfs as mergeRfiNoWithExternalPdfs
} from '../../../utils/pdfUtilsGenerateInspectionPdf';
import { PDFDocument } from "pdf-lib";
import { API_BASE_URL } from "../../../config";
import cameraLogo from "../../../assets/images/rfi/camera-icon.png";
import folderLogo from "../../../assets/images/rfi/folder-icon.png";
import uploadImgLogo from "../../../assets/images/rfi/upload-24px.png";
import removeImgLogo from "../../../assets/images/rfi/remove-24px.png";
import hourGlassLogo from "../../../assets/images/rfi/hourglass.png";
import removeLogo from "../../../assets/images/rfi/remove.png";

// Maps one measurement from /rfi/rfi-details to the row shape the form uses
// component / element come from the response (names) so the table can show them.
function toMeasurementRow(m) {
    const measurementType = m?.measurementType ?? "";
    return {
        id: m?.id ?? null,
        component: m?.component ?? "",
        element: m?.element ?? "",
        activityIdFk: m?.activityIdFk ?? "",
        activityName: m?.activityName ?? "",
		description: m?.description ?? "",      // <-- add
		billItem: m?.billItem ?? "",      // <-- add
        type: String(measurementType),
        units: String(measurementType).toLowerCase() === "percent"
            ? "%"
            : String(m?.units ?? ""),
        L: m?.l ?? "",
        B: m?.b ?? "",
        H: m?.h ?? "",
        weight: m?.weight ?? "",
        No: m?.no ?? "",
        total: m?.totalQty ?? ""
    };
}





// One BOQ row per measurement that has a bill item. Unit and Qty. Updated come
// from the live measurement row, so edits show up in this table immediately.
function buildBoqRows(measurements, boqDetails) {
    const key = (activity, billItem) =>
        `${String(activity ?? "").trim()}|${String(billItem ?? "").trim()}`;

    const detailsById = new Map(
        (boqDetails || []).map(d => [String(d.id), d])
    );

    const details = new Map(
        (boqDetails || []).map(d => [key(d.activityName, d.billItemNo), d])
    );

    return (measurements || [])
        .filter(row => String(row?.billItem ?? "").trim() !== "")
        .map(row => {
            const info =
                detailsById.get(String(row.id)) ||
                details.get(key(row.activityName, row.billItem)) ||
                {};
            return {
                activityName: row.activityName || "-",
                billItemNo: row.billItem,
                billDescription: info.billDescription || "-",
                unit: row.units || info.unit || "-",
                scope: info.scope ?? "-",
                approvedTillDate: info.approvedTillDate ?? "-",
                quantityUpdated: row.total === "" || row.total == null ? "-" : row.total
            };
        });
}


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





export default function InspectionForm() {
    const navigate = useNavigate();
    const locationRef = useRef(null);
    const location = useLocation();
    const id = location.state?.rfi;


	const [formDetailsLoading, setFormDetailsLoading] = useState(true);
    const [inspectionAccessType, setInspectionAccessType] = useState(null);
    const [inspectionAccessLoading, setInspectionAccessLoading] = useState(true);


    const isEngineer =
        inspectionAccessType === "ENGINEER";

    const isContractor =
        inspectionAccessType === "CONTRACTOR";


    const skipSelfie = location.state?.skipSelfie;


    const navigationInspectionMode = location.state?.inspectionMode;

    const [inspectionMode, setInspectionMode] = useState(
        navigationInspectionMode || ""
    );
    const [step, setStep] = useState(skipSelfie ? 2 : 1);


    const [rfiData, setRfiData] = useState({});
    const [locationText, setLocationText] = useState('');
    const [contractorRep, setContractorRep] = useState('');
    const [selfieImage, setSelfieImage] = useState(null);
    const [siteImage, setSiteImage] = useState(null);
    const [siteMediaType, setSiteMediaType] = useState("image"); // "image" | "video" (preview only)
    const [offlineSiteMediaQueued, setOfflineSiteMediaQueued] = useState(false);
    const [galleryImages, setGalleryImages] = useState([null, null, null, null]);
    const [enclosureStates, setEnclosureStates] = useState({});
    const [checklistPopup, setChecklistPopup] = useState(null);
    const [uploadPopup, setUploadPopup] = useState(null);
    const [showCamera, setShowCamera] = useState(false);
    const [cameraMode, setCameraMode] = useState('environment');
    const [chainage, setChainage] = useState('');
    const [inspectionStatus, setInspectionStatus] = useState('');
    const [inspectionId, setInspectionId] = useState(null);
    const [testReportFile, setTestReportFile] = useState(null);
    const [attachmentFile, setAttachmentFile] = useState(null);
    const [dateOfInspection, setDateOfInspection] = useState('');
    const [timeOfInspection, setTimeOfInspection] = useState('');
    const [enclosuresData, setEnclosuresData] = useState([]);
    const [overallComments, setOverallComments] = useState('');
    const [overallComments2, setOverallComments2] = useState('');

    const [engineerRemarks, setEngineerRemarks] = useState("");
    const [isSaving, setIsSaving] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [supportingUploadPopup, setSupportingUploadPopup] = useState(false);
    const [supportingDocs, setSupportingDocs] = useState([]);
    const [supportingUploadedBy, setSupportingUploadedBy] = useState([]);
    const [supportingDescriptions, setSupportingDescriptions] = useState([]);
    const [supportingFiles, setSupportingFiles] = useState([]);
    const [rectifyMessage, setRectifyMessage] = useState("");
    const [isTestReportUploaded, setIsTestReportUploaded] = useState(false);
    const [materialDetails, setMaterialDetails] = useState([]);
    const [workDetails, setWorkDetails] = useState([]);
    const [errors, setErrors] = useState({});
	
	   
	const [rfiReportFilepath, setRfiReportFilepath] = useState("");


    const [testInSiteOrLab, setTestInSiteOrLab] = useState("");

    const isRfiRequired = rfiData?.isRfiRequired;

    const contractorSubmitted =
        Number(rfiData?.conWorkStatus) === 1 ||
        String(isRfiRequired ?? "").toLowerCase() === "no";

    const engineerSubmitted =
        Number(rfiData?.enggWorkStatus) === 1;

    const getDisabled = () => {
        if (isEngineer) {
            return engineerSubmitted;
        }

        return contractorSubmitted;
    };




	const [fddTestPitNos, setFddTestPitNos] = useState("");
	const [fieldCompactionPercentage, setFieldCompactionPercentage] = useState("");
	const [manpowerDeployment, setManpowerDeployment] = useState("");
	const [mpDeploymentDetails, setMpDeploymentDetails] = useState("");
	
	
	const [validationList, setValidationList] = useState([]);
	const [descPopup, setDescPopup] = useState(null); // { title, text } for full file description

	const [showSupportingDescErrors, setShowSupportingDescErrors] = useState(false);
	
	const [isBillItemSelected, setIsBillItemSelected] = useState(false);	
	
	
	const showInspectionDetails =
	    rfiData?.rfiCategory === "WORK" &&
	    ["earthwork", "blanketing"].includes(
	        (rfiData?.structureType || "").trim().toLowerCase()
	    ) &&
	    String(isRfiRequired).trim().toLowerCase() === "yes";
		
		const [isComponentEarthFilling, setIsComponentEarthFilling] = useState(false);	
	




    const [customUnits, setCustomUnits] = useState({
        Length: [],
        Area: [],
        Volume: [],
        Weight: [],
        Number: [],
        Percent: []
    });



    const baseUnits = {
        Length: ["mm", "cm", "m", "km", "in", "ft"],
        Area: ["cm\u00B2", "m\u00B2", "km\u00B2", "ft\u00B2"],
        Volume: ["cm\u00B3", "m\u00B3", "km\u00B3", "ft\u00B3"],
        Weight: ["kg", "g", "ton"],
        Number: ["Nos"],
        Percent: ["%"],
    };


	const userRole = localStorage.getItem("userRoleNameFk")?.toLowerCase();

	const isITAdmin = userRole?.trim().toLowerCase() === "it admin";
	const isDataAdmin = userRole?.trim().toLowerCase() === "data admin";
	const isAdmin = isITAdmin || isDataAdmin;
	const [inspectionAccess, setInspectionAccess] = useState(null);
	const hasInspectionAccess =
        inspectionAccess?.hasAccess === true &&
        ["ENGINEER", "CONTRACTOR"].includes(inspectionAccess?.accessType);

	const checkInspectionAccess = async (rfiCategory) => {
	    try {
	        const response = await axios.get(
	            `${API_BASE_URL}/inspection-access`,
	            {
	                params: {
	                    rfiCategory
	                },
	                withCredentials: true
	            }
	        );

	        console.log("========== INSPECTION ACCESS ==========");
	        console.log("RFI Category:", rfiCategory);
	        console.log("Inspection Access:", response.data);

	        return response.data;
	    } catch (error) {
	        console.error(
	            "Inspection permission check failed:",
	            error
	        );

	        return {
	            hasAccess: false,
	            accessType: "NO_ACCESS",
	            message: "Unable to verify inspection permission."
	        };
	    }
	};







    // ========================================================
    // FETCH RFI DETAILS + CHECK INSPECTION PERMISSION
    // ========================================================

    const fetchRfiDataUpdateState = async (id) => {

        if (!id) return;

        setInspectionAccessLoading(true);

        try {

            // ========================================================
            // FETCH RFI DETAILS
            // ========================================================

            const res = await fetch(
                `${API_BASE_URL}/rfi/rfi-details/${id}`,
                {
                    credentials: "include"
                }
            );

            if (!res.ok) {
                throw new Error(
                    `Failed to fetch RFI details: ${res.status}`
                );
            }

            const data = await res.json();

            console.log(
                "========== RFI DETAILS RESPONSE =========="
            );

            console.log(
                "RFI DETAILS RESPONSE:",
                data
            );

            const rfi = data.rfi || {};

            // ========================================================
            // CHECK RFI CATEGORY
            // ========================================================

            const rfiCategory =
                String(
                    rfi.rfiCategory || ""
                )
                    .trim()
                    .toUpperCase();

            console.log(
                "RFI Category:",
                rfiCategory
            );

            if (!rfiCategory) {

                console.error(
                    "RFI category is missing."
                );

                alert(
                    "Unable to determine RFI category."
                );

                navigate("/rfi/inspection");

                return;
            }

            // ========================================================
            // CHECK USER INSPECTION PERMISSION
            //
            // Backend gets userId from HTTP session.
            // Frontend does NOT send userId.
            // ========================================================

            const access =
                await checkInspectionAccess(
                    rfiCategory
                );

            console.log(
                "========== FORM INSPECTION ACCESS =========="
            );

            console.log(
                "RFI Category:",
                rfiCategory
            );

            console.log(
                "Inspection Access:",
                access
            );

			// ========================================================
			// NO ACCESS
			// ========================================================
			if (
			    !access ||
			    access.hasAccess !== true ||
			    (
			        access.accessType !== "ENGINEER" &&
			        access.accessType !== "CONTRACTOR"
			    )
			) {
			    const userRole = localStorage
			        .getItem("userRoleNameFk")
			        ?.toLowerCase()
			        .trim();

			    const isITAdmin = userRole === "it admin";
			    const isDataAdmin = userRole === "data admin";
			    const isAdmin = isITAdmin || isDataAdmin;

			    // ====================================================
			    // ADMIN WITHOUT ENGINEER / CONTRACTOR ASSIGNMENT
			    // Stay on the current inspection page.
			    // Do not grant inspection access.
			    // ====================================================
			    if (isAdmin) {
			        setInspectionAccessType(null);
			        setInspectionAccess(access);
			        return;
			    }

			    // ====================================================
			    // OTHER USERS WITHOUT ACCESS
			    // Go back to inspection list.
			    // ====================================================
			    setInspectionAccessType(null);
			    setInspectionAccess(access);

			    alert(
			        access?.message ||
			        "You do not have permission to perform this inspection."
			    );

			    navigate("/rfi/inspection");
			    return;
			}

            // ========================================================
            // SET PERMISSION-BASED ROLE
            // ========================================================

            setInspectionAccessType(
                access.accessType
            );

            console.log(
                "Inspection Side:",
                access.accessType
            );

            // ========================================================
            // SET RFI DATA
            // ========================================================

            setRfiData({
                ...rfi,
                measurementBoqDetails: data.measurementBoqDetails || []
            });

            // ========================================================
            // BASIC RFI DETAILS
            // ========================================================

            setContractorRep(
                rfi.nameOfRepresentative || ""
            );

            setChainage(
                rfi.chainage || ""
            );

            setInspectionMode(
                rfi.inspectionMode ||
                navigationInspectionMode ||
                ""
            );

			// ========================================================
			// ATTACHMENTS
			// ========================================================

			setValidationList(
			    Array.isArray(data.validationList)
			        ? data.validationList
			        : []
			);

			if (Array.isArray(data.attachments)) {

			    const formattedAttachments = data.attachments.map((att) => {

			        const fullPath = att.attachmentFileName || "";

			        const fileName = fullPath
			            ? fullPath.split(/[\\/]/).pop()
			            : "";

			        return {
			            id: att.id || null,

			            description: att.fileDescription || "",

			            file: fullPath
			                ? `${API_BASE_URL}/rfi/attachments?fileName=${encodeURIComponent(
			                      fullPath
			                  )}`
			                : "",

			            fileName: fileName,

			            uploadedBy: att.uploadedBy || "",

			            uploadedAt: att.uploadedAt || ""
			        };
			    });

			    setAttachmentFile(formattedAttachments);

			} else {

			    setAttachmentFile([]);
			}

            // ========================================================
            // SUPPORTING DOCUMENTS
            // ========================================================

            let parsedSupportingDocs = [];

            try {

                if (rfi.conSupDocs) {

                    parsedSupportingDocs =
                        typeof rfi.conSupDocs === "string"
                            ? JSON.parse(rfi.conSupDocs)
                            : rfi.conSupDocs;

                }

            } catch (error) {

                console.error(
                    "Failed to parse contractor supporting documents:",
                    error
                );

                parsedSupportingDocs = [];

            }

            if (
                Array.isArray(
                    parsedSupportingDocs
                )
            ) {

                const supportingFileUrls =
                    parsedSupportingDocs
                        .filter(
                            (doc) =>
                                doc?.filePath
                        )
                        .map(
                            (doc) =>
                                `${API_BASE_URL}/rfi/supporting-docs?fileName=${encodeURIComponent(
                                    doc.filePath
                                )}`
                        );

                const supportingFileDescriptions =
                    parsedSupportingDocs
                        .filter(
                            (doc) =>
                                doc?.filePath
                        )
                        .map(
                            (doc) =>
                                doc.documentsDescription || ""
                        );

                setSupportingFiles(
                    supportingFileUrls
                );

                setSupportingDescriptions(
                    supportingFileDescriptions
                );

            } else {

                setSupportingFiles([]);

                setSupportingDescriptions([]);

            }

            // ========================================================
            // INSPECTION DETAILS
            // ========================================================

            setOverallComments(
                rfi.conDescriptionEnclosure || ""
            );

            setOverallComments2(
                rfi.enggDescriptionEnclosure || ""
            );

            setRectifyMessage(
                rfi.rectifyMessage || ""
            );

            setIsTestReportUploaded(
                !!rfi.testReport
            );

            setTestInSiteOrLab(
                rfi.testInSiteOrLab || ""
            );

            // ========================================================
            // INSPECTION STATUS
            // ========================================================

            const status =
                rfi.inspectionStatus?.trim() || "";

            console.log(
                "API inspectionStatus:",
                JSON.stringify(
                    rfi.inspectionStatus
                )
            );

            console.log(
                "Setting inspectionStatus:",
                JSON.stringify(
                    status
                )
            );

            setInspectionStatus(
                status
            );

            // ========================================================
            // ENGINEER REMARKS
            // ========================================================

            setEngineerRemarks(
                rfi.aeRemarks || ""
            );

            // ========================================================
            // LOCATION
            //
            // IMPORTANT:
            // Do NOT use deptFK here.
            // Use permission returned by backend.
            // ========================================================

            setLocationText(
                access.accessType === "ENGINEER"
                    ? (
                        rfi.engineerLocation || ""
                    )
                    : (
                        rfi.conLocation || ""
                    )
            );

            // ========================================================
            // MEASUREMENTS
            // ========================================================

            const m =
                data.measurements;

            console.log(
                "MEASUREMENT RESPONSE:",
                m
            );

            // The API returns an array (one row per activity); older responses
            // returned a single object, which is still supported.
            const measurementList = Array.isArray(m)
                ? m
                : (m && typeof m === "object" ? [m] : []);

            const formattedMeasurementRows = measurementList
                .map(toMeasurementRow)
                .filter(row =>
                    row.activityName !== "" ||
                    row.type !== "" ||
                    row.units !== "" ||
                    row.L !== "" || row.B !== "" || row.H !== "" ||
                    row.weight !== "" || row.No !== "" || row.total !== ""
                );

            setMeasurements(formattedMeasurementRows);

            // ========================================================
            // MATERIAL / WORK DETAILS
            // ========================================================

            if (
                rfiCategory === "MATERIAL"
            ) {

                setMaterialDetails(
                    Array.isArray(
                        data.materialDetails
                    )
                        ? data.materialDetails
                        : []
                );

                setWorkDetails([]);

            } else if (
                rfiCategory === "WORK"
            ) {

                setWorkDetails(
                    Array.isArray(
                        data.workDetails
                    )
                        ? data.workDetails
                        : []
                );

                setMaterialDetails([]);

            } else {

                setMaterialDetails([]);

                setWorkDetails([]);

            }

            // ========================================================
            // ENCLOSURES
            // ========================================================

            const enclosuresList =
                Array.isArray(
                    data.enclosures
                )
                    ? data.enclosures
                    : [];

            const formattedEnclosures =
                enclosuresList.map(
                    (enc) => ({

                        id:
                            `${enc.rfiId}-${enc.enclosureId}-${enc.rfiDescriptionId}`,

                        rfiId:
                            enc.rfiId,

                        rfiDescription:
                            enc.rfiDescription || "",

                        rfiDescriptionId:
                            enc.rfiDescriptionId ?? null,

                        enclosure:
                            enc.encloserName || "",

                        enclosureId:
                            enc.enclosureId ?? null,

                        // Actual uploaded rfi_enclosure row ID
                        fileId:
                            enc.enclosureUploadedFileId != null
                                ? Number(
                                    enc.enclosureUploadedFileId
                                )
                                : null,

                        // Physical file path
                        filePath:
                            enc.enclosureUploadedFile ||
                            null,

                        // Backend action:
                        // OPEN = checklist
                        // UPLOAD = file
                        serverAction:
                            (
                                enc.action ||
                                "UPLOAD"
                            ).toUpperCase(),

                        uniqueKey:
                            `${enc.enclosureId}_${enc.rfiDescriptionId}`

                    })
                );

            console.log(
                "FORMATTED ENCLOSURES:",
                formattedEnclosures
            );

            setEnclosuresData(
                formattedEnclosures
            );

            // ========================================================
            // OPEN ENCLOSURES / CHECKLIST
            // ========================================================

            const openEnclosures =
                enclosuresList.filter(
                    (enc) =>
                        (
                            enc.action || ""
                        ).toUpperCase() === "OPEN"
                );

            if (
                openEnclosures.length > 0
            ) {

                try {

                    const checklistResults =
                        await Promise.all(
                            openEnclosures.map(
                                (enc) =>
                                    fetchChecklistDataFromApi(
                                        rfi.id,
                                        enc.encloserName,
                                        enc.rfiDescription
                                    )
                            )
                        );

                    const seededStates = {};

                    openEnclosures.forEach(
                        (enc, index) => {

                            const result =
                                checklistResults[index];

                            if (
                                !result ||
                                !Array.isArray(
                                    result.checklist
                                )
                            ) {
                                return;
                            }

                            const checklist =
                                result.checklist;

                            if (
                                checklist.length === 0
                            ) {
                                return;
                            }

                            const stateKey =
                                `${enc.enclosureId}_${enc.rfiDescriptionId}`;

                            const contractorChecklistDone =
                                checklist.every(
                                    (row) =>
                                        !!row.contractorStatus
                                );

                            const engineerChecklistDone =
                                checklist.every(
                                    (row) =>
                                        !!row.engineerStatus
                                );

                            seededStates[stateKey] = {

                                checklist:

                                    checklist,

                                gradeOfConcrete:
                                    result.gradeOfConcrete ||
                                    "",

                                enclosureName:
                                    result.enclosureName ||
                                    enc.encloserName,

                                rfiDescription:
                                    result.rfiDescription ||
                                    enc.rfiDescription,

                                action:
                                    result.action ||
                                    "EDIT",

                                contractorChecklistDone:

                                    contractorChecklistDone,

                                engineerChecklistDone:

                                    engineerChecklistDone

                            };

                        }
                    );

                    console.log(
                        "SEEDED ENCLOSURE STATES:",
                        seededStates
                    );

                    setEnclosureStates(
                        (prev) => ({

                            ...seededStates,

                            ...prev

                        })
                    );

                } catch (err) {

                    console.error(
                        "Error loading enclosure checklists:",
                        err
                    );

                }

            }

            // ========================================================
            // INSPECTION ID
            //
            // IMPORTANT:
            // Do NOT use deptFK.
            // Use permission returned by backend.
            // ========================================================

            if (
                access.accessType === "CONTRACTOR" &&
                rfi.conInspectionId
            ) {

                setInspectionId(
                    rfi.conInspectionId
                );

            } else if (
                access.accessType === "ENGINEER" &&
                rfi.enggInspectionId
            ) {

                setInspectionId(
                    rfi.enggInspectionId
                );

            } else {

                const savedId =
                    localStorage.getItem(
                        "latestInspectionId"
                    );

                if (
                    savedId
                ) {

                    setInspectionId(
                        parseInt(
                            savedId,
                            10
                        )
                    );

                }

            }

        } catch (err) {

            console.error(
                "Error fetching RFI details:",
                err
            );

            alert(
                "Unable to load inspection form."
            );

        } finally {

            setInspectionAccessLoading(
                false
            );

        }

    };

    //	useEffect(() => {
    //
    //	    fetchRfiDataUpdateState(id);
    //
    //	}, [
    //	    id,
    //	    API_BASE_URL,
    //	    navigationInspectionMode,
    //	    navigate
    //	]);	



	
	
	
	
	

    useEffect(() => {
        if (!id) return;


        const loadRfiDetails = async () => {
            setFormDetailsLoading(true);

            try {
                const res = await fetch(
                    `${API_BASE_URL}/rfi/rfi-details/${id}`,
                    {
                        credentials: "include"
                    }
                );

                if (!res.ok) {
                    throw new Error(
                        `Failed to fetch RFI details: ${res.status}`
                    );
                }

                const data = await res.json();



                const rfi = data.rfi || {};


                // ========================================================
                // CHECK RFI CATEGORY
                // ========================================================

                const rfiCategory =
                    String(rfi.rfiCategory || "")
                        .trim()
                        .toUpperCase();

                console.log(
                    "RFI Category:",
                    rfiCategory
                );

                if (!rfiCategory) {
                    console.error(
                        "RFI category is missing."
                    );

                    alert(
                        "Unable to determine RFI category."
                    );

                    navigate("/rfi/inspection");
                    return;
                }

                // Inspection permission is checked in a separate useEffect.

                // ========================================================
                // SET RFI DATA
                // ========================================================

                setRfiData({
                ...rfi,
                measurementBoqDetails: data.measurementBoqDetails || []
            });



				setValidationList(
				    Array.isArray(data.validationList)
				        ? data.validationList
				        : []
				);

                // ========================================================
                // EARTHWORK / BLANKETING DETAILS
                // ========================================================

                const structureType = String(rfi.structureType || "")
                    .trim()
                    .toLowerCase();

                if (
                    structureType === "earthwork" ||
                    structureType === "blanketing"
                ) {
                    setFddTestPitNos(rfi.fddTestPitNos ?? "");

                    setFieldCompactionPercentage(
                        rfi.fieldCompactionPercentage == null
                            ? ""
                            : String(rfi.fieldCompactionPercentage)
                    );

                    setManpowerDeployment(rfi.manpowerDeployment ?? "");

                    setMpDeploymentDetails(rfi.mpDeploymentDetails ?? "");
                } else {
                    setFddTestPitNos("");
                    setFieldCompactionPercentage("");
                    setManpowerDeployment("");
                    setMpDeploymentDetails("");
                }
				
				const normalizedComponent = String(rfi.component || "")
				    .trim()
				    .toLowerCase()
				    .replace(/[\s_-]+/g, "");

				setIsComponentEarthFilling(
				    normalizedComponent === "earthworkfilling"
				);

                // ========================================================
                // BASIC RFI DETAILS
                // ========================================================

                setContractorRep(
                    rfi.nameOfRepresentative || ""
                );

                setChainage(
                    rfi.chainage || ""
                );

                setInspectionMode(
                    rfi.inspectionMode ||
                    navigationInspectionMode ||
                    ""
                );
				
				setIsBillItemSelected(
				    String(rfi.billItem || "").trim().toLowerCase() === "yes"
				);

				// ========================================================
				// ATTACHMENTS
				// ========================================================

				if (Array.isArray(data.attachments)) {

				    const formattedAttachments = data.attachments.map((att) => {

				        const fullPath = att.attachmentFileName || "";

				        const fileName = fullPath
				            ? fullPath.split(/[\\/]/).pop()
				            : "";

				        return {
				            id: att.id || null,

				            description: att.fileDescription || "",

				            file: fullPath
				                ? `${API_BASE_URL}/rfi/attachments?fileName=${encodeURIComponent(
				                      fullPath
				                  )}`
				                : "",

				            fileName: fileName,

				            uploadedBy: att.uploadedBy || "",

				            uploadedAt: att.uploadedAt || ""
				        };
				    });

				    setAttachmentFile(formattedAttachments);

				} else {

				    setAttachmentFile([]);
				}


                let contractorSupportingDocs = [];
                let engineerSupportingDocs = [];

                // ========================================================
                // PARSE CONTRACTOR DOCUMENTS
                // ========================================================

                try {
                    if (rfi.conSupDocs) {
                        contractorSupportingDocs =
                            typeof rfi.conSupDocs === "string"
                                ? JSON.parse(rfi.conSupDocs)
                                : rfi.conSupDocs;
                    }
                } catch (error) {
                    console.error(
                        "Failed to parse contractor supporting documents:",
                        error
                    );

                    contractorSupportingDocs = [];
                }

                // ========================================================
                // PARSE ENGINEER DOCUMENTS
                // ========================================================

                try {
                    if (rfi.enggSupDocs) {
                        engineerSupportingDocs =
                            typeof rfi.enggSupDocs === "string"
                                ? JSON.parse(rfi.enggSupDocs)
                                : rfi.enggSupDocs;
                    }
                } catch (error) {
                    console.error(
                        "Failed to parse engineer supporting documents:",
                        error
                    );

                    engineerSupportingDocs = [];
                }

                // ========================================================
                // ENSURE ARRAYS
                // ========================================================

                if (!Array.isArray(contractorSupportingDocs)) {
                    contractorSupportingDocs = [];
                }

                if (!Array.isArray(engineerSupportingDocs)) {
                    engineerSupportingDocs = [];
                }

                // ========================================================
                // NORMALIZE CONTRACTOR DOCUMENTS
                // ========================================================

                const contractorDocs =
                    contractorSupportingDocs
                        .filter(
                            (doc) =>
                                doc &&
                                doc.filePath
                        )
                        .map((doc) => ({
                            filePath:
                                doc.filePath,

                            documentsDescription:
                                doc.documentsDescription || "",

                            uploadedBy:
                                "CON"
                        }));

                // ========================================================
                // NORMALIZE ENGINEER DOCUMENTS
                // ========================================================

                const engineerDocs =
                    engineerSupportingDocs
                        .filter(
                            (doc) =>
                                doc &&
                                doc.filePath
                        )
                        .map((doc) => ({
                            filePath:
                                doc.filePath,

                            documentsDescription:
                                doc.documentsDescription || "",

                            uploadedBy:
                                "ENGG"
                        }));


                const allSupportingDocs = [
                    ...contractorDocs,
                    ...engineerDocs
                ];



                const supportingFileUrls =
                    allSupportingDocs.map(
                        (doc) =>
                            `${API_BASE_URL}/rfi/supporting-docs?fileName=${encodeURIComponent(
                                doc.filePath
                            )}`
                    );

                // ========================================================
                // DESCRIPTIONS
                // ========================================================

                const supportingFileDescriptions =
                    allSupportingDocs.map(
                        (doc) =>
                            doc.documentsDescription || ""
                    );

                // ========================================================
                // UPLOADED BY
                // ========================================================

                const supportingFileUploadedBy =
                    allSupportingDocs.map(
                        (doc) =>
                            doc.uploadedBy
                    );

                console.log(
                    "Supporting File URLs:",
                    supportingFileUrls
                );

                console.log(
                    "Supporting Descriptions:",
                    supportingFileDescriptions
                );

                console.log(
                    "Supporting Uploaded By:",
                    supportingFileUploadedBy
                );

                // ========================================================
                // SET SUPPORTING DOCUMENT STATES
                // ========================================================

                setSupportingFiles(
                    supportingFileUrls
                );

                setSupportingDescriptions(
                    supportingFileDescriptions
                );

                setSupportingUploadedBy(
                    supportingFileUploadedBy
                );

                // ========================================================
                // INSPECTION DETAILS
                // ========================================================

                setOverallComments(
                    rfi.conDescriptionEnclosure || ""
                );

                setOverallComments2(
                    rfi.enggDescriptionEnclosure || ""
                );

                setRectifyMessage(
                    rfi.rectifyMessage || ""
                );

                setIsTestReportUploaded(
                    !!rfi.testReport
                );

                setTestInSiteOrLab(
                    rfi.testInSiteOrLab || ""
                );

                // ========================================================
                // INSPECTION STATUS
                // ========================================================

                const status =
                    rfi.inspectionStatus?.trim() || "";

                console.log(
                    "API inspectionStatus:",
                    JSON.stringify(
                        rfi.inspectionStatus
                    )
                );

                console.log(
                    "Setting inspectionStatus:",
                    JSON.stringify(status)
                );

                setInspectionStatus(status);

                // ========================================================
                // ENGINEER REMARKS
                // ========================================================

                setEngineerRemarks(
                    rfi.aeRemarks || ""
                );

                // Location is populated by the permission-dependent useEffect.

                // ========================================================
                // MEASUREMENTS
                // ========================================================

                const measurementData = data.measurements;

                console.log(
                    "MEASUREMENT RESPONSE:",
                    measurementData
                );

                if (
                    Array.isArray(measurementData) &&
                    measurementData.length > 0
                ) {

                    const formattedMeasurements =
                        measurementData.map(toMeasurementRow);

                    console.log(
                        "FORMATTED MEASUREMENTS:",
                        formattedMeasurements
                    );

                    setMeasurements(
                        formattedMeasurements
                    );

                } else {

                    setMeasurements([]);
                }

                // ========================================================
                // MATERIAL / WORK DETAILS
                // ========================================================

                if (
                    rfiCategory === "MATERIAL"
                ) {
                    setMaterialDetails(
                        Array.isArray(
                            data.materialDetails
                        )
                            ? data.materialDetails
                            : []
                    );

                    setWorkDetails([]);
                } else if (
                    rfiCategory === "WORK"
                ) {
                    setWorkDetails(
                        Array.isArray(
                            data.workDetails
                        )
                            ? data.workDetails
                            : []
                    );

                    setMaterialDetails([]);
                } else {
                    setMaterialDetails([]);
                    setWorkDetails([]);
                }

                // ========================================================
                // ENCLOSURES
                // ========================================================

                const enclosuresList =
                    Array.isArray(data.enclosures)
                        ? data.enclosures
                        : [];

                const formattedEnclosures =
                    enclosuresList.map(
                        (enc) => ({
                            id:
                                `${enc.rfiId}-${enc.enclosureId}-${enc.rfiDescriptionId}`,

                            rfiId:
                                enc.rfiId,

                            rfiDescription:
                                enc.rfiDescription || "",

                            rfiDescriptionId:
                                enc.rfiDescriptionId ?? null,

                            enclosure:
                                enc.encloserName || "",

                            enclosureId:
                                enc.enclosureId ?? null,

                            fileId:
                                enc.enclosureUploadedFileId != null
                                    ? Number(
                                        enc.enclosureUploadedFileId
                                    )
                                    : null,

                            filePath:
                                enc.enclosureUploadedFile || null,

                            serverAction:
                                (
                                    enc.action ||
                                    "UPLOAD"
                                ).toUpperCase(),

                            uniqueKey:
                                `${enc.enclosureId}_${enc.rfiDescriptionId}`
                        })
                    );

                console.log(
                    "FORMATTED ENCLOSURES:",
                    formattedEnclosures
                );

                setEnclosuresData(
                    formattedEnclosures
                );

                // ========================================================
                // OPEN ENCLOSURES / CHECKLIST
                // ========================================================

                const openEnclosures =
                    enclosuresList.filter(
                        (enc) =>
                            (
                                enc.action || ""
                            ).toUpperCase() === "OPEN"
                    );

                if (
                    openEnclosures.length > 0
                ) {
                    try {
                        const checklistResults =
                            await Promise.all(
                                openEnclosures.map(
                                    (enc) =>
                                        fetchChecklistDataFromApi(
                                            rfi.id,
                                            enc.encloserName,
                                            enc.rfiDescription
                                        )
                                )
                            );


                        const seededStates = {};

                        openEnclosures.forEach(
                            (enc, index) => {
                                const result =
                                    checklistResults[index];

                                if (
                                    !result ||
                                    !Array.isArray(
                                        result.checklist
                                    )
                                ) {
                                    return;
                                }

                                const checklist =
                                    result.checklist;

                                if (
                                    checklist.length === 0
                                ) {
                                    return;
                                }

                                const stateKey =
                                    `${enc.enclosureId}_${enc.rfiDescriptionId}`;

                                const contractorChecklistDone =
                                    checklist.every(
                                        (row) =>
                                            !!row.contractorStatus
                                    );

                                const engineerChecklistDone =
                                    checklist.every(
                                        (row) =>
                                            !!row.engineerStatus
                                    );

                                seededStates[stateKey] = {
                                    checklist,

                                    gradeOfConcrete:
                                        result.gradeOfConcrete || "",

                                    enclosureName:
                                        result.enclosureName ||
                                        enc.encloserName,

                                    rfiDescription:
                                        result.rfiDescription ||
                                        enc.rfiDescription,

                                    action:
                                        result.action || "EDIT",

                                    contractorChecklistDone,

                                    engineerChecklistDone
                                };
                            }
                        );

                        console.log(
                            "SEEDED ENCLOSURE STATES:",
                            seededStates
                        );

                        setEnclosureStates(
                            (prev) => ({
                                ...seededStates,
                                ...prev
                            })
                        );

                    } catch (err) {
                        console.error(
                            "Error loading enclosure checklists:",
                            err
                        );
                    }
                }
				
				setRfiReportFilepath( rfiData?.testReport || '');

                // Inspection ID is populated by the permission-dependent useEffect.

            } catch (err) {
                console.error(
                    "Error fetching RFI details:",
                    err
                );

                alert(
                    "Unable to load inspection form."
                );

            } finally {
                setFormDetailsLoading(false);
            }
        };

        loadRfiDetails();


    }, [
        id,
        API_BASE_URL,
        navigationInspectionMode,
        navigate
    ]);
	
	




    // ========================================================
    // CHECK INSPECTION ACCESS SEPARATELY FROM RFI DATA LOADING
    // ========================================================
    useEffect(() => {
        const rfiCategory = String(rfiData?.rfiCategory || "")
            .trim()
            .toUpperCase();

        if (!rfiCategory) {
            return;
        }

        let cancelled = false;

        const verifyInspectionAccess = async () => {
            setInspectionAccessLoading(true);

            try {
                const access = await checkInspectionAccess(rfiCategory);

                if (cancelled) return;

                setInspectionAccess(access);

                const hasValidAccess =
                    access?.hasAccess === true &&
                    ["ENGINEER", "CONTRACTOR"].includes(access?.accessType);

                if (!hasValidAccess) {
                    setInspectionAccessType(null);

                    if (isAdmin) {
                        console.log(
                            "Admin has no inspection access. Staying on the inspection page."
                        );
                        return;
                    }

                    alert(
                        access?.message ||
                        "You do not have permission to perform this inspection."
                    );
                    navigate("/rfi/inspection");
                    return;
                }

                setInspectionAccessType(access.accessType);
                console.log("Inspection Side:", access.accessType);
            } finally {
                if (!cancelled) {
                    setInspectionAccessLoading(false);
                }
            }
        };

        verifyInspectionAccess();

        return () => {
            cancelled = true;
        };
    }, [rfiData?.rfiCategory, navigate, isAdmin]);

    // ========================================================
    // SET LOCATION AND INSPECTION ID AFTER ACCESS CHECK
    // ========================================================
    useEffect(() => {
        if (!rfiData || Object.keys(rfiData).length === 0) {
            return;
        }

        if (inspectionAccessType === "ENGINEER") {
            setLocationText(rfiData.engineerLocation || "");
            if (rfiData.enggInspectionId) {
                setInspectionId(rfiData.enggInspectionId);
                return;
            }
        } else if (inspectionAccessType === "CONTRACTOR") {
            setLocationText(rfiData.conLocation || "");
            if (rfiData.conInspectionId) {
                setInspectionId(rfiData.conInspectionId);
                return;
            }
        } else {
            // Admins without inspection access may view the form, but are not
            // assigned an inspection role and cannot use inspection actions.
            setLocationText(
                rfiData.engineerLocation || rfiData.conLocation || ""
            );
        }

        const savedId = localStorage.getItem("latestInspectionId");
        if (savedId) {
            setInspectionId(parseInt(savedId, 10));
        }
    }, [rfiData, inspectionAccessType]);




    const fetchChecklistDataFromApi = async (rfiId, enclosureName, rfiDescription) => {
        try {
            try {
                console.log("fetchChecklistDataFromApi recreated");
                const existingResponse = await axios.get(
                    `${API_BASE_URL}/api/v1/enclouser/checklist-items?enclosureName=${encodeURIComponent(enclosureName)}
					&rfiDescription=${encodeURIComponent(rfiDescription)}&rfiId=${rfiId}`,
                    { withCredentials: true }
                );

                const data = existingResponse.data;

                if (data && data.checklistItems?.length > 0) {

                    console.log("Existing checklist data:", data);

                    const formattedChecklist = data.checklistItems.map((item, index) => ({
                        id: index + 1,
                        checklistDescId: item.checklistDescId,
                        description: item.checklistDescription,
                        contractorStatus: item.contractorStatus || '',
                        engineerStatus: item.engineerStatus || '',
                        contractorRemark: item.contractorRemarks || '',
                        aeRemark: item.engineerRemark || '',
                        enclosureName: data.enclosureName || '',
                        rfiDescription: data.rfiDescription || ''
                    }));

                    return {
                        checklist: formattedChecklist,
                        gradeOfConcrete: data.gradeOfConcrete || '',
                        rfiDescription: data.rfiDescription || '',
                        enclosureName: data.enclosureName || '',
                        action: 'EDIT'
                    };
                }
            } catch (existingError) {
                console.log("No existing checklist data found, fetching template:", existingError);
            }

            const response = await axios.get(
                `${API_BASE_URL}/api/v1/enclouser/description?enclosername=${encodeURIComponent(enclosureName)}`
            );

            if (response.data && response.data.length > 0) {
                let allChecklistItems = [];

                response.data.forEach(item => {
                    if (item.checklistDescription) {
                        const descriptions = item.checklistDescription.split(',');
                        descriptions.forEach(desc => {
                            allChecklistItems.push({
                                checklistDescId: item.checklistDescId,
                                description: desc.trim(),
                                status: '',
                                contractorRemark: '',
                                aeRemark: '',
                                enclosureName
                            });
                        });
                    }
                });

                const uniqueItems = allChecklistItems.filter((item, index, self) =>
                    index === self.findIndex(t => t.checklistDescId === item.checklistDescId)
                );

                const formattedChecklist = uniqueItems.map((item, index) => ({
                    id: index + 1,
                    checklistDescId: item.checklistDescId,
                    description: item.description,
                    status: item.status,
                    contractorRemark: item.contractorRemark,
                    aeRemark: item.aeRemark
                }));

                return {
                    checklist: formattedChecklist,
                    gradeOfConcrete: '',
                    action: response.data[0].action || 'OPEN'
                };
            }
            return null;
        } catch (err) {
            console.log("Error fetching checklist data:", err);
            return null;
        }
    };

    useEffect(() => {
        const now = new Date();
        setDateOfInspection(now.toISOString().split("T")[0]);
        setTimeOfInspection(now.toTimeString().split(" ")[0].slice(0, 5));
    }, []);


    const fetchLocation = () => {

        if (!navigator.geolocation) return;

        navigator.geolocation.getCurrentPosition(

            async (position) => {
                try {
                    const { latitude, longitude, accuracy } = position.coords;

                    console.log("Latitude:", latitude);
                    console.log("Longitude:", longitude);
                    console.log("Accuracy:", accuracy);

                    const res = await fetch(
                        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
                    );

                    if (!res.ok) return;

                    const geoData = await res.json();

                    if (!geoData?.display_name) return;
                    setLocationText(geoData.display_name || "");

                } catch (err) {
                    console.log("Location error:", err);
                }
            },

            (error) => {
                console.log("Geolocation error:", error);
            },

            {
                enableHighAccuracy: true,
                timeout: 30000,
                maximumAge: 30000
            }
        );
    };




    function dataURLtoFile(dataUrl, filename) {
        if (!dataUrl || typeof dataUrl !== "string" || !dataUrl.startsWith("data:image/")) {
            console.warn(" Invalid data URL, skipping:", dataUrl);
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


    const handleChecklistSubmit = async (
        id,
        uniqueKey,
        checklistData,
        grade,
        rfiDescription
    ) => {

        // ========================================================
        // FIND ENCLOSURE
        // ========================================================

        const row =
            enclosuresData.find(
                (e) => e.id === id
            );

        const enclosure =
            row?.enclosure || "";

        const enclosureId =
            row?.enclosureId;

        const rfiDescriptionId =
            row?.rfiDescriptionId;

        // Prefer value from row, fallback to function parameter
        const description =
            row?.rfiDescription ||
            rfiDescription ||
            "";

        // ========================================================
        // VALIDATE INSPECTION ACCESS
        // ========================================================

        if (
            inspectionAccessType !== "CONTRACTOR" &&
            inspectionAccessType !== "ENGINEER"
        ) {

            alert(
                "Unable to determine inspection permission."
            );

            return;
        }

        // ========================================================
        // VALIDATE ENCLOSURE IDs
        // ========================================================

        if (
            !enclosureId ||
            !rfiDescriptionId
        ) {

            alert(
                "Missing enclosure ID or RFI description ID — cannot save checklist."
            );

            return;
        }

        // ========================================================
        // UPLOADED BY
        //
        // CONTRACTOR -> CON
        // ENGINEER   -> ENGG
        // ========================================================

        const uploadedBy =
            inspectionAccessType === "ENGINEER"
                ? "ENGG"
                : "CON";

        // ========================================================
        // VALIDATE CHECKLIST DATA
        // ========================================================

        if (
            !Array.isArray(checklistData) ||
            checklistData.length === 0
        ) {

            alert(
                "Checklist data is empty."
            );

            return;
        }

        // ========================================================
        // CHECKLIST DTO
        // ========================================================

        const dto = {

            rfiId:
                rfiData.id,

            // ====================================================
            // ID-BASED FIELDS
            // ====================================================

            enclosureId:
                enclosureId,

            rfiDescriptionId:
                rfiDescriptionId,

            // ====================================================
            // DISPLAY / BACKWARD COMPATIBILITY
            // ====================================================

            enclosureName:
                enclosure,

            rfiDescription:
                description,

            // ====================================================
            // GRADE
            // ====================================================

            gradeOfConcrete:
                grade || "",

            // ====================================================
            // UPLOADED BY
            //
            // CON / ENGG
            // ====================================================

            uploadedBy:
                uploadedBy,

            // ====================================================
            // CHECKLIST ROWS
            // ====================================================

            checklistRows:
                checklistData.map(
                    (checklistRow) => ({

                        checklistDescriptionId:
                            checklistRow.checklistDescId,

                        description:
                            checklistRow.description || "",

                        contractorStatus:
                            checklistRow.contractorStatus || "",

                        engineerStatus:
                            checklistRow.engineerStatus || "",

                        contractorRemark:
                            checklistRow.contractorRemark || "",

                        aeRemark:
                            checklistRow.aeRemark || ""

                    })
                )
        };

        // ========================================================
        // DEBUG
        // ========================================================

        console.log(
            "========== CHECKLIST SUBMIT =========="
        );

        console.log(
            "Inspection Access Type:",
            inspectionAccessType
        );

        console.log(
            "Uploaded By:",
            uploadedBy
        );

        console.log(
            "Checklist payload:",
            dto
        );

        // ========================================================
        // FORM DATA
        // ========================================================

        const formData =
            new FormData();

        formData.append(
            "data",
            JSON.stringify(dto)
        );

        // ========================================================
        // SAVE CHECKLIST
        // ========================================================

        try {

            const res =
                await fetch(
                    `${API_BASE_URL}/rfi/saveChecklist`,
                    {
                        method: "POST",
                        body: formData,
                        credentials: "include"
                    }
                );

            // ====================================================
            // ERROR RESPONSE
            // ====================================================

            if (!res.ok) {

                const errorText =
                    await res.text();

                console.error(
                    "Checklist save failed:",
                    res.status,
                    errorText
                );

                alert(
                    `Checklist save failed: ${res.status} - ${errorText}`
                );

                return;
            }

            // ====================================================
            // SUCCESS RESPONSE
            // ====================================================

            const responseText =
                await res.text();

            console.log(
                "Checklist save response:",
                responseText
            );

            // ====================================================
            // UPDATE LOCAL ENCLOSURE STATE
            // ====================================================

            setEnclosureStates(
                (prev) => ({

                    ...prev,

                    [uniqueKey]: {

                        ...prev[uniqueKey],

                        checklist:
                            checklistData,

                        gradeOfConcrete:
                            grade,

                        // ========================================
                        // CONTRACTOR
                        // ========================================

                        contractorChecklistDone:
                            inspectionAccessType ===
                                "CONTRACTOR"
                                ? true
                                : prev[uniqueKey]
                                    ?.contractorChecklistDone,

                        // ========================================
                        // ENGINEER
                        // ========================================

                        engineerChecklistDone:
                            inspectionAccessType ===
                                "ENGINEER"
                                ? true
                                : prev[uniqueKey]
                                    ?.engineerChecklistDone

                    }

                })
            );

            // ====================================================
            // CLOSE POPUP
            // ====================================================

            setChecklistPopup(
                null
            );

            alert(
                "Checklist saved successfully"
            );

            // ====================================================
            // OPTIONAL REFRESH
            // ====================================================

            // await fetchRfiDataUpdateState(
            //     rfiData.id
            // );

        } catch (err) {

            console.error(
                "Checklist save failed:",
                err
            );

            alert(
                "Checklist save failed: " +
                err.message
            );
        }
    };


    async function checkPdfEncrypted(file) {
        const arrayBuffer = await file.arrayBuffer();
        const uint8 = new Uint8Array(arrayBuffer);

        // Simple check for Encryption Dictionary in header
        const text = new TextDecoder().decode(uint8.slice(0, 2048));

        return text.includes("/Encrypt") || text.includes("/ENCRYPT");
    }






    const [measurements, setMeasurements] = useState([
        {component: "", element: "", activityIdFk: "", activityName: "",  type: "", L: "", B: "", H: "", No: "", total: "", weight: "", units: "" },
    ]);

    const showBoqDetails =
        String(rfiData?.billItem || "").trim().toLowerCase() === "yes";

    const boqRows = showBoqDetails
        ? buildBoqRows(measurements, rfiData?.measurementBoqDetails)
        : [];




    const handleMeasurementChange = (index, field, value) => {

        setMeasurements((prev) => {

            const updated = [...prev];

            updated[index] = {
                ...updated[index],
                [field]: value
            };

            // If measurement type changes,
            // clear only measurement-specific fields.
            if (field === "type") {

                updated[index] = {
                    ...updated[index],

                    type: value,
                    L: "",
                    B: "",
                    H: "",
                    No: "",
                    total: "",
                    weight: "",
                    units: value === "Percent" ? "%" : ""
                };

                return updated;
            }

            // Percent measurements use a manually entered Total Qty.
            // Do not overwrite it with the standard quantity calculation.
            if (updated[index].type === "Percent") {
                updated[index].units = "%";
                return updated;
            }

            const {
                type,
                L,
                B,
                H,
                weight,
                No
            } = updated[index];

            const num =
                parseFloat(No) || 1;

            const length =
                parseFloat(L) || 0;

            const breadth =
                parseFloat(B) || 0;

            const height =
                parseFloat(H) || 0;

            const w =
                parseFloat(weight) || 0;

            let total = 0;

            // ====================================================
            // CALCULATE TOTAL
            // ====================================================

            if (type === "Area") {

                total =
                    length *
                    breadth *
                    num;

            } else if (type === "Length") {

                total =
                    length *
                    num;

            } else if (type === "Volume") {

                total =
                    length *
                    breadth *
                    height *
                    num;

            } else if (type === "Number") {

                total =
                    num;

            } else if (type === "Weight") {

                total =
                    w *
                    num;
            }

            updated[index].total = total;
            updated[index].weight = w;

            return updated;
        });
    };





    const refreshEnclosuresOnly = async (rfiId) => {
        try {

            const res = await fetch(
                `${API_BASE_URL}/rfi/rfi-details/${rfiId}`,
                {
                    method: "GET",
                    credentials: "include",
                }
            );

            if (!res.ok) {
                throw new Error(
                    "Failed to refresh enclosure data"
                );
            }

            const data = await res.json();

            const freshEnclosures =
                data?.enclosures || [];

            // ========================================================
            // IMPORTANT
            // Convert API enclosure response into the SAME structure
            // that the table already expects.
            // ========================================================

			const normalizedEnclosures =
			    freshEnclosures.map((enclosure) => {

			        // Keep the exact same key format used by initial enclosure loading,
			        // checklist state seeding, checklist submission, and validation.
			        const uniqueKey =
			            `${enclosure.enclosureId}_${enclosure.rfiDescriptionId}`;

                    return {
                        ...enclosure,

                        // Frontend fields
                        uniqueKey,

                        enclosure:
                            enclosure.encloserName ||
                            enclosure.enclosure ||
                            "",

                        fileId:
                            enclosure.enclosureUploadedFileId ??
                            null,

                        filePath:
                            enclosure.enclosureUploadedFile ??
                            null,

                        serverAction:
                            String(
                                enclosure.action || "UPLOAD"
                            ).toUpperCase()
                    };
                });

            // ========================================================
            // Update table data
            // ========================================================

            setEnclosuresData(
                normalizedEnclosures
            );

            // ========================================================
            // Update enclosureStates
            // ========================================================

            setEnclosureStates((prev) => {

                const updated = { ...prev };

                normalizedEnclosures.forEach(
                    (enclosure) => {

                        const existingState =
                            prev[enclosure.uniqueKey] || {};

                        updated[enclosure.uniqueKey] = {
                            ...existingState,

                            fileId:
                                enclosure.fileId,

                            filePath:
                                enclosure.filePath,

                            serverAction:
                                enclosure.serverAction
                        };
                    }
                );

                return updated;
            });

            return normalizedEnclosures;

        } catch (error) {

            console.error(
                "Error refreshing enclosure data:",
                error
            );

            throw error;
        }
    };



    const handleUploadSubmit = async (row, file) => {

        const enclosureId = row.enclosureId;
        const rfiDescriptionId = row.rfiDescriptionId;

        // ============================================================
        // DETERMINE UPLOADER
        // ============================================================

        const uploadedBy =
            inspectionAccessType === "ENGINEER"
                ? "ENGG"
                : inspectionAccessType === "CONTRACTOR"
                    ? "CON"
                    : null;

        if (!uploadedBy) {
            alert(
                "You do not have permission to upload enclosure files."
            );
            return;
        }


        // ============================================================
        // BASIC VALIDATION
        // ============================================================

        if (!enclosureId) {
            alert("Enclosure ID is missing.");
            return;
        }

        if (!rfiDescriptionId) {
            alert("RFI Description ID is missing.");
            return;
        }

        if (!file) {
            alert("Please select a file.");
            return;
        }


        // ============================================================
        // FILE SIZE VALIDATION
        // ============================================================

        const maxSize = 100 * 1024 * 1024;

        if (file.size > maxSize) {
            alert(
                "File is too large. Maximum allowed size is 100 MB."
            );
            return;
        }


        // ============================================================
        // FILE EXTENSION VALIDATION
        // ============================================================

        const ext = file.name
            .split(".")
            .pop()
            .toLowerCase();

        const blockedExt = [
            "xlsx",
            "xls",
            "csv",
            "doc",
            "docx"
        ];

        if (blockedExt.includes(ext)) {
            alert(
                "Excel & Word files are not allowed. Please upload PDF files only."
            );
            return;
        }


        // ============================================================
        // PDF VALIDATION
        // ============================================================

        if (ext === "pdf") {

            const isEncrypted =
                await checkPdfEncrypted(file);

            if (isEncrypted) {
                alert(
                    "Encrypted PDF is not allowed. Please upload a normal PDF."
                );
                return;
            }
        }


        // ============================================================
        // OFFLINE
        // ============================================================

        if (!navigator.onLine) {

            try {

                const offlineEnclosure = {
                    enclosureId,
                    rfiDescriptionId,
                    file,
                    uploadedBy
                };

                await saveOfflineEnclosure(
                    rfiData.id,
                    offlineEnclosure
                );


                // Update local state immediately

                setEnclosureStates((prev) => ({
                    ...prev,

                    [row.uniqueKey]: {
                        ...prev[row.uniqueKey],
                        uploadedFile: file,
                        fileId: null,
                        filePath: file.name,
                        serverAction: "UPLOAD",
                        uploadedBy
                    }
                }));


                // Update table immediately

                setEnclosuresData((prev) =>
                    prev.map((item) =>
                        item.uniqueKey === row.uniqueKey
                            ? {
                                ...item,
                                fileId: null,
                                filePath: file.name,
                                serverAction: "UPLOAD",
                                uploadedBy
                            }
                            : item
                    )
                );


                setUploadPopup(null);

                alert(
                    "Enclosure file saved for offline submission."
                );

                return;

            } catch (err) {

                console.error(
                    "Offline enclosure upload failed:",
                    err
                );

                alert(
                    "Failed to save enclosure file: " +
                    (err.message || "Unknown error")
                );

                return;
            }
        }


        // ============================================================
        // ONLINE
        // ============================================================

        const formData = new FormData();

        formData.append(
            "rfiId",
            rfiData.id
        );

        formData.append(
            "file",
            file
        );

        formData.append(
            "enclosureName",
            enclosureId
        );

        formData.append(
            "rfiDescription",
            rfiDescriptionId
        );

        // IMPORTANT:
        // Send CON / ENGG to backend

        formData.append(
            "uploadedBy",
            uploadedBy
        );


        try {

            const res = await fetch(
                `${API_BASE_URL}/rfi/upload`,
                {
                    method: "POST",
                    body: formData,
                    credentials: "include"
                }
            );


            const text = await res.text();


            if (!res.ok) {

                console.error(
                    "Upload failed:",
                    text
                );

                alert(
                    `Upload failed: ${text}`
                );

                return;
            }


            // ========================================================
            // DO NOT RELOAD COMPLETE RFI
            // ========================================================

            await refreshEnclosuresOnly(
                rfiData.id
            );


            alert(
                "Enclosure File uploaded successfully."
            );

            setUploadPopup(null);

        } catch (err) {

            console.error(
                "Upload failed:",
                err
            );

            alert(
                "Upload failed: " +
                (err.message || "Unknown error")
            );
        }
    };



    const handleRemoveEnclosureFile = async (row) => {

        const fileId = row.fileId;

        // ============================================================
        // DETERMINE UPLOADER
        // ============================================================

        const uploadedBy =
            inspectionAccessType === "ENGINEER"
                ? "ENGG"
                : inspectionAccessType === "CONTRACTOR"
                    ? "CON"
                    : null;

        if (!uploadedBy) {
            alert(
                "You do not have permission to delete enclosure files."
            );
            return;
        }


        // ============================================================
        // FILE ID VALIDATION
        // ============================================================

        if (!fileId) {
            alert(
                "Uploaded file ID not found."
            );
            return;
        }


        // ============================================================
        // CONFIRM DELETE
        // ============================================================

        const confirmed = window.confirm(
            `Delete uploaded file under ${row.enclosure}?`
        );

        if (!confirmed) {
            return;
        }


        // ============================================================
        // DELETE
        // ============================================================

        try {

            const params = new URLSearchParams();

            params.append(
                "enclosureUploadedFileId",
                fileId
            );

            params.append(
                "uploadedBy",
                uploadedBy
            );


            const res = await fetch(
                `${API_BASE_URL}/rfi/enclosure/files?${params.toString()}`,
                {
                    method: "DELETE",
                    credentials: "include"
                }
            );


            if (!res.ok) {

                const txt =
                    await res.text().catch(
                        () => ""
                    );

                throw new Error(
                    txt || "Delete failed"
                );
            }


            // ========================================================
            // REFRESH ONLY ENCLOSURE DATA
            // ========================================================

            await refreshEnclosuresOnly(
                rfiData.id
            );


            alert(
                "File deleted successfully."
            );


        } catch (err) {

            console.error(
                "Error deleting enclosure file:",
                err
            );

            alert(
                err.message ||
                "Error deleting file"
            );
        }
    };








    // ========================================================
    // OPEN A VALIDATION SITE IMAGE / SUPPORTING FILE
    // ========================================================
    const VALIDATION_DESC_LIMIT = 50;

    const viewValidationAttachment = async (kind, attachmentId) => {

        const endpoint =
            kind === "image"
                ? "view-site-image"
                : "view-file";

        // open the tab synchronously so the browser does not block it
        const newTab = window.open("", "_blank");

        try {

            const res = await axios.get(
                `${API_BASE_URL}/api/validation/${endpoint}`,
                {
                    params: { id: attachmentId },
                    responseType: "blob",
                    withCredentials: true
                }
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

    // ========================================================
    // SUPPORTING DOCUMENT DESCRIPTION IS MANDATORY
    // (used by Save as Draft and Submit)
    // ========================================================
    const validateSupportingDocDescriptions = () => {

        const newDocs =
            Array.isArray(supportingDocs)
                ? supportingDocs
                : [];

        const missingIndex =
            newDocs.findIndex(
                (doc) =>
                    !String(doc?.description || "").trim()
            );

        if (missingIndex === -1) {
            setShowSupportingDescErrors(false);
            return true;
        }

        setShowSupportingDescErrors(true);

        const serialNo =
            (Array.isArray(supportingFiles) ? supportingFiles.length : 0)
            + missingIndex + 1;

        alert(
            `Please enter a description for supporting document ${serialNo}.`
        );

        return false;
    };

    const handleSaveDraft = async () => {
        if (!validateSupportingDocDescriptions()) return;

        if (isSaving) return;

        setIsSaving(true);

        // ========================================================
        // DETERMINE INSPECTION ROLE FROM PERMISSION
        // ========================================================

        const isEngg =
            inspectionAccessType === "ENGINEER";

        const isCon =
            inspectionAccessType === "CONTRACTOR";

        if (!isEngg && !isCon) {

            alert(
                "Unable to determine inspection permission. Please reload the page."
            );

            setIsSaving(false);

            return;
        }

        // ========================================================
        // UPLOADED BY
        //
        // CONTRACTOR -> CON
        // ENGINEER   -> ENGG
        // ========================================================

        const uploadedBy =
            isEngg
                ? "ENGG"
                : "CON";

        // ========================================================
        // RFI ID
        // ========================================================

        const rfiId =
            rfiData?.id || id;

        if (!rfiId) {

            alert(
                "RFI ID is missing. Please reload the page and try again."
            );

            setIsSaving(false);

            return;
        }

        // ========================================================
        // SUPPORTING FILES
        // ========================================================

        const supportingFiles =
            supportingDocs.map(
                (doc) => doc.file
            );

        const supportingDescriptions =
            supportingDocs.map(
                (doc) => doc.description
            );

        // ========================================================
        // OFFLINE SAVE
        // ========================================================

        if (!navigator.onLine) {

            const offlineData = {

                inspectionId:
                    inspectionId || Date.now(),

                rfiId:

                    rfiId,

                selfieImage:
                    selfieImage || null,

                testReportFile:
                    testReportFile || null,

                supportingFiles,

                // Store role information for offline sync
                uploadedBy:
                    uploadedBy

            };

            await saveOfflineInspection(
                offlineData
            );

            alert(
                "Draft saved offline successfully!"
            );

            setIsSaving(false);

            return;
        }

        // ========================================================
        // FORM DATA
        // ========================================================

        const formData =
            new FormData();

        // ========================================================
        // INSPECTION PAYLOAD
        // ========================================================

        const inspectionPayload = {

            inspectionId:
                inspectionId || null,

            rfiId:
                rfiId,

            // ====================================================
            // PERMISSION-BASED UPLOADER
            // CON  = Contractor
            // ENGG = Engineer
            // ====================================================

            uploadedBy:
                uploadedBy,

            location:
                locationText || null,

            chainage:
                chainage || null,

            nameOfRepresentative:
                contractorRep || null,

            measurements:
                Array.isArray(measurements)
                    ? measurements.map(row => ({
						id: row?.id != null
						                ? parseInt(row.id, 10)
						                : null,
						
                        activityIdFk:
                            row?.activityIdFk != null
                                ? parseInt(row.activityIdFk, 10)
                                : null,

                        activityName:
                            row?.activityName || null,
							
							component:
							    row?.component || null,

							element:
							    row?.element || null,

                        measurementType:
                            row?.type || null,

                        l:
                            row?.L !== "" && row?.L != null
                                ? parseFloat(row.L)
                                : null,

                        b:
                            row?.B !== "" && row?.B != null
                                ? parseFloat(row.B)
                                : null,

                        h:
                            row?.H !== "" && row?.H != null
                                ? parseFloat(row.H)
                                : null,

                        weight:
                            row?.weight !== "" && row?.weight != null
                                ? parseFloat(row.weight)
                                : null,

                        units:
                            row?.units || null,

                        no:
                            row?.No !== "" && row?.No != null
                                ? parseInt(row.No, 10)
                                : null,

                        totalQty:
                            row?.total !== "" && row?.total != null
                                ? parseFloat(row.total)
                                : null
                    }))
                    : [],

            testInsiteLab:
                testInSiteOrLab || null,

            inspectionStatus:
                inspectionStatus || null,

            engineerRemarks:
                engineerRemarks || null,

            // ====================================================
            // DESCRIPTION
            //
            // Engineer   -> overallComments2
            // Contractor -> overallComments
            // ====================================================

            descriptionEnclosure:
                isEngg
                    ? (overallComments2 || "")
                    : (overallComments || ""),

            supportingDescriptions:
                supportingDescriptions,

            inspectionMode:
                inspectionMode || "",
            ...(showInspectionDetails  ? {
                fddTestPitNos: fddTestPitNos.trim() || null,
                fieldCompactionPercentage: fieldCompactionPercentage === "" ? null : Number(fieldCompactionPercentage),
                manpowerDeployment: manpowerDeployment.trim() || null,
                mpDeploymentDetails: mpDeploymentDetails.trim() || null
            } : {}),
        };

        // ========================================================
        // APPEND JSON PAYLOAD
        // ========================================================

        formData.append(
            "data",
            new Blob(
                [
                    JSON.stringify(
                        inspectionPayload
                    )
                ],
                {
                    type: "application/json"
                }
            )
        );

        // ========================================================
        // SELFIE
        // ========================================================

        if (selfieImage) {

            formData.append(
                "selfie",
                selfieImage instanceof File
                    ? selfieImage
                    : dataURLtoFile(
                        selfieImage,
                        "selfie.jpg"
                    )
            );

        }

        // ========================================================
        // TEST REPORT
        // ========================================================

        if (testReportFile) {

            formData.append(
                "testReport",
                testReportFile
            );

        }

        // ========================================================
        // SUPPORTING FILES
        // ========================================================

        supportingFiles.forEach(
            (file) => {

                formData.append(
                    "supportingFiles",
                    file
                );

            }
        );

        // ========================================================
        // SAVE DRAFT
        // ========================================================

        try {

            const res =
                await fetch(
                    `${API_BASE_URL}/rfi/saveDraft`,
                    {
                        method: "POST",
                        body: formData,
                        credentials: "include"
                    }
                );

            // ====================================================
            // ERROR
            // ====================================================

            if (!res.ok) {

                const errorText =
                    await res.text();

                throw new Error(
                    errorText ||
                    `HTTP ${res.status}`
                );

            }

            // ====================================================
            // SUCCESS
            // ====================================================

            const responseText =
                await res.text();

            console.log(
                "Draft save response:",
                responseText
            );

            alert(
                "Draft saved successfully!"
            );

            setIsSaving(false);

            navigate(
                "/rfi/inspection"
            );

        } catch (err) {

            console.error(
                "Draft save failed:",
                err
            );

            alert(
                `Draft save failed: ${err.message}`
            );

            setIsSaving(false);

        }
    };






    const validateStep = () => {

        const newErrors = {};

        // ========================================================
        // CHECK INSPECTION PERMISSION
        // ========================================================

        const isEngineer =
            inspectionAccessType === "ENGINEER";

        const isContractor =
            inspectionAccessType === "CONTRACTOR";

        if (
            !isEngineer &&
            !isContractor
        ) {

            newErrors.permission =
                "Unable to determine inspection permission.";

            setErrors(newErrors);

            return false;
        }

        // ========================================================
        // LOCATION
        // Mandatory for both Contractor and Engineer
        // ========================================================

        if (
            !locationText ||
            locationText.trim() === ""
        ) {

            newErrors.location =
                "Location is required";

            setTimeout(() => {

                locationRef.current?.focus();

            }, 0);
        }

        // ========================================================
        // ENGINEER VALIDATION
        //
        // Inspection Status is mandatory only for Engineer.
        // Contractor does not need to select it here.
        // ========================================================

        if (
            isEngineer &&
            !inspectionStatus
        ) {

            newErrors.inspectionStatus =
                "Please select inspection status";
        }

        // ========================================================
        // MEASUREMENT VALIDATION
        //
        // Every row must be complete (not just one row).
        // Contractor: all fields by type, No. mandatory except Percent.
        // Engineer: cannot edit measurements, so only Total Qty is checked.
        // ========================================================

        const isValidNumber = (val) =>
            val !== null &&
            val !== undefined &&
            String(val).trim() !== "" &&
            !isNaN(val);

        const getMeasurementError = (m, i) => {

            const label =
                `Row ${i + 1}${m.activityName ? ` (${m.activityName})` : ""}`;

            if (!m.type) return `Select Type of Measurement for ${label}.`;
            if (!m.units) return `Select Units for ${label}.`;

            // Percent: No. not required, only Total Qty
            if (m.type === "Percent") {
                return m.units === "%" && isValidNumber(m.total)
                    ? null
                    : `Enter Total Qty for ${label}.`;
            }

            // All other types: No. is mandatory
            if (!isValidNumber(m.No)) return `Enter No. for ${label}.`;

            switch (m.type) {

                case "Number":
                    break;

                case "Length":
                    if (!isValidNumber(m.L)) {
                        return `Enter Length for ${label}.`;
                    }
                    break;

                case "Area":
                    if (!isValidNumber(m.L) || !isValidNumber(m.B)) {
                        return `Enter Length and Breadth for ${label}.`;
                    }
                    break;

                case "Volume":
                    if (
                        !isValidNumber(m.L) ||
                        !isValidNumber(m.B) ||
                        !isValidNumber(m.H)
                    ) {
                        return `Enter Length, Breadth and Height for ${label}.`;
                    }
                    break;

                case "Weight":
                    if (!isValidNumber(m.weight)) {
                        return `Enter Weight for ${label}.`;
                    }
                    break;

                default:
                    return `Invalid measurement type for ${label}.`;
            }

            return null;
        };

        let measurementError = null;

        if (!Array.isArray(measurements) || measurements.length === 0) {

            measurementError = "Please add at least one measurement";

        } else if (isEngineer) {

            const bad = measurements.findIndex(
                (m) => !(Number(m.total) > 0)
            );

            if (bad >= 0) {
                measurementError = `Row ${bad + 1} has no Total Qty.`;
            }

        } else {

            for (let i = 0; i < measurements.length; i++) {
                measurementError = getMeasurementError(measurements[i], i);
                if (measurementError) break;
            }
        }

        if (measurementError) {
            newErrors.measurements = measurementError;
        }

        // ========================================================
        // SET ERRORS
        // ========================================================

        setErrors(
            newErrors
        );

        return (
            Object.keys(newErrors).length === 0
        );
    };



    const validateConSideTestTypeStep = () => {
        const newErrors = {};

        if (!testInSiteOrLab || testInSiteOrLab === "") {
            newErrors.testInSiteOrLab = "Please select test type";
        }

        if (
            testInSiteOrLab === "LAB_TEST" ||
            testInSiteOrLab === "SITE_TEST"
        ) {
            if (!testReportFile && !isTestReportUploaded) {
                newErrors.testReportFile =
                    "Please upload test report file here";
            }
        }

        setErrors(newErrors);

        return Object.keys(newErrors).length === 0;
    };


const validateMeasurements = () => {

    const isValidNumber = (val) =>
        val !== null &&
        val !== undefined &&
        String(val).trim() !== "" &&
        !isNaN(val);

    // Returns an error message for one row, or null if the row is OK
    const getMeasurementError = (m, i) => {

        const label = `Row ${i + 1}${m.activityName ? ` (${m.activityName})` : ""}`;

        if (!m.type) return `Select Type of Measurement for ${label}.`;
        if (!m.units) return `Select Units for ${label}.`;

        // Percent: No. is not required, only Total Qty
        if (m.type === "Percent") {
            return m.units === "%" && isValidNumber(m.total)
                ? null
                : `Enter Total Qty for ${label}.`;
        }

        // All other types: No. is mandatory
        if (!isValidNumber(m.No)) return `Enter No. for ${label}.`;

        switch (m.type) {

            case "Number":
                break;

            case "Length":
                if (!isValidNumber(m.L)) return `Enter Length for ${label}.`;
                break;

            case "Area":
                if (!isValidNumber(m.L) || !isValidNumber(m.B)) {
                    return `Enter Length and Breadth for ${label}.`;
                }
                break;

            case "Volume":
                if (!isValidNumber(m.L) || !isValidNumber(m.B) || !isValidNumber(m.H)) {
                    return `Enter Length, Breadth and Height for ${label}.`;
                }
                break;

            case "Weight":
                if (!isValidNumber(m.weight)) return `Enter Weight for ${label}.`;
                break;

            default:
                return `Invalid measurement type for ${label}.`;
        }

        return null;
    };

    let error = null;

    if (!Array.isArray(measurements) || measurements.length === 0) {
        error = "Please add at least one measurement";
    } else if (isEngineer) {
        // Engineer cannot edit measurements, so only check that a total exists
        const bad = measurements.findIndex((m) => !(Number(m.total) > 0));
        if (bad >= 0) error = `Row ${bad + 1} has no Total Qty.`;
    } else {
        // Contractor: every row must be complete
        for (let i = 0; i < measurements.length; i++) {
            error = getMeasurementError(measurements[i], i);
            if (error) break;
        }
    }

    if (error) {
        setErrors(prev => ({
            ...prev,
            measurements: error
        }));
        return false;
    }

    setErrors(prev => ({
        ...prev,
        measurements: ""
    }));

    return true;
};



    // Helper: convert backend path to preview URL (or keep File/base64/absolute URLs)
    const convertToPreviewUrl = (file) => {

        if (!file) return null;

        if (typeof file !== "string") {
            return null;
        }

        const path = file.trim();

        if (!path) return null;

        if (path.startsWith("data:")) {
            return path;
        }

        if (/^https?:\/\//i.test(path)) {
            return path;
        }

        if (path.includes("/api/validation/previewFiles")) {
            return path;
        }

        return `${API_BASE_URL}/api/validation/previewFiles?filepath=${encodeURIComponent(path)}`;

    };

    const normalizeAndMergeEnclosures = (
        backendEnclosures = [],
        enclosureStates = {}
    ) => {

        const map = {};

        const sanitize = (value) =>
            value !== null && value !== undefined
                ? String(value).trim()
                : "";

        const buildKey = (
            enclosureName,
            rfiDescription
        ) =>
            `${sanitize(enclosureName)}__${sanitize(rfiDescription)}`;

        /* =========================
           BACKEND ENCLOSURES
        ========================= */
        (backendEnclosures || []).forEach(row => {

            /*
             * IMPORTANT:
             * Backend uses `encloserName`.
             * Do NOT use enclosureId as the enclosure name.
             */
            const enclosureName = sanitize(
                row.encloserName ||
                row.enclosureName ||
                row.enclosure
            );

            const rfiDescription = sanitize(
                row.rfiDescription ||
                row.description
            );

            if (!enclosureName) return;

            const key = buildKey(
                enclosureName,
                rfiDescription
            );

            if (!map[key]) {
                map[key] = {
                    enclosure: enclosureName,
                    enclosureName: enclosureName,
                    encloserName: enclosureName,
                    rfiDescription,
                    description: rfiDescription,
                    files: [],
                    checklist: [],
                    _ids: []
                };
            }

            /* Backend file */
            const backendFile =
                row.enclosureUploadFile ||
                row.enclosureUploadedFile ||
                row.filePath;

            if (backendFile) {
                map[key].files.push(
                    backendFile
                );
            }

            /* Backend files array */
            if (Array.isArray(row.files)) {
                row.files.forEach(file => {
                    if (file) {
                        map[key].files.push(file);
                    }
                });
            }

            /* Backend ids */
            if (row.id != null) {
                map[key]._ids.push(
                    String(row.id)
                );
            }

            /* Backend checklist */
            if (Array.isArray(row.checklist)) {

                row.checklist.forEach(item => {

                    map[key].checklist.push({
                        ...item,
                        enclosureName,
                        encloserName: enclosureName,
                        rfiDescription:
                            item.rfiDescription ||
                            rfiDescription
                    });

                });
            }
        });

        /* =========================
           LOCAL CHECKLIST STATES
        ========================= */
        Object.entries(enclosureStates || {}).forEach(
            ([stateKey, state]) => {

                if (!state) return;

                let enclosureName = sanitize(
                    state.enclosureName ||
                    state.encloserName ||
                    state.enclosure
                );

                let rfiDescription = sanitize(
                    state.rfiDescription
                );

                /* derive from checklist if missing */
                if (
                    !enclosureName &&
                    Array.isArray(state.checklist) &&
                    state.checklist.length
                ) {
                    enclosureName = sanitize(
                        state.checklist[0].enclosureName ||
                        state.checklist[0].encloserName
                    );
                }

                if (
                    !rfiDescription &&
                    Array.isArray(state.checklist) &&
                    state.checklist.length
                ) {
                    rfiDescription = sanitize(
                        state.checklist[0].rfiDescription
                    );
                }

                if (!enclosureName) return;

                const key = buildKey(
                    enclosureName,
                    rfiDescription
                );

                if (!map[key]) {
                    map[key] = {
                        enclosure: enclosureName,
                        enclosureName: enclosureName,
                        encloserName: enclosureName,
                        rfiDescription,
                        description: rfiDescription,
                        files: [],
                        checklist: [],
                        _ids: []
                    };
                }

                /* Local uploaded files */
                if (state.uploadedFile) {

                    const files = Array.isArray(
                        state.uploadedFile
                    )
                        ? state.uploadedFile
                        : [state.uploadedFile];

                    map[key].files.push(
                        ...files.filter(Boolean)
                    );
                }

                /* Local checklist */
                if (Array.isArray(state.checklist)) {

                    state.checklist.forEach(item => {

                        map[key].checklist.push({
                            ...item,
                            enclosureName,
                            encloserName: enclosureName,
                            rfiDescription:
                                item.rfiDescription ||
                                rfiDescription
                        });

                    });
                }
            }
        );

        /* =========================
           REMOVE DUPLICATES
        ========================= */
        Object.values(map).forEach(item => {

            const seen = new Set();

            item.files = item.files.filter(file => {

                const key =
                    file instanceof File
                        ? `${file.name}_${file.size}_${file.lastModified}`
                        : String(file).trim();

                if (seen.has(key)) {
                    return false;
                }

                seen.add(key);

                return true;
            });

            item._ids = [
                ...new Set(item._ids)
            ];
        });

        /* =========================
           RETURN VALID ITEMS ONLY
        ========================= */
        return Object.values(map).filter(
            item =>
                item.enclosure &&
                (
                    item.files.length > 0 ||
                    item.checklist.length > 0
                )
        );
    };



    const validateEnclosures = () => {
        if (!Array.isArray(enclosuresData) || enclosuresData.length === 0) {
            alert("No enclosures found. Please contact admin or support team.");
            return false;
        }

        for (const e of enclosuresData) {
            const stateKey = e.uniqueKey;
            const state = enclosureStates[stateKey];

            const hasFileUploaded =
                !!e.filePath ||
                !!state?.uploadedFile ||
                !!state?.file;

            // OFFLINE inspection mode:
            // Every enclosure requires ONLY a file upload.
            if (inspectionMode === "OFFLINE") {
                if (hasFileUploaded) {
                    continue;
                }

                alert(
                    `Please upload a file for "${e.enclosure}" (${e.rfiDescription}).`
                );
                return false;
            }

            // ONLINE inspection mode
            if (e.serverAction === "OPEN") {
                // "Open" enclosures can be satisfied EITHER by completing
                // the checklist OR by uploading a file.
                const checklistDone = isEngineer
                    ? !!state?.engineerChecklistDone
                    : !!state?.contractorChecklistDone;

                if (checklistDone || hasFileUploaded) {
                    continue;
                }

                alert(
                    `"${e.enclosure}" (${e.rfiDescription}) requires checklist completion or file upload.`
                );
                return false;

            } else if (e.serverAction === "UPLOAD") {
                // "Upload" enclosures only ever expect a file.
                if (hasFileUploaded) {
                    continue;
                }

                alert(
                    `Please upload a file for "${e.enclosure}" (${e.rfiDescription}).`
                );
                return false;
            }

            // Any other/unknown action: skip — nothing to enforce
        }

        return true;
    };





    //  Final Submit Button Handling code

    const [submitModal, setSubmitModal] = useState({
        open: false,
        steps: [],
        error: null,
        done: false,
    });


    // ---------- Modal step builders ----------
    const buildSubmitSteps = (engineerFlow, rectification) => {
        if (engineerFlow && rectification) {
            return [
                { key: "session", label: "Verifying session" },
                { key: "prep", label: "Preparing rectification return" },
                { key: "final", label: "Sending back for rectification" },
            ];
        }
        return [
            { key: "session", label: "Verifying session" },
            { key: "pdf", label: "Generating Inspection PDF" },
            { key: "upload", label: "Uploading Inspection PDF" },
            { key: "stamp", label: "E-Sign / Stamping in progress" },
            { key: "final", label: "Finalizing inspection" },
        ];
    };

    const openSubmitModal = (engineerFlow, rectification) => {
        console.log("openSubmitModal called", { engineerFlow, rectification });

        setSubmitModal({
            open: true,
            steps: buildSubmitSteps(engineerFlow, rectification).map(s => ({ ...s, status: "pending" })),
            error: null,
            done: false,
        });
    };

    const setStepStatus = (key, status) => {
        setSubmitModal(prev => ({
            ...prev,
            steps: prev.steps.map(s => (s.key === key ? { ...s, status } : s)),
        }));
    };

    const failSubmitModal = (stepLabel, message) => {
        setSubmitModal(prev => ({ ...prev, error: { stepLabel, message } }));
    };

    const finishSubmitModal = () => {
        setSubmitModal(prev => ({ ...prev, done: true }));
    };

    const closeSubmitModal = () => {
        setSubmitModal({ open: false, steps: [], error: null, done: false });
    };

    // ---------- Network helpers ----------

    // Used for the submission steps themselves (upload/stamp/finalSubmit).
    // Throws on timeout, network failure, or 401/403 (session expired), with clear flags.
    const fetchWithTimeout = async (url, options = {}, timeoutMs = 36000) => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        try {
            const res = await fetch(url, { ...options, signal: controller.signal });
            clearTimeout(timer);
            if (res.status === 401 || res.status === 403) {
                const authErr = new Error("Session expired");
                authErr.isSessionExpired = true;
                throw authErr;
            }
            return res;
        } catch (err) {
            clearTimeout(timer);
            if (err.isSessionExpired) throw err;
            const wrapped = new Error(
                err.name === "AbortError" ? "Request timed out" : err.message || "Failed to fetch"
            );
            wrapped.isNetworkError = err.name === "AbortError" || err.message === "Failed to fetch";
            throw wrapped;
        }
    };

    // Used only for the session-check call — does NOT throw on 401,
    // since here a 401 is an expected, readable answer ("no session"), not an error.
    const fetchWithTimeoutRaw = async (url, options = {}, timeoutMs = 25000) => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        try {
            const res = await fetch(url, { ...options, signal: controller.signal });
            clearTimeout(timer);
            return res;
        } catch (err) {
            clearTimeout(timer);
            const wrapped = new Error(
                err.name === "AbortError" ? "Request timed out" : err.message || "Failed to fetch"
            );
            wrapped.isNetworkError = err.name === "AbortError" || err.message === "Failed to fetch";
            throw wrapped;
        }
    };

    // Checks /api/auth/session before starting submission
    const checkSessionValid = async () => {
        try {
            const res = await fetchWithTimeoutRaw(`${API_BASE_URL}/session-check`, {
                method: "GET",
                credentials: "include",
            }, 10000);
            if (res.status === 401) return false;
            return true; // 200 (active) or any other non-401 — don't block on ambiguous cases
        } catch (err) {
            // If the check itself fails on network, don't block —
            // let the real submission calls surface the actual error.
            return true;
        }
    };



    const fetchNoTimeout = async (url, options = {}) => {
        try {
            const res = await fetch(url, options);
            if (res.status === 401 || res.status === 403) {
                const authErr = new Error("Session expired");
                authErr.isSessionExpired = true;
                throw authErr;
            }
            return res;
        } catch (err) {
            if (err.isSessionExpired) throw err;
            const wrapped = new Error(err.message || "Failed to fetch");
            // No AbortController here, so this can only be a real connectivity
            // failure (offline, DNS, connection reset) — not a client-imposed timeout.
            wrapped.isNetworkError = err.message === "Failed to fetch";
            throw wrapped;
        }
    };

    const uploadWithRetry = async (url, formData, label, maxRetries = 1) => {
        let lastErr;
        for (let attempt = 0;attempt <= maxRetries;attempt++) {
            const start = Date.now();
            try {
                const res = await fetchNoTimeout(url, { method: "POST", body: formData, credentials: "include" });
                return res;
            } catch (err) {
                lastErr = err;
                const elapsed = Date.now() - start;
                console.warn(`[${label}] attempt ${attempt + 1}/${maxRetries + 1} failed after ${elapsed}ms: ${err.message}`);
                if (err.isSessionExpired) throw err; // never retry on expired session
                if (attempt < maxRetries) {
                    await new Promise(r => setTimeout(r, 1500)); // brief backoff before retry
                }
            }
        }
        throw lastErr;
    };


    const parseServerDateTime = (str) => {
        if (!str) return null;
        const match = /^(\d{2})-(\d{2})-(\d{4})\s+(\d{2}):(\d{2})$/.exec(str.trim());
        if (!match) return str; // not in the expected shape — pass through unchanged
        const [, dd, mm, yyyy, hh, min] = match;
        return `${yyyy}-${mm}-${dd}T${hh}:${min}:00`;
    };


    const handleSubmitInspection = async () => {
        if (!validateSupportingDocDescriptions()) return;


        // ========================================================
        // DETERMINE ROLE FROM USER PERMISSION
        // ========================================================

        const isEngg =
            inspectionAccessType === "ENGINEER";

        const isCon =
            inspectionAccessType === "CONTRACTOR";


        // ========================================================
        // VALIDATE INSPECTION PERMISSION
        // ========================================================

        if (!isEngg && !isCon) {

            alert(
                "Unable to determine inspection permission. Please reload the page."
            );

            return;
        }


        // ========================================================
        // UPLOADED BY
        // Contractor -> CON
        // Engineer   -> ENGG
        // ========================================================

        const uploadedBy =
            isEngg
                ? "ENGG"
                : "CON";


        // ========================================================
        // RFI REQUIRED CHECK
        // ========================================================

        const rfiRequired =
            String(isRfiRequired ?? "")
                .trim()
                .toLowerCase();

        const isRfiNotRequired =
            rfiRequired === "no";


        // ========================================================
        // RECTIFICATION
        // ========================================================

        const isReturningForRectification =
            inspectionStatus === "Returned_For_Rectification";

        const skipFinalConfirmation =
            isEngg &&
            isReturningForRectification;


        // ========================================================
        // ENGINEER VALIDATION
        // ========================================================

        if (isEngg) {

            if (!inspectionStatus) {

                alert(
                    "Please select Inspection Status!"
                );

                return;
            }

            if (
                inspectionStatus !== "Accepted" &&
                !String(engineerRemarks || "").trim()
            ) {

                alert(
                    `Remarks are mandatory when Inspection is ${inspectionStatus}!`
                );

                return;
            }

            if (
                inspectionStatus ===
                "Returned_For_Rectification"
            ) {

                const confirmAction =
                    window.confirm(
                        "Are you sure you want to return this for rectification?"
                    );

                if (!confirmAction) {
                    return;
                }
            }
        }


        // ========================================================
        // CONTRACTOR: SITE IMAGE / VIDEO IS COMPULSORY
        // At least one image/video must be uploaded by the contractor.
        // ========================================================

        if (isCon) {

            const hasUploadedSiteMedia =
                String(rfiData?.conSiteImgs || "")
                    .split(",")
                    .map(x => x.trim())
                    .filter(Boolean)
                    .length > 0;

            if (!hasUploadedSiteMedia && !offlineSiteMediaQueued) {

                if (galleryImages?.[0]) {
                    alert(
                        "You have selected a site image/video but not uploaded it yet. " +
                        "Please click the Upload button next to it before submitting."
                    );
                } else {
                    alert(
                        "Site image/video is compulsory. " +
                        "Please upload at least one site image or video before submitting."
                    );
                }

                return;
            }
        }


        // ========================================================
        // ONLINE / OFFLINE VALIDATION
        // ========================================================

        if (
            inspectionMode !== "OFFLINE"
        ) {

            // ----------------------------------------------------
            // ONLINE
            // ----------------------------------------------------

            if (
                (isCon || !isReturningForRectification) &&
                !validateStep()
            ) {

                return;
            }

            if (
                isCon &&
                !validateConSideTestTypeStep()
            ) {

                setIsSubmitting(false);
                return;
            }

        } else {

            // ----------------------------------------------------
            // OFFLINE
            // ----------------------------------------------------

            if (
                (isCon || !isReturningForRectification) &&
                !validateMeasurements()
            ) {

                return;
            }

            if (
                isCon &&
                !validateConSideTestTypeStep()
            ) {

                setIsSubmitting(false);
                return;
            }
        }


        // ========================================================
        // ENCLOSURES
        //
        // Only validate when RFI is required.
        // ========================================================

        if (
            !isRfiNotRequired &&
            (isCon || !isReturningForRectification) &&
            !validateEnclosures()
        ) {

            return;
        }


        // ========================================================
        // PREVENT DOUBLE SUBMISSION
        // ========================================================

        if (isSubmitting) {
            return;
        }


        // ========================================================
        // FINAL CONFIRMATION
        // ========================================================

        if (!skipFinalConfirmation) {

            const confirmed =
                await showConfirmationModal(
                    "I hereby confirm that the information submitted in this RFI is accurate and complete..."
                );

            if (!confirmed) {

                setIsSubmitting(false);
                return;
            }
        }


        // ========================================================
        // CONTRACTOR CHECKLIST VALIDATION
        //
        // Only relevant when RFI is required.
        // ========================================================

        if (
            isCon &&
            !isRfiNotRequired
        ) {

            const safeEnclosureStates =
                enclosureStates &&
                    typeof enclosureStates === "object"
                    ? enclosureStates
                    : {};

            const hasNo =
                Object.values(
                    safeEnclosureStates
                ).some(
                    (enc) =>
                        Array.isArray(enc?.checklist) &&
                        enc.checklist.some(
                            (row) =>
                                row?.contractorStatus === "NO"
                        )
                );

            if (hasNo) {

                alert(
                    "Submission blocked: Checklist contains 'NO'. Save as draft instead."
                );

                return;
            }
        }


        // ========================================================
        // EFFECTIVE INSPECTION STATUS
        // ========================================================

        let effectiveStatus =
            inspectionStatus;


        // ========================================================
        // ENGINEER CHECKLIST CONFLICT
        //
        // Only check checklist when RFI is required.
        // ========================================================

        if (
            isEngg &&
            !isRfiNotRequired &&
            !isReturningForRectification
        ) {

            const safeEnclosureStates =
                enclosureStates &&
                    typeof enclosureStates === "object"
                    ? enclosureStates
                    : {};

            const conflict =
                Object.values(
                    safeEnclosureStates
                ).some(
                    (enc) =>
                        Array.isArray(enc?.checklist) &&
                        enc.checklist.some(
                            (row) =>
                                row?.contractorStatus === "YES" &&
                                row?.engineerStatus === "NO"
                        )
                );

            if (conflict) {

                effectiveStatus =
                    "Rejected";

                setInspectionStatus(
                    "Rejected"
                );

                alert(
                    "Contractor marked YES but Engineer marked NO — Inspection auto-rejected."
                );
            }
        }


        // ========================================================
        // START SUBMISSION
        // ========================================================

        setIsSubmitting(true);

        openSubmitModal(
            isEngg,
            isReturningForRectification
        );

        setStepStatus(
            "session",
            "active"
        );


        // ========================================================
        // SESSION CHECK
        // ========================================================

        const sessionOk =
            await checkSessionValid();

        if (!sessionOk) {

            setStepStatus(
                "session",
                "error"
            );

            failSubmitModal(
                "Session",
                "Your login session has expired. Please log in again to continue."
            );

            setIsSubmitting(false);
            return;
        }

        setStepStatus(
            "session",
            "done"
        );


        try {

            // ========================================================
            // FORM DATA
            // ========================================================

            const formData =
                new FormData();


            // ========================================================
            // SUPPORTING FILES
            //
            // IMPORTANT:
            // Always normalize supportingDocs to an array.
            // ========================================================

            const safeSupportingDocs =
                Array.isArray(supportingDocs)
                    ? supportingDocs
                    : [];


            const supportingFiles =
                safeSupportingDocs
                    .filter(
                        (doc) =>
                            doc?.file
                    )
                    .map(
                        (doc) =>
                            doc.file
                    );


            const supportingDescriptions =
                safeSupportingDocs
                    .map(
                        (doc) =>
                            doc?.description || ""
                    );


            if (
                supportingFiles.length > 0
            ) {

                supportingFiles.forEach(
                    (file) => {

                        if (file) {

                            formData.append(
                                "supportingFiles",
                                file
                            );
                        }
                    }
                );
            }


            // ========================================================
            // INSPECTION PAYLOAD
            // ========================================================

            const safeMeasurements =
                Array.isArray(measurements)
                    ? measurements
                    : [];

            const inspectionPayload = {

                inspectionId:
                    inspectionId || null,

                rfiId:
                    rfiData?.id || null,

                // ====================================================
                // UPLOADER
                // CON  = Contractor
                // ENGG = Engineer
                // ====================================================

                uploadedBy:
                    uploadedBy,

                location:
                    locationText || null,

                chainage:
                    chainage || null,

                nameOfRepresentative:
                    contractorRep || null,

                // ====================================================
                // MULTIPLE MEASUREMENTS
                // One measurement row = one activity
                // ====================================================

                measurements:
                    safeMeasurements.map(row => ({
						id: row?.id != null
						                ? parseInt(row.id, 10)
						                : null,
						component: row?.component || null,
						element: row?.element || null,


                        activityIdFk:
                            row?.activityIdFk != null
                                ? parseInt(row.activityIdFk, 10)
                                : null,

                        activityName:
                            row?.activityName || null,

                        measurementType:
                            row?.type || null,

                        // IMPORTANT:
                        // Backend JSON property names are l, b, h, no

                        l:
                            row?.L !== "" && row?.L != null
                                ? parseFloat(row.L)
                                : null,

                        b:
                            row?.B !== "" && row?.B != null
                                ? parseFloat(row.B)
                                : null,

                        h:
                            row?.H !== "" && row?.H != null
                                ? parseFloat(row.H)
                                : null,

                        weight:
                            row?.weight !== "" && row?.weight != null
                                ? parseFloat(row.weight)
                                : null,

                        units:
                            row?.units || null,

                        no:
                            row?.No !== "" && row?.No != null
                                ? parseInt(row.No, 10)
                                : null,

                        totalQty:
                            row?.total !== "" && row?.total != null
                                ? parseFloat(row.total)
                                : null
                    })),

                // ====================================================
                // INSPECTION DETAILS
                // ====================================================

                testInsiteLab:
                    testInSiteOrLab || null,

                inspectionStatus:
                    effectiveStatus || null,

                engineerRemarks:
                    engineerRemarks || null,

                // ====================================================
                // DESCRIPTION
                //
                // Engineer   -> overallComments2
                // Contractor -> overallComments
                // ====================================================

                descriptionEnclosure:
                    isEngg
                        ? (overallComments2 || "")
                        : (overallComments || ""),

                supportingDescriptions:
                    supportingDescriptions || [],

                inspectionMode:
                    inspectionMode || "",
                ...(showInspectionDetails  ? {
                    fddTestPitNos: fddTestPitNos.trim() || null,
                    fieldCompactionPercentage: fieldCompactionPercentage === "" ? null : Number(fieldCompactionPercentage),
                    manpowerDeployment: manpowerDeployment.trim() || null,
                    mpDeploymentDetails: mpDeploymentDetails.trim() || null
                } : {}),
            };


            // ========================================================
            // APPEND JSON DATA
            // ========================================================

            formData.append(
                "data",
                JSON.stringify(
                    inspectionPayload
                )
            );


            // ========================================================
            // SELFIE
            // ========================================================

            if (selfieImage) {

                const selfieFile =
                    selfieImage instanceof File
                        ? selfieImage
                        : dataURLtoFile(
                            selfieImage,
                            "selfie.jpg"
                        );

                if (selfieFile) {

                    formData.append(
                        "selfie",
                        selfieFile
                    );
                }
            }


            // ========================================================
            // TEST REPORT
            // ========================================================

            if (testReportFile) {

                formData.append(
                    "testReport",
                    testReportFile
                );
            }


            // ========================================================
            // ENGINEER RECTIFICATION FLOW
            //
            // This flow skips PDF/upload/stamp.
            // ========================================================

            if (
                isEngg &&
                isReturningForRectification
            ) {

                setStepStatus(
                    "prep",
                    "active"
                );

                setStepStatus(
                    "prep",
                    "done"
                );

                setStepStatus(
                    "final",
                    "active"
                );

                let resEngg;

                try {

                    resEngg =
                        await fetchWithTimeout(
                            `${API_BASE_URL}/rfi/finalSubmit`,
                            {
                                method: "POST",
                                body: formData,
                                credentials: "include"
                            }
                        );

                } catch (err) {

                    setStepStatus(
                        "final",
                        "error"
                    );

                    if (
                        err.isSessionExpired
                    ) {

                        failSubmitModal(
                            "Session",
                            "Your session expired during submission. Please log in again."
                        );

                    } else if (
                        err.isNetworkError
                    ) {

                        failSubmitModal(
                            "Final submit",
                            "Poor internet connection. Please retry."
                        );

                    } else {

                        failSubmitModal(
                            "Final submit",
                            `Final submit error: ${err.message}`
                        );
                    }

                    setIsSubmitting(false);
                    return;
                }


                if (!resEngg.ok) {

                    const errText =
                        await resEngg
                            .text()
                            .catch(
                                () => ""
                            );

                    setStepStatus(
                        "final",
                        "error"
                    );

                    failSubmitModal(
                        "Final submit",
                        `Final submit failed: ${errText ||
                        resEngg.status
                        }`
                    );

                    setIsSubmitting(false);
                    return;
                }


                setStepStatus(
                    "final",
                    "done"
                );

                finishSubmitModal();

                setIsSubmitting(false);

                navigate(
                    "/rfi/inspection"
                );

                return;
            }


            // ========================================================
            // FULL FLOW
            //
            // RFI REQUIRED = YES
            // RFI REQUIRED = NO
            //
            // BOTH:
            // Generate PDF
            // -> Upload PDF
            //
            // ONLY YES:
            // -> Stamp
            //
            // BOTH:
            // -> Final Submit
            // ========================================================

            setStepStatus(
                "pdf",
                "active"
            );


            // ========================================================
            // USE ALREADY FORMATTED RFI ENCLOSURES
            // ========================================================

            const backendEnclosures =
                Array.isArray(
                    enclosuresData
                )
                    ? enclosuresData
                    : [];


            const safeEnclosureStatesForPdf =
                enclosureStates &&
                    typeof enclosureStates === "object"
                    ? JSON.parse(
                        JSON.stringify(
                            enclosureStates
                        )
                    )
                    : {};


            const merged =
                normalizeAndMergeEnclosures(
                    backendEnclosures,
                    safeEnclosureStatesForPdf
                );


            const checklistsByEnclosure =
                Array.isArray(merged)
                    ? merged.map(
                        (e) => {

                            const seen =
                                new Set();

                            const allFiles =
                                Array.isArray(
                                    e?.files
                                )
                                    ? e.files
                                    : (
                                        e?.files
                                            ? [e.files]
                                            : []
                                    );


                            const uniqueFiles =
                                allFiles.filter(
                                    (file) => {

                                        const key =
                                            typeof file === "string"
                                                ? file
                                                : file?.name;

                                        if (
                                            !key
                                        ) {
                                            return false;
                                        }

                                        if (
                                            seen.has(
                                                key
                                            )
                                        ) {

                                            return false;
                                        }

                                        seen.add(
                                            key
                                        );

                                        return true;
                                    }
                                );


                            const converted =
                                uniqueFiles
                                    .filter(
                                        Boolean
                                    )
                                    .map(
                                        (file) =>
                                            convertToPreviewUrl(
                                                file
                                            )
                                    );


                            return {

                                rfiDescription:
                                    e?.rfiDescription ||
                                    "",

                                enclosure:
                                    e?.enclosureName ||
                                    e?.encloserName ||
                                    e?.enclosure ||
                                    "",

                                enclosureName:
                                    e?.enclosureName ||
                                    e?.encloserName ||
                                    e?.enclosure ||
                                    "",

                                encloserName:
                                    e?.encloserName ||
                                    e?.enclosureName ||
                                    e?.enclosure ||
                                    "",

                                description:
                                    e?.description ||
                                    "",

                                checklist:
                                    Array.isArray(
                                        e?.checklist
                                    )
                                        ? e.checklist
                                        : [],

                                filePath:
                                    converted,

                                _ids:
                                    Array.isArray(e?._ids)
                                        ? e._ids
                                        : []
                            };
                        }
                    )
                    : [];


            // ========================================================
            // EXISTING SUPPORTING DOCUMENTS
            // CONTRACTOR + ENGINEER
            // ========================================================

            let contractorSupportingDocs = [];
            let engineerSupportingDocs = [];


            // ========================================================
            // PARSE CONTRACTOR SUPPORTING DOCUMENTS
            // ========================================================

            try {

                if (
                    rfiData?.conSupDocs
                ) {

                    contractorSupportingDocs =
                        typeof rfiData.conSupDocs === "string"
                            ? JSON.parse(
                                rfiData.conSupDocs
                            )
                            : rfiData.conSupDocs;


                    if (
                        !Array.isArray(
                            contractorSupportingDocs
                        )
                    ) {

                        contractorSupportingDocs =
                            [];
                    }
                }

            } catch (err) {

                console.error(
                    "Failed to parse contractor supporting documents:",
                    err
                );

                contractorSupportingDocs =
                    [];
            }


            // ========================================================
            // PARSE ENGINEER SUPPORTING DOCUMENTS
            // ========================================================

            try {

                if (
                    rfiData?.enggSupDocs
                ) {

                    engineerSupportingDocs =
                        typeof rfiData.enggSupDocs === "string"
                            ? JSON.parse(
                                rfiData.enggSupDocs
                            )
                            : rfiData.enggSupDocs;


                    if (
                        !Array.isArray(
                            engineerSupportingDocs
                        )
                    ) {

                        engineerSupportingDocs =
                            [];
                    }
                }

            } catch (err) {

                console.error(
                    "Failed to parse engineer supporting documents:",
                    err
                );

                engineerSupportingDocs =
                    [];
            }


            // ========================================================
            // EXISTING DB FILES - CONTRACTOR
            // ========================================================

            const contractorSupportingDocsForPdf =
                contractorSupportingDocs
                    .filter(
                        (doc) =>
                            doc?.filePath
                    )
                    .map(
                        (doc) => ({

                            file:
                                `${API_BASE_URL}/rfi/supporting-docs?fileName=${encodeURIComponent(
                                    doc.filePath
                                )}`,

                            description:
                                doc.documentsDescription || "",

                            fileName:
                                doc.filePath,

                            uploadedBy:
                                "CON",

                            source:
                                "DB"
                        })
                    );


            // ========================================================
            // EXISTING DB FILES - ENGINEER
            // ========================================================

            const engineerSupportingDocsForPdf =
                engineerSupportingDocs
                    .filter(
                        (doc) =>
                            doc?.filePath
                    )
                    .map(
                        (doc) => ({

                            file:
                                `${API_BASE_URL}/rfi/supporting-docs?fileName=${encodeURIComponent(
                                    doc.filePath
                                )}`,

                            description:
                                doc.documentsDescription || "",

                            fileName:
                                doc.filePath,

                            uploadedBy:
                                "ENGG",

                            source:
                                "DB"
                        })
                    );


            // ========================================================
            // NEWLY SELECTED FORM FILES
            // ========================================================

            const newSupportingDocsForPdf =
                safeSupportingDocs
                    .filter(
                        (doc) =>
                            doc?.file
                    )
                    .map(
                        (doc) => ({

                            file:
                                doc.file,

                            description:
                                doc.description || "",

                            fileName:
                                doc.file?.name || "",

                            uploadedBy:
                                uploadedBy,

                            source:
                                "FORM"
                        })
                    );


            // ========================================================
            // MERGE ALL SUPPORTING FILES
            // ========================================================

            const supportingDocsForPdf = [

                ...contractorSupportingDocsForPdf,

                ...engineerSupportingDocsForPdf,

                ...newSupportingDocsForPdf

            ].filter(
                (doc) =>
                    doc?.file
            );

			// ========================================================
			// ATTACHMENTS
			// ========================================================

			const safeAttachmentFiles = Array.isArray(attachmentFile)
			    ? attachmentFile
			    : (
			        attachmentFile
			            ? [attachmentFile]
			            : []
			    );

			const attachmentsForPdf = safeAttachmentFiles
			    .filter(
			        (d) =>
			            d?.file ||
			            d?.fileName ||
			            d?.attachmentFileName
			    )
			    .map(
			        (d) => {

			            const fullPath =
			                d.attachmentFileName ||
			                d.fileName ||
			                "";

			            const fileName = fullPath
			                ? fullPath.split(/[\\/]/).pop()
			                : "";

			            return {
			                file:
			                    d.file instanceof File
			                        ? d.file
			                        : (
			                            d.file ||
			                            (
			                                fullPath
			                                    ? `${API_BASE_URL}/rfi/attachments?fileName=${encodeURIComponent(
			                                        fullPath
			                                    )}`
			                                    : ""
			                            )
			                        ),

			                description:
			                    d.fileDescription ||
			                    d.description ||
			                    "",

			                fileName:
			                    d.fileName ||
			                    fileName ||
			                    d.file?.name ||
			                    ""
			            };
			        }
			    )
			    .filter(
			        (doc) => doc.file
			    )
			    .filter(
			        (doc, index, self) =>
			            index === self.findIndex(
			                (d) =>
			                    d.file === doc.file
			            )
			    );


            // ========================================================
            // SITE IMAGES
            // ========================================================

            let images = {
                contractor: [],
                engineer: []
            };


            try {

                const contractorImages =
                    rfiData?.conSiteImgs
                        ? String(
                            rfiData.conSiteImgs
                        )
                            .split(",")
                            .map(
                                (path) =>
                                    path.trim()
                            )
                            .filter(
                                Boolean
                            )
                        : [];


                const engineerImages =
                    rfiData?.enggSiteImgs
                        ? String(
                            rfiData.enggSiteImgs
                        )
                            .split(",")
                            .map(
                                (path) =>
                                    path.trim()
                            )
                            .filter(
                                Boolean
                            )
                        : [];


                images = {

                    contractor:
                        await Promise.all(
                            contractorImages.map(
                                async (imgPath) => {

                                    const encodedPath =
                                        encodeURIComponent(
                                            imgPath
                                        );

                                    const imageUrl =
                                        `${API_BASE_URL}/api/validation/previewFiles?filepath=${encodedPath}`;

                                    try {

                                        return await toBase64(
                                            imageUrl
                                        );

                                    } catch (error) {

                                        console.error(
                                            "Failed to load contractor image:",
                                            imgPath,
                                            error
                                        );

                                        return null;
                                    }
                                }
                            )
                        ),

                    engineer:
                        await Promise.all(
                            engineerImages.map(
                                async (imgPath) => {

                                    const encodedPath =
                                        encodeURIComponent(
                                            imgPath
                                        );

                                    const imageUrl =
                                        `${API_BASE_URL}/api/validation/previewFiles?filepath=${encodedPath}`;

                                    try {

                                        return await toBase64(
                                            imageUrl
                                        );

                                    } catch (error) {

                                        console.error(
                                            "Failed to load engineer image:",
                                            imgPath,
                                            error
                                        );

                                        return null;
                                    }
                                }
                            )
                        )
                };


                // Remove failed images
                images.contractor =
                    images.contractor.filter(
                        Boolean
                    );

                images.engineer =
                    images.engineer.filter(
                        Boolean
                    );

            } catch (err) {

                console.error(
                    "Error loading site images:",
                    err
                );

                setStepStatus(
                    "pdf",
                    "error"
                );

                failSubmitModal(
                    "Generating PDF",
                    "Could not load site images. Please check your network and retry."
                );

                setIsSubmitting(false);
                return;
            }


            // ========================================================
            // TEST REPORT
            // ========================================================

            let testReportFileData =
                null;

            try {

                if (
                    testReportFile instanceof File
                ) {

                    testReportFileData =
                        testReportFile;

                } else if (
                    rfiData?.testReport
                ) {

                    const encodedPath =
                        encodeURIComponent(
                            String(
                                rfiData.testReport
                            ).trim()
                        );

                    testReportFileData =
                        `${API_BASE_URL}/api/validation/previewFiles?filepath=${encodedPath}`;
                }

            } catch (err) {

                console.error(
                    "Error loading test report:",
                    err
                );

                testReportFileData =
                    null;
            }


            // ========================================================
            // TIMESTAMP
            // ========================================================

            const timestamp =
                new Date()
                    .toLocaleString(
                        "en-GB",
                        {
                            day: "2-digit",
                            month: "2-digit",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                            hour12: false
                        }
                    )
                    .replace(
                        ",",
                        ""
                    );


            // ========================================================
            // GENERATE PDF
            //
            // RFI REQUIRED = YES -> generateInspectionPdf
            // RFI REQUIRED = NO  -> generateInspectionPdfRfiNo
            // ========================================================

            let doc;
            let pdfGroups = {
                enclosures: [],
                supporting: [],
                testReports: [],
                attachments: []
            };

            let pdfBlob;


            try {

                // ----------------------------------------------------
                // NORMALIZE DATA BEFORE PDF GENERATION
                // ----------------------------------------------------

                const safeChecklistsByEnclosure =
                    Array.isArray(
                        checklistsByEnclosure
                    )
                        ? checklistsByEnclosure
                        : [];

                const safeSupportingDocsForPdf =
                    Array.isArray(
                        supportingDocsForPdf
                    )
                        ? supportingDocsForPdf
                        : [];

                const safeAttachmentsForPdf =
                    Array.isArray(
                        attachmentsForPdf
                    )
                        ? attachmentsForPdf
                        : [];

                const safeMeasurementsForPdf =
                    Array.isArray(
                        measurements
                    )
                        ? measurements
                        : [];

                const safeMaterialDetailsForPdf =
                    Array.isArray(
                        materialDetails
                    )
                        ? materialDetails
                        : [];

                const safeWorkDetailsForPdf =
                    Array.isArray(
                        workDetails
                    )
                        ? workDetails
                        : [];


                // ----------------------------------------------------
                // PDF PAYLOAD
                // ----------------------------------------------------


                const pdfPayload = {

                    rfi_Id:
                        rfiData?.rfi_Id,

                    rfiCategory:
                        rfiData?.rfiCategory ||
                        "",

                    inspectionMode:
                        inspectionMode ||
                        "",

                    rfiRequired:
                        isRfiRequired ||
                        "",

                    contract:
                        rfiData?.contract,

                    contractor:
                        rfiData?.contractorName,
						authorityEngineer:
						    rfiData?.authorityEngineer,						

                    contractorRep:
                        contractorRep,

                    location:
                        rfiData?.rfiCategory === "MATERIAL"
                            ? (
                                rfiData?.location ||
                                ""
                            )
                            : (
                                locationText ||
                                ""
                            ),

                    chainage:
                        chainage ||
                        "",

                    conSubmittedOn:
                        isEngg
                            ? (
                                isRfiNotRequired
                                    ? (
                                        rfiData?.contractorSubmittedOn ||
                                        ""
                                    )
                                    : null
                            )
                            : timestamp,

                    enggSubmittedOn:
                        isEngg
                            ? timestamp
                            : null,

                    raisedOn:
                        parseServerDateTime(
                            rfiData?.createdAt
                        ),

                    rfiDescriptionSelected:
                        rfiData?.rfiDescription ||
                        "",

                    rfiDescription:
                        rfiData?.description ||
                        "",

                    structureType:
                        rfiData?.structureType ||
                        "",

						chainageFrom:
						    rfiData?.rfiCategory === "WORK" &&
						        [
						            "earthwork",
						            "blanketing",
						            "tunnel",
						            "trackwork"
						        ].includes(
						            String(rfiData?.structureType || "")
						                .replace(/\s+/g, "")
						                .toLowerCase()
						        )
						        ? (rfiData?.chainageFrom || "")
						        : "",

						chainageTo:
						    rfiData?.rfiCategory === "WORK" &&
						        [
						            "earthwork",
						            "blanketing",
						            "tunnel",
						            "trackwork"
						        ].includes(
						            String(rfiData?.structureType || "")
						                .replace(/\s+/g, "")
						                .toLowerCase()
						        )
						        ? (rfiData?.chainageTo || "")
						        : "",

                    layer:
                        rfiData?.rfiCategory === "WORK" &&
                            [
                                "earthwork",
                                "blanketing"
                            ].includes(
                                String(
                                    rfiData?.structureType ||
                                    ""
                                )
                                    .replace(
                                        /\s+/g,
                                        ""
                                    )
                                    .toLowerCase()
                            )
                            ? (
                                rfiData?.layer ||
                                ""
                            )
                            : "",

                    Structure:
                        rfiData?.structure,

                    Component:
                        rfiData?.component,

                    Element:
                        rfiData?.element,

                    activity:
                        rfiData?.activity,

                    inspectionStatus:
                        String(
                            effectiveStatus ||
                            ""
                        ).trim(),

                    enclosures:
                        safeChecklistsByEnclosure,

                    supportingDocs:
                        safeSupportingDocsForPdf,

                    attachementFiles:
                        safeAttachmentsForPdf,

                    inspDescriptionCon:
                        overallComments ||
                        "",

                    inspDescriptionEngg:
                        overallComments2 ||
                        "",
						
					material:
						    rfiData?.materials || "",

					materialTestNames:
						    rfiData?.materialTestNames || "",	


                    // ----------------------------------------------------
                    // EARTHWORK / BLANKETING DETAILS
                    // ----------------------------------------------------

                    ...(
                        rfiData?.rfiCategory === "WORK" &&
                            ["earthwork", "blanketing"].includes(
                                String(rfiData?.structureType || "")
                                    .trim()
                                    .toLowerCase()
                            )
                            ? {
                                fddTestPitNos: rfiData?.fddTestPitNos ?? "",
                                fieldCompactionPercentage:
                                    rfiData?.fieldCompactionPercentage ?? "",
                                manpowerDeployment: rfiData?.manpowerDeployment ?? "",
                                mpDeploymentDetails: rfiData?.mpDeploymentDetails ?? "",
                            }
                            : {}
                    ),

                    // ----------------------------------------------------
                    // MEASUREMENTS
                    // ----------------------------------------------------

                    measurements:
                        safeMeasurementsForPdf.map(
                            (m) => ({

                                component: m?.component || "",
                                element: m?.element || "",

                                activityName:
                                    m?.activityName ||
                                    "",

                                description:
                                    m?.description || "",

                                billItem:
                                    m?.billItem || "",

                                type:
                                    m?.type ||
                                    "",

                                l:
                                    m?.L ?? "",

                                b:
                                    m?.B ?? "",

                                h:
                                    m?.H ?? "",

                                weight:
                                    m?.weight ?? "",

                                units:
                                    m?.units ||
                                    "",

                                no:
                                    m?.No ?? "",

                                total:
                                    m?.total ?? ""

                            })
                        ),

                    boqRows,

                    isBillItemSelected,

                    // ----------------------------------------------------
                    // MATERIAL DETAILS
                    // ----------------------------------------------------

                    materialDetails:
                        rfiData?.rfiCategory ===
                            "MATERIAL"
                            ? safeMaterialDetailsForPdf.map(
                                (m) => ({

                                    material:
                                        m?.material ||
                                        "",

                                    inspectionQuantity:
                                        m?.inspectionQuantity ||
                                        ""

                                })
                            )
                            : [],

                    engineerRemarks:
                        engineerRemarks ||
                        "",

                    testReportFile:
                        testReportFileData,

                    contractorRemarks:
                        rfiData?.contractorRemarks ||
                        "",

                    images:
                        images,
						validationList: Array.isArray(validationList)
						    ? validationList
						    : [],
                };



                if (isRfiNotRequired) {



                    const rfiNoResult =
                        await generateInspectionPdfRfiNo(
                            pdfPayload
                        );

                    // ----------------------------------------------------
                    // Validate generator result
                    // ----------------------------------------------------

                    if (!rfiNoResult) {

                        throw new Error(
                            "RFI-NO PDF generator returned no result."
                        );
                    }

                    doc =
                        rfiNoResult.doc;

                    if (!doc) {

                        throw new Error(
                            "RFI-NO PDF generator returned an undefined PDF document."
                        );
                    }

                    // ----------------------------------------------------
                    // Extract supporting documents
                    // ----------------------------------------------------

                    const rfiNoSupporting =
                        Array.isArray(
                            rfiNoResult?.pdfGroups?.supporting
                        )
                            ? rfiNoResult.pdfGroups.supporting
                            : [];

                    // ----------------------------------------------------
                    // Extract attachments
                    // ----------------------------------------------------

                    const rfiNoAttachments =
                        Array.isArray(
                            rfiNoResult?.pdfGroups?.attachments
                        )
                            ? rfiNoResult.pdfGroups.attachments
                            : [];

                    // ----------------------------------------------------
                    // Store normalized groups
                    // ----------------------------------------------------

                    pdfGroups = {

                        // RFI-NO does not use these
                        enclosures: [],

                        testReports: [],

                        // Actual external PDFs
                        supporting:
                            rfiNoSupporting,

                        attachments:
                            rfiNoAttachments
                    };



                    const hasRfiNoExternalPdfs =
                        rfiNoSupporting.length > 0 ||
                        rfiNoAttachments.length > 0;

                    if (
                        hasRfiNoExternalPdfs
                    ) {

                        console.log(
                            "RFI-NO external PDFs found."
                        );

                        console.log(
                            "Starting RFI-NO external PDF merge..."
                        );

                        pdfBlob =
                            await mergeRfiNoWithExternalPdfs(
                                doc,
                                {
                                    supporting:
                                        rfiNoSupporting,

                                    attachments:
                                        rfiNoAttachments
                                }
                            );

                    } else {

                        console.log(
                            "RFI-NO has no supporting PDFs or attachments."
                        );

                        pdfBlob =
                            doc.output(
                                "blob"
                            );
                    }

                    // ----------------------------------------------------
                    // Validate merged PDF
                    // ----------------------------------------------------

                    if (
                        !pdfBlob ||
                        pdfBlob.size === 0
                    ) {

                        throw new Error(
                            "RFI-NO PDF generation returned an empty PDF."
                        );
                    }



                } else {

                    // =================================================
                    // RFI-YES
                    //
                    // Existing generator + common merge.
                    // =================================================

                    const rfiYesResult =
                        await generateInspectionPdf(
                            pdfPayload
                        );


                    if (!rfiYesResult) {

                        throw new Error(
                            "RFI PDF generator returned no result."
                        );
                    }


                    doc =
                        rfiYesResult.doc;


                    pdfGroups = {

                        enclosures:
                            Array.isArray(
                                rfiYesResult?.pdfGroups?.enclosures
                            )
                                ? rfiYesResult.pdfGroups.enclosures
                                : [],

                        supporting:
                            Array.isArray(
                                rfiYesResult?.pdfGroups?.supporting
                            )
                                ? rfiYesResult.pdfGroups.supporting
                                : [],

                        testReports:
                            Array.isArray(
                                rfiYesResult?.pdfGroups?.testReports
                            )
                                ? rfiYesResult.pdfGroups.testReports
                                : [],

                        attachments:
                            Array.isArray(
                                rfiYesResult?.pdfGroups?.attachments
                            )
                                ? rfiYesResult.pdfGroups.attachments
                                : [],
                        validationInserts:
                            Array.isArray(
                                rfiYesResult?.pdfGroups?.validationInserts
                            )
                                ? rfiYesResult.pdfGroups.validationInserts
                                : []
                    };


                    if (!doc) {

                        throw new Error(
                            "RFI PDF generator returned an undefined PDF document."
                        );
                    }


                    // ------------------------------------------------
                    // SAFE CHECK BEFORE MERGING
                    // ------------------------------------------------

                    const hasExternalPdfs =
                        pdfGroups.enclosures.length > 0 ||
                        pdfGroups.supporting.length > 0 ||
                        pdfGroups.testReports.length > 0 ||
                        pdfGroups.attachments.length > 0 ||
                        pdfGroups.validationInserts.length > 0;


                    if (
                        hasExternalPdfs
                    ) {

                        pdfBlob =
                            await mergeWithExternalPdfs(
                                doc,
                                pdfGroups
                            );

                    } else {

                        pdfBlob =
                            doc.output(
                                "blob"
                            );
                    }
                }


                // ====================================================
                // FINAL PDF VALIDATION
                // ====================================================

                if (!pdfBlob) {

                    throw new Error(
                        "PDF generation returned an empty PDF blob."
                    );
                }


                console.log(
                    "PDF generated successfully."
                );

            } catch (err) {

                console.error(
                    "PDF GENERATION ERROR:",
                    err
                );

                setStepStatus(
                    "pdf",
                    "error"
                );

                failSubmitModal(
                    "Generating PDF",
                    `PDF generation failed: ${err?.message ||
                    "Unknown PDF generation error"
                    }`
                );

                setIsSubmitting(false);
                return;
            }


            setStepStatus(
                "pdf",
                "done"
            );


            setStepStatus(
                "upload",
                "active"
            );


            // ========================================================
            // CONTRACTOR FLOW
            // ========================================================

            if (!isEngg) {

                const pdfFormData =
                    new FormData();


                pdfFormData.append(
                    "pdf",
                    pdfBlob,
                    `${rfiData?.id}.pdf`
                );


                pdfFormData.append(
                    "rfiId",
                    rfiData?.id
                );


                pdfFormData.append(
                    "uploadedBy",
                    "CON"
                );


                let uploadRes;

                try {

                    uploadRes =
                        await uploadWithRetry(
                            `${API_BASE_URL}/rfi/uploadPdfContractor`,
                            pdfFormData,
                            "uploadPdfContractor"
                        );

                } catch (err) {

                    setStepStatus(
                        "upload",
                        "error"
                    );

                    if (
                        err.isSessionExpired
                    ) {

                        failSubmitModal(
                            "Session",
                            "Your session expired during submission. Please log in again."
                        );

                    } else if (
                        err.isNetworkError
                    ) {

                        failSubmitModal(
                            "Upload Inspection Pdf",
                            "Poor internet connection while uploading Inspection Pdf. Please retry."
                        );

                    } else {

                        failSubmitModal(
                            "Upload Inspection Pdf",
                            `Upload Inspection Pdf failed: ${err.message}`
                        );
                    }

                    setIsSubmitting(false);
                    return;
                }


                if (!uploadRes.ok) {

                    setStepStatus(
                        "upload",
                        "error"
                    );

                    failSubmitModal(
                        "Upload Inspection Pdf",
                        "Failed to upload Inspection Pdf. Please retry."
                    );

                    setIsSubmitting(false);
                    return;
                }


                setStepStatus(
                    "upload",
                    "done"
                );


                // ====================================================
                // E-SIGN / STAMPING
                //
                // ONLY WHEN RFI IS REQUIRED.
                //
                // RFI NO -> SKIP STAMPING
                // ====================================================

                if (!isRfiNotRequired) {

                    setStepStatus(
                        "stamp",
                        "active"
                    );


                    const formData1 =
                        new FormData();


                    formData1.append(
                        "rfiId",
                        rfiData?.id
                    );


                    formData1.append(
                        "txnId",
                        generateUniqueTxnId()
                    );


                    let stampRes;

                    try {

                        stampRes =
                            await fetchWithTimeout(
                                `${API_BASE_URL}/rfi/stampPdfFromXml`,
                                {
                                    method: "POST",
                                    body: formData1,
                                    credentials: "include"
                                }
                            );

                    } catch (err) {

                        setStepStatus(
                            "stamp",
                            "error"
                        );

                        if (
                            err.isSessionExpired
                        ) {

                            failSubmitModal(
                                "Session",
                                "Your session expired during submission. Please log in again."
                            );

                        } else if (
                            err.isNetworkError
                        ) {

                            failSubmitModal(
                                "E-Sign / Stamping",
                                "Poor internet connection during e-sign. Please retry."
                            );

                        } else {

                            failSubmitModal(
                                "E-Sign / Stamping",
                                `E-sign step failed: ${err.message}`
                            );
                        }

                        setIsSubmitting(false);
                        return;
                    }


                    if (!stampRes.ok) {

                        const errorText =
                            await stampRes
                                .text()
                                .catch(
                                    () => ""
                                );


                        setStepStatus(
                            "stamp",
                            "error"
                        );


                        failSubmitModal(
                            "E-Sign / Stamping",
                            `E-sign failed: ${errorText ||
                            stampRes.status
                            }`
                        );


                        setIsSubmitting(false);
                        return;
                    }


                    setStepStatus(
                        "stamp",
                        "done"
                    );
                }


                // ====================================================
                // FINAL SUBMIT - CONTRACTOR
                // ====================================================

                setStepStatus(
                    "final",
                    "active"
                );


                let resCon;

                try {

                    resCon =
                        await fetchWithTimeout(
                            `${API_BASE_URL}/rfi/finalSubmit`,
                            {
                                method: "POST",
                                body: formData,
                                credentials: "include"
                            }
                        );

                } catch (err) {

                    setStepStatus(
                        "final",
                        "error"
                    );

                    if (
                        err.isSessionExpired
                    ) {

                        failSubmitModal(
                            "Session",
                            "Your session expired during submission. Earlier steps completed, but final submit did not. Please log in again."
                        );

                    } else if (
                        err.isNetworkError
                    ) {

                        failSubmitModal(
                            "Final submit",
                            isRfiNotRequired
                                ? "Poor internet connection. PDF was uploaded, but final submit did not go through. Please retry."
                                : "Poor internet connection. PDF was uploaded and signed, but final submit did not go through. Please retry."
                        );

                    } else {

                        failSubmitModal(
                            "Final submit",
                            `Final submit error: ${err.message}`
                        );
                    }

                    setIsSubmitting(false);
                    return;
                }


                if (!resCon.ok) {

                    const errText =
                        await resCon
                            .text()
                            .catch(
                                () => ""
                            );


                    setStepStatus(
                        "final",
                        "error"
                    );


                    failSubmitModal(
                        "Final submit",
                        `Final submit failed: ${errText ||
                        resCon.status
                        }`
                    );


                    setIsSubmitting(false);
                    return;
                }


                setStepStatus(
                    "final",
                    "done"
                );


                finishSubmitModal();

                setIsSubmitting(false);


                navigate(
                    "/rfi/inspection"
                );


            } else {

                // ====================================================
                // ENGINEER FLOW
                // ====================================================

                const pdfFormData =
                    new FormData();


                pdfFormData.append(
                    "inspectionStatus",
                    String(
                        effectiveStatus ||
                        ""
                    ).trim()
                );


                pdfFormData.append(
                    "engineerRemarks",
                    engineerRemarks ||
                    ""
                );


                pdfFormData.append(
                    "pdf",
                    pdfBlob,
                    `${rfiData?.id}.pdf`
                );


                pdfFormData.append(
                    "rfiId",
                    rfiData?.id
                );


                pdfFormData.append(
                    "uploadedBy",
                    "ENGG"
                );


                // ====================================================
                // UPLOAD ENGINEER PDF
                //
                // REQUIRED FOR BOTH RFI YES AND RFI NO
                // ====================================================

                let uploadRes;

                try {

                    uploadRes =
                        await uploadWithRetry(
                            `${API_BASE_URL}/rfi/rfi/uploadPdf/Engg`,
                            pdfFormData,
                            "uploadPdf/Engg"
                        );

                } catch (err) {

                    setStepStatus(
                        "upload",
                        "error"
                    );

                    if (
                        err.isSessionExpired
                    ) {

                        failSubmitModal(
                            "Session",
                            "Your session expired during submission. Please log in again."
                        );

                    } else if (
                        err.isNetworkError
                    ) {

                        failSubmitModal(
                            "Upload Inspection Pdf",
                            "Poor internet connection while uploading Inspection Pdf. Please retry."
                        );

                    } else {

                        failSubmitModal(
                            "Upload Inspection Pdf",
                            `Upload Inspection Pdf failed: ${err.message}`
                        );
                    }

                    setIsSubmitting(false);
                    return;
                }


                if (!uploadRes.ok) {

                    setStepStatus(
                        "upload",
                        "error"
                    );

                    failSubmitModal(
                        "Upload Inspection Pdf",
                        "Failed to upload Inspection Pdf. Please retry."
                    );

                    setIsSubmitting(false);
                    return;
                }


                setStepStatus(
                    "upload",
                    "done"
                );


                // ====================================================
                // E-SIGN / STAMPING
                //
                // ONLY WHEN RFI IS REQUIRED.
                //
                // RFI NO -> SKIP ENTIRE STAMPING BLOCK
                // ====================================================

                if (!isRfiNotRequired) {

                    setStepStatus(
                        "stamp",
                        "active"
                    );


                    const formData1 =
                        new FormData();


                    formData1.append(
                        "rfiId",
                        rfiData?.id
                    );


                    let stampRes;
                    let stampData;


                    try {

                        stampRes =
                            await fetchWithTimeout(
                                `${API_BASE_URL}/rfi/stampEnggPdfFromXml`,
                                {
                                    method: "POST",
                                    body: formData1,
                                    credentials: "include"
                                }
                            );


                        stampData =
                            await stampRes.json();

                    } catch (err) {

                        setStepStatus(
                            "stamp",
                            "error"
                        );

                        if (
                            err.isSessionExpired
                        ) {

                            failSubmitModal(
                                "Session",
                                "Your session expired during submission. Please log in again."
                            );

                        } else if (
                            err.isNetworkError
                        ) {

                            failSubmitModal(
                                "E-Sign / Stamping",
                                "Poor internet connection during e-sign. Please retry."
                            );

                        } else {

                            failSubmitModal(
                                "E-Sign / Stamping",
                                `E-sign step failed: ${err.message}`
                            );
                        }

                        setIsSubmitting(false);
                        return;
                    }


                    if (
                        !stampRes.ok ||
                        stampData?.status === "error"
                    ) {

                        setStepStatus(
                            "stamp",
                            "error"
                        );


                        failSubmitModal(
                            "E-Sign / Stamping",
                            `E-sign failed: ${stampData?.message ||
                            "Unknown error"
                            }`
                        );


                        setIsSubmitting(false);
                        return;
                    }


                    setStepStatus(
                        "stamp",
                        "done"
                    );
                }


                // ====================================================
                // FINAL SUBMIT - ENGINEER
                // ====================================================

                setStepStatus(
                    "final",
                    "active"
                );


                let resEngg;

                try {

                    resEngg =
                        await fetchWithTimeout(
                            `${API_BASE_URL}/rfi/finalSubmit`,
                            {
                                method: "POST",
                                body: formData,
                                credentials: "include"
                            }
                        );

                } catch (err) {

                    setStepStatus(
                        "final",
                        "error"
                    );

                    if (
                        err.isSessionExpired
                    ) {

                        failSubmitModal(
                            "Session",
                            "Your session session expired during submission. Please log in again."
                        );

                    } else if (
                        err.isNetworkError
                    ) {

                        failSubmitModal(
                            "Final submit",
                            isRfiNotRequired
                                ? "Poor internet connection. PDF was uploaded, but final submit did not go through. Please retry."
                                : "Poor internet connection. PDF was uploaded and signed, but final submit did not go through. Please retry."
                        );

                    } else {

                        failSubmitModal(
                            "Final submit",
                            `Final submit error: ${err.message}`
                        );
                    }

                    setIsSubmitting(false);
                    return;
                }


                if (!resEngg.ok) {

                    const errText =
                        await resEngg
                            .text()
                            .catch(
                                () => ""
                            );


                    setStepStatus(
                        "final",
                        "error"
                    );


                    failSubmitModal(
                        "Final submit",
                        `Final submit failed: ${errText ||
                        resEngg.status
                        }`
                    );


                    setIsSubmitting(false);
                    return;
                }


                setStepStatus(
                    "final",
                    "done"
                );


                finishSubmitModal();

                setIsSubmitting(false);


                //            navigate(
                //                "/rfi/inspection"
                //            );
            }


        } catch (err) {

            console.error(
                "FINAL SUBMISSION ERROR:",
                err
            );


            failSubmitModal(
                "Submission",
                err?.message?.includes(
                    "fetch"
                )
                    ? "Poor internet connection. Please retry."
                    : `Submission failed: ${err?.message ||
                    "Unknown submission error"
                    }`
            );


            setIsSubmitting(false);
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
            popup.style.padding = "24px";
            popup.style.borderRadius = "10px";
            popup.style.width = "500px";
            popup.style.maxWidth = "90%";
            popup.style.textAlign = "left";
            popup.style.boxShadow = "0 10px 30px rgba(0,0,0,0.25)";
            popup.style.fontFamily = "inherit";

            const checkboxRow = document.createElement("div");
            checkboxRow.style.display = "flex";
            checkboxRow.style.alignItems = "flex-start";
            checkboxRow.style.gap = "10px";

            const checkbox = document.createElement("input");
            checkbox.type = "checkbox";
            checkbox.id = "confirmationCheck";
            checkbox.style.width = "18px";
            checkbox.style.height = "18px";
            checkbox.style.marginTop = "2px";
            checkbox.style.cursor = "pointer";
            checkbox.style.accentColor = "#2563eb";
            checkbox.style.flexShrink = "0";

            const label = document.createElement("label");
            label.htmlFor = "confirmationCheck";
            label.innerText = message;
            label.style.fontSize = "14px";
            label.style.lineHeight = "1.5";
            label.style.color = "#1f2937";
            label.style.cursor = "pointer";

            checkboxRow.appendChild(checkbox);
            checkboxRow.appendChild(label);

            const btnDiv = document.createElement("div");
            btnDiv.style.marginTop = "22px";
            btnDiv.style.display = "flex";
            btnDiv.style.justifyContent = "flex-end";
            btnDiv.style.gap = "10px";

            const btnOk = document.createElement("button");
            btnOk.innerText = "Confirm";
            btnOk.disabled = true;
            btnOk.style.padding = "8px 20px";
            btnOk.style.border = "none";
            btnOk.style.borderRadius = "6px";
            btnOk.style.fontSize = "14px";
            btnOk.style.fontWeight = "600";
            btnOk.style.cursor = "not-allowed";
            btnOk.style.backgroundColor = "#93c5fd";
            btnOk.style.color = "#fff";
            btnOk.style.transition = "background-color 0.2s ease";

            const btnCancel = document.createElement("button");
            btnCancel.innerText = "Cancel";
            btnCancel.style.padding = "8px 20px";
            btnCancel.style.border = "1px solid #d1d5db";
            btnCancel.style.borderRadius = "6px";
            btnCancel.style.fontSize = "14px";
            btnCancel.style.fontWeight = "600";
            btnCancel.style.cursor = "pointer";
            btnCancel.style.backgroundColor = "#fff";
            btnCancel.style.color = "#374151";
            btnCancel.style.transition = "background-color 0.2s ease";

            btnCancel.addEventListener("mouseenter", () => {
                btnCancel.style.backgroundColor = "#f3f4f6";
            });
            btnCancel.addEventListener("mouseleave", () => {
                btnCancel.style.backgroundColor = "#fff";
            });

            btnDiv.appendChild(btnCancel);
            btnDiv.appendChild(btnOk);
            popup.appendChild(checkboxRow);
            popup.appendChild(btnDiv);
            modal.appendChild(popup);
            document.body.appendChild(modal);

            checkbox.addEventListener("change", () => {
                btnOk.disabled = !checkbox.checked;
                if (checkbox.checked) {
                    btnOk.style.backgroundColor = "#2563eb";
                    btnOk.style.cursor = "pointer";
                } else {
                    btnOk.style.backgroundColor = "#93c5fd";
                    btnOk.style.cursor = "not-allowed";
                }
            });

            btnOk.addEventListener("mouseenter", () => {
                if (!btnOk.disabled) btnOk.style.backgroundColor = "#1d4ed8";
            });
            btnOk.addEventListener("mouseleave", () => {
                if (!btnOk.disabled) btnOk.style.backgroundColor = "#2563eb";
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





    useEffect(() => {
        console.log(
            "?? OFFLINE DATA:",
            JSON.parse(localStorage.getItem("offlineInspections"))
        );
    }, []);


    const syncOfflineInspections = async () => {
        if (!navigator.onLine) return;

        //  Sync inspection images first
        const offlineInspections = await getAllOfflineInspections();


        for (const inspection of offlineInspections) {
            for (const img of inspection.galleryImages || []) {
                const fd = new FormData();
                fd.append("siteImage", img);
                fd.append("RfiId", inspection.rfiId);

                await fetch(`${API_BASE_URL}/rfi/inspection/uploadSiteImage`, {
                    method: "POST",
                    body: fd,
                    credentials: "include"
                });
            }
            try {


                const formData = new FormData();
                formData.append("data", JSON.stringify({ rfiId: inspection.rfiId }));

                // Selfie
                if (inspection.selfieImage) {
                    formData.append("selfie", inspection.selfieImage instanceof File
                        ? inspection.selfieImage
                        : dataURLtoFile(inspection.selfieImage, "selfie.jpg"));
                }


                if (inspection.testReportFile) {
                    formData.append("testReport", inspection.testReportFile);
                }

                const res = await fetch(`${API_BASE_URL}/rfi/saveDraft`, {
                    method: "POST",
                    body: formData,
                    credentials: "include"
                });

                if (!res.ok) {
                    console.error(`? Failed to sync inspection ${inspection.rfiId}`);
                    continue;
                }

                console.log(` Synced inspection ${inspection.rfiId}`);

                const completed = JSON.parse(localStorage.getItem("completedOfflineInspections") || "{}");
                completed[inspection.rfiId] = true;
                localStorage.setItem("completedOfflineInspections", JSON.stringify(completed));

            } catch (err) {
                console.error(` Failed to sync inspection ${inspection.rfiId}:`, err);
            }
        }

        const offlineEnclosures = await getAllOfflineEnclosures();
        for (const enclosure of offlineEnclosures) {
            try {
                const enclosureForm = new FormData();
                enclosureForm.append('rfiId', enclosure.rfiId);
                enclosureForm.append('file', enclosure.file);
                enclosureForm.append('enclosureName', enclosure.enclosureName);

                const res = await fetch(`${API_BASE_URL}/rfi/upload`, {
                    method: 'POST',
                    body: enclosureForm,
                    credentials: 'include'
                });

                if (!res.ok) {
                    console.error(` Failed to sync enclosure ${enclosure.enclosureName}`);
                    continue;
                }



                console.log(` Synced enclosure ${enclosure.enclosureName}`);
            } catch (err) {
                console.error(` Failed to sync enclosure ${enclosure.enclosureName}:`, err);
            }
        }

    };




    useEffect(() => {
        window.addEventListener("online", syncOfflineInspections);
        return () => window.removeEventListener("online", syncOfflineInspections);
    }, []);


    const generateUniqueTxnId = () => {
        const timestamp = Date.now();
        const randomSuffix = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
        return `${timestamp}${randomSuffix}`;
    };






    const refreshSiteImagesOnly = async (rfiId) => {
        try {

            const res = await fetch(
                `${API_BASE_URL}/rfi/rfi-details/${rfiId}`,
                {
                    method: "GET",
                    credentials: "include",
                }
            );

            if (!res.ok) {
                throw new Error(
                    "Failed to refresh site images"
                );
            }

            const data = await res.json();

            const rfi = data?.rfi || {};

            // ========================================================
            // IMPORTANT:
            // Update ONLY site-image fields.
            //
            // Do NOT replace the complete rfiData object because
            // that can overwrite unsaved form values.
            // ========================================================

            setRfiData((prev) => ({
                ...prev,

                conSiteImgs:
                    rfi.conSiteImgs || "",

                enggSiteImgs:
                    rfi.enggSiteImgs || ""
            }));

            return {
                conSiteImgs:
                    rfi.conSiteImgs || "",

                enggSiteImgs:
                    rfi.enggSiteImgs || ""
            };

        } catch (error) {

            console.error(
                "Error refreshing site images:",
                error
            );

            throw error;
        }
    };


    const handleSiteImageUpload = async (file, rfiId) => {

        if (!file) {
            alert("Please capture or select an image before uploading.");
            return;
        }

        // Determine who is uploading the image
        const uploadedBy =
            inspectionAccessType === "ENGINEER"
                ? "ENGG"
                : inspectionAccessType === "CONTRACTOR"
                    ? "CON"
                    : null;

        // No inspection permission
        if (!uploadedBy) {
            alert("You do not have permission to upload site images.");
            return;
        }



        try {

            const formData = new FormData();

            formData.append("siteImage", file);
            formData.append("RfiId", rfiId);

            // Send CON / ENGG to backend
            formData.append("uploadedBy", uploadedBy);


            const response = await fetch(
                `${API_BASE_URL}/rfi/inspection/uploadSiteImage`,
                {
                    method: "POST",
                    body: formData,
                    credentials: "include",
                }
            );


            const resultText = await response.text();


            if (!response.ok) {
                throw new Error(
                    resultText || "Upload failed"
                );
            }


            // Refresh only site images
            await refreshSiteImagesOnly(rfiId);


            alert(
                resultText ||
                "Site image uploaded successfully."
            );


        } catch (error) {

            console.error(
                "Upload error:",
                error
            );

            alert(
                error.message ||
                "Failed to upload image. Please try again."
            );
        }
    };


    const deleteSiteImage = async (
        imgPath,
        uploadedBy,
        rfiId
    ) => {

        if (!window.confirm("Delete this image?")) {
            return;
        }

        try {

            const response = await axios.post(
                `${API_BASE_URL}/rfi/delete-site-img`,
                null,
                {
                    params: {
                        rfiId: rfiId,
                        img: imgPath,
                        uploadedBy: uploadedBy
                    }
                }
            );

            const text = response.data;



            await refreshSiteImagesOnly(
                rfiId
            );

            alert(
                text ||
                "Site image deleted successfully."
            );

        } catch (error) {

            console.error(
                "Error deleting site image:",
                error
            );

            alert(
                error?.response?.data ||
                error?.message ||
                "Failed to delete site image."
            );
        }
    };








    useEffect(() => {
        return () => {
            if (siteImage) URL.revokeObjectURL(siteImage);
        };
    }, [siteImage]);

    const base64ToFile = (base64String, fileName) => {
        try {
            if (!base64String || typeof base64String !== "string") {
                console.error("Invalid base64 string");
                return null;
            }

            const arr = base64String.split(",");

            if (arr.length < 2) {
                console.error("Invalid base64 format");
                return null;
            }

            const mimeMatch = arr[0].match(/:(.*?);/);

            if (!mimeMatch || !mimeMatch[1]) {
                console.error("Mime type extraction failed");
                return null;
            }

            const mime = mimeMatch[1];

            const bstr = atob(arr[1]);

            let n = bstr.length;

            const u8arr = new Uint8Array(n);

            while (n--) {
                u8arr[n] = bstr.charCodeAt(n);
            }

            return new File([u8arr], fileName, { type: mime });

        } catch (error) {
            console.error("base64ToFile conversion failed:", error);
            return null;
        }
    };
	


	useEffect(() => {
	    if (!measurements || measurements.length === 0) {
	        setMeasurements([{
	            component: "",
	            element: "",
	            activityIdFk: "",
	            activityName: "",
	            type: "",
	            units: "",
	            L: "",
	            B: "",
	            H: "",
	            No: "",
	            total: ""
	        }]);
	    }
	}, [measurements]);



    // Updated ChecklistPopup component with autofill support
    function ChecklistPopup({ rfiData, enclosureName, rfiDescription, data, fetchChecklistData, onDone, onClose, statusMode, engineerSubmitted }) {
        const [checklistData, setChecklistData] = useState([]);
        const [gradeOfConcrete, setGradeOfConcrete] = useState('');
        const isReadOnly = statusMode === "SUBMITTED";
        const [errorMsg, setErrorMsg] = useState('');
        const [loading, setLoading] = useState(true);
        const [isExistingData, setIsExistingData] = useState(false);

        const [isChecklistSubmitting, setIsChecklistSubmitting] = useState(false);

        console.log("Popup render", isChecklistSubmitting);
        console.log("Checklist data count", checklistData.length);


        useEffect(() => {

            const fetchData = async () => {

                if (!rfiData?.id || !enclosureName || !rfiDescription) {
                    return;
                }

                setLoading(true);

                try {

                    console.log("Fetching checklist data from API:", {
                        rfiId: rfiData.id,
                        enclosureName,
                        rfiDescription
                    });

                    const result = await fetchChecklistData(
                        rfiData.id,
                        enclosureName,
                        rfiDescription
                    );

                    console.log("Checklist API result:", result);

                    if (result?.checklist?.length > 0) {

                        setChecklistData(result.checklist);

                        setGradeOfConcrete(
                            result.gradeOfConcrete || ''
                        );

                        setIsExistingData(
                            result.action === 'EDIT'
                        );

                    } else {

                        setChecklistData([]);

                        setGradeOfConcrete('');

                        setIsExistingData(false);
                    }

                } catch (error) {

                    console.error(
                        "Error loading checklist data:",
                        error
                    );

                    setChecklistData([]);

                    setGradeOfConcrete('');

                    setIsExistingData(false);

                } finally {

                    setLoading(false);
                }
            };

            fetchData();

        }, [
            rfiData?.id,
            enclosureName,
            rfiDescription,
            fetchChecklistData
        ]);







        const handleChange = (id, field, value) => {
            setChecklistData(prev => prev.map(row =>
                row.id === id ? { ...row, [field]: value } : row
            ));
        };


        const handleSelectAll = (field, value) => {
            if (!value) return;

            setChecklistData((prev) =>
                prev.map((row) => ({
                    ...row,
                    [field]: value === "CLEAR" ? "" : value,
                }))
            );
        };

        const handleDone = async () => {

            if (isEngineer) {
                if (checklistData.some(row => !row.engineerStatus)) {
                    setErrorMsg("Please fill Engineer Status (Yes/No/N/A) for all items.");
                    return;
                }
            } else {
                if (checklistData.some(row => !row.contractorStatus)) {
                    setErrorMsg("Please fill Contractor Status (Yes/No/N/A) for all items.");
                    return;
                }
            }

            setErrorMsg("");

            try {
                setIsChecklistSubmitting(true);

                await onDone(checklistData, gradeOfConcrete);

            } finally {
                setIsChecklistSubmitting(false);
            }
        };



        // Define columns for DataTable
        const columns = [
            {
                name: 'ID',
                selector: row => row.id,
                width: '60px',
            },
            {
                name: 'Description',
                selector: row => row.description,
                wrap: true,
                minWidth: '250px',
            },
			{
			    name: 'Contractor Status',
			    cell: row => (
			        isContractor && !isReadOnly ? (
			            <div
			                style={{
			                    display: 'flex',
			                    flexDirection: 'column',
			                    gap: '4px'
			                }}
			            >
			                {['YES', 'NO', 'NA'].map(status => (
			                    <label
			                        key={status}
			                        style={{
			                            display: 'flex',
			                            alignItems: 'center',
			                            gap: '4px'
			                        }}
			                    >
			                        <input
			                            type="radio"
			                            name={`contractorStatus-${row.id}`}
			                            checked={row.contractorStatus === status}
			                            onChange={() =>
			                                handleChange(
			                                    row.id,
			                                    'contractorStatus',
			                                    status
			                                )
			                            }
			                        />
			                        {status === 'NA' ? 'N/A' : status === 'YES' ? 'Yes' : 'No'}
			                    </label>
			                ))}
			            </div>
			        ) : (
			            <span style={{ fontWeight: 600, color: '#333' }}>
			                {row.contractorStatus === 'YES'
			                    ? 'Yes'
			                    : row.contractorStatus === 'NO'
			                        ? 'No'
			                        : row.contractorStatus === 'NA'
			                            ? 'N/A'
			                            : 'Not Updated'}
			            </span>
			        )
			    ),
			    minWidth: '180px',
			},
			{
			    name: 'Engineer Status',
			    cell: row => {
			        const contractorFilled = ['YES', 'NO', 'NA'].includes(row.contractorStatus);
			        const engineerFilled = ['YES', 'NO', 'NA'].includes(row.engineerStatus);

			        return isEngineer && !engineerSubmitted ? (
			            <div
			                style={{
			                    display: 'flex',
			                    flexDirection: 'column',
			                    gap: '4px'
			                }}
			            >
			                {['YES', 'NO', 'NA'].map(status => (
			                    <label
			                        key={status}
			                        style={{
			                            display: 'flex',
			                            alignItems: 'center',
			                            gap: '4px'
			                        }}
			                    >
			                        <input
			                            type="radio"
			                            name={`engineerStatus-${row.id}`}
			                            checked={row.engineerStatus === status}
			                            onChange={() =>
			                                handleChange(
			                                    row.id,
			                                    'engineerStatus',
			                                    status
			                                )
			                            }
			                        />
			                        {status === 'NA' ? 'N/A' : status === 'YES' ? 'Yes' : 'No'}
			                    </label>
			                ))}
			            </div>
			        ) : (
			            <span
			                style={{
			                    fontWeight: 600,
			                    color: engineerFilled ? '#333' : '#d97706'
			                }}
			            >
			                {engineerFilled
			                    ? row.engineerStatus === 'NA'
			                        ? 'N/A'
			                        : row.engineerStatus === 'YES'
			                            ? 'Yes'
			                            : 'No'
			                    : contractorFilled
			                        ? 'Pending'
			                        : 'Not Started'}
			            </span>
			        );
			    },
			    minWidth: '180px',
			},
            {
                name: 'Contractor Remark',
                cell: row => (
                    <input
                        value={row.contractorRemark || ''}
                        onChange={e =>
                            handleChange(
                                row.id,
                                'contractorRemark',
                                e.target.value
                            )
                        }
                        disabled={!isContractor || isReadOnly}
                        style={{
                            width: '100%',
                            padding: '4px'
                        }}
                    />
                ),
                minWidth: '150px',
            },
            {
                name: 'Engineer Remark',
                cell: row => (
                    <input
                        value={row.aeRemark || ''}
                        onChange={e =>
                            handleChange(
                                row.id,
                                'aeRemark',
                                e.target.value
                            )
                        }
                        disabled={!isEngineer || engineerSubmitted}
                        style={{
                            width: '100%',
                            padding: '4px'
                        }}
                    />
                ),
                minWidth: '150px',
            },
        ];

        if (loading) {
            return (
                <div className="popup">
                    <div className="popup-content" style={{ padding: '20px', textAlign: 'center' }}>
                        Loading checklist data...
                    </div>
                </div>
            );
        }

        return (
            <div className="popup">
                <div
                    className="popup-content"
                    style={{
                        maxWidth: '90vw',
                        maxHeight: '90vh'
                    }}
                >
                    {/* Add indicator for autofilled data */}
                    {isExistingData && (
                        <div
                            style={{
                                backgroundColor: '#e6f7ff',
                                padding: '10px',
                                border: '1px solid #91d5ff',
                                borderRadius: '4px',
                                marginBottom: '15px'
                            }}
                        >
                            <strong>Loaded existing checklist data</strong>
                        </div>
                    )}

                    <div className="form-row">
                        <div className="form-fields flex-1">
                            <label>Name Of Contract:</label>
                            <input
                                type="text"
                                readOnly
                                value={rfiData.contract || ''}
                            />
                        </div>

                        <div className="form-fields flex-2">
                            <label>Date:</label>
                            <input
                                type="text"
                                name="date"
                                value={rfiData.dateOfInspection || ''}
                                readOnly
                            />
                        </div>
                    </div>

                    <div className="form-row">
                    </div>

                    <div className="form-row">
                        <div className="form-fields flex-2">
                            <label>Structure Type:</label>
                            <input
                                type="text"
                                name="structure_type"
                                value={rfiData.structureType || ''}
                                readOnly
                            />
                        </div>

                    </div>

                    {rfiData.rfiCategory === 'WORK' && (
                        <>
                            <div className="form-row">
                                <div className="form-fields flex-1">
                                    <label>Component:</label>
                                    <input
                                        type="text"
                                        name="component"
                                        value={rfiData.component || ''}
                                        readOnly
                                    />
                                </div>
                            </div>

                            <div className="form-row">
                                <div className="form-fields flex-1">
                                    <label>Element:</label>
                                    <input
                                        type="text"
                                        name="element"
                                        value={rfiData.element || ''}
                                        readOnly
                                    />
                                </div>
                            </div>

                            <div className="form-row">
                                <div className="form-fields flex-1">
                                    <label>Activity:</label>
                                    <input
                                        type="text"
                                        name="activity"
                                        value={rfiData.activity || ''}
                                        readOnly
                                    />
                                </div>
                            </div>
                        </>
                    )}

                    <div className="form-row">
                        <div className="form-fields flex-2">
                            <label>RFI No:</label>
                            <input
                                type="text"
                                name="rfi_id"
                                value={rfiData.rfi_Id || ''}
                                readOnly
                            />
                        </div>

                        <div className="form-fields flex-2">
                            <label>Grade of Concrete/Steel:</label>
                            <input
                                type="text"
                                name="concrete_grade"
                                id="concrete_grade"
                                value={gradeOfConcrete}
                                onChange={e =>
                                    setGradeOfConcrete(e.target.value)
                                }
                                disabled={!isContractor || isReadOnly}
                            />
                        </div>
                    </div>

                    <h3>
                        {enclosureName
                            ? enclosureName.toUpperCase()
                            : ''}
                    </h3>

                    {/* Select All Dropdowns */}
                    <div
                        style={{
                            display: "flex",
                            justifyContent: "flex-end",
                            gap: "20px",
                            marginBottom: "10px",
                            alignItems: "center",
                        }}
                    >
                        {/* Contractor Select All */}
                        {isContractor && (
                            <div>
                                <label
                                    style={{
                                        marginRight: "5px",
                                        fontWeight: "bold"
                                    }}
                                >
                                    Contractor Select All:
                                </label>

                                <select
                                    onChange={e =>
                                        handleSelectAll(
                                            "contractorStatus",
                                            e.target.value
                                        )
                                    }
                                    disabled={isReadOnly}
                                    defaultValue=""
                                >
                                    <option value="">
                                        --Select--
                                    </option>
                                    <option value="YES">
                                        YES
                                    </option>
                                    <option value="NO">
                                        NO
                                    </option>
                                    <option value="NA">
                                        N/A
                                    </option>
                                    <option value="CLEAR">
                                        Clear All
                                    </option>
                                </select>
                            </div>
                        )}

                        {/* Engineer Select All */}
                        {isEngineer && !engineerSubmitted && (
                            <div>
                                <label
                                    style={{
                                        marginRight: "5px",
                                        fontWeight: "bold"
                                    }}
                                >
                                    Engineer Select All:
                                </label>

                                <select
                                    onChange={e =>
                                        handleSelectAll(
                                            "engineerStatus",
                                            e.target.value
                                        )
                                    }
                                    defaultValue=""
                                >
                                    <option value="">
                                        --Select--
                                    </option>
                                    <option value="YES">
                                        YES
                                    </option>
                                    <option value="NO">
                                        NO
                                    </option>
                                    <option value="NA">
                                        N/A
                                    </option>
                                    <option value="CLEAR">
                                        Clear All
                                    </option>
                                </select>
                            </div>
                        )}
                    </div>

                    {checklistData.length > 0 ? (
                        <DataTable
                            columns={columns}
                            data={checklistData}
                            noHeader
                            striped
                            responsive
                            pagination={checklistData.length > 10}
                            paginationPerPage={10}
                            customStyles={{
                                headCells: {
                                    style: {
                                        backgroundColor: '#f5f5f5',
                                        fontWeight: 'bold',
                                    },
                                },
                                cells: {
                                    style: {
                                        padding: '8px',
                                        fontSize: '14px',
                                    },
                                },
                            }}
                        />
                    ) : (
                        <div
                            style={{
                                padding: '20px',
                                textAlign: 'center',
                                color: '#666'
                            }}
                        >
                            No checklist items found for this enclosure.
                        </div>
                    )}

                    {errorMsg && (
                        <div
                            style={{
                                color: 'red',
                                marginBottom: '1rem',
                                fontWeight: 'bold'
                            }}
                        >
                            {errorMsg}
                        </div>
                    )}

                    <div
                        className="popup-actions"
                        style={{
                            marginTop: '20px',
                            display: 'flex',
                            gap: '10px',
                            justifyContent: 'flex-end'
                        }}
                    >
                        <div className="checklist-popup-btn">

                            {/* Engineer Submit */}
                            {isEngineer ? (
                                <button
                                    onClick={handleDone}
                                    disabled={
                                        checklistData.length === 0 ||
                                        isChecklistSubmitting
                                    }
                                    hidden={engineerSubmitted === true}
                                >
                                    {isChecklistSubmitting
                                        ? "Saving..."
                                        : "Submit"}
                                </button>
                            ) : isContractor ? (

                                /* Contractor Submit */
                                <button
                                    onClick={handleDone}
                                    disabled={
                                        checklistData.length === 0 ||
                                        isChecklistSubmitting
                                    }
                                    hidden={contractorSubmitted === true}
                                >
                                    {isChecklistSubmitting
                                        ? "Saving..."
                                        : "Submit"}
                                </button>

                            ) : null}

                            <button onClick={onClose}>
                                Cancel
                            </button>

                        </div>
                    </div>
                </div>
            </div>
        );
    }


	if (formDetailsLoading || inspectionAccessLoading) {
	    return (
	        <div className="form-loading-container">
	            <div className="form-spinner"></div>
	            <h5>Loading Inspection Form...</h5>
	            <p>Please wait while we fetch inspection details.</p>
	        </div>
	    );
	}

    return (
        <div className="dashboard create-rfi inspection-form">
            <div className="right">
                <div className="dashboard-main">
                    <div className="rfi-inspection-form">

                        {step === 1 && (
                            <div className="form-step">
                                <h2 className="inspection-step-title" >RFI Inspection - Step 1</h2>
                                <div className="form-grid">
                                    <div className="form-left">
                                        <label>RFI ID:</label><input type="text" readOnly value={rfiData.rfi_Id} />
                                        <label>Project:</label><input type="text" readOnly value={rfiData.project} />
                                        <label>Contract:</label><input type="text" readOnly value={rfiData.contract} />
                                        {rfiData.rfiCategory === 'MATERIAL' && (
                                            <>
                                                <label>Material:</label><input type="text" readOnly value={rfiData.materials} />
												<label>Test Names:</label><input type="text" readOnly value={rfiData.materialTestNames} />

                                            </>
                                        )}

                                        {rfiData.rfiCategory !== 'MATERIAL' && (
                                            <>
                                                <label>Structure Type:</label><input type="text" readOnly value={rfiData.structureType} />
                                                <label>Structure:</label><input type="text" readOnly value={rfiData.structure} />
                                            </>
                                        )}
										{rfiData.rfiCategory === "WORK" &&
										    ["earthwork", "blanketing", "tunnel", "trackwork"].includes(
										        (rfiData.structureType || "").replace(/\s+/g, "").toLowerCase()
										    ) && (
										        <>
										            <label>Chainage From:</label>
										            <input
										                type="text"
										                readOnly
										                value={rfiData.chainageFrom || ""}
										            />

										            <label>Chainage To:</label>
										            <input
										                type="text"
										                readOnly
										                value={rfiData.chainageTo || ""}
										            />

										            {["earthwork", "blanketing"].includes(
										                (rfiData.structureType || "").replace(/\s+/g, "").toLowerCase()
										            ) && (
										                <>
										                    <label>Layer:</label>
										                    <input
										                        type="text"
										                        readOnly
										                        value={rfiData.layer || ""}
										                    />
										                </>
										            )}
										        </>
										    )}

                                        {rfiData.rfiCategory === 'WORK' && (
                                            <>
                                                <label>Component:</label><input type="text" readOnly value={rfiData.component || ""} />
                                                <label>Element:</label><input type="text" readOnly value={rfiData.element || ""} />
                                                <label>Activity:</label><input type="text" readOnly value={rfiData.activity || ""} />
                                            </>
                                        )}
                                        <label>RFI Description:</label><input type="text" readOnly value={rfiData.rfiDescription} />
                                        <label>Description:</label><input type="text" readOnly value={rfiData.description} />
                                        <label>Chainage:</label>
                                        <input type="text" value={chainage} onChange={e => setChainage(e.target.value)} />
                                    </div>
                                    <div className="upload-section">

                                        <label>
                                            Selfie <span className="red">*</span>:
                                        </label>

                                        {selfieImage ? (

                                            <img
                                                src={selfieImage}
                                                alt="Selfie"
                                                className="selfie-preview"
                                            />

                                        ) : (

                                            <button
                                                className="upload-section-site-button-cam"
                                                onClick={() => {
                                                    setCameraMode("user");
                                                    setShowCamera("selfie");
                                                }}
                                            >
                                                <img
                                                    src={cameraLogo}
                                                    alt="Camera"
                                                    className="camera-icon"
                                                />
                                            </button>

                                        )}

                                        {!selfieImage && (
                                            <p className="red">
                                                *Selfie required
                                            </p>
                                        )}

                                    </div>
                                </div>
                                <button disabled={!selfieImage} onClick={() => setStep(2)} className="next-btn">Next</button>
                            </div>
                        )}

                        {step === 2 && (
                            <div className="form-step">
                                <h2 className="inspection-step-title">RFI Inspection - Step 2</h2>

                                {String(isRfiRequired ?? "").trim().toLowerCase() === "no" && (() => {
                                    const structureTypeKey =
                                        (rfiData.structureType || "").replace(/\s+/g, "").toLowerCase();

                                    const showChainageRange =
                                        rfiData.rfiCategory === "WORK" &&
                                        ["earthwork", "blanketing", "tunnel", "trackwork"].includes(structureTypeKey);

                                    const showLayer =
                                        showChainageRange &&
                                        ["earthwork", "blanketing"].includes(structureTypeKey);

                                    const details = [
                                        { label: "RFI ID", value: rfiData.rfi_Id },
                                        { label: "Project", value: rfiData.project },
                                        { label: "Contract", value: rfiData.contract },
                                        ...(rfiData.rfiCategory === "MATERIAL"
                                            ? [
                                                { label: "Item", value: rfiData.item },
                                                { label: "Material", value: rfiData.materials }
                                            ]
                                            : [
                                                { label: "Structure Type", value: rfiData.structureType },
                                                { label: "Structure", value: rfiData.structure }
                                            ]),
                                        ...(showChainageRange
                                            ? [
                                                { label: "Chainage From", value: rfiData.chainageFrom },
                                                { label: "Chainage To", value: rfiData.chainageTo }
                                            ]
                                            : []),
                                        ...(showLayer ? [{ label: "Layer", value: rfiData.layer }] : []),
                                        ...(rfiData.rfiCategory === "WORK"
                                            ? [
                                                { label: "Component", value: rfiData.component },
                                                { label: "Element", value: rfiData.element },
                                                { label: "Activity", value: rfiData.activity }
                                            ]
                                            : []),
                                        { label: "Chainage", value: chainage },
                                        { label: "RFI Description", value: rfiData.rfiDescription, wide: true },
                                        { label: "Description", value: rfiData.description, wide: true }
                                    ];

                                    return (
                                        <div className="measurements-section rfi-details-section">
                                            <h3 className="section-title">RFI Details</h3>

                                            <div
                                                style={{
                                                    display: "grid",
                                                    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                                                    gap: "12px 20px",
                                                    padding: "10px 4px"
                                                }}
                                            >
                                                {details.map(({ label, value, wide }) => (
                                                    <div
                                                        key={label}
                                                        style={{
                                                            display: "flex",
                                                            flexDirection: "column",
                                                            gap: "4px",
                                                            gridColumn: wide ? "1 / -1" : undefined
                                                        }}
                                                    >
                                                        <label style={{ fontWeight: 600, fontSize: "13px", color: "#1e3a8a" }}>
                                                            {label}:
                                                        </label>
                                                        <input
                                                            type="text"
                                                            readOnly
                                                            value={value ?? ""}
                                                            title={value ?? ""}
                                                            style={{ background: "#f5f7fa", cursor: "default" }}
                                                        />
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    );
                                })()}

                                <div className="form-grid">
                                    {inspectionMode !== "OFFLINE" && (
                                        <div className="form-left">
                                            <label>
                                                Location <span className="red">*</span>:
                                            </label>

                                            <input
                                                ref={locationRef}
                                                value={locationText}
                                                onFocus={fetchLocation}
                                                onChange={e => {
                                                    setLocationText(e.target.value);
                                                    setErrors(prev => ({
                                                        ...prev,
                                                        location: ""
                                                    }));
                                                }}
                                                disabled={getDisabled()}
                                            />

                                            {errors.location && (
                                                <p className="error-text">{errors.location}</p>
                                            )}

                                            <label>Date of Inspection:</label>
                                            <input
                                                type="date"
                                                value={dateOfInspection}
                                                onChange={e => setDateOfInspection(e.target.value)}
                                                readOnly
                                            />

                                            <label>Time of Inspection:</label>
                                            <input
                                                type="time"
                                                value={timeOfInspection}
                                                onChange={e => setTimeOfInspection(e.target.value)}
                                                readOnly
                                            />

                                            <label>Contractor's Representative:</label>
                                            <input
                                                type="text"
                                                value={contractorRep}
                                                onChange={e => setContractorRep(e.target.value)}
                                                readOnly
                                            />
                                        </div>
                                    )}
                                    <div className="upload-section-site">
                                        <label>
                                            Upload Site Image / Video
                                            {isContractor && <span style={{ color: "#e11d48", marginLeft: 3, fontWeight: 700 }}>*</span>}
                                        </label>

                                        {!siteImage ? (
                                            <>
                                                {/* Capture Image Button */}
                                                <button
                                                    className="upload-section-site-button-cam"
                                                    onClick={() => {
                                                        setCameraMode('environment');
                                                        setShowCamera('gallery-0');
                                                    }}
                                                    disabled={getDisabled()}
                                                >
                                                    <img
                                                        src={cameraLogo}
                                                        alt="Camera"
                                                        className="camera-icon"
                                                    />
                                                </button>


												<div style={{ marginTop: '-20px', marginLeft: '25px' }}>
												    <label
												        className={`upload-file-label ${getDisabled() ? 'disabled' : ''}`}
												        style={{
												            display: 'inline-flex',
												            alignItems: 'center',
												            gap: '6px',
												            cursor: getDisabled() ? 'not-allowed' : 'pointer',
												            pointerEvents: getDisabled() ? 'none' : 'auto',
												            opacity: getDisabled() ? 0.5 : 1,
												        }}
												    >
												        <img
												            src={folderLogo}
												            alt="Folder"
												            className="folder-icon"
												        />

												        <span>Choose File</span>

												        <input
												            type="file"
												            name="siteImage"
												            accept="image/*,video/*"
												            disabled={getDisabled()}
												            onChange={e => {
												                const file = e.target.files?.[0];

												                if (file && (file.type.startsWith('image/') || file.type.startsWith('video/'))) {
												                    const previewUrl = URL.createObjectURL(file);
												                    setGalleryImages([file]);
												                    setSiteMediaType(file.type.startsWith('video/') ? 'video' : 'image');
												                    setSiteImage(previewUrl);
												                } else {
												                    alert('Please select an image or video file.');
												                }

												                e.target.value = '';
												            }}
												            style={{ display: 'none' }}
												        />
												    </label>
												</div>


                                            </>
                                        ) : (
                                            <>
                                                {siteMediaType === 'video' ? (
                                                    <video
                                                        src={siteImage}
                                                        controls
                                                        className="site-image-preview"
                                                    />
                                                ) : (
                                                    <img
                                                        src={siteImage}
                                                        alt="Site Preview"
                                                        className="site-image-preview"
                                                    />
                                                )}

                                                <div
                                                    className="action-buttons"
                                                    style={{
                                                        marginTop: '8px',
                                                        display: 'flex',
                                                        gap: '8px'
                                                    }}
                                                >
                                                    <button
                                                        onClick={() => {
                                                            setGalleryImages([]);
                                                            setSiteImage(null);
                                                        }}
                                                        className="red-button-site"
                                                        disabled={getDisabled()}
                                                    >
                                                        <img
                                                            src={removeImgLogo}
                                                            alt="Remove"
                                                            className="remove-icon"
                                                        />
                                                    </button>

                                                    <button
                                                        className="upload-site"
                                                        onClick={async () => {
                                                            try {
                                                                setUploading(true);

                                                                if (!galleryImages[0] || !rfiData?.id) {
                                                                    console.warn("Missing image or RFI ID");
                                                                    return;
                                                                }

                                                                if (!navigator.onLine) {

                                                                    await saveOfflineInspection({
                                                                        inspectionId: inspectionId || Date.now(),
                                                                        rfiId: rfiData.id,
                                                                        galleryImages: [galleryImages[0]]
                                                                    });

                                                                    setOfflineSiteMediaQueued(true);

                                                                    setGalleryImages([]);
                                                                    setSiteImage(null);

                                                                    return;
                                                                }

                                                                await handleSiteImageUpload(
                                                                    galleryImages[0],
                                                                    rfiData.id
                                                                );

                                                                console.log("Upload successful");

                                                                setGalleryImages([]);
                                                                setSiteImage(null);

                                                            } catch (err) {

                                                                console.error("Upload failed:", err);

                                                            } finally {

                                                                setUploading(false);
                                                            }
                                                        }}
                                                        disabled={
                                                            getDisabled() ||
                                                            !rfiData?.id ||
                                                            !galleryImages[0] ||
                                                            uploading
                                                        }
                                                    >
                                                        {uploading ? (
                                                            <img
                                                                src={hourGlassLogo}
                                                                alt="Uploading"
                                                                className="uploading-icon"
                                                            />
                                                        ) : (
                                                            <img
                                                                src={uploadImgLogo}
                                                                alt="Upload"
                                                                className="upload-icon"
                                                            />
                                                        )}
                                                    </button>
                                                </div>
                                            </>
                                        )}
                                    </div>

                                </div>



								<div className="measurements-section">
								    <h3 className="section-title">Site Images Uploaded</h3>

								    <div className="site-images-grid">

								        {/* Contractor Site Images */}
								        <div className="site-image-column">
								            <h4>Contractor Site Images</h4>

								            {rfiData?.conSiteImgs ? (
								                <div className="site-images-list">
								                    {rfiData.conSiteImgs
								                        .split(",")
								                        .map(p => p.trim())
								                        .filter(Boolean)
								                        .map((imgPath, index) => {
								                            const encodedPath = encodeURIComponent(imgPath);
								                            const imageUrl =
								                                `${API_BASE_URL}/api/validation/previewFiles?filepath=${encodedPath}`;

								                            return (
								                                <div className="site-image-wrapper" key={index}>

								                                    <button
								                                        type="button"
								                                        className="site-delete-btn"
								                                        disabled={getDisabled()}
								                                        onClick={(e) => {
								                                            e.preventDefault();
								                                            e.stopPropagation();

								                                            deleteSiteImage(
								                                                imgPath,
								                                                "CON",
								                                                rfiData.id
								                                            );
								                                        }}
								                                    >
								                                        <img
								                                            src={removeLogo}
								                                            alt="Remove"
								                                            className="remove-icon"
								                                        />
								                                    </button>

								                                    {/\.(mp4|mov|webm|mkv|avi|3gp)$/i.test(imgPath) ? (
								                                        <video
								                                            src={imageUrl}
								                                            controls
								                                            className="site-uploaded-image"
								                                        />
								                                    ) : (
								                                    <a
								                                        href={imageUrl}
								                                        target="_blank"
								                                        rel="noopener noreferrer"
								                                    >
								                                        <img
								                                            src={imageUrl}
								                                            alt={`Contractor Image ${index + 1}`}
								                                            className="site-uploaded-image"
								                                        />
								                                    </a>
								                                    )}
								                                </div>
								                            );
								                        })}
								                </div>
								            ) : (
								                <span className="no-site-images">
								                    No images uploaded
								                </span>
								            )}
								        </div>

								        {/* Engineer Site Images */}
								        <div className="site-image-column">
								            <h4>Engineer Site Images</h4>

								            {rfiData?.enggSiteImgs ? (
								                <div className="site-images-list">
								                    {rfiData.enggSiteImgs
								                        .split(",")
								                        .map(p => p.trim())
								                        .filter(Boolean)
								                        .map((imgPath, index) => {
								                            const encodedPath = encodeURIComponent(imgPath);
								                            const imageUrl =
								                                `${API_BASE_URL}/api/validation/previewFiles?filepath=${encodedPath}`;

								                            return (
								                                <div className="site-image-wrapper" key={index}>

								                                    <button
								                                        type="button"
								                                        className="site-delete-btn"
								                                        disabled={getDisabled()}
								                                        onClick={(e) => {
								                                            e.preventDefault();
								                                            e.stopPropagation();

								                                            deleteSiteImage(
								                                                imgPath,
								                                                "Engg",
								                                                rfiData.id
								                                            );
								                                        }}
								                                    >
								                                        <img
								                                            src={removeLogo}
								                                            alt="Remove"
								                                            className="remove-icon"
								                                        />
								                                    </button>

								                                    <a
								                                        href={imageUrl}
								                                        target="_blank"
								                                        rel="noopener noreferrer"
								                                    >
								                                        <img
								                                            src={imageUrl}
								                                            alt={`Engineer Image ${index + 1}`}
								                                            className="site-uploaded-image"
								                                        />
								                                    </a>
								                                </div>
								                            );
								                        })}
								                </div>
								            ) : (
								                <span className="no-site-images">
								                    No images uploaded
								                </span>
								            )}
								        </div>

								    </div>
								</div>



                                


                                {String(isRfiRequired).trim().toLowerCase() !== "no" && (
                                    <>
                                        <div className="measurements-section">

                                            <h3 className="section-title">
                                                Enclosures <span className="red">*</span>
                                            </h3>

                                            <table className="measurements-table">

                                                <thead>
                                                    <tr>
                                                        <th>RFI Description</th>
                                                        <th>Enclosure</th>
                                                        <th>Action</th>
                                                        <th>Uploaded</th>
                                                    </tr>
                                                </thead>

                                                <tbody>

                                                    {enclosuresData.map((e, index) => {

                                                        // Each row now already carries its own uploaded file inline (or null)
                                                        const hasFile = !!e.filePath;


                                                        const stateKey = e.uniqueKey;

                                                        const state =
                                                            enclosureStates[stateKey];

                                                        return (
                                                            <tr key={stateKey}>

                                                                <td>
                                                                    {e.rfiDescription}
                                                                </td>

                                                                <td>
                                                                    {e.enclosure}
                                                                </td>

                                                                <td>

                                                                    {e.serverAction === "OPEN" &&
                                                                        inspectionMode !== "OFFLINE" ? (
                                                                        <>
                                                                            <button
                                                                                className="hover-blue-btn"
                                                                                onClick={() => {
                                                                                    console.log(
                                                                                        "OPENING",
                                                                                        e.uniqueKey
                                                                                    );

                                                                                    setChecklistPopup({
                                                                                        ...e,
                                                                                        displayDescription:
                                                                                            e.rfiDescription
                                                                                    });
                                                                                }}
                                                                            >
                                                                                {getDisabled()
                                                                                    ? "View"
                                                                                    : "Open"}
                                                                            </button>

                                                                            <button
                                                                                className="hover-blue-btn"
                                                                                onClick={() =>
                                                                                    setUploadPopup(e)
                                                                                }
                                                                                disabled={getDisabled()}
                                                                            >
                                                                                Upload
                                                                            </button>
                                                                        </>
                                                                    ) : (
                                                                        <button
                                                                            className="hover-blue-btn"
                                                                            onClick={() =>
                                                                                setUploadPopup(e)
                                                                            }
                                                                            disabled={getDisabled()}
                                                                        >
                                                                            Upload
                                                                        </button>
                                                                    )}

                                                                </td>

                                                                {/* Download and Remove buttons */}
                                                                <td>

                                                                    {hasFile ? (

                                                                        <div
                                                                            style={{
                                                                                display: "flex",
                                                                                gap: "5px",
                                                                                justifyContent: "center"
                                                                            }}
                                                                        >

                                                                            {/* VIEW */}
                                                                            <button
                                                                                className="hover-blue-btn"
                                                                                onClick={() => {

                                                                                    const url =
                                                                                        `${API_BASE_URL}/api/validation/previewFiles?filepath=${encodeURIComponent(
                                                                                            e.filePath
                                                                                        )}`;

                                                                                    window.open(
                                                                                        url,
                                                                                        "_blank"
                                                                                    );
                                                                                }}
                                                                            >
                                                                                View
                                                                            </button>

                                                                            {/* DOWNLOAD */}
                                                                            <button
                                                                                className="hover-blue-btn"
                                                                                onClick={() => {

                                                                                    const url =
                                                                                        `${API_BASE_URL}/rfi/DownloadPrev?filepath=${encodeURIComponent(
                                                                                            e.filePath
                                                                                        )}`;

                                                                                    fetch(url, {
                                                                                        method: "GET",
                                                                                        credentials:
                                                                                            "include"
                                                                                    })
                                                                                        .then((res) => {

                                                                                            if (!res.ok) {
                                                                                                throw new Error(
                                                                                                    "Download failed"
                                                                                                );
                                                                                            }

                                                                                            return res.blob();
                                                                                        })
                                                                                        .then((blob) => {

                                                                                            const blobUrl =
                                                                                                window.URL.createObjectURL(
                                                                                                    blob
                                                                                                );

                                                                                            const link =
                                                                                                document.createElement(
                                                                                                    "a"
                                                                                                );

                                                                                            const safeName =
                                                                                                e.enclosure?.replace(
                                                                                                    /[^a-zA-Z0-9_-]/g,
                                                                                                    "_"
                                                                                                );

                                                                                            link.href =
                                                                                                blobUrl;

                                                                                            link.download =
                                                                                                `${safeName}_${e.fileId}.pdf`;

                                                                                            document.body.appendChild(
                                                                                                link
                                                                                            );

                                                                                            link.click();

                                                                                            link.remove();

                                                                                            window.URL.revokeObjectURL(
                                                                                                blobUrl
                                                                                            );
                                                                                        })
                                                                                        .catch((err) => {

                                                                                            console.error(
                                                                                                err
                                                                                            );

                                                                                            alert(
                                                                                                "Download failed"
                                                                                            );
                                                                                        });
                                                                                }}
                                                                            >
                                                                                Download
                                                                            </button>

                                                                            {/* REMOVE */}
                                                                            <button
                                                                                className="hover-red-btn"
                                                                                disabled={
                                                                                    getDisabled() ||
                                                                                    !e.fileId
                                                                                }
                                                                                onClick={() =>
                                                                                    handleRemoveEnclosureFile(
                                                                                        e
                                                                                    )
                                                                                }
                                                                            >
                                                                                Remove
                                                                            </button>

                                                                        </div>

                                                                    ) : (
                                                                        "---"
                                                                    )}

                                                                </td>
                                                            </tr>
                                                        );
                                                    })}

                                                </tbody>

                                            </table>

                                        </div>
                                    </>
                                )}






                                {/* =========================================================
								    SUPPORTING DOCUMENTS SECTION
								========================================================= */}

                                <div className="supporting-documents-upload">

                                    {/* =====================================================
								        TITLE
								    ===================================================== */}

                                    <div className="supporting-documents-title">
                                        <label className="upload-label">
                                            Supporting Documents
                                        </label>
                                    </div>

                                    {/* =====================================================
								        ADD / UPLOAD DOCUMENT
								    ===================================================== */}

                                    <div className="supporting-documents-add-row">

                                        <button
                                            type="button"
                                            className="supporting-document-add-btn"
                                            onClick={() => document.getElementById("supporting-pdf-input")?.click()}
                                            disabled={getDisabled()}
                                        >
                                            <span className="supporting-document-add-icon">
                                                +
                                            </span>
                                            <span>
                                                Add Document
                                            </span>
                                        </button>

                                        <input
                                            id="supporting-pdf-input"
                                            type="file"
                                            accept="application/pdf,.pdf"
                                            style={{ display: "none" }}
                                            onChange={(e) => {
                                                const file = e.target.files?.[0];

                                                if (!file) return;

                                                // PDF validation
                                                const isPdf =
                                                    file.type === "application/pdf" ||
                                                    file.name.toLowerCase().endsWith(".pdf");

                                                if (!isPdf) {
                                                    alert("Only PDF files are allowed.");
                                                    e.target.value = "";
                                                    return;
                                                }

                                                setSupportingDocs((prev) => [
                                                    ...prev,
                                                    {
                                                        file,
                                                        description: ""
                                                    }
                                                ]);

                                                // Allow selecting the same file again later
                                                e.target.value = "";
                                            }}
                                        />

                                    </div>

                                    {/* =====================================================
								        DOCUMENT LIST
								    ===================================================== */}

                                    {(supportingFiles.length > 0 ||
                                        supportingDocs.length > 0) && (

                                            <ul className="supporting-documents-list">

                                                {/* =================================================
								                BACKEND FILES
								            ================================================= */}

                                                {supportingFiles.map((fileUrl, idx) => {

                                                    /*
                                                     * Extract actual filename.
                                                     */

                                                    const getActualFileName = (value) => {

                                                        if (!value) return "";

                                                        let decodedValue = value;

                                                        try {

                                                            decodedValue =
                                                                decodeURIComponent(value);

                                                        } catch (e) {

                                                            console.warn(
                                                                "Could not decode file URL:",
                                                                value
                                                            );

                                                        }

                                                        /*
                                                         * If value contains ?fileName=...
                                                         */

                                                        if (
                                                            decodedValue.includes(
                                                                "?fileName="
                                                            )
                                                        ) {

                                                            const queryPart =
                                                                decodedValue.split(
                                                                    "?fileName="
                                                                )[1];

                                                            return queryPart.split("&")[0];

                                                        }

                                                        /*
                                                         * Normal URL/path
                                                         */

                                                        return decodedValue
                                                            .split("/")
                                                            .pop()
                                                            .split("?")[0];

                                                    };

                                                    const fileName =
                                                        getActualFileName(fileUrl);

                                                    /*
                                                     * Uploaded role.
                                                     */

                                                    const fileUploader =
                                                        supportingUploadedBy[idx];

                                                    /*
                                                     * Current logged-in role.
                                                     */

                                                    const currentUserRole =
                                                        inspectionAccessType === "ENGINEER"
                                                            ? "ENGG"
                                                            : "CON";

                                                    /*
                                                     * Delete permission.
                                                     */

                                                    const canDelete =
                                                        fileUploader === currentUserRole &&
                                                        !getDisabled();

                                                    const encodedFileName =
                                                        encodeURIComponent(fileName);

                                                    /*
                                                     * Download URL.
                                                     */

                                                    const downloadUrl =
                                                        `${API_BASE_URL}/rfi/supporting-doc/download` +
                                                        `?rfiId=${rfiData.id}` +
                                                        `&fileName=${encodedFileName}`;

                                                    /*
                                                     * View URL.
                                                     */

                                                    const viewUrl =
                                                        `${API_BASE_URL}/rfi/supporting-docs` +
                                                        `?fileName=${encodedFileName}`;

                                                    /*
                                                     * Delete URL.
                                                     */

                                                    const deleteUrl =
                                                        `${API_BASE_URL}/rfi/inspection/${rfiData.id}/supporting-doc` +
                                                        `?fileName=${encodedFileName}` +
                                                        `&uploadedBy=${encodeURIComponent(
                                                            fileUploader || ""
                                                        )}`;

                                                    return (

                                                        <li
                                                            key={`backend-${idx}`}
                                                            className="supporting-document-item"
                                                        >

                                                            {/* =================================================
								                            DOCUMENT NUMBER
								                        ================================================= */}

                                                            <div className="supporting-document-number">
                                                                {idx + 1}
                                                            </div>

                                                            {/* =================================================
								                            DOCUMENT INFORMATION
								                        ================================================= */}

                                                            <div className="supporting-document-info">

                                                                <span className="supporting-document-description">

                                                                    {supportingDescriptions[idx] ||
                                                                        fileName ||
                                                                        `File ${idx + 1}`}

                                                                </span>

                                                                <span
                                                                    className={`supporting-document-uploader ${fileUploader === "ENGG"
                                                                        ? "engineer"
                                                                        : "contractor"
                                                                        }`}
                                                                >

                                                                    {fileUploader === "ENGG"
                                                                        ? "Engineer"
                                                                        : "Contractor"}

                                                                </span>

                                                            </div>

                                                            {/* =================================================
								                            ACTIONS
								                        ================================================= */}

                                                            <div className="supporting-document-actions">

                                                                {/* VIEW */}

                                                                <button
                                                                    type="button"
                                                                    className="hover-blue-btn"
                                                                    onClick={() => {

                                                                        window.open(
                                                                            viewUrl,
                                                                            "_blank"
                                                                        );

                                                                    }}
                                                                >
                                                                    View
                                                                </button>

                                                                {/* DOWNLOAD */}

                                                                <button
                                                                    type="button"
                                                                    className="hover-blue-btn"
                                                                    onClick={async () => {

                                                                        try {

                                                                            const res =
                                                                                await fetch(
                                                                                    downloadUrl,
                                                                                    {
                                                                                        credentials:
                                                                                            "include"
                                                                                    }
                                                                                );

                                                                            if (!res.ok) {

                                                                                throw new Error(
                                                                                    `Download failed: ${res.status}`
                                                                                );

                                                                            }

                                                                            const blob =
                                                                                await res.blob();

                                                                            const blobUrl =
                                                                                window.URL.createObjectURL(
                                                                                    blob
                                                                                );

                                                                            const link =
                                                                                document.createElement(
                                                                                    "a"
                                                                                );

                                                                            link.href =
                                                                                blobUrl;

                                                                            link.download =
                                                                                fileName ||
                                                                                "supporting_document";

                                                                            document.body.appendChild(
                                                                                link
                                                                            );

                                                                            link.click();

                                                                            document.body.removeChild(
                                                                                link
                                                                            );

                                                                            window.URL.revokeObjectURL(
                                                                                blobUrl
                                                                            );

                                                                        } catch (err) {

                                                                            console.error(
                                                                                "Download failed:",
                                                                                err
                                                                            );

                                                                            alert(
                                                                                "Download failed"
                                                                            );

                                                                        }

                                                                    }}
                                                                >
                                                                    Download
                                                                </button>

                                                                {/* REMOVE */}

                                                                <button
                                                                    type="button"
                                                                    className="hover-red-btn"
                                                                    disabled={!canDelete}
                                                                    title={
                                                                        canDelete
                                                                            ? "Remove supporting document"
                                                                            : fileUploader !==
                                                                                currentUserRole
                                                                                ? `Only the ${fileUploader ===
                                                                                    "ENGG"
                                                                                    ? "Engineer"
                                                                                    : "Contractor"
                                                                                } who uploaded this document can remove it`
                                                                                : "Document cannot be removed"
                                                                    }
                                                                    onClick={async () => {

                                                                        if (!canDelete) {
                                                                            return;
                                                                        }

                                                                        try {

                                                                            const res =
                                                                                await fetch(
                                                                                    deleteUrl,
                                                                                    {
                                                                                        method:
                                                                                            "DELETE",
                                                                                        credentials:
                                                                                            "include"
                                                                                    }
                                                                                );

                                                                            if (!res.ok) {

                                                                                const errorText =
                                                                                    await res.text();

                                                                                throw new Error(
                                                                                    errorText ||
                                                                                    `Delete failed: ${res.status}`
                                                                                );

                                                                            }

                                                                            /*
                                                                             * Remove file.
                                                                             */

                                                                            setSupportingFiles(
                                                                                (prev) =>
                                                                                    prev.filter(
                                                                                        (_, i) =>
                                                                                            i !== idx
                                                                                    )
                                                                            );

                                                                            /*
                                                                             * Remove description.
                                                                             */

                                                                            setSupportingDescriptions(
                                                                                (prev) =>
                                                                                    prev.filter(
                                                                                        (_, i) =>
                                                                                            i !== idx
                                                                                    )
                                                                            );

                                                                            /*
                                                                             * Remove uploader.
                                                                             */

                                                                            setSupportingUploadedBy(
                                                                                (prev) =>
                                                                                    prev.filter(
                                                                                        (_, i) =>
                                                                                            i !== idx
                                                                                    )
                                                                            );

                                                                            alert(
                                                                                "File removed successfully!"
                                                                            );

                                                                        } catch (err) {

                                                                            console.error(
                                                                                "Failed to remove file:",
                                                                                err
                                                                            );

                                                                            alert(
                                                                                "Failed to remove file"
                                                                            );

                                                                        }

                                                                    }}
                                                                >
                                                                    Remove
                                                                </button>

                                                            </div>

                                                        </li>

                                                    );

                                                })}

                                                {/* =================================================
								                NEWLY UPLOADED FILES
								            ================================================= */}

                                                {supportingDocs.map(
                                                    (docObj, idx) => (

                                                        <li
                                                            key={`new-${idx}`}
                                                            className="supporting-document-item new-supporting-document"
                                                        >

                                                            {/* DOCUMENT NUMBER */}

                                                            <div className="supporting-document-number">
                                                                {supportingFiles.length + idx + 1}
                                                            </div>

                                                            {/* =================================================
								                            DESCRIPTION
								                        ================================================= */}

                                                            <div className="supporting-document-info">

                                                                <input
                                                                    type="text"
                                                                    className={
                                                                        `supporting-document-description-input${showSupportingDescErrors && !String(docObj.description || "").trim() ? " input-error" : ""}`
                                                                    }
                                                                    placeholder="Enter document description *"
                                                                    value={
                                                                        docObj.description
                                                                    }
                                                                    onChange={(e) => {

                                                                        const newDocs =
                                                                            [...supportingDocs];

                                                                        newDocs[idx] = {

                                                                            ...newDocs[idx],

                                                                            description:
                                                                                e.target.value

                                                                        };

                                                                        setSupportingDocs(
                                                                            newDocs
                                                                        );

                                                                    }}
                                                                />

                                                            </div>

                                                            {/* =================================================
								                            ACTIONS
								                        ================================================= */}

                                                            <div className="supporting-document-actions">

                                                                {/* VIEW */}

                                                                <button
                                                                    type="button"
                                                                    className="hover-blue-btn"
                                                                    onClick={() => {

                                                                        const blobUrl =
                                                                            URL.createObjectURL(
                                                                                docObj.file
                                                                            );

                                                                        window.open(
                                                                            blobUrl,
                                                                            "_blank"
                                                                        );

                                                                    }}
                                                                >
                                                                    View
                                                                </button>

                                                                {/* DOWNLOAD */}

                                                                <button
                                                                    type="button"
                                                                    className="hover-blue-btn"
                                                                    onClick={() => {

                                                                        const blobUrl =
                                                                            URL.createObjectURL(
                                                                                docObj.file
                                                                            );

                                                                        const link =
                                                                            document.createElement(
                                                                                "a"
                                                                            );

                                                                        link.href =
                                                                            blobUrl;

                                                                        link.download =
                                                                            docObj.file.name ||
                                                                            "supporting_document";

                                                                        document.body.appendChild(
                                                                            link
                                                                        );

                                                                        link.click();

                                                                        document.body.removeChild(
                                                                            link
                                                                        );

                                                                        URL.revokeObjectURL(
                                                                            blobUrl
                                                                        );

                                                                    }}
                                                                >
                                                                    Download
                                                                </button>

                                                                {/* REMOVE */}

                                                                <button
                                                                    type="button"
                                                                    className="hover-red-btn"
                                                                    disabled={getDisabled()}
                                                                    onClick={() =>
                                                                        setSupportingDocs(
                                                                            (prev) =>
                                                                                prev.filter(
                                                                                    (_, i) =>
                                                                                        i !== idx
                                                                                )
                                                                        )
                                                                    }
                                                                >
                                                                    Remove
                                                                </button>

                                                            </div>

                                                        </li>

                                                    )
                                                )}

                                            </ul>

                                        )}
                                </div>


                                {(isContractor || Boolean(String(overallComments ?? "").trim())) && (
                                    <div className="enclosure-comments">
                                        <label htmlFor="enclosureComments">
                                            Description By Contractor
                                        </label>

                                        <textarea
                                            id="enclosureComments"
                                            placeholder="Enter your comments here"
                                            value={overallComments}
                                            onChange={(e) => setOverallComments(e.target.value)}
                                            className="comments-textarea"
                                            rows={4}
                                            disabled={getDisabled()}
                                        />
                                    </div>
                                )}

                                {(overallComments2 || isEngineer) && (
                                    <div className="enclosure-comments">
                                        <label htmlFor="enclosureCommentsEngg">Description By Client</label>
                                        <textarea
                                            id="enclosureCommentsEngg"
                                            placeholder="Enter client comments"
                                            value={overallComments2}
                                            onChange={(e) => setOverallComments2(e.target.value)}
                                            className="comments-textarea"
                                            rows={4}
                                            disabled={getDisabled()}
                                        />
                                    </div>
                                )}
                                {/* Clarification Message - Only for Engineer */}
                                {isEngineer && rectifyMessage && (
                                    <div className="enclosure-comments">
                                        <label>Rectification Message</label>

                                        <textarea
                                            value={rectifyMessage}
                                            readOnly
                                            className="comments-textarea"
                                            rows={3}
                                            style={{
                                                backgroundColor: "#fff3cd",
                                                border: "1px solid #ffeeba",
                                                fontWeight: "500"
                                            }}
                                        />
                                    </div>
                                )}


                                {/* Measurements Section — unchanged, no old-shape references */}
                                <hr className="section-divider" />

                                {/* =========================
									    MATERIAL DETAILS
									========================= */}

                                {rfiData?.rfiCategory === "MATERIAL" && (
                                    <div className="measurements-section">

                                        <h3 className="section-title">
                                            Material Details
                                        </h3>

                                        <table className="measurements-table">

                                            <thead>
                                                <tr>
                                                    <th>Material</th>
                                                    <th>Inspection Quantity</th>
                                                </tr>
                                            </thead>

                                            <tbody>

                                                {Array.isArray(materialDetails) &&
                                                    materialDetails.length > 0 ? (

                                                    materialDetails.map((row, index) => (

                                                        <tr key={index}>

                                                            <td>
                                                                {row.material || "---"}
                                                            </td>

                                                            <td>
                                                                {row.inspectionQuantity || "---"}
                                                            </td>

                                                        </tr>

                                                    ))

                                                ) : (

                                                    <tr>
                                                        <td
                                                            colSpan="2"
                                                            style={{
                                                                textAlign: "center",
                                                                color: "#888"
                                                            }}
                                                        >
                                                            No material details available.
                                                        </td>
                                                    </tr>

                                                )}

                                            </tbody>

                                        </table>

                                    </div>
                                )}







								{showInspectionDetails  && (
                                    <>
                                        <hr className="section-divider" />
                                        <div className="measurements-section">
										<h3 className="section-title">
										    {rfiData?.structureType || "Additional"} Inspection Details
										</h3>
										
                                            {isComponentEarthFilling && (
                                                <>
                                                    <div className="form-row">
                                                        <div className="form-fields flex-2">
                                                            <label htmlFor="fddTestPitNos">FDD Test Pit. Nos</label>
                                                            <input
                                                                id="fddTestPitNos"
                                                                type="text"
                                                                value={fddTestPitNos}
                                                                onChange={(e) => setFddTestPitNos(e.target.value)}
                                                                placeholder="Enter text"
                                                                disabled={
                                                                    isEngineer ||
                                                                    getDisabled()
                                                                }
                                                            />
                                                        </div>
                                                        <div className="form-fields flex-2">
                                                            <label htmlFor="fieldCompactionPercentage">Field compaction (%)</label>
                                                            <input
                                                                id="fieldCompactionPercentage"
                                                                type="number"
                                                                step="0.01"
                                                                min="0"
                                                                value={fieldCompactionPercentage}
                                                                onChange={(e) => setFieldCompactionPercentage(e.target.value)}
                                                                placeholder="Enter data in (%)"
                                                                disabled={
                                                                    isEngineer ||
                                                                    getDisabled()
                                                                }
                                                            />
                                                        </div>
                                                    </div>
                                                </>
									)}
                                            <div className="form-row">
                                                <div className="form-fields flex-2">
                                                    <label htmlFor="manpowerDeployment">Manpower Deployment</label>
                                                    <textarea
                                                        id="manpowerDeployment"
                                                        rows={3}
                                                        value={manpowerDeployment}
                                                        onChange={(e) => setManpowerDeployment(e.target.value)}
                                                        placeholder="Enter text"
                                                        disabled={
                                                            isEngineer ||
                                                            getDisabled()
                                                        } 
                                                    />
                                                </div>
                                                <div className="form-fields flex-2">
                                                    <label htmlFor="mpDeploymentDetails">M&amp;P Deployment Details</label>
                                                    <textarea
                                                        id="mpDeploymentDetails"
                                                        rows={3}
                                                        value={mpDeploymentDetails}
                                                        onChange={(e) => setMpDeploymentDetails(e.target.value)}
                                                        placeholder="Enter text"
                                                        disabled={
                                                            isEngineer ||
                                                            getDisabled()
                                                        }                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    </>
                                )}











                                <div className="measurements-section">

                                    <h3 className="section-title">
                                        Measurements <span className="red">*</span>
                                    </h3>

                                    {errors.measurements && (
                                        <p className="error-text">
                                            {errors.measurements}
                                        </p>
                                    )}

                                    <table className="measurements-table">

                                        <thead>
                                            <tr>
                                                {rfiData?.rfiCategory === "WORK" && (
                                                    <>
                                                        <th>Component</th>
                                                        <th>Element</th>
                                                        <th>Activity</th>
						        						<th>Description</th>
														{isBillItemSelected && (
														    <th>Bill Item</th>
														)}                                                       
                                                    </>
                                                )}
                                                <th>Type of Measurement</th>
                                                <th>Units</th>
                                                <th>Length</th>
                                                <th>Breadth</th>
                                                <th>Height</th>
                                                <th>Weight</th>
                                                <th>No.</th>
                                                <th>Total Qty</th>
                                            </tr>
                                        </thead>

                                        <tbody>

                                            {Array.isArray(measurements) &&
                                                measurements.length > 0 ? (

                                                measurements.map((row, index) => {

                                                    const unitsOptions = row.type
                                                        ? row.type === "Percent"
                                                            ? ["%"]
                                                            : [
                                                                ...(baseUnits[row.type] || []),
                                                                ...(customUnits[row.type] || [])
                                                            ]
                                                        : [];

                                                    return (
                                                        <tr key={index}>

                                                            {/* ================================= */}
                                                            {/* ACTIVITY NAME                     */}
                                                            {/* ================================= */}
															
                                                            {rfiData?.rfiCategory === "WORK" && (
                                                            <>
															<td>
															    <input
															        type="text"
															        className="measurement-input"
															        value={
															            row.component || "N/A"
															        }
															        readOnly
															    />
															</td>
															
															<td>
															    <input
															        type="text"
															        className="measurement-input"
															        value={
															            row.element || "N/A"
															        }
															        readOnly
															    />
															</td>

                                                            <td>
                                                                <input
                                                                    type="text"
                                                                    className="measurement-input"
                                                                    value={
                                                                        row.activityName || "N/A"
                                                                    }
                                                                    readOnly
                                                                />
                                                            </td>
															 <td>
															    <input
															        type="text"
															        className="measurement-input"
															        value={row.description || "-"}
															        title={row.description || ""}
															        readOnly
															    />
															</td>
															{isBillItemSelected && (
															    <td>
															        <input
															            type="text"
															            className="measurement-input"
															            value={row.billItem || "-"}
															            title={row.billItem || ""}
															            readOnly
															        />
															    </td>
															)}															                                                           
                                                            </>
                                                            )}

                                                            {/* ================================= */}
                                                            {/* TYPE OF MEASUREMENT               */}
                                                            {/* ================================= */}

                                                            <td>
                                                                <select
                                                                    className="measurement-input"
                                                                    value={row.type || ""}
                                                                    onChange={(e) =>
                                                                        handleMeasurementChange(
                                                                            index,
                                                                            "type",
                                                                            e.target.value
                                                                        )
                                                                    }
                                                                    disabled={
                                                                        isEngineer ||
                                                                        getDisabled()
                                                                    }
                                                                >
                                                                    <option value="">
                                                                        Select
                                                                    </option>

                                                                    <option value="Area">
                                                                        Area
                                                                    </option>

                                                                    <option value="Length">
                                                                        Length
                                                                    </option>

                                                                    <option value="Volume">
                                                                        Volume
                                                                    </option>

                                                                    <option value="Number">
                                                                        Number
                                                                    </option>

                                                                    <option value="Weight">
                                                                        Weight
                                                                    </option>

                                                                    <option value="Percent">
                                                                        Percent
                                                                    </option>

                                                                </select>
                                                            </td>

                                                            {/* ================================= */}
                                                            {/* UNITS                              */}
                                                            {/* ================================= */}

                                                            <td>
                                                                <select
                                                                    className="measurement-input"
                                                                    value={row.units || ""}
                                                                    onChange={(e) => {

                                                                        if (
                                                                            e.target.value ===
                                                                            "custom"
                                                                        ) {

                                                                            const newUnit =
                                                                                prompt(
                                                                                    "Enter your custom unit:"
                                                                                );

                                                                            if (
                                                                                newUnit?.trim()
                                                                            ) {

                                                                                handleMeasurementChange(
                                                                                    index,
                                                                                    "units",
                                                                                    newUnit
                                                                                );

                                                                                setCustomUnits(
                                                                                    (prev) => ({
                                                                                        ...prev,

                                                                                        [row.type]: [
                                                                                            ...(prev[
                                                                                                row.type
                                                                                            ] || []),
                                                                                            newUnit
                                                                                        ]
                                                                                    })
                                                                                );
                                                                            }

                                                                        } else {

                                                                            handleMeasurementChange(
                                                                                index,
                                                                                "units",
                                                                                e.target.value
                                                                            );
                                                                        }
                                                                    }}
                                                                    disabled={
                                                                        isEngineer ||
                                                                        !row.type ||
                                                                        row.type === "Percent" ||
                                                                        getDisabled()
                                                                    }
                                                                >

                                                                    <option value="">
                                                                        Select Unit
                                                                    </option>

                                                                    {unitsOptions.map(
                                                                        (unit) => (
                                                                            <option
                                                                                key={unit}
                                                                                value={unit}
                                                                            >
                                                                                {unit}
                                                                            </option>
                                                                        )
                                                                    )}

                                                                    {row.type !== "Percent" && (
                                                                        <option value="custom">
                                                                            + Add Custom Unit
                                                                        </option>
                                                                    )}

                                                                </select>
                                                            </td>

                                                            {/* ================================= */}
                                                            {/* LENGTH                             */}
                                                            {/* ================================= */}

                                                            <td>
                                                                <input
                                                                    type="number"
                                                                    className="measurement-input"
                                                                    value={
                                                                        row.L ?? ""
                                                                    }
                                                                    onChange={(e) =>
                                                                        handleMeasurementChange(
                                                                            index,
                                                                            "L",
                                                                            e.target.value
                                                                        )
                                                                    }
                                                                    disabled={
                                                                        isEngineer ||
                                                                        getDisabled() ||
                                                                        row.type === "Number" ||
                                                                        row.type === "Weight" ||
                                                                        row.type === "Percent"
                                                                    }
                                                                />
                                                            </td>

                                                            {/* ================================= */}
                                                            {/* BREADTH                            */}
                                                            {/* ================================= */}

                                                            <td>
                                                                <input
                                                                    type="number"
                                                                    className="measurement-input"
                                                                    value={
                                                                        row.B ?? ""
                                                                    }
                                                                    onChange={(e) =>
                                                                        handleMeasurementChange(
                                                                            index,
                                                                            "B",
                                                                            e.target.value
                                                                        )
                                                                    }
                                                                    disabled={
                                                                        isEngineer ||
                                                                        getDisabled() ||
                                                                        row.type === "Length" ||
                                                                        row.type === "Number" ||
                                                                        row.type === "Weight" ||
                                                                        row.type === "Percent"
                                                                    }
                                                                />
                                                            </td>

                                                            {/* ================================= */}
                                                            {/* HEIGHT                             */}
                                                            {/* ================================= */}

                                                            <td>
                                                                <input
                                                                    type="number"
                                                                    className="measurement-input"
                                                                    value={
                                                                        row.H ?? ""
                                                                    }
                                                                    onChange={(e) =>
                                                                        handleMeasurementChange(
                                                                            index,
                                                                            "H",
                                                                            e.target.value
                                                                        )
                                                                    }
                                                                    disabled={
                                                                        isEngineer ||
                                                                        getDisabled() ||
                                                                        row.type === "Area" ||
                                                                        row.type === "Length" ||
                                                                        row.type === "Number" ||
                                                                        row.type === "Weight" ||
                                                                        row.type === "Percent"
                                                                    }
                                                                />
                                                            </td>

                                                            {/* ================================= */}
                                                            {/* WEIGHT                             */}
                                                            {/* ================================= */}

                                                            <td>
                                                                <input
                                                                    type="number"
                                                                    className="measurement-input"
                                                                    value={
                                                                        row.weight ?? ""
                                                                    }
                                                                    onChange={(e) =>
                                                                        handleMeasurementChange(
                                                                            index,
                                                                            "weight",
                                                                            e.target.value
                                                                        )
                                                                    }
                                                                    disabled={
                                                                        isEngineer ||
                                                                        getDisabled() ||
                                                                        row.type !== "Weight" ||
                                                                        row.type === "Percent"
                                                                    }
                                                                />
                                                            </td>

                                                            {/* ================================= */}
                                                            {/* NO.                                */}
                                                            {/* ================================= */}

                                                            <td>
                                                                <input
                                                                    type="number"
                                                                    className="measurement-input"
                                                                    value={
                                                                        row.No ?? ""
                                                                    }
                                                                    onChange={(e) =>
                                                                        handleMeasurementChange(
                                                                            index,
                                                                            "No",
                                                                            e.target.value
                                                                        )
                                                                    }
                                                                    disabled={
                                                                        isEngineer ||
                                                                        getDisabled() ||
                                                                        row.type === "Percent"
                                                                    }
                                                                />
                                                            </td>

                                                            {/* ================================= */}
                                                            {/* TOTAL QTY                          */}
                                                            {/* ================================= */}

                                                            <td>
                                                                <input
                                                                    type="number"
                                                                    className={`measurement-input ${row.type !== "Percent" ? "readonly-input" : ""}`}
                                                                    value={
                                                                        row.total ?? ""
                                                                    }
                                                                    onChange={(e) =>
                                                                        handleMeasurementChange(
                                                                            index,
                                                                            "total",
                                                                            e.target.value
                                                                        )
                                                                    }
                                                                    readOnly={row.type !== "Percent"}
                                                                    disabled={
                                                                        isEngineer ||
                                                                        getDisabled() ||
                                                                        row.type !== "Percent"
                                                                    }
                                                                />
                                                            </td>

                                                        </tr>
                                                    );
                                                })

                                            ) : (

                                                <tr>
                                                    <td
                                                        colSpan={rfiData?.rfiCategory === "WORK" ? 11 : 8}
                                                        style={{
                                                            textAlign: "center",
                                                            color: "#888"
                                                        }}
                                                    >
                                                        No measurements added yet.
                                                    </td>
                                                </tr>

                                            )}

                                        </tbody>

                                    </table>

                                </div>

                                {boqRows.length > 0 && (
                                    <div className="measurements-section">
                                        <h3 className="section-title">BOQ Details</h3>
                                        <div style={{ overflowX: "auto" }}>
                                            <table className="measurements-table">
                                                <thead>
                                                    <tr>
                                                        <th>S. No.</th>
                                                        <th>Activity</th>
                                                        <th>Bill Item No.</th>
                                                        <th>Bill Description</th>
                                                        <th>Unit</th>
                                                        <th>Scope</th>
                                                        <th>Approved till Date</th>
                                                        <th>Qty. Updated</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {boqRows.map((row, index) => (
                                                        <tr key={index}>
                                                            <td>{index + 1}</td>
                                                            <td>{row.activityName}</td>
                                                            <td>{row.billItemNo}</td>
                                                            <td>{row.billDescription}</td>
                                                            <td>{row.unit}</td>
                                                            <td>{row.scope}</td>
                                                            <td>{row.approvedTillDate}</td>
                                                            <td>{row.quantityUpdated}</td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                )}

                                <div className="measurements-section">
                                    <h3 className="section-title">Confirm Inspection <spam class="red">*</spam></h3>
                                    <div
                                        className="confirm-inspection w-100"
                                        style={{ marginTop: "1rem", padding: "12px", border: "1px solid #ddd", borderRadius: 8 }}
                                    >
                                        <div className="d-flex align-center gap-20">

										<div className="confirm-inspection-fields">
                                            {/* =========================
									    TESTS IN SITE/LAB	
									========================= */}
                                            <div className="form-fields">
                                                <label>Tests in Site/Lab</label>

                                                {isEngineer ? (
                                                    <p
                                                        style={{
                                                            color: testInSiteOrLab ? "green" : "inherit",
                                                            border: "2px solid grey",
                                                            padding: 6,
                                                            borderRadius: 4,
                                                            width: "fit-content",
                                                            margin: 0,
                                                        }}
                                                    >
                                                        {testInSiteOrLab === "VISUAL"
                                                            ? "Visual"
                                                            : testInSiteOrLab === "LAB_TEST"
                                                                ? "Lab Test"
                                                                : testInSiteOrLab === "SITE_TEST"
                                                                    ? "Site Test"
                                                                    : "NA"}
                                                    </p>
                                                ) : (
                                                    <select
                                                        value={testInSiteOrLab || ""}
                                                        onChange={(e) => {
                                                            const value = e.target.value;

                                                            setTestInSiteOrLab(value);

                                                            if (value === "VISUAL") {
                                                                setTestReportFile(null);
                                                            }
                                                        }}
                                                        disabled={!isContractor || getDisabled()}
                                                    >
                                                        <option value="" disabled hidden>
                                                            Select
                                                        </option>

                                                        <option value="VISUAL">
                                                            Visual
                                                        </option>

                                                        <option value="LAB_TEST">
                                                            Lab Test
                                                        </option>

                                                        <option value="SITE_TEST">
                                                            Site Test
                                                        </option>
                                                    </select>
                                                )}

                                                {errors.testInSiteOrLab && (
                                                    <p className="error-text">
                                                        {errors.testInSiteOrLab}
                                                    </p>
                                                )}
                                            </div>


                                            {/* =========================
											    TEST REPORT
											========================= */}

                                            {(rfiData?.testReport ||
                                                (!contractorSubmitted &&
                                                    isContractor &&
                                                    (testInSiteOrLab === "LAB_TEST" ||
                                                        testInSiteOrLab === "SITE_TEST"))) && (
                                                <div className="form-fields">

                                                    {/* Existing Test Report — visible to all users */}
                                                {rfiData?.testReport && (
                                                    <div className="test-report-existing">

                                                        <label>Uploaded Test Report</label>

                                                        <div className="d-flex align-center gap-20">
														{/* View */}
														<button
														    type="button"
														    className="hover-blue-btn"
														    onClick={() => {
														        const fileUrl = `${API_BASE_URL}/api/validation/previewFiles?filepath=${encodeURIComponent(
														            String(rfiData.testReport).trim()
														        )}`;

														        window.open(fileUrl, "_blank", "noopener,noreferrer");
														    }}
														>
														    View File
														</button>

                                                            {/* Download */}
                                                            <button
                                                                type="button"
                                                                className="hover-blue-btn"
                                                                onClick={async () => {
                                                                    try {
                                                                        const fileUrl =
                                                                            `${API_BASE_URL}/api/validation/previewFiles?filepath=${encodeURIComponent(
                                                                                String(rfiData.testReport).trim()
                                                                            )}`;

                                                                        const response = await fetch(fileUrl, {
                                                                            credentials: "include"
                                                                        });

                                                                        if (!response.ok) {
                                                                            throw new Error("Failed to download Test Report");
                                                                        }

                                                                        const blob = await response.blob();

                                                                        const blobUrl =
                                                                            URL.createObjectURL(blob);

                                                                        const link =
                                                                            document.createElement("a");

                                                                        link.href = blobUrl;

                                                                        link.download =
                                                                            `Test_Report_${rfiData?.rfi_Id || "RFI"}.pdf`;

                                                                        document.body.appendChild(link);

                                                                        link.click();

                                                                        document.body.removeChild(link);

                                                                        URL.revokeObjectURL(blobUrl);

                                                                    } catch (error) {
                                                                        console.error(
                                                                            "Test Report download error:",
                                                                            error
                                                                        );

                                                                        alert("Unable to download Test Report.");
                                                                    }
                                                                }}
                                                            >
                                                                Download
                                                            </button>

                                                        </div>
                                                    </div>
                                                )}

											    {/* Upload Test Report — Contractor only */}
											    {!contractorSubmitted &&
											        isContractor &&
											        (
											            testInSiteOrLab === "LAB_TEST" ||
											            testInSiteOrLab === "SITE_TEST"
											        ) && (
											            <div className="test-report-upload">

											                <label>Upload Test Report Here</label>

											                <input
											                    type="file"
											                    accept="application/pdf"
											                    onChange={async (e) => {
											                        const file = e.target.files[0];

											                        if (!file) return;

											                        const result = await validatePdf(file);

											                        if (!result.valid) {
											                            alert(result.message);
											                            e.target.value = "";
											                            setTestReportFile(null);
											                            return;
											                        }

											                        setTestReportFile(file);
											                    }}
											                    disabled={!isContractor || getDisabled()}
											                />

											                {testReportFile && (
											                    <p>
											                        Selected file: {testReportFile.name}
											                    </p>
											                )}

											                {errors.testReportFile && (
											                    <p className="error-text">
											                        {errors.testReportFile}
											                    </p>
											                )}

											            </div>
											        )}
                                                    </div>
                                            )}

                                            {isEngineer && (
                                                <div className="form-fields">
                                                    <label>
                                                        Inspection Status
                                                    </label>

                                                    <select
                                                        value={inspectionStatus || ""}
                                                        onChange={(e) => {
                                                            const value = e.target.value;

                                                            const conflict =
                                                                Object.values(enclosureStates).some((enc) =>
                                                                    enc.checklist?.some(
                                                                        (row) =>
                                                                            row.contractorStatus === "YES" &&
                                                                            row.engineerStatus === "NO"
                                                                    )
                                                                );

                                                            if (conflict) {
                                                                setInspectionStatus("Rejected");

                                                                alert(
                                                                    "Checklist mismatch (Contractor=YES, Engineer=NO) — Inspection auto-rejected."
                                                                );

                                                                return;
                                                            }

                                                            setInspectionStatus(value);
                                                        }}
                                                        disabled={
                                                            getDisabled() ||
                                                            !isEngineer
                                                        }
                                                    >
                                                        <option value="" disabled>
                                                            Select Inspection Status
                                                        </option>

                                                        <option value="Accepted">
                                                            Accepted
                                                        </option>

                                                        <option value="Rejected">
                                                            Rejected
                                                        </option>

                                                        {inspectionMode !== "OFFLINE" && (
                                                            <option value="Returned_For_Rectification">
                                                                Return For Rectification
                                                            </option>
                                                        )}
                                                    </select>

                                                    {errors.inspectionStatus && (
                                                        <p className="error-text">
                                                            {errors.inspectionStatus}
                                                        </p>
                                                    )}
                                                </div>
                                            )}

                                        </div>
										
										</div>

                                        {(inspectionStatus === "Rejected" || inspectionStatus === "Returned_For_Rectification" || engineerRemarks) && (
                                            <div className="engineer-remarks">
                                                <label>Remarks By Client <span className="red">*</span></label>
                                                <textarea
                                                    value={engineerRemarks}
                                                    onChange={(e) => {
                                                        if (e.target.value.length <= 1000) {
                                                            setEngineerRemarks(e.target.value);
                                                        }
                                                    }}
                                                    placeholder="Enter remarks"
                                                    className="comments-textarea"
                                                    disabled={getDisabled() || !isEngineer}
                                                />
                                                <div
                                                    style={{
                                                        position: "absolute",
                                                        top: "8px",
                                                        right: "12px",
                                                        fontSize: "12px",
                                                        color: engineerRemarks.length >= 1000 ? "red" : "#888",
                                                        pointerEvents: "none",
                                                        backgroundColor: "white",
                                                        padding: "0 4px",
                                                        borderRadius: "4px",
                                                    }}
                                                >
                                                    {1000 - (engineerRemarks?.length || 0)} limit
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
								
								
								{/* =====================================================
								                                    ATTACHMENTS
								                                ===================================================== */}

								                                {Array.isArray(attachmentFile) && attachmentFile.length > 0 && (
								                                    <div className="measurements-section">

								                                        <h3 className="section-title">File Attachments</h3>

								                                        <div style={{ overflowX: "auto" }}>
								                                            <table className="measurements-table">

								                                                <thead>
								                                                    <tr>
								                                                        <th>No.</th>
								                                                        <th>Description</th>
								                                                        <th>File</th>
								                                                        <th>Uploaded By</th>
								                                                    </tr>
								                                                </thead>

								                                                <tbody>
								                                                    {attachmentFile.map((att, index) => (
								                                                        <tr key={att.id ?? index}>

								                                                            <td>{index + 1}</td>

								                                                            <td style={{ whiteSpace: "pre-wrap" }}>
								                                                                {att.description || "---"}
								                                                            </td>

								                                                            <td>
								                                                                {att.file ? (
								                                                                    <button
								                                                                        type="button"
								                                                                        className="hover-blue-btn"
								                                                                        title={att.fileName || ""}
								                                                                        onClick={() =>
								                                                                            window.open(att.file, "_blank")
								                                                                        }
								                                                                    >
								                                                                        View
								                                                                    </button>
								                                                                ) : "---"}
								                                                            </td>

								                                                            <td>{att.uploadedBy || "---"}</td>

								                                                        </tr>
								                                                    ))}
								                                                </tbody>

								                                            </table>
								                                        </div>
								                                    </div>
								                                )}

								                                {/* =====================================================
								                                    RFI VALIDATION HISTORY
								                                ===================================================== */}

								                                {Array.isArray(validationList) && validationList.length > 0 && (
								                                    <div className="measurements-section">

								                                        <h3 className="section-title">RFI Validation History</h3>

								                                        <div style={{ overflowX: "auto" }}>
								                                            <table className="measurements-table">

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
								                                                            <td style={{ whiteSpace: "pre-wrap" }}>{item.remarks || "---"}</td>
								                                                            <td style={{ whiteSpace: "pre-wrap" }}>{item.comment || "---"}</td>

								                                                            <td>
								                                                                {item.siteImages?.length > 0 ? (
								                                                                    <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
								                                                                        {item.siteImages.map((img) => (
								                                                                            <div
								                                                                                key={img.id}
								                                                                                style={{ display: "flex", alignItems: "center", gap: "6px", justifyContent: "space-between" }}
								                                                                            >
								                                                                                <span
								                                                                                    style={{ wordBreak: "break-all" }}
								                                                                                    title={img.originalFileName || img.imageFileName}
								                                                                                >
								                                                                                    {img.originalFileName || img.imageFileName || "Site Image"}
								                                                                                </span>
								                                                                                <button
								                                                                                    type="button"
								                                                                                    className="hover-blue-btn"
								                                                                                    onClick={() => viewValidationAttachment("image", img.id)}
								                                                                                >
								                                                                                    View
								                                                                                </button>
								                                                                            </div>
								                                                                        ))}
								                                                                    </div>
								                                                                ) : "---"}
								                                                            </td>

								                                                            <td>
								                                                                {item.files?.length > 0 ? (
								                                                                    <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
								                                                                        {item.files.map((file) => {
    const desc = (file.description || "").trim();
    const isLong = desc.length > VALIDATION_DESC_LIMIT;
    const fileLabel = file.originalFileName || file.fileName || "Supporting File";

    return (
        <div
            key={file.id}
            style={{ display: "flex", flexDirection: "column", gap: "4px" }}
        >
            <div style={{ display: "flex", alignItems: "center", gap: "6px", justifyContent: "space-between" }}>
                <span
                    style={{ wordBreak: "break-all" }}
                    title={file.originalFileName || file.fileName}
                >
                    {fileLabel}
                </span>
                <button
                    type="button"
                    className="hover-blue-btn"
                    onClick={() => viewValidationAttachment("file", file.id)}
                >
                    View
                </button>
            </div>

            {desc && (
                <div style={{ fontSize: "12px", color: "#555", wordBreak: "break-word", whiteSpace: "pre-wrap" }}>
                    <b>Description: </b>
                    {isLong ? `${desc.slice(0, VALIDATION_DESC_LIMIT)}...` : desc}
                    {isLong && (
                        <>
                            {" "}
                            <button
                                type="button"
                                onClick={() => setDescPopup({ title: fileLabel, text: desc })}
                                style={{
                                    background: "none",
                                    border: "none",
                                    padding: 0,
                                    color: "#1976d2",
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
            )}
        </div>
    );
})}
								                                                                    </div>
								                                                                ) : "---"}
								                                                            </td>

								                                                            <td>{String(item.status || "---").replace(/_/g, " ")}</td>

								                                                        </tr>
								                                                    ))}
								                                                </tbody>

								                                            </table>
								                                        </div>

{descPopup && (
    <div className="popup" onClick={() => setDescPopup(null)}>
        <div
            className="popup-content"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: "600px", width: "90%", maxHeight: "80vh", overflowY: "auto", textAlign: "left" }}
        >
            <h3 style={{ wordBreak: "break-all" }}>{descPopup.title}</h3>
            <p style={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}>{descPopup.text}</p>
            <div className="popup-actions">
                <div className="checklist-popup-btn">
                    <button type="button" onClick={() => setDescPopup(null)}>Close</button>
                </div>
            </div>
        </div>
    </div>
)}
								                                    </div>
								                                )}


                                <div className="btn-row" style={{ marginTop: 12 }}>

                                    {inspectionMode !== "OFFLINE" && (
                                        <button
                                            className="btn btn-secondary"
                                            onClick={() => setStep(1)}
                                        >
                                            Back
                                        </button>
                                    )}

									{hasInspectionAccess && (
									    <>
									        <button
									            className="btn btn-blue"
									            onClick={handleSaveDraft}
									            disabled={getDisabled() || isSaving}
									        >
									            {isSaving ? "Saving..." : "Save As Draft"}
									        </button>

									        <button
									            type="button"
									            className="btn btn-green"
									            onClick={handleSubmitInspection}
									            disabled={getDisabled() || isSubmitting}
									        >
									            {isSubmitting ? "Submitting..." : "Submit"}
									        </button>
									    </>
									)}

                                    <button
                                        type="button"
                                        className="btn btn-secondary"
                                        onClick={() => navigate(-1)}
                                        disabled={isSaving || isSubmitting}
                                    >
                                        Close
                                    </button>

                                </div>


                            </div>
                        )}

                        {checklistPopup && (
                            <>
                                <ChecklistPopup
                                    rfiData={rfiData}
                                    rfiDescription={checklistPopup.displayDescription}
                                    enclosureName={checklistPopup.enclosure}
                                    data={enclosureStates[checklistPopup.uniqueKey]}
                                    fetchChecklistData={fetchChecklistDataFromApi}
                                    onDone={(checklistData, grade) =>
                                        handleChecklistSubmit(
                                            checklistPopup.id,
                                            checklistPopup.uniqueKey,
                                            checklistData,
                                            grade,
                                            checklistPopup.displayDescription
                                        )
                                    }
                                    onClose={() => setChecklistPopup(null)}
                                    statusMode={getDisabled()}
                                    engineerSubmitted={engineerSubmitted}
                                />
                            </>
                        )}

                        {uploadPopup && (
                            <UploadPopup
                                onSubmit={file =>
                                    handleUploadSubmit(
                                        uploadPopup,
                                        file,
                                        uploadPopup.enclosure,
                                        uploadPopup.displayDescription
                                    )
                                }
                                onClose={() => setUploadPopup(null)}
                            />
                        )}

                        {showCamera && (
                            <div>
                                <CameraCapture
                                    facingMode={cameraMode}
                                    onCapture={(img) => {
                                        if (showCamera === 'selfie') {
                                            const file = base64ToFile(img, 'selfie-captured.jpg');
                                            if (!file) {
                                                alert("Selfie capture failed. Please retake photo.");
                                                return;
                                            }
                                            setSelfieImage(img);

                                        } else if (showCamera.startsWith('gallery')) {
                                            const index = parseInt(showCamera.split('-')[1]);
                                            if (!isNaN(index)) {
                                                const file = base64ToFile(img, 'site-captured.jpg');
                                                if (!file) {
                                                    alert("Image capture failed. Please retake photo.");
                                                    return;
                                                }
                                                const updated = [...galleryImages];
                                                updated[index] = file;
                                                setGalleryImages(updated);
                                                setSiteMediaType('image');
                                                setSiteImage(img);
                                            }
                                        }
                                        setShowCamera(false);
                                    }}
                                    onCancel={() => setShowCamera(false)}
                                />
                            </div>
                        )}


                        {submitModal.open && (
                            <div style={{
                                position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)",
                                display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000
                            }}>
                                <div style={{
                                    background: "#fff", borderRadius: 8, padding: 24, width: 380,
                                    boxShadow: "0 10px 30px rgba(0,0,0,0.2)"
                                }}>
                                    {!submitModal.error && !submitModal.done && (
                                        <>
                                            <h3 style={{ marginTop: 0 }}>Submitting Inspection</h3>
                                            <p style={{ color: "#b45309", fontSize: 13, marginBottom: 16 }}>
                                                Please do not close or refresh this window until submission completes.
                                            </p>
                                            <div className="submission-steps">
                                                {(
                                                    String(isRfiRequired ?? "").trim().toLowerCase() === "no"
                                                        ? submitModal.steps.filter((s) => s.key !== "stamp")
                                                        : submitModal.steps
                                                ).map((s, index, steps) => (
                                                    <div
                                                        key={s.key}
                                                        className={`step-item ${s.status}`}
                                                    >
                                                        {index !== steps.length - 1 && (
                                                            <div className="step-line"></div>
                                                        )}

                                                        <div className="step-icon">
                                                            {s.status === "done" && "\u2713"}
                                                            {s.status === "error" && "\u2715"}
                                                        </div>

                                                        <div className="step-text">
                                                            <div className="step-title">
                                                                {s.label}
                                                            </div>

                                                            <div className="step-status">
                                                                {s.status === "done" && "Completed"}
                                                                {s.status === "active" && "Processing..."}
                                                                {s.status === "pending" && "Waiting"}
                                                                {s.status === "error" && "Failed"}
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </>
                                    )}

                                    {submitModal.error && (
                                        <>
                                            <h3 style={{ marginTop: 0, color: "#dc2626" }}>Submission Failed</h3>

                                            <p style={{ fontSize: 13, marginBottom: 4 }}>
                                                <strong>{submitModal.error.stepLabel}</strong> failed:
                                            </p>

                                            <p style={{ fontSize: 13, color: "#374151" }}>
                                                {submitModal.error.message}
                                            </p>

                                            <div
                                                style={{
                                                    marginTop: 16,
                                                    display: "flex",
                                                    gap: 10,
                                                    justifyContent: "flex-end",
                                                }}
                                            >
                                                <button
                                                    onClick={closeSubmitModal}
                                                    style={{
                                                        padding: "8px 18px",
                                                        border: "1px solid #d1d5db",
                                                        borderRadius: "6px",
                                                        backgroundColor: "#ffffff",
                                                        color: "#374151",
                                                        cursor: "pointer",
                                                        fontWeight: 500,
                                                        transition: "0.2s",
                                                    }}
                                                >
                                                    Close
                                                </button>

                                                {submitModal.error.stepLabel === "Session" ? (
                                                    <button
                                                        onClick={() => navigate("/login")}
                                                        style={{
                                                            padding: "8px 18px",
                                                            border: "none",
                                                            borderRadius: "6px",
                                                            backgroundColor: "#2563eb",
                                                            color: "#fff",
                                                            cursor: "pointer",
                                                            fontWeight: 600,
                                                            transition: "0.2s",
                                                        }}
                                                    >
                                                        Go To Login
                                                    </button>
                                                ) : (
                                                    <button
                                                        onClick={() => {
                                                            closeSubmitModal();
                                                            handleSubmitInspection();
                                                        }}
                                                        style={{
                                                            padding: "8px 18px",
                                                            border: "none",
                                                            borderRadius: "6px",
                                                            backgroundColor: "#16a34a",
                                                            color: "#fff",
                                                            cursor: "pointer",
                                                            fontWeight: 600,
                                                            transition: "0.2s",
                                                        }}
                                                    >
                                                        Retry
                                                    </button>
                                                )}
                                            </div>
                                        </>
                                    )}

                                    {submitModal.done && (
                                        <div style={{ textAlign: "center", padding: "10px 0" }}>

                                            <div
                                                style={{
                                                    width: 70,
                                                    height: 70,
                                                    borderRadius: "50%",
                                                    backgroundColor: "#16a34a",
                                                    color: "#fff",
                                                    display: "flex",
                                                    alignItems: "center",
                                                    justifyContent: "center",
                                                    fontSize: 34,
                                                    fontWeight: "bold",
                                                    margin: "0 auto 20px",
                                                    boxShadow: "0 4px 12px rgba(22,163,74,0.25)"
                                                }}
                                            >
                                                {"\u2713"}
                                            </div>

                                            <h3
                                                style={{
                                                    marginTop: 0,
                                                    marginBottom: 8,
                                                    color: "#16a34a",
                                                    fontSize: "22px"
                                                }}
                                            >
                                                Inspection Submitted Successfully
                                            </h3>

                                            <p
                                                style={{
                                                    fontSize: 14,
                                                    color: "#4b5563",
                                                    marginBottom: 24,
                                                    lineHeight: 1.5
                                                }}
                                            >
                                                Your inspection has been submitted successfully.
                                                <br />
                                                Click <strong>OK</strong> to continue.
                                            </p>

                                            <div
                                                style={{
                                                    display: "flex",
                                                    justifyContent: "center"
                                                }}
                                            >
                                                <button
                                                    onClick={() => {
                                                        closeSubmitModal();
                                                        navigate("/rfi/inspection");
                                                    }} style={{
                                                        padding: "10px 26px",
                                                        border: "none",
                                                        borderRadius: "6px",
                                                        backgroundColor: "#16a34a",
                                                        color: "#fff",
                                                        cursor: "pointer",
                                                        fontWeight: 600,
                                                        fontSize: "14px",
                                                        minWidth: "100px"
                                                    }}
                                                >
                                                    OK
                                                </button>
                                            </div>

                                        </div>
                                    )}
                                </div>
                            </div>
                        )}


                    </div>
                </div>


            </div>
        </div>
    );
}


function UploadPopup({ onSubmit, onClose }) {
    const [file, setFile] = useState(null);
    const [isUploading, setIsUploading] = useState(false);

    const handleUpload = async () => {
        if (!file) return;

        try {
            setIsUploading(true);
            await onSubmit(file); // assuming this is async
        } catch (err) {
            console.error("Upload failed:", err);
        } finally {
            setIsUploading(false);
        }
    };

    return (
        <div className="popup">
            <div className="popup-content">
                <h3>Upload File here</h3>

                <input
                    type="file"
                    accept="application/pdf"
                    disabled={isUploading}
                    onChange={async (e) => {

                        const file = e.target.files[0];

                        if (!file) return;

                        const result = await validatePdf(file);

                        if (!result.valid) {

                            alert(result.message);

                            e.target.value = "";

                            setFile(null);

                            return;
                        }

                        setFile(file);

                    }}
                />

                <div className="popup-actions">
                    <div className="checklist-popup-btn">
                        <button onClick={onClose} disabled={isUploading}>
                            Cancel
                        </button>

                        <button
                            onClick={handleUpload}
                            hidden={!file}
                            disabled={!file || isUploading}
                        >
                            {isUploading ? "Uploading..." : "Upload"}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}