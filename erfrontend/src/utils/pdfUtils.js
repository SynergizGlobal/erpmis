import jsPDF from "jspdf";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import autoTable from "jspdf-autotable";
import { API_BASE_URL } from "../config";


import swrLogo from "../assets/images/swr-logo.png";
import devanagariFontUrl from "../assets/fonts/NotoSansDevanagari-Regular.ttf";

// Convert image/File to Base64

export const toBase64 = async (input) => {
    if (typeof input === "string" && input.startsWith("data:")) {
        return input; // Already base64
    }
    const response = await fetch(input);
    const blob = await response.blob();
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result);
        reader.readAsDataURL(blob);
    });
};


const loadFontAsBase64 = async (fontUrl) => {
    const res = await fetch(fontUrl);
    const buffer = await res.arrayBuffer();

    let binary = "";
    const bytes = new Uint8Array(buffer);
    for (let i = 0;i < bytes.byteLength;i++) {
        binary += String.fromCharCode(bytes[i]);
    }

    return btoa(binary);
};


async function getValidPdfBlob(source) {

    try {

        let blob;

        //----------------------------------
        // File / Blob
        //----------------------------------

        if (source instanceof Blob || source instanceof File) {

            blob = source;

        }

        //----------------------------------
        // Base64 PDF
        //----------------------------------

        else if (
            typeof source === "string" &&
            source.startsWith("data:application/pdf")
        ) {

            const binary = atob(source.split(",")[1]);

            const bytes = new Uint8Array(binary.length);

            for (let i = 0;i < binary.length;i++) {
                bytes[i] = binary.charCodeAt(i);
            }

            blob = new Blob([bytes], {
                type: "application/pdf"
            });

        }

        //----------------------------------
        // URL
        //----------------------------------

        else if (typeof source === "string") {

            const response = await fetch(source);

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

            const contentType =
                response.headers.get("content-type") || "";

            console.log("PDF URL :", source);
            console.log("Content-Type :", contentType);

            blob = await response.blob();

        }

        else {

            throw new Error("Unsupported PDF source");

        }

        //----------------------------------
        // Validate header
        //----------------------------------

        const bytes = await blob.arrayBuffer();

        const header = new TextDecoder()
            .decode(bytes.slice(0, 5));

        if (header !== "%PDF-") {

            console.error("Invalid Header :", header);

            return null;

        }

        //----------------------------------
        // Validate PDF
        //----------------------------------

        await PDFDocument.load(bytes);

        console.log("Valid PDF");

        return blob;

    }

    catch (e) {

        console.error("Skipping Invalid PDF");

        console.error(e);

        return null;

    }

}

export async function mergeWithExternalPdfs(jsPDFDoc, pdfGroups) {

    const mainPdfBytes = jsPDFDoc.output("arraybuffer");

    const mainPdf = await PDFDocument.load(mainPdfBytes);

    const mergedPdf = await PDFDocument.create();

    // Embed font only once
    const font = await mergedPdf.embedFont(StandardFonts.HelveticaBold);

    // Validation PDFs go right after the page on which that validation ended.
    const validationInserts = Array.isArray(pdfGroups?.validationInserts)
        ? pdfGroups.validationInserts
        : [];

    const insertsByPage = {};

    validationInserts.forEach((ins) => {
        if (!insertsByPage[ins.afterPage]) insertsByPage[ins.afterPage] = [];
        insertsByPage[ins.afterPage].push(ins);
    });

    // Add generated jsPDF pages (+ each validation's supporting PDFs)
    const mainPages = await mergedPdf.copyPages(
        mainPdf,
        mainPdf.getPageIndices()
    );

    for (let i = 0;i < mainPages.length;i++) {

        mergedPdf.addPage(mainPages[i]);

        const group = insertsByPage[i + 1];

        if (!group) continue;

        for (const ins of group) {

            let lastPage = null;

            for (const pdfBlob of ins.pdfBlobs || []) {

                try {

                    const bytes = await pdfBlob.arrayBuffer();

                    const ext = await PDFDocument.load(bytes, { ignoreEncryption: true });

                    const pages = await mergedPdf.copyPages(
                        ext,
                        ext.getPageIndices()
                    );

                    pages.forEach((p) => {
                        mergedPdf.addPage(p);
                        lastPage = p;
                    });

                } catch (err) {

                    console.error("Unable to merge validation PDF:", err);
                }
            }

            // end marker on the last page of this validation
            const target = lastPage || mainPages[i];
            const { width } = target.getSize();
            const size = 9;
            const textWidth = font.widthOfTextAtSize(ins.endText, size);

            target.drawText(ins.endText, {
                x: Math.max((width - textWidth) / 2, 10),
                y: 14,
                size,
                font,
                color: rgb(0.2, 0.2, 0.2)
            });
        }
    }

    // Nothing to merge
    const hasExternalPdfs =
        pdfGroups.enclosures.length ||
        pdfGroups.supporting.length ||
        pdfGroups.testReports.length ||
        pdfGroups.attachments.length ||
        validationInserts.length;

    if (!hasExternalPdfs) {

        const mergedBytes = await mergedPdf.save();

        return new Blob(
            [mergedBytes],
            { type: "application/pdf" }
        );

    }

    //-----------------------------------------
    // Merge Order
    //-----------------------------------------

    const pdfSections = [

        {
            label: "Enclosure",
            files: pdfGroups.enclosures
        },

        {
            label: "Supporting Document",
            files: pdfGroups.supporting
        },

        {
            label: "Test Report",
            files: pdfGroups.testReports
        },

        {
            label: "Attached Document",
            files: pdfGroups.attachments
        }

    ];

    //-----------------------------------------
    // Prevent duplicate PDFs
    //-----------------------------------------

    const mergedFingerprints = new Set();

    //-----------------------------------------
    // Merge
    //-----------------------------------------

    for (const section of pdfSections) {

        for (let fileBlob of section.files) {

            try {

                //-------------------------------------
                // Validate PDF
                //-------------------------------------

                fileBlob = await getValidPdfBlob(fileBlob);

                if (!fileBlob) {

                    console.warn(
                        "Skipping invalid PDF:",
                        section.label
                    );

                    continue;

                }

                //-------------------------------------
                // Duplicate check
                //-------------------------------------

                const bytes = await fileBlob.arrayBuffer();

                const fingerprint =
                    bytes.byteLength + "-" +
                    new Uint8Array(bytes)
                        .slice(0, 20)
                        .join(",");

                if (mergedFingerprints.has(fingerprint)) {

                    console.log(
                        "Duplicate PDF skipped:",
                        section.label
                    );

                    continue;

                }

                mergedFingerprints.add(fingerprint);

                //-------------------------------------
                // Load PDF
                //-------------------------------------

                const externalPdf =
                    await PDFDocument.load(bytes);

                const pages =
                    await mergedPdf.copyPages(
                        externalPdf,
                        externalPdf.getPageIndices()
                    );

                //-------------------------------------
                // Copy pages
                //-------------------------------------

                for (let i = 0;i < pages.length;i++) {

                    const page = pages[i];

                    const { width, height } =
                        page.getSize();

                    const newPage =
                        mergedPdf.addPage([
                            width,
                            height
                        ]);

                    const embedded =
                        await mergedPdf.embedPage(page);

                    newPage.drawPage(
                        embedded,
                        {
                            x: 0,
                            y: 0
                        }
                    );

                    // Label only first page
                    if (i === 0) {

                        newPage.drawText(
                            section.label,
                            {
                                x: 40,
                                y: height - 30,
                                size: 10,
                                font,
                                color: rgb(0, 0, 0)
                            }
                        );

                    }

                }

                console.log(
                    "Merged:",
                    section.label
                );

            }

            catch (err) {

                console.error(
                    "Unable to merge PDF:",
                    section.label,
                    err
                );

            }

        }

    }

    //-----------------------------------------
    // Save
    //-----------------------------------------

    const mergedBytes = await mergedPdf.save();

    return new Blob(
        [mergedBytes],
        {
            type: "application/pdf"
        }
    );

}

// ==============================
// Generate Inspection PDF
// ==============================
export async function generateInspectionPdf(rfiData) {
    const doc = new jsPDF("p", "pt", "a4");


    let enclosurePdfBlobs = [];
    let testReportPdfBlobs = [];
    let supportingPdfBlobs = [];
    let attachmentPdfBlobs = [];

    // ==============================
    // Mandatory & optional fields handling
    // ==============================
    const rfiCategory = rfiData.rfiCategory || "";
    const inspectionMode = rfiData.inspectionMode || "";
    const contract = rfiData.contract || "";
    const contractor = rfiData.contractor || rfiData.createdBy || "";
    const contractorRep = rfiData.contractorRep || "";
    const authorityEngineer =
        rfiData.authorityEngineer ||
        rfiData.authorityEngineerName ||
        rfiData.aeName ||
        "";
    const locationText = rfiData.location || "Not Provided";
    const conSubOn = rfiData.conSubmittedOn || "";
    const enggSubOn = rfiData.enggSubmittedOn || "";
    const raisedOn = rfiData.raisedOn || "";
    const StructureType = rfiData.structureType || "";
    const chainageFrom =
        rfiData?.chainageFrom || "";

    const chainageTo =
        rfiData?.chainageTo || "";

    const layer =
        rfiData?.layer || "";
    const Structure = rfiData.Structure || "";
    const Component = rfiData.Component || "";
    const Element = rfiData.Element || "";
    const activity = rfiData.activity || "";
    const rfiSelectedDescription = rfiData.rfiDescriptionSelected || "";
    const rfiDescription = rfiData.rfiDescription || "";
    const inspectionStatus = (rfiData.inspectionStatus || "").trim();
    const engineerRemarks = rfiData.engineerRemarks || "";
    const enclosuresData = Array.isArray(rfiData.enclosures) ? rfiData.enclosures : [];
    const images = rfiData.images || { contractor: [], engineer: [] };
    const testReportFile = rfiData.testReportFile || null;
    const supportingDocs = rfiData.supportingDocs || [];
    const attachementFiles = rfiData.attachementFiles || [];
    const inspDescriptionCon = rfiData.inspDescriptionCon || "";
    const inspDescriptionEngg = rfiData.inspDescriptionEngg || "";
    const measurements = Array.isArray(rfiData.measurements) ? rfiData.measurements : [];
    const materialDetails =
        rfiCategory === "MATERIAL" &&
            Array.isArray(rfiData.materialDetails)
            ? rfiData.materialDetails
            : [];
	const material = rfiData?.material || "";		
	const materialTestNames = rfiData.materialTestNames || "";		

    const workDetails =
        rfiCategory === "WORK" &&
            Array.isArray(rfiData.workDetails)
            ? rfiData.workDetails
            : [];


    // =====================================================
    // EARTHWORK / BLANKETING FIELD DEFINITIONS
    // =====================================================

    const structureType = String(
        rfiData?.structureType ?? rfiData?.StructureType ?? ""
    ).trim();

    const normalizedStructureType = structureType
        .replace(/\s+/g, "")
        .toLowerCase();

    const normalizedRfiCategory = String(
        rfiData?.rfiCategory || ""
    ).trim().toUpperCase();

    const isEarthworkOrBlanketing = [
        "earthwork",
        "blanketing"
    ].includes(normalizedStructureType);

    const fddTestPitNos =
        rfiData?.fddTestPitNos ?? "";

    const fieldCompactionPercentage =
        rfiData?.fieldCompactionPercentage ?? "";

    const manpowerDeployment =
        rfiData?.manpowerDeployment ?? "";

    const mpDeploymentDetails =
        rfiData?.mpDeploymentDetails ?? "";


    const earthworkBlanketingRows = [
        ["FDD Test Pit Nos.", fddTestPitNos],
        ["Field Compaction Percentage", fieldCompactionPercentage],
        ["Manpower Deployment", manpowerDeployment],
        ["Manpower Deployment Details", mpDeploymentDetails]
    ].filter(([, value]) =>
        value !== null &&
        value !== undefined &&
        String(value).trim() !== ""
    );



    const formattedRaisedOn = new Date(raisedOn).toLocaleString('en-GB', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
    }).replace(',', '');





    // ==============================
    // Header Section
    // ==============================
    doc.setLineWidth(1);
    doc.rect(30, 25, 540, 780); // Outer border
    try {
        doc.addImage(swrLogo, "JPEG", 35, 30, 60, 60);
    } catch (e) {
        console.warn("Header logo missing, skipping addImage");
    }

    doc.setFont("helvetica", "bold").setFontSize(16);
    doc.text("South Western Railway", 320, 55, { align: "center" });
    doc.setFont("helvetica", "normal").setFontSize(10);
    doc.text("(Ministry of Railways, Government of India)", 320, 70, { align: "center" });

    // Project Info
    // ==========================================
    // Header Information Boxes
    // ==========================================

    // Fixed box dimensions
    const boxX = 31;
    const boxWidth = 538;


    // ==========================================
    // Helper: Fit Text Inside Fixed Box
    // ==========================================

    const fitTextInFixedBox = (
        text,
        maxWidth,
        maxHeight,
        startFontSize = 11,
        minFontSize = 7
    ) => {

        let fontSize = startFontSize;
        let lines = [];

        doc.setFont("helvetica", "bold");

        while (fontSize >= minFontSize) {

            doc.setFontSize(fontSize);

            lines = doc.splitTextToSize(
                text,
                maxWidth
            );

            const lineHeight =
                fontSize * 1.15;

            const textHeight =
                lines.length * lineHeight;

            if (textHeight <= maxHeight) {
                return {
                    fontSize,
                    lines,
                    lineHeight
                };
            }

            fontSize--;
        }

        // Minimum font size
        doc.setFontSize(minFontSize);

        lines = doc.splitTextToSize(
            text,
            maxWidth
        );

        return {
            fontSize: minFontSize,
            lines,
            lineHeight: minFontSize * 1.15
        };
    };


    // ==========================================
    // CONTRACT
    // ==========================================

    const contractText =
        `Contract :- ${contract || ""}`;

    const contractFit =
        fitTextInFixedBox(
            contractText,
            500,       // Original text width
            22,        // Available height inside 30px box
            11,       // Start font size
            7         // Minimum font size
        );


    // ==========================================
    // CONTRACT YELLOW BOX
    // ==========================================

    doc.setFillColor(
        255,
        255,
        0
    );

    doc.rect(
        31,
        90,
        538,
        30,
        "F"
    );


    // ==========================================
    // CONTRACT TEXT
    // ==========================================

    doc.setFont(
        "helvetica",
        "bold"
    );

    doc.setFontSize(
        contractFit.fontSize
    );

    doc.setTextColor(
        0,
        0,
        0
    );

    const contractTextHeight =
        contractFit.lines.length *
        contractFit.lineHeight;

    const contractStartY =
        90 +
        (30 - contractTextHeight) / 2 +
        contractFit.fontSize;

    doc.text(
        contractFit.lines,
        40,
        contractStartY,
        {
            lineHeightFactor: 1.15
        }
    );


    // ==========================================
    // ENGINEER
    // ==========================================

    doc.setFillColor(
        255,
        255,
        255
    );

    doc.rect(
        30,
        120,
        540,
        20
    );

    doc.setFont(
        "helvetica",
        "normal"
    );

    doc.setFontSize(
        11
    );

    doc.text(
        "Engineer :- South Western Railway",
        40,
        135
    );


    // ==========================================
    // CONTRACTOR
    // ==========================================

    const contractorText =
        `Contractor :- ${contractor || ""}`;

    const contractorFit =
        fitTextInFixedBox(
            contractorText,
            500,       // Original text width
            21,        // Available height inside 29px box
            11,       // Start font size
            7         // Minimum font size
        );


    // ==========================================
    // CONTRACTOR YELLOW BOX
    // ==========================================

    doc.setFillColor(
        255,
        255,
        0
    );

    doc.rect(
        31,
        141,
        538,
        29,
        "F"
    );


    // ==========================================
    // CONTRACTOR TEXT
    // ==========================================

    doc.setFont(
        "helvetica",
        "bold"
    );

    doc.setFontSize(
        contractorFit.fontSize
    );

    doc.setTextColor(
        0,
        0,
        0
    );

    const contractorTextHeight =
        contractorFit.lines.length *
        contractorFit.lineHeight;

    const contractorStartY =
        141 +
        (29 - contractorTextHeight) / 2 +
        contractorFit.fontSize;

    doc.text(
        contractorFit.lines,
        40,
        contractorStartY,
        {
            lineHeightFactor: 1.15
        }
    );



    doc.setFillColor(
        255,
        255,
        255
    );

    doc.rect(
        30,
        170,
        540,
        20
    );

    doc.setFont(
        "helvetica",
        "normal"
    );

    doc.setFontSize(
        11
    );

    doc.setTextColor(
        0,
        0,
        0
    );

    const aeText = `Authority Engineer :- ${authorityEngineer}`;
    let aeFont = 11;
    while (aeFont > 7) {
        doc.setFontSize(aeFont);
        if (doc.getTextWidth(aeText) <= 520) break;
        aeFont--;
    }
    doc.setFontSize(aeFont);
    doc.text(aeText, 40, 185);

    doc.setFillColor(
        255,
        255,
        255
    );

    const LH = 12;
    const wrap = (txt, width) =>
        doc.splitTextToSize(String(txt ?? ""), width);

    // Shrinks the font until the text fits on ONE line of the given width.
    const fitSingleLine = (txt, width, fontStyle, startSize, minSize) => {
        const str = String(txt ?? "");
        let size = startSize;
        doc.setFont("helvetica", fontStyle);
        doc.setFontSize(size);
        while (doc.getTextWidth(str) > width && size > minSize) {
            size -= 0.25;
            doc.setFontSize(size);
        }
        return { text: str, size };
    };

    doc.setFont("helvetica", "bold").setFontSize(12);
    doc.text("Part - I :", 40, 205);

    // RFI No : always a single line (shrinks if long)
    const rfiNoFit = fitSingleLine(
        "RFI.No : " + (rfiData.rfi_Id || "………………"),
        245,
        "bold",
        10,
        6
    );
    doc.setFont("helvetica", "bold").setFontSize(rfiNoFit.size);
    doc.text(rfiNoFit.text, 300, 205);

    // Fixed first row (225) and second row (245) -> the Java side relies on this
    let rowY = 225;

    doc.setFont("helvetica", "normal").setFontSize(10);

    const repLabel = "Name of Contractor's Representative :";
    const repX = 40 + doc.getTextWidth(repLabel) + 5;

    // Contractor representative : always a single line (shrinks if long)
    const repFit = fitSingleLine(contractorRep, 345 - repX, "normal", 10, 6);

    doc.setFont("helvetica", "normal").setFontSize(10);
    doc.text(repLabel, 40, rowY);
    doc.setFontSize(repFit.size);
    doc.text(repFit.text, repX, rowY);

    doc.setFont("helvetica", "normal").setFontSize(10);
    doc.text("Contractor Submitted On:", 350, rowY);
    doc.text(conSubOn, 465, rowY);

    rowY += LH + 8;   // = 245

    doc.text("RFI Raised On:", 40, rowY);
    doc.text(formattedRaisedOn, 130, rowY);
    doc.text("Engineer Submitted On:", 350, rowY);
    doc.text(enggSubOn, 465, rowY);

    let curY = rowY + 26;

    doc.setTextColor(100, 100, 100);
    doc.setFont("helvetica", "bold");

    doc.setTextColor(
        100,
        100,
        100
    );

    doc.setFont(
        "helvetica",
        "bold"
    );

    let inspectionDetailsLabel = "";

    if (
        rfiCategory === "WORK"
    ) {

        const normalizedStructureType =
            String(
                rfiData?.structureType ||
                ""
            )
                .replace(
                    /\s+/g,
                    ""
                )
                .toLowerCase();

        const isEarthworkOrBlanketing =
            [
                "earthwork",
                "blanketing"
            ].includes(normalizedStructureType);

        const isTunnelOrTrackWork =
            [
                "tunnel",
                "trackwork"
            ].includes(normalizedStructureType);

        inspectionDetailsLabel =
            isEarthworkOrBlanketing
                ? "Structure Type/Structure/Component/Element/Chainage From/Chainage To/Layer/Rfi-Description :"
                : isTunnelOrTrackWork
                    ? "Structure Type/Structure/Component/Element/Chainage From/Chainage To/Rfi-Description :"
                    : "Structure Type/Structure/Component/Element/Activity/Rfi-Description :";
    }

    else if (
        rfiCategory ===
        "QUALITY_OR_SAFETY"
    ) {

        inspectionDetailsLabel =
            "Structure Type/Structure/Rfi-Description :";
    }

    else if (
        rfiCategory ===
        "MATERIAL"
    ) {

        inspectionDetailsLabel =
            "Material/Rfi-Description :";
    }

    else {

        inspectionDetailsLabel =
            "Structure Type/Structure/Component/Element/Activity/Rfi-Description :";
    }


    doc.setTextColor(
        0,
        0,
        0
    );

    doc
        .setFont(
            "helvetica",
            "normal"
        )
        .setFontSize(10);

    let inspectionDetailsText = "";

    if (
        rfiCategory === "WORK"
    ) {

        const normalizedStructureType =
            String(
                rfiData?.structureType ||
                ""
            )
                .replace(
                    /\s+/g,
                    ""
                )
                .toLowerCase();

        const isEarthworkOrBlanketing =
            [
                "earthwork",
                "blanketing"
            ].includes(normalizedStructureType);

        const isTunnelOrTrackWork =
            [
                "tunnel",
                "trackwork"
            ].includes(normalizedStructureType);

        inspectionDetailsText =
            isEarthworkOrBlanketing
                ? `${StructureType}/${Structure}/${Component}/${Element}/${chainageFrom}/${chainageTo}/${layer}/${rfiSelectedDescription}`
                : isTunnelOrTrackWork
                    ? `${StructureType}/${Structure}/${Component}/${Element}/${chainageFrom}/${chainageTo}/${rfiSelectedDescription}`
                    : `${StructureType}/${Structure}/${Component}/${Element}/${activity}/${rfiSelectedDescription}`;
    }

    else if (
        rfiCategory ===
        "QUALITY_OR_SAFETY"
    ) {

        inspectionDetailsText =
            `${StructureType}/${Structure}/${rfiSelectedDescription}`;
    }

    else if (
        rfiCategory ===
        "MATERIAL"
    ) {

        inspectionDetailsText = `${material}/${rfiSelectedDescription}`;
    }

    else {

        inspectionDetailsText =
            `${StructureType}/${Structure}/${Component}/${Element}/${activity}/${rfiSelectedDescription}`;
    }

    // =====================================================
    // FIXED PART II POSITION
    //
    // Part II always starts at PART2_Y. Everything in Part I
    // (inspection details, location, description) is shrunk
    // to fit above it, so the Java side can use fixed
    // coordinates. KEEP IN SYNC with PART2_Y in the Java code.
    // =====================================================
    const PART2_Y = 465;
    const PART1_CONTENT_BOTTOM = PART2_Y - 30;
    const MIN_FONT = 6;

    const devanagariBase64 = await loadFontAsBase64(devanagariFontUrl);

    doc.addFileToVFS("NotoSansDevanagari-Regular.ttf", devanagariBase64);
    doc.addFont("NotoSansDevanagari-Regular.ttf", "NotoDeva", "normal");

    const measurePart1 = (fs) => {

        const lh = fs * 1.2;

        doc.setFont("helvetica", "bold").setFontSize(fs);
        const labelLines = wrap(inspectionDetailsLabel, 500);
        const locX = 40 + doc.getTextWidth("Location:") + 6;

        doc.setFont("helvetica", "normal").setFontSize(fs);
        const textLines = wrap(inspectionDetailsText, 500);

        doc.setFont("NotoDeva", "normal").setFontSize(fs);
        const locLines = wrap(locationText, 550 - locX);

        doc.setFont("helvetica", "normal").setFontSize(fs);
        const descLines = wrap(rfiDescription, 495);

        const fixedH =
            labelLines.length * lh + 2 +
            textLines.length * lh + 10 +
            Math.max(locLines.length, 1) * lh + 12 +
            11;

        return { fs, lh, labelLines, textLines, locLines, locX, descLines, fixedH };
    };

    const availableH = PART1_CONTENT_BOTTOM - curY;

    const descBoxHeight = (m, lines) =>
        Math.max(40, lines.length * m.lh + 14);

    let part1 = measurePart1(10);

    while (
        part1.fixedH + descBoxHeight(part1, part1.descLines) > availableH &&
        part1.fs > MIN_FONT
    ) {
        part1 = measurePart1(part1.fs - 0.25);
    }

    // Last resort: still too tall at the minimum font -> truncate description
    let descLinesFinal = part1.descLines;

    if (part1.fixedH + descBoxHeight(part1, descLinesFinal) > availableH) {

        const allowedBoxH = availableH - part1.fixedH;
        const maxDescLines = Math.max(
            1,
            Math.floor((allowedBoxH - 14) / part1.lh)
        );

        if (descLinesFinal.length > maxDescLines) {
            descLinesFinal = descLinesFinal.slice(0, maxDescLines);
            descLinesFinal[maxDescLines - 1] =
                descLinesFinal[maxDescLines - 1].replace(/\s*\S{0,3}$/, "") + " ...";
        }
    }

    const P1_FS = part1.fs;
    const P1_LH = part1.lh;

    // ---- Inspection details label ----
    doc.setTextColor(100, 100, 100);
    doc.setFont("helvetica", "bold").setFontSize(P1_FS);
    doc.text(part1.labelLines, 40, curY, { lineHeightFactor: 1.2 });

    curY += part1.labelLines.length * P1_LH + 2;

    // ---- Inspection details text ----
    doc.setTextColor(0, 0, 0);
    doc.setFont("helvetica", "normal").setFontSize(P1_FS);
    doc.text(part1.textLines, 40, curY, { lineHeightFactor: 1.2 });

    curY += part1.textLines.length * P1_LH + 10;

    // ---- Location ----
    doc.setFont("helvetica", "bold").setFontSize(P1_FS);
    doc.text("Location:", 40, curY);

    doc.setFont("NotoDeva", "normal").setFontSize(P1_FS);
    doc.text(part1.locLines, part1.locX, curY, { lineHeightFactor: 1.2 });

    curY += Math.max(part1.locLines.length, 1) * P1_LH + 12;

    // ---- RFI Description ----
    doc.setFont("helvetica", "bold").setFontSize(P1_FS);
    doc.text("RFI Description:", 40, curY);

    doc.setFont("helvetica", "normal").setFontSize(P1_FS);

    const descBoxY = curY + 11;
    const descBoxH = descBoxHeight(part1, descLinesFinal);

    doc.rect(40, descBoxY, 510, descBoxH);
    doc.text(descLinesFinal, 45, descBoxY + 15, { lineHeightFactor: 1.2 });

    curY = descBoxY + descBoxH;

    // Part II is always fixed
    const p2 = PART2_Y;

    // restore defaults for the rest of the page
    doc.setFontSize(10);

    doc.setFont("helvetica", "bold").setFontSize(12);
    doc.text("Part - II : Engineer's Remarks", 40, p2);
    doc.setFont("helvetica", "normal").setFontSize(10);

    doc.text("Submitted By", 50, p2 + 15);
    doc.text("Received By", 350, p2 + 15);
    doc.text("Contractor", 50, p2 + 30);
    doc.text("Engineer", 350, p2 + 30);

    const boxY = p2 + 45;

    doc.rect(50, boxY, 12, 12);
    doc.rect(350, boxY, 12, 12);

    if (inspectionStatus === "Accepted") {

        doc.setLineWidth(1.5);
        doc.line(52, boxY + 6, 55, boxY + 9);
        doc.line(55, boxY + 9, 60, boxY + 2);
        doc.setLineWidth(1);

    } else if (inspectionStatus === "Rejected") {

        doc.setLineWidth(1.5);
        doc.line(352, boxY + 6, 355, boxY + 9);
        doc.line(355, boxY + 9, 360, boxY + 2);
        doc.setLineWidth(1);
    }

    doc.text("Approved", 70, boxY + 10);
    doc.text("Not Approved", 370, boxY + 10);

    doc.setFont("helvetica", "bold").setFontSize(11);
    doc.text("Remarks:", 40, p2 + 85);

    doc.setFont("helvetica", "normal").setFontSize(10);
    const remarksY = p2 + 105;
    const remarkText =
        String(inspectionStatus || "").trim().toLowerCase() === "rejected"
            ? engineerRemarks || ""
            : "";

    let wrappedText = wrap(remarkText, 495);

    const remarksMaxBottom = 745;
    const maxRemarkLines =
        Math.max(1, Math.floor((remarksMaxBottom - remarksY) / LH) + 1);

    if (wrappedText.length > maxRemarkLines) {
        wrappedText = wrappedText.slice(0, maxRemarkLines);
        wrappedText[maxRemarkLines - 1] =
            wrappedText[maxRemarkLines - 1].replace(/\s*\S{0,3}$/, "") + " ...";
    }

    doc.text(wrappedText, 50, remarksY, { lineHeightFactor: 1.2 });

    const partIBottom = Math.max(
        660,
        remarksY + (wrappedText.length - 1) * LH + 15
    );

    doc.setLineWidth(1);
    doc.rect(30, 190, 540, partIBottom - 190);

    // Signature placeholders
    // Reuse existing page height
    let pageHeight = doc.internal.pageSize.getHeight();
    const signY = pageHeight - 60;
    doc.text("Contractor Representative", 80, signY);
    doc.text("ER/AE Representative", 316, signY);

    // ==============================
    // Measurement Record (mandatory)
    // ==============================
    // ============================== // Measurement Record (mandatory) // ============================== 
    doc.addPage();

    // Draw border FIRST
    doc.rect(30, 30, 540, 800);

    let y = 50;


    /* ================= VALIDATION HISTORY ================= */
    // One block per validation: details row, its site images, its supporting
    // files (images are embedded, PDFs are merged right after the block) and
    // an "End of Validation" marker.

    const validationList = Array.isArray(rfiData.validationList)
        ? rfiData.validationList
        : [];

    const validationInserts = [];

    if (validationList.length > 0) {

        const VAL_LEFT = 40;
        const VAL_WIDTH = 515;
        const VAL_PAGE_BOTTOM = 800;
        const VAL_IMG_MAX_W = 240;
        const VAL_IMG_MAX_H = 150;

        const drawPageBorder = () => {
            doc.setDrawColor(0);
            doc.setLineWidth(1);
            doc.rect(30, 30, 540, 800);
        };

        const newBorderedPage = () => {
            doc.addPage();
            drawPageBorder();
            y = 50;
        };

        const ensureValSpace = (needed) => {
            if (y + needed > VAL_PAGE_BOTTOM) {
                newBorderedPage();
            }
        };

        const printValLine = (text, { bold = false, size = 8, indent = 6 } = {}) => {
            doc.setFont("helvetica", bold ? "bold" : "normal").setFontSize(size);

            const lines = doc.splitTextToSize(String(text), VAL_WIDTH - indent);
            const lineHeight = size * 1.25;

            ensureValSpace(lines.length * lineHeight + 4);
            doc.text(lines, VAL_LEFT + indent, y + size);
            y += lines.length * lineHeight + 4;
        };

        const blobToDataURL = (blob) =>
            new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onloadend = () => resolve(reader.result);
                reader.onerror = reject;
                reader.readAsDataURL(blob);
            });

        const imageFormatOf = (dataUrl) => {
            const value = String(dataUrl || "").toLowerCase();
            if (value.startsWith("data:image/png")) return "PNG";
            if (value.startsWith("data:image/webp")) return "WEBP";
            return "JPEG";
        };

        // same endpoints the "View" buttons use
        const fetchValidationBlob = async (kind, attachmentId) => {
            if (attachmentId === null || attachmentId === undefined) return null;

            const endpoint = kind === "image" ? "view-site-image" : "view-file";

            try {
                const response = await fetch(
                    `${API_BASE_URL}/api/validation/${endpoint}?id=${encodeURIComponent(attachmentId)}`,
                    { credentials: "include" }
                );

                if (!response.ok) {
                    console.error("Validation attachment request failed:", response.status, kind, attachmentId);
                    return null;
                }

                return await response.blob();

            } catch (err) {
                console.error("Validation attachment error:", kind, attachmentId, err);
                return null;
            }
        };

        const drawValImage = async (dataUrl, caption) => {
            let w = VAL_IMG_MAX_W;
            let h = VAL_IMG_MAX_H;

            try {
                const props = doc.getImageProperties(dataUrl);
                const ratio = Math.min(VAL_IMG_MAX_W / props.width, VAL_IMG_MAX_H / props.height);
                w = props.width * ratio;
                h = props.height * ratio;
            } catch (err) {
                console.error("Unable to read image size:", err);
            }

            printValLine(caption);
            ensureValSpace(h + 10);

            try {
                doc.addImage(dataUrl, imageFormatOf(dataUrl), VAL_LEFT + 6, y, w, h);
                y += h + 10;
            } catch (err) {
                console.error("Unable to draw image:", err);
                printValLine("(Unable to render this image)");
            }
        };

        doc.setFont("helvetica", "bold").setFontSize(11);
        doc.text("Validation History:", 40, y);
        y += 8;

        let needNewPage = false;

        for (let i = 0;i < validationList.length;i++) {

            const item = validationList[i] || {};
            const total = validationList.length;

            // A previous validation had PDFs merged right after its page,
            // so this validation has to start on a fresh page.
            if (needNewPage) {
                newBorderedPage();
                needNewPage = false;
            } else {
                ensureValSpace(70);
            }

            // ----- 1) validation details row -----
            const rawDate = item?.validatedOn || item?.sentForValidationAt || "";
            let formattedDate = rawDate ? String(rawDate) : "";

            // Keep dates already formatted by the backend as DD-MM-YYYY HH:mm:ss.
            if (formattedDate && !/^\d{2}-\d{2}-\d{4}/.test(formattedDate)) {
                const parsedDate = new Date(formattedDate);
                formattedDate = Number.isNaN(parsedDate.getTime())
                    ? String(rawDate)
                    : parsedDate.toLocaleString("en-GB", {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                        second: "2-digit",
                        hour12: false
                    }).replace(",", "");
            }

            const remarksAndComment = [
                item?.remarks ? `Remarks: ${item.remarks}` : "",
                item?.comment ? `Comment: ${item.comment}` : ""
            ].filter(Boolean).join("\n");

            const startPageNo = doc.internal.getNumberOfPages();

            autoTable(doc, {
                startY: y,
                head: [[
                    "No.",
                    "Validation Type",
                    "Validated By",
                    "Status",
                    "Validated On",
                    "Remarks / Comment"
                ]],
                body: [[
                    i + 1,
                    item?.validationType || "",
                    item?.validatorName || item?.validatedByUserName || "",
                    String(item?.status || "").replaceAll("_", " "),
                    formattedDate,
                    remarksAndComment
                ]],
                margin: { left: 40, right: 40, bottom: 45 },
                styles: {
                    font: "helvetica",
                    fontSize: 7,
                    cellPadding: 3,
                    overflow: "linebreak",
                    valign: "top",
                    lineColor: [190, 190, 190],
                    lineWidth: 0.25,
                    textColor: [0, 0, 0]
                },
                headStyles: {
                    fillColor: [220, 220, 220],
                    textColor: [0, 0, 0],
                    fontStyle: "bold"
                },
                columnStyles: {
                    0: { cellWidth: 25, halign: "center" },
                    1: { cellWidth: 75 },
                    2: { cellWidth: 85 },
                    3: { cellWidth: 65 },
                    4: { cellWidth: 90 },
                    5: { cellWidth: "auto" }
                },
                theme: "grid",
                rowPageBreak: "avoid",
                // pages added by the table need the page border too
                didDrawPage: (data) => {
                    if (data.pageNumber > startPageNo) {
                        drawPageBorder();
                    }
                }
            });

            y = (doc.lastAutoTable?.finalY || y + 20) + 8;

            // ----- 2) site images of this validation -----
            const siteImages = Array.isArray(item.siteImages) ? item.siteImages : [];

            if (siteImages.length > 0) {
                printValLine(`Site Images (${siteImages.length}):`, { bold: true, size: 9, indent: 0 });
            }

            for (let k = 0;k < siteImages.length;k++) {

                const img = siteImages[k];
                const name = img?.originalFileName || img?.imageFileName || "Site Image";

                const blob = await fetchValidationBlob("image", img?.id);

                if (!blob || !blob.type || !blob.type.startsWith("image/")) {
                    printValLine(`${k + 1}. ${name} - (unable to load image)`);
                    continue;
                }

                try {
                    const dataUrl = await blobToDataURL(blob);
                    await drawValImage(dataUrl, `${k + 1}. ${name}`);
                } catch (err) {
                    console.error("Site image error:", err);
                    printValLine(`${k + 1}. ${name} - (unable to load image)`);
                }
            }

            // ----- 3) supporting files of this validation -----
            const supportFiles = Array.isArray(item.files) ? item.files : [];
            const validationPdfBlobs = [];

            if (supportFiles.length > 0) {
                y += 2;
                printValLine(`Supporting Files (${supportFiles.length}):`, { bold: true, size: 9, indent: 0 });
            }

            for (let f = 0;f < supportFiles.length;f++) {

                const file = supportFiles[f];
                const name = file?.originalFileName || file?.fileName || "Supporting File";
                const label =
                    `${f + 1}. ${name}` +
                    (file?.description ? ` - ${file.description}` : "");

                const blob = await fetchValidationBlob("file", file?.id);

                if (!blob) {
                    printValLine(`${label} - (unable to load file)`);
                    continue;
                }

                const isPdfFile =
                    blob.type === "application/pdf" ||
                    /\.pdf$/i.test(name);

                if (isPdfFile) {

                    const validPdf = await getValidPdfBlob(blob);

                    if (validPdf) {
                        validationPdfBlobs.push(validPdf);
                        printValLine(`${label} (PDF attached on the following pages)`);
                    } else {
                        printValLine(`${label} - (unable to attach PDF)`);
                    }

                } else if (blob.type && blob.type.startsWith("image/")) {

                    try {
                        const dataUrl = await blobToDataURL(blob);
                        await drawValImage(dataUrl, label);
                    } catch (err) {
                        console.error("Supporting image error:", err);
                        printValLine(`${label} - (unable to load image)`);
                    }

                } else {
                    printValLine(`${label} - (file type cannot be embedded)`);
                }
            }

            // ----- 4) end of this validation -----
            const endText = `*** End of Validation ${i + 1} of ${total} ***`;

            if (validationPdfBlobs.length > 0) {

                // PDFs are merged right after this page; the end marker is
                // stamped on the last page of those PDFs (mergeWithExternalPdfs).
                validationInserts.push({
                    afterPage: doc.internal.getNumberOfPages(),
                    pdfBlobs: validationPdfBlobs,
                    endText
                });

                needNewPage = true;

            } else {

                ensureValSpace(30);
                y += 4;

                doc.setDrawColor(150);
                doc.setLineWidth(0.5);
                doc.line(VAL_LEFT, y, VAL_LEFT + VAL_WIDTH, y);
                doc.setDrawColor(0);
                doc.setLineWidth(1);

                y += 14;

                doc.setFont("helvetica", "bold").setFontSize(9);
                doc.text(endText, 297.5, y, { align: "center" });

                y += 18;
            }
        }

        // The last validation had PDFs: the Enclosures section must not share
        // that page, otherwise the PDFs would be merged in front of it.
        if (needNewPage) {
            newBorderedPage();
        } else {
            y += 10;
        }
    }
	
	
	
	

	/* ================= MATERIAL TEST NAMES ================= */

	if (rfiCategory === "MATERIAL" && materialTestNames.trim()) {

	    doc.setFont("helvetica", "bold").setFontSize(10);

	    doc.text("Test Names:", 40, y);

	    doc.setFont("helvetica", "normal").setFontSize(9);

	    const testNameLines = doc.splitTextToSize(
	        materialTestNames,
	        500
	    );

	    doc.text(testNameLines, 40, y + 14);

	    y += 14 + (testNameLines.length * 12) + 10;
	}


	/* ================= ENCLOSURES ================= */

	doc.setFont("helvetica", "bold").setFontSize(11);

	doc.text("Enclosures:", 40, y);

    y += 20;

    const dynamicEnclosures = [
        ...new Set(
            (enclosuresData || [])
                .map(e => String(e?.enclosure || "").trim())
                .filter(Boolean)
        )
    ];

    doc.setFont("helvetica", "normal").setFontSize(10);

    // Layout
    const enclosureStartX = 60;
    const enclosureColWidth = 160;
    const enclosureRowHeight = 22;
    const enclosureColumns = 3;

    dynamicEnclosures.forEach((item, i) => {

        const col = i % enclosureColumns;
        const row = Math.floor(i / enclosureColumns);

        const x =
            enclosureStartX +
            col * enclosureColWidth;

        const enclosureY =
            y +
            row * enclosureRowHeight;

        // Checkbox
        doc.rect(
            x,
            enclosureY - 8,
            8,
            8
        );

        // Tick
        doc.setLineWidth(1.2);

        doc.line(
            x + 1.5,
            enclosureY - 4,
            x + 3.5,
            enclosureY - 1.5
        );

        doc.line(
            x + 3.5,
            enclosureY - 1.5,
            x + 7,
            enclosureY - 7
        );

        doc.setLineWidth(1);

        // Enclosure name
        doc.text(
            `${i + 1}) ${item}`,
            x + 12,
            enclosureY - 1.5,
            {
                maxWidth: enclosureColWidth - 20
            }
        );
    });

    // Move Y below enclosure list
    const enclosureRows = Math.ceil(
        dynamicEnclosures.length / enclosureColumns
    );

    y += enclosureRows * enclosureRowHeight + 10;

    y += 15; // space before next section



    /* ================= TEXT NORMALIZER ================= */
    const normalizeText = (txt) =>
        String(txt || "-")
            .replace(/\r\n/g, "\n")
            .replace(/\n/g, " ")
            .replace(/\s+/g, " ")
            .trim();

    /* ================= INSPECTION DESCRIPTIONS ================= */

    doc.setFont("helvetica", "bold").setFontSize(10);

    doc.text(
        "Inspection Description (Contractor):",
        40,
        y
    );

    doc.setFont("helvetica", "normal").setFontSize(9);

    const descCon = normalizeText(inspDescriptionCon);

    const descLinesCon = doc.splitTextToSize(
        descCon,
        500
    );

    doc.text(
        descLinesCon,
        40,
        y + 14
    );

    y += 14 + descLinesCon.length * 14 + 15;


    /* ================= CLIENT DESCRIPTION ================= */

    doc.setFont("helvetica", "bold").setFontSize(10);

    doc.text(
        "Inspection Description (Client):",
        40,
        y
    );

    doc.setFont("helvetica", "normal").setFontSize(9);

    const descEngg = normalizeText(inspDescriptionEngg);

    const descLinesEngg = doc.splitTextToSize(
        descEngg,
        500
    );

    doc.text(
        descLinesEngg,
        40,
        y + 14
    );

    y += 14 + descLinesEngg.length * 14 + 20;


    /* =====================================================
       CATEGORY SPECIFIC DETAILS
       MATERIAL / WORK DETAILS FIRST
       ===================================================== */

    let categoryDetailsY = y;


    /* =====================================================
       MATERIAL DETAILS
       ===================================================== */

    if (
        rfiCategory === "MATERIAL" &&
        Array.isArray(materialDetails) &&
        materialDetails.length > 0
    ) {

        console.log(
            "PRINTING MATERIAL DETAILS:",
            materialDetails
        );

        doc.setFont("helvetica", "bold");
        doc.setFontSize(11);

        doc.text(
            "Material Details",
            40,
            categoryDetailsY
        );

        categoryDetailsY += 8;

        autoTable(doc, {

            startY: categoryDetailsY,

            head: [[
                "Material",
                "Inspection Quantity"
            ]],

            body: materialDetails.map((m) => [

                m.material || "",

                m.inspectionQuantity || ""

            ]),

            styles: {
                fontSize: 8,
                cellPadding: 3
            },

            headStyles: {
                fillColor: [220, 220, 220],
                textColor: 0,
                fontStyle: "bold"
            },

            bodyStyles: {
                textColor: 0
            },

            theme: "grid"
        });


        /* =================================================
           MOVE Y BELOW MATERIAL DETAILS TABLE
           ================================================= */

        categoryDetailsY =
            doc.lastAutoTable?.finalY
                ? doc.lastAutoTable.finalY + 20
                : categoryDetailsY + 20;
    }


    /* =====================================================
       WORK DETAILS
       ===================================================== */

    if (
        rfiCategory === "WORK" &&
        Array.isArray(workDetails) &&
        workDetails.length > 0
    ) {

        console.log(
            "========== PRINTING WORK DETAILS =========="
        );

        console.log(
            "rfiCategory:",
            rfiCategory
        );

        console.log(
            "workDetails:",
            workDetails
        );

        console.log(
            "workDetails.length:",
            workDetails.length
        );

        console.log(
            "==========================================="
        );


        doc.setFont("helvetica", "bold");
        doc.setFontSize(11);

        doc.text(
            "Work Details",
            40,
            categoryDetailsY
        );

        categoryDetailsY += 8;


        autoTable(doc, {

            startY: categoryDetailsY,

            head: [[
                "Activity",
                "Unit",
                "Scope",
                "Completed Till Date",
                "Inspection Quantity"
            ]],

            body: workDetails.map((w) => [

                w.activityName || "",

                w.unit || "",

                w.scope || "",

                w.completedTillDate || "",

                w.inspectionQuantity || ""

            ]),

            styles: {
                fontSize: 8,
                cellPadding: 3
            },

            headStyles: {
                fillColor: [220, 220, 220],
                textColor: 0,
                fontStyle: "bold"
            },

            bodyStyles: {
                textColor: 0
            },

            theme: "grid"
        });


        /* =================================================
           MOVE Y BELOW WORK DETAILS TABLE
           ================================================= */

        categoryDetailsY =
            doc.lastAutoTable?.finalY
                ? doc.lastAutoTable.finalY + 20
                : categoryDetailsY + 20;
    }










/* =====================================================
   EARTHWORK / BLANKETING DETAILS
   PRINT BEFORE MEASUREMENT TABLE
   ===================================================== */

// Check whether at least one of the four fields has a value.
const hasEarthworkBlanketingDetails = [
    fddTestPitNos,
    fieldCompactionPercentage,
    manpowerDeployment,
    mpDeploymentDetails
].some(value =>
    value !== null &&
    value !== undefined &&
    String(value).trim() !== ""
);

if (
    rfiCategory === "WORK" &&
    hasEarthworkBlanketingDetails
) {
    console.log(
        "========== PRINTING EARTHWORK / BLANKETING DETAILS =========="
    );

    console.log("Structure Type:", structureType);
    console.log("FDD Test Pit Nos:", fddTestPitNos);
    console.log(
        "Field Compaction Percentage:",
        fieldCompactionPercentage
    );
    console.log("Manpower Deployment:", manpowerDeployment);
    console.log("M&P Deployment Details:", mpDeploymentDetails);

    console.log(
        "============================================================"
    );

    // Include only fields that have values.
    const earthworkBlanketingRows = [
        ["FDD Test Pit Nos", fddTestPitNos],
        ["Field Compaction (%)", fieldCompactionPercentage],
        ["Manpower Deployment", manpowerDeployment],
        ["M&P Deployment Details", mpDeploymentDetails]
    ]
        .filter(([label, value]) =>
            value !== null &&
            value !== undefined &&
            String(value).trim() !== ""
        )
        .map(([label, value]) => [
            label,
            String(value)
        ]);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);

	doc.text(
	    `${rfiData?.structureType || "Additional"} Inspection Details`,
	    40,
	    categoryDetailsY
	);

    categoryDetailsY += 8;

    autoTable(doc, {
        startY: categoryDetailsY,

        head: [[
            "Field",
            "Details"
        ]],

        body: earthworkBlanketingRows,

        styles: {
            fontSize: 8,
            cellPadding: 3,
            overflow: "linebreak",
            valign: "top"
        },

        headStyles: {
            fillColor: [220, 220, 220],
            textColor: 0,
            fontStyle: "bold"
        },

        bodyStyles: {
            textColor: 0
        },

        columnStyles: {
            0: {
                cellWidth: 150,
                fontStyle: "bold"
            },
            1: {
                cellWidth: "auto"
            }
        },

        theme: "grid"
    });

    /* =================================================
       MOVE Y BELOW EARTHWORK / BLANKETING DETAILS
       ================================================= */

    categoryDetailsY = doc.lastAutoTable?.finalY
        ? doc.lastAutoTable.finalY + 20
        : categoryDetailsY + 20;
}










    /* =====================================================
       MEASUREMENT TABLE
       PRINT AFTER MATERIAL / WORK DETAILS
       ===================================================== */

    y = categoryDetailsY;


    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);

    doc.text(
        "Measurement Record",
        40,
        y
    );


    const tableStartY = y + 12;


    autoTable(doc, {

        startY: tableStartY,

        head: [[
            ...(String(rfiCategory).trim().toUpperCase() === "WORK"
                ? ["Component", "Element", "Activity", "Description",
                    ...(rfiData?.isBillItemSelected ? ["Bill Item"] : [])]
                : []),
            "Type of Measurement",
            "Units",
            "L",
            "B",
            "H",
            "Weight",
            "No.",
            "Total Qty."
        ]],

        body: measurements.map((m) => [
            ...(String(rfiCategory).trim().toUpperCase() === "WORK"
                ? [
                    m.component || "",
                    m.element || "",
                    m.activityName || "",
                    m.description || "-",
                    ...(rfiData?.isBillItemSelected ? [m.billItem || "-"] : [])
                ]
                : []),
            m.type || "",
            m.units || "",
            m.l || "",
            m.b || "",
            m.h || "",
            m.weight || "",
            m.no || "",
            m.total || ""
        ]),

        styles: {
            fontSize: 8,
            cellPadding: 3
        },

        headStyles: {
            fillColor: [220, 220, 220],
            textColor: 0,
            fontStyle: "bold"
        },

        theme: "grid"
    });


    /* =====================================================
       MOVE Y BELOW MEASUREMENT TABLE
       ===================================================== */

    y =
        doc.lastAutoTable?.finalY
            ? doc.lastAutoTable.finalY + 20
            : tableStartY + 20;

    /* ================= BOQ DETAILS (bill item = Yes) ================= */

    const boqRows = Array.isArray(rfiData.boqRows) ? rfiData.boqRows : [];

    if (boqRows.length > 0) {

        if (y > pageHeight - 120) {
            doc.addPage();
            doc.rect(30, 30, 540, 810);
            y = 60;
        }

        doc.setFont("helvetica", "bold");
        doc.setFontSize(11);
        doc.text("BOQ Details", 40, y);

        autoTable(doc, {
            startY: y + 12,
            head: [[
                "S. No.", "Activity", "Bill Item No.", "Bill Description", "Unit", "Scope", "Approved till Date", "Qty. Updated"
            ]],
            body: boqRows.map((row, index) => [
                index + 1,
                String(row.activityName),
                String(row.billItemNo),
                String(row.billDescription),
                String(row.unit),
                String(row.scope),
                String(row.approvedTillDate),
                String(row.quantityUpdated),
            ]),
            styles: { fontSize: 8, cellPadding: 3, overflow: "linebreak" },
            headStyles: { fillColor: [220, 220, 220], textColor: 0, fontStyle: "bold" },
            bodyStyles: { textColor: 0 },
            columnStyles: { 0: { cellWidth: 30 }, 3: { cellWidth: 120 } },
            theme: "grid"
        });

        y = doc.lastAutoTable.finalY + 20;
    }

    /* ================= ENCLOSURES SECTION ================= */

    let encY =
        doc.lastAutoTable?.finalY ||
        categoryDetailsY ||
        tableStartY;


    if (inspectionMode !== "OFFLINE") {

        encY += 30;


        if (encY > pageHeight - 120) {

            doc.addPage();

            doc.rect(
                30,
                30,
                540,
                810
            );

            encY = 60;
        }


        const enclosuresWithChecklist =
            (enclosuresData || []).filter(
                enc =>
                    Array.isArray(enc.checklist) &&
                    enc.checklist.length > 0
            );


        if (enclosuresWithChecklist.length > 0) {

            doc.setFont(
                "helvetica",
                "bold"
            );

            doc.setFontSize(12);

            doc.text(
                "Enclosures: (RFI Description / Enclosure)",
                40,
                encY
            );

            encY += 20;


            let enclosureCounter = 1;


            for (
                const enc of enclosuresWithChecklist
            ) {

                const validChecklistRows =
                    (enc.checklist || []).filter(
                        row =>
                            row &&
                            (
                                row.contractorStatus?.trim() ||
                                row.engineerStatus?.trim() ||
                                row.contractorRemark?.trim() ||
                                row.aeRemark?.trim()
                            )
                    );


                if (
                    validChecklistRows.length === 0
                ) {
                    continue;
                }


                if (
                    encY > pageHeight - 120
                ) {

                    doc.addPage();

                    doc.rect(
                        30,
                        30,
                        540,
                        810
                    );

                    encY = 60;
                }


                doc.setFont(
                    "helvetica",
                    "bold"
                );

                doc.setFontSize(11);


                doc.text(
                    `Enclosure ${enclosureCounter}: ${enc.rfiDescription || ""
                    } / ${enc.enclosure || ""
                    }`,
                    40,
                    encY
                );


                enclosureCounter++;

                encY += 15;


                autoTable(doc, {

                    startY: encY,

                    head: [[
                        "ID",
                        "Description",
                        "Contractor Status",
                        "Engineer Status",
                        "Contractor Remark",
                        "Engineer Remark"
                    ]],

                    body: validChecklistRows.map(
                        (row, i) => [
                            row.id || i + 1,
                            row.description || "",
                            row.contractorStatus || "",
                            row.engineerStatus || "",
                            row.contractorRemark || "",
                            row.aeRemark || ""
                        ]
                    ),

                    styles: {
                        fontSize: 8,
                        cellPadding: 3
                    },

                    headStyles: {
                        fillColor: [220, 220, 220],
                        textColor: 0,
                        fontStyle: "bold"
                    },

                    bodyStyles: {
                        textColor: 0
                    },

                    theme: "grid"
                });


                encY =
                    doc.lastAutoTable?.finalY
                        ? doc.lastAutoTable.finalY + 20
                        : encY + 20;
            }
        }
    }


    // ==============================
    // Site Images
    // ==============================

    const renderSiteImages = (sectionTitle, imageArray) => {

        if (!imageArray || imageArray.length === 0) {
            return;
        }

        const pageHeight = doc.internal.pageSize.getHeight();

        const imageWidth = 220;
        const imageHeight = 140;
        const imagesPerRow = 2;
        const columnSpacing = 250;
        const rowSpacing = 180;
        const imgStartX = 60;

        // Use encY declared outside this function
        if (encY + 60 > pageHeight - 150) {
            doc.addPage();
            doc.rect(30, 30, 540, 810);
            encY = 60;
        }

        doc.setFont("helvetica", "bold").setFontSize(12);

        doc.text(
            sectionTitle,
            40,
            encY + 10
        );

        let currentY = encY + 25;

        imageArray.forEach((img, i) => {

            if (!img?.startsWith("data:image")) {
                console.warn(
                    `${sectionTitle} - Skipping invalid image`,
                    img
                );
                return;
            }

            const col = i % imagesPerRow;
            const x = imgStartX + col * columnSpacing;

            if (currentY + imageHeight > pageHeight - 80) {

                doc.addPage();
                doc.rect(30, 30, 540, 810);

                currentY = 60;

                doc.setFont("helvetica", "bold").setFontSize(12);

                doc.text(
                    `${sectionTitle} (continuation):`,
                    40,
                    currentY
                );

                currentY += 20;
            }

            try {

                doc.addImage(
                    img,
                    "JPEG",
                    x,
                    currentY,
                    imageWidth,
                    imageHeight
                );

            } catch (e) {

                console.warn(
                    `${sectionTitle} - Failed to add image`,
                    e
                );
            }

            const isEndOfRow =
                col === imagesPerRow - 1;

            const isLastImage =
                i === imageArray.length - 1;

            if (isEndOfRow || isLastImage) {
                currentY += rowSpacing;
            }
        });

        encY = currentY + 40;
    };


    renderSiteImages(
        "Contractor Site Images:",
        images.contractor
    );

    renderSiteImages(
        "Engineer Site Images:",
        images.engineer
    );




    /* ==========================
       Test Report (PDF Only)
    ========================== */

    if (testReportFile) {

        try {

            let blob = null;

            // ----------------------------
            // Uploaded File
            // ----------------------------
            if (
                testReportFile instanceof File &&
                testReportFile.type === "application/pdf"
            ) {

                blob = await getValidPdfBlob(testReportFile);

            }

            // ----------------------------
            // Existing Backend PDF
            // ----------------------------
            else if (
                typeof testReportFile === "string" &&
                (
                    testReportFile.startsWith("data:application/pdf") ||
                    testReportFile.toLowerCase().endsWith(".pdf") ||
                    testReportFile.includes("/previewFiles")
                )
            ) {

                blob = await getValidPdfBlob(testReportFile);

            }

            if (blob) {

                testReportPdfBlobs.push(blob);

                console.log("Test Report PDF Added");

            } else {

                console.warn("Skipping Invalid Test Report PDF");

            }

        } catch (err) {

            console.error("Failed to process Test Report PDF", err);

        }

    }

    if (supportingDocs?.length > 0) {

        for (const docItem of supportingDocs) {

            const blob = await getValidPdfBlob(docItem.file);

            if (!blob) {

                console.warn("Skipping invalid Supporting PDF");

                continue;

            }

            supportingPdfBlobs.push(blob);

            console.log("Supporting PDF Added");

        }

    }




    if (attachementFiles?.length > 0) {

        for (const docItem of attachementFiles) {

            const blob = await getValidPdfBlob(docItem.file);

            if (!blob) {

                console.warn("Skipping invalid Attachment PDF");

                continue;

            }

            attachmentPdfBlobs.push(blob);

            console.log("Attachment PDF Added");

        }

    }





    // Enclosure Section...	


    const addedPdfFingerprints = new Set();

    for (const enclosure of enclosuresData) {

        const files = Array.isArray(enclosure.filePath)
            ? enclosure.filePath
            : enclosure.filePath
                ? [enclosure.filePath]
                : [];

        for (const file of files) {

            if (!file) {
                continue;
            }

            const fingerprint = String(file).trim();

            if (addedPdfFingerprints.has(fingerprint)) {
                continue;
            }

            const blob = await getValidPdfBlob(file);

            if (!blob) {

                console.warn("Skipping invalid Enclosure PDF");

                continue;

            }

            enclosurePdfBlobs.push(blob);

            addedPdfFingerprints.add(fingerprint);

        }

    }



    return {
        doc,
        pdfGroups: {
            enclosures: enclosurePdfBlobs,
            supporting: supportingPdfBlobs,
            testReports: testReportPdfBlobs,
            attachments: attachmentPdfBlobs,
            validationInserts
        }
    };
}