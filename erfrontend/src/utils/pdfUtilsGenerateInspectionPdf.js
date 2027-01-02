import jsPDF from "jspdf";
import { PDFDocument } from "pdf-lib";
import autoTable from "jspdf-autotable";
import swrLogo from "../assets/images/swr-logo.png";

// ==============================
// Convert image/File to Base64
// ==============================
export const toBase64 = async (input) => {
    if (typeof input === "string" && input.startsWith("data:")) {
        return input;
    }

    const response = await fetch(input);
    const blob = await response.blob();

    return new Promise((resolve) => {
        const reader = new FileReader();

        reader.onloadend = () => resolve(reader.result);

        reader.readAsDataURL(blob);
    });
};


// ==============================
// Page Constants
// ==============================

const PAGE_MARGIN = 30;


// ==============================
// Draw Page Border
// ==============================

function drawPageBorder(doc, margin = PAGE_MARGIN) {

    const pageWidth =
        doc.internal.pageSize.getWidth();

    const pageHeight =
        doc.internal.pageSize.getHeight();

    doc.setLineWidth(1);

    doc.rect(
        margin,
        margin,
        pageWidth - margin * 2,
        pageHeight - margin * 2
    );

    return {
        pageWidth,
        pageHeight
    };
}


// ==============================
// Add Bordered Page
// ==============================

function addBorderedPage(doc, startY = 60) {

    doc.addPage();

    drawPageBorder(doc);

    return startY;
}


// ==============================
// Ensure Space
// ==============================

function ensureSpace(
    doc,
    currentY,
    needed = 100,
    resetY = 60
) {

    const pageHeight =
        doc.internal.pageSize.getHeight();

    if (currentY > pageHeight - needed) {
        return addBorderedPage(
            doc,
            resetY
        );
    }

    return currentY;
}


async function getValidPdfBlob(source) {
    try {

        let blob;

        // ==========================================
        // File / Blob
        // ==========================================

        if (
            typeof Blob !== "undefined" &&
            source instanceof Blob
        ) {
            blob = source;
        }

        // ==========================================
        // Base64 PDF
        // ==========================================

        else if (
            typeof source === "string" &&
            source.startsWith("data:application/pdf")
        ) {

            const binary =
                atob(source.split(",")[1]);

            const bytes =
                new Uint8Array(binary.length);

            for (let i = 0; i < binary.length; i++) {
                bytes[i] =
                    binary.charCodeAt(i);
            }

            blob = new Blob(
                [bytes],
                {
                    type: "application/pdf"
                }
            );
        }

        // ==========================================
        // URL
        // ==========================================

        else if (
            typeof source === "string"
        ) {

            console.log(
                "Fetching supporting PDF:",
                source
            );

            const response =
                await fetch(
                    source,
                    {
                        credentials: "include"
                    }
                );

            if (!response.ok) {

                throw new Error(
                    `HTTP ${response.status}`
                );
            }

            const contentType =
                response.headers.get(
                    "content-type"
                ) || "";

            console.log(
                "Supporting PDF Content-Type:",
                contentType
            );

            blob =
                await response.blob();
        }

        // ==========================================
        // Unsupported source
        // ==========================================

        else {

            throw new Error(
                "Unsupported PDF source"
            );
        }

        // ==========================================
        // Validate PDF bytes
        // ==========================================

        const bytes =
            await blob.arrayBuffer();

        const header =
            new TextDecoder().decode(
                bytes.slice(0, 5)
            );

        if (header !== "%PDF-") {

            console.error(
                "Invalid PDF header:",
                header
            );

            return null;
        }

        // ==========================================
        // Validate PDF structure
        // ==========================================

        await PDFDocument.load(bytes);

        console.log(
            "Valid PDF successfully loaded"
        );

        return blob;

    } catch (error) {

        console.error(
            "Failed to load PDF:",
            error
        );

        return null;
    }
}


// ============================================================
// RFI-NO PDF MERGE
//
// IMPORTANT:
//
// RFI REQUIRED = NO only contains:
//
//     supporting
//     attachments
//
// This function intentionally does NOT:
//
//     - add "Supporting Document"
//     - add "Attached Document"
//     - print file names
//     - create filename headings
//
// It simply appends the original PDF pages.
// ============================================================

export async function mergeWithExternalPdfs(
    jsPDFDoc,
    pdfGroups
) {

    // -----------------------------------------
    // Normalize groups
    // -----------------------------------------

    const supporting =
        Array.isArray(
            pdfGroups?.supporting
        )
            ? pdfGroups.supporting
            : [];

    const attachments =
        Array.isArray(
            pdfGroups?.attachments
        )
            ? pdfGroups.attachments
            : [];


    // -----------------------------------------
    // Convert generated jsPDF to PDF-LIB
    // -----------------------------------------

    const mainPdfBytes =
        jsPDFDoc.output(
            "arraybuffer"
        );

    const mainPdf =
        await PDFDocument.load(
            mainPdfBytes
        );


    // -----------------------------------------
    // Create merged PDF
    // -----------------------------------------

    const mergedPdf =
        await PDFDocument.create();


    // -----------------------------------------
    // Copy main generated PDF
    // -----------------------------------------

    const mainPages =
        await mergedPdf.copyPages(
            mainPdf,
            mainPdf.getPageIndices()
        );

    mainPages.forEach(
        (page) => {
            mergedPdf.addPage(page);
        }
    );


    // -----------------------------------------
    // External PDF list
    //
    // Supporting first
    // Attachments second
    // -----------------------------------------

    const externalPdfs = [
        ...supporting,
        ...attachments
    ];


    // -----------------------------------------
    // Nothing to merge
    // -----------------------------------------

    if (
        externalPdfs.length === 0
    ) {

        const mergedBytes =
            await mergedPdf.save();

        return new Blob(
            [mergedBytes],
            {
                type: "application/pdf"
            }
        );
    }


    // -----------------------------------------
    // Duplicate protection
    // -----------------------------------------

    const mergedFingerprints =
        new Set();


    // -----------------------------------------
    // Merge each external PDF
    // -----------------------------------------

    for (
        let fileBlob of externalPdfs
    ) {

        try {

            // ---------------------------------
            // Validate PDF
            // ---------------------------------

            fileBlob =
                await getValidPdfBlob(
                    fileBlob
                );

            if (!fileBlob) {

                console.warn(
                    "Skipping invalid external PDF"
                );

                continue;
            }


            // ---------------------------------
            // Read PDF bytes
            // ---------------------------------

            const bytes =
                await fileBlob.arrayBuffer();


            // ---------------------------------
            // Create fingerprint
            //
            // Used only to prevent the same
            // physical PDF from being added
            // multiple times.
            // ---------------------------------

            const fingerprint =
                bytes.byteLength +
                "-" +
                new Uint8Array(bytes)
                    .slice(0, 20)
                    .join(",");


            if (
                mergedFingerprints.has(
                    fingerprint
                )
            ) {

                console.log(
                    "Duplicate PDF skipped"
                );

                continue;
            }


            mergedFingerprints.add(
                fingerprint
            );


            // ---------------------------------
            // Load external PDF
            // ---------------------------------

            const externalPdf =
                await PDFDocument.load(
                    bytes
                );


            // ---------------------------------
            // Copy pages directly
            //
            // IMPORTANT:
            // No drawText()
            // No filename
            // No section heading
            // ---------------------------------

            const pages =
                await mergedPdf.copyPages(
                    externalPdf,
                    externalPdf.getPageIndices()
                );


            pages.forEach(
                (page) => {

                    mergedPdf.addPage(
                        page
                    );

                }
            );


            console.log(
                "External PDF merged successfully"
            );

        }
        catch (err) {

            console.error(
                "Unable to merge external PDF:",
                err
            );

        }
    }


    // -----------------------------------------
    // Save final merged PDF
    // -----------------------------------------

    const mergedBytes =
        await mergedPdf.save();


    return new Blob(
        [mergedBytes],
        {
            type: "application/pdf"
        }
    );
}


// ============================================================
// GENERATE RFI-NO INSPECTION PDF
// ============================================================

export async function generateInspectionPdfRfiNo(
    rfiData
) {

    const doc =
        new jsPDF(
            "p",
            "pt",
            "a4"
        );


    let supportingPdfBlobs = [];

    let attachmentPdfBlobs = [];


    // ==============================
    // Fields
    // ==============================

    const rfiCategory =
        rfiData?.rfiCategory || "";

    const isWorkRfi =
        String(rfiCategory).trim().toUpperCase() === "WORK";

    const contract =
        rfiData?.contract || "";

    const contractor =
        rfiData?.contractor ||
        rfiData?.createdBy ||
        "";

    const contractorRep =
        rfiData?.contractorRep || "";

    const conSubOn =
        rfiData?.conSubmittedOn || "";

    const enggSubOn =
        rfiData?.enggSubmittedOn || "";

    const raisedOn =
        rfiData?.raisedOn || "";

    const structureType =
        rfiData?.structureType || "";

    const chainageFrom =
        rfiData?.chainageFrom || "";

    const chainageTo =
        rfiData?.chainageTo || "";

    const layer =
        rfiData?.layer || "";

    const Structure =
        rfiData?.Structure || "";

    const Component =
        rfiData?.Component || "";

    const Element =
        rfiData?.Element || "";

    const activity =
        rfiData?.activity || "";

    const rfiSelectedDescription =
        rfiData?.rfiDescriptionSelected ||
        "";

    const rfiDescription =
        rfiData?.rfiDescription || "";

    const inspectionStatus =
        (
            rfiData?.inspectionStatus ||
            ""
        ).trim();

    const engineerRemarks =
        rfiData?.engineerRemarks ||
        "";


    // ==============================
    // Images
    // ==============================

    const images = {

        contractor:
            Array.isArray(
                rfiData?.images?.contractor
            )
                ? rfiData.images.contractor
                : [],

        engineer:
            Array.isArray(
                rfiData?.images?.engineer
            )
                ? rfiData.images.engineer
                : []

    };


    // ==============================
    // Supporting Documents
    // ==============================

    const supportingDocs =
        Array.isArray(
            rfiData?.supportingDocs
        )
            ? rfiData.supportingDocs
            : [];


    // ==============================
    // Attachments
    // ==============================

    const attachementFiles =
        Array.isArray(
            rfiData?.attachementFiles
        )
            ? rfiData.attachementFiles
            : [];


    // ==============================
    // Engineer Description
    // ==============================

    const inspDescriptionEngg =
        rfiData?.inspDescriptionEngg ||
        "";


    // ==============================
    // Measurements
    // ==============================

    const measurements =
        Array.isArray(
            rfiData?.measurements
        )
            ? rfiData.measurements
            : [];


    // ==============================
    // Material Details
    // ==============================

    const materialDetails =
        rfiCategory === "MATERIAL" &&
        Array.isArray(
            rfiData?.materialDetails
        )
            ? rfiData.materialDetails
            : [];


    // ==============================
    // Work Details
    // ==============================

    const workDetails =
        rfiCategory === "WORK" &&
        Array.isArray(
            rfiData?.workDetails
        )
            ? rfiData.workDetails
            : [];


    // ==============================
    // Raised Date
    // ==============================

    const formattedRaisedOn =
        new Date(
            raisedOn
        )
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


    // ==============================
    // Normalize Text
    // ==============================

    const normalizeText =
        (txt) =>
            String(
                txt || "-"
            )
                .replace(
                    /\r\n/g,
                    "\n"
                )
                .replace(
                    /\n/g,
                    " "
                )
                .replace(
                    /\s+/g,
                    " "
                )
                .trim();


    // ==============================
    // Header Section
    // ==============================

    drawPageBorder(doc);

    try {

        doc.addImage(
            swrLogo,
            "JPEG",
            35,
            30,
            60,
            60
        );

    }
    catch (e) {

        console.warn(
            "Header logo missing, skipping addImage"
        );

    }


    doc
        .setFont(
            "helvetica",
            "bold"
        )
        .setFontSize(16);

    doc.text(
        "South Western Railway",
        320,
        55,
        {
            align: "center"
        }
    );


    doc
        .setFont(
            "helvetica",
            "normal"
        )
        .setFontSize(10);

    doc.text(
        "(Ministry of Railways, Government of India)",
        320,
        70,
        {
            align: "center"
        }
    );


	// ==========================================
	// Header Information Boxes
	// ==========================================

	const pageWidth =
	    doc.internal.pageSize.getWidth();

	const pageHeight =
	    doc.internal.pageSize.getHeight();

	const borderMargin =
	    PAGE_MARGIN;

	const borderLeft =
	    borderMargin;

	const borderRight =
	    pageWidth - borderMargin;

	// Keep boxes inside the page border
	const boxX =
	    borderLeft + 2;

	const boxWidth =
	    (borderRight - borderLeft) - 4;


	// ==========================================
	// FIXED HEADER BOX POSITIONS
	// ==========================================

	const contractY = 90;

	// IMPORTANT:
	// These heights NEVER change
	const contractHeight = 30;
	const engineerHeight = 20;
	const contractorHeight = 29;

	const engineerY =
	    contractY + contractHeight;

	const contractorY =
	    engineerY + engineerHeight;


	// ==========================================
	// FUNCTION TO FIT TEXT INSIDE FIXED BOX
	// ==========================================

	const fitTextInBox = (
	    text,
	    maxWidth,
	    maxHeight,
	    startFontSize = 11,
	    minFontSize = 7
	) => {

	    let fontSize = startFontSize;
	    let lines = [];

	    doc.setFont(
	        "helvetica",
	        "bold"
	    );

	    while (fontSize >= minFontSize) {

	        doc.setFontSize(
	            fontSize
	        );

	        lines =
	            doc.splitTextToSize(
	                text,
	                maxWidth
	            );

	        const lineHeight =
	            fontSize * 1.15;

	        const textHeight =
	            lines.length *
	            lineHeight;

	        if (
	            textHeight <=
	            maxHeight
	        ) {
	            return {
	                fontSize,
	                lines,
	                lineHeight
	            };
	        }

	        fontSize--;
	    }

	    // If still too long, return minimum font size
	    doc.setFontSize(
	        minFontSize
	    );

	    lines =
	        doc.splitTextToSize(
	            text,
	            maxWidth
	        );

	    return {
	        fontSize: minFontSize,
	        lines,
	        lineHeight:
	            minFontSize * 1.15
	    };
	};


	// ==========================================
	// CONTRACT
	// ==========================================

	const contractText =
	    `Contract :- ${contract || ""}`;

	const contractFit =
	    fitTextInBox(
	        contractText,
	        boxWidth - 20,
	        contractHeight - 8,
	        11,
	        7
	    );


	// ==========================================
	// YELLOW CONTRACT BOX
	// ==========================================

	doc.setFillColor(
	    255,
	    255,
	    0
	);

	doc.rect(
	    boxX,
	    contractY,
	    boxWidth,
	    contractHeight,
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
	    contractY +
	    (contractHeight - contractTextHeight) / 2 +
	    contractFit.fontSize;

	doc.text(
	    contractFit.lines,
	    boxX + 10,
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
	    boxX,
	    engineerY,
	    boxWidth,
	    engineerHeight,
	    "F"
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
	    boxX + 10,
	    engineerY + 14,
	    {
	        maxWidth:
	            boxWidth - 20
	    }
	);


	// ==========================================
	// CONTRACTOR
	// ==========================================

	const contractorText =
	    `Contractor :- ${contractor || ""}`;

	const contractorFit =
	    fitTextInBox(
	        contractorText,
	        boxWidth - 20,
	        contractorHeight - 8,
	        11,
	        7
	    );


	// ==========================================
	// YELLOW CONTRACTOR BOX
	// ==========================================

	doc.setFillColor(
	    255,
	    255,
	    0
	);

	doc.rect(
	    boxX,
	    contractorY,
	    boxWidth,
	    contractorHeight,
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
	    contractorY +
	    (contractorHeight - contractorTextHeight) / 2 +
	    contractorFit.fontSize;

	doc.text(
	    contractorFit.lines,
	    boxX + 10,
	    contractorStartY,
	    {
	        lineHeightFactor: 1.15
	    }
	);


	const authorityEngineerY =
	    contractorY + contractorHeight;

	const authorityEngineerHeight = 20;

	const authorityEngineerText =
	    `Authority Engineer :- ${rfiData?.authorityEngineer || ""}`;

	doc.setFillColor(
	    255,
	    255,
	    255
	);

	doc.rect(
	    boxX,
	    authorityEngineerY,
	    boxWidth,
	    authorityEngineerHeight,
	    "F"
	);

	doc.setFont(
	    "helvetica",
	    "normal"
	);

	doc.setTextColor(
	    0,
	    0,
	    0
	);

	let authorityEngineerFont = 11;

	while (authorityEngineerFont > 7) {

	    doc.setFontSize(
	        authorityEngineerFont
	    );

	    if (
	        doc.getTextWidth(
	            authorityEngineerText
	        ) <= boxWidth - 20
	    ) {
	        break;
	    }

	    authorityEngineerFont--;
	}

	doc.setFontSize(
	    authorityEngineerFont
	);

	doc.text(
	    authorityEngineerText,
	    boxX + 10,
	    authorityEngineerY + 14
	);


	// ==========================================
	// RESET FILL COLOUR
	// ==========================================

	doc.setFillColor(
	    255,
	    255,
	    255
	);
	// ==============================
	// Part I
	// ==============================

	doc
	    .setFont(
	        "helvetica",
	        "bold"
	    )
	    .setFontSize(12);

	doc.text(
	    "Part - I :",
	    40,
	    205
	);


	// ==========================================
	// RFI NUMBER
	// ==========================================

	// Smaller font so the RFI number fits better
	doc
	    .setFont(
	        "helvetica",
	        "bold"
	    )
	    .setFontSize(10);

	const rfiNoText =
	    "RFI.No : " +
	    (
	        rfiData?.rfi_Id ||
	        "………………"
	    );

	// Keep the text inside the Part-I border
	const rfiNoMaxWidth = 250;

	// Automatically wrap long RFI numbers
	const rfiNoLines =
	    doc.splitTextToSize(
	        rfiNoText,
	        rfiNoMaxWidth
	    );

	// Draw wrapped RFI number
	doc.text(
	    rfiNoLines,
	    300,
	    205,
	    {
	        maxWidth: rfiNoMaxWidth,
	        lineHeightFactor: 1.2
	    }
	);


    doc
        .setFont(
            "helvetica",
            "normal"
        )
        .setFontSize(10);

    doc.text(
        "Name of Contractor's Representative :",
        40,
        225
    );

	doc.text(
	    contractorRep || "NA",
	    212,
	    225
	);


    doc.text(
        "Contractor Submitted On:",
        350,
        225
    );

    doc.text(
        conSubOn,
        465,
        225
    );


    doc.text(
        "RFI Raised On:",
        40,
        245
    );

    doc.text(
        formattedRaisedOn,
        130,
        245
    );


    doc.text(
        "Engineer Submitted On:",
        350,
        245
    );

    doc.text(
        enggSubOn,
        465,
        245
    );


    // ==============================
    // Inspection Details Label
    // ==============================

    doc.setTextColor(
        100,
        100,
        100
    );

    doc.setFont(
        "helvetica",
        "bold"
    );


    let inspectionDetailsLabel =
        "";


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
            ].includes(
                normalizedStructureType
            );

        const isTunnelOrTrackWork =
            [
                "tunnel",
                "trackwork"
            ].includes(
                normalizedStructureType
            );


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
            "Rfi-Description :";

    }

    else {

        inspectionDetailsLabel =
            "Structure Type/Structure/Component/Element/Activity/Rfi-Description :";

    }


    doc.text(
        inspectionDetailsLabel,
        40,
        265
    );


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


    // ==============================
    // Inspection Details Text
    // ==============================

    let inspectionDetailsText =
        "";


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
            ].includes(
                normalizedStructureType
            );

        const isTunnelOrTrackWork =
            [
                "tunnel",
                "trackwork"
            ].includes(
                normalizedStructureType
            );


        inspectionDetailsText =
            isEarthworkOrBlanketing

                ? `${structureType}/${Structure}/${Component}/${Element}/${chainageFrom}/${chainageTo}/${layer}/${rfiSelectedDescription}`

                : isTunnelOrTrackWork

                    ? `${structureType}/${Structure}/${Component}/${Element}/${chainageFrom}/${chainageTo}/${rfiSelectedDescription}`

                    : `${structureType}/${Structure}/${Component}/${Element}/${activity}/${rfiSelectedDescription}`;

    }

    else if (
        rfiCategory ===
        "QUALITY_OR_SAFETY"
    ) {

        inspectionDetailsText =
            `${structureType} / ${Structure} / ${rfiSelectedDescription}`;

    }

    else if (
        rfiCategory ===
        "MATERIAL"
    ) {

        inspectionDetailsText =
            `${rfiSelectedDescription}`;

    }

    else {

        inspectionDetailsText =
            `${structureType} / ${Structure} / ${Component} / ${Element} / ${activity} / ${rfiSelectedDescription}`;

    }


    doc.text(
        inspectionDetailsText,
        40,
        280,
        {
            maxWidth: 500
        }
    );


    // ==============================
    // RFI Description
    // ==============================

    doc
        .setFont(
            "helvetica",
            "bold"
        );

    doc.text(
        "RFI Description:",
        40,
        337
    );


    doc.setFont(
        "helvetica",
        "normal"
    );


    doc.rect(
        40,
        348,
        510,
        40
    );


    doc.text(
        rfiDescription,
        45,
        363,
        {
            maxWidth: 500
        }
    );


    // ==============================
    // Part II
    // ==============================

    doc
        .setFont(
            "helvetica",
            "bold"
        )
        .setFontSize(12);

    doc.text(
        "Part - II : Engineer's Remarks",
        40,
        465
    );


    doc
        .setFont(
            "helvetica",
            "normal"
        )
        .setFontSize(10);


    doc.text(
        "Submitted By",
        50,
        480
    );

    doc.text(
        "Received By",
        350,
        480
    );

    doc.text(
        "Contractor",
        50,
        495
    );

    doc.text(
        "Engineer",
        350,
        495
    );


    // Approved checkbox

    doc.rect(
        50,
        510,
        12,
        12
    );


    // Not Approved checkbox

    doc.rect(
        350,
        510,
        12,
        12
    );


    if (
        inspectionStatus ===
        "Accepted"
    ) {

        doc.setLineWidth(
            1.5
        );

        doc.line(
            52,
            516,
            55,
            519
        );

        doc.line(
            55,
            519,
            60,
            512
        );

        doc.setLineWidth(
            1
        );

    }

    else if (
        inspectionStatus ===
        "Rejected"
    ) {

        doc.setLineWidth(
            1.5
        );

        doc.line(
            352,
            516,
            355,
            519
        );

        doc.line(
            355,
            519,
            360,
            512
        );

        doc.setLineWidth(
            1
        );

    }


    doc.text(
        "Approved",
        70,
        520
    );

    doc.text(
        "Not Approved",
        370,
        520
    );


    // ==============================
    // Remarks
    // ==============================

    doc
        .setFont(
            "helvetica",
            "bold"
        )
        .setFontSize(11);

    doc.text(
        "Remarks:",
        40,
        550
    );


    doc
        .setFont(
            "helvetica",
            "normal"
        )
        .setFontSize(10);


    const remarksY =
        570;


    const remarkText =
        String(
            inspectionStatus || ""
        )
            .trim()
            .toLowerCase() ===
        "rejected"

            ? engineerRemarks || ""

            : "";


    const maxWidth =
        doc.internal.pageSize.getWidth() -
        100;


    const wrappedText =
        doc.splitTextToSize(
            remarkText,
            maxWidth
        );


    doc.text(
        wrappedText,
        50,
        remarksY
    );


    // ==============================
    // Client Description
    // ==============================

    let y =
        remarksY +
        wrappedText.length * 14 +
        20;


    y =
        ensureSpace(
            doc,
            y,
            100
        );


    doc
        .setFont(
            "helvetica",
            "bold"
        )
        .setFontSize(10);

    doc.text(
        "Inspection Description (Client):",
        40,
        y
    );


    doc
        .setFont(
            "helvetica",
            "normal"
        )
        .setFontSize(9);


    const descEngg =
        normalizeText(
            inspDescriptionEngg
        );


    const descLinesEngg =
        doc.splitTextToSize(
            descEngg,
            500
        );


    doc.text(
        descLinesEngg,
        40,
        y + 14
    );


    y +=
        14 +
        descLinesEngg.length * 14 +
        20;


    // =====================================================
    // CATEGORY SPECIFIC DETAILS
    // =====================================================

    let categoryDetailsY =
        y;


    // ==============================
    // MATERIAL DETAILS
    // ==============================

    if (
        rfiCategory === "MATERIAL" &&
        Array.isArray(
            materialDetails
        ) &&
        materialDetails.length > 0
    ) {

        categoryDetailsY =
            ensureSpace(
                doc,
                categoryDetailsY,
                100
            );


        doc
            .setFont(
                "helvetica",
                "bold"
            )
            .setFontSize(11);


        doc.text(
            "Material Details",
            40,
            categoryDetailsY
        );


        categoryDetailsY += 8;


        autoTable(
            doc,
            {

                startY:
                    categoryDetailsY,

                head: [
                    [
                        "Material",
                        "Inspection Quantity"
                    ]
                ],

                body:
                    materialDetails.map(
                        (m) => [

                            m?.material ||
                                "",

                            m?.inspectionQuantity ||
                                ""

                        ]
                    ),

                styles: {
                    fontSize: 8,
                    cellPadding: 3
                },

                headStyles: {
                    fillColor: [
                        220,
                        220,
                        220
                    ],

                    textColor: 0,

                    fontStyle:
                        "bold"
                },

                bodyStyles: {
                    textColor: 0
                },

                theme:
                    "grid",

                didDrawPage:
                    () =>
                        drawPageBorder(
                            doc
                        )

            }
        );


        categoryDetailsY =
            doc.lastAutoTable?.finalY

                ? doc.lastAutoTable.finalY +
                  20

                : categoryDetailsY +
                  20;
    }


    // ==============================
    // WORK DETAILS
    // ==============================

    if (
        rfiCategory === "WORK" &&
        Array.isArray(
            workDetails
        ) &&
        workDetails.length > 0
    ) {

        categoryDetailsY =
            ensureSpace(
                doc,
                categoryDetailsY,
                100
            );


        doc
            .setFont(
                "helvetica",
                "bold"
            )
            .setFontSize(11);


        doc.text(
            "Work Details",
            40,
            categoryDetailsY
        );


        categoryDetailsY += 8;


        autoTable(
            doc,
            {

                startY:
                    categoryDetailsY,

                head: [
                    [
                        "Activity",
                        "Unit",
                        "Scope",
                        "Completed Till Date",
                        "Inspection Quantity"
                    ]
                ],

                body:
                    workDetails.map(
                        (w) => [

                            w?.activityName ||
                                "",

                            w?.unit ||
                                "",

                            w?.scope ||
                                "",

                            w?.completedTillDate ||
                                "",

                            w?.inspectionQuantity ||
                                ""

                        ]
                    ),

                styles: {
                    fontSize: 8,
                    cellPadding: 3
                },

                headStyles: {
                    fillColor: [
                        220,
                        220,
                        220
                    ],

                    textColor: 0,

                    fontStyle:
                        "bold"
                },

                bodyStyles: {
                    textColor: 0
                },

                theme:
                    "grid",

                didDrawPage:
                    () =>
                        drawPageBorder(
                            doc
                        )

            }
        );


        categoryDetailsY =
            doc.lastAutoTable?.finalY

                ? doc.lastAutoTable.finalY +
                  20

                : categoryDetailsY +
                  20;
    }


    // ==============================
    // MEASUREMENT TABLE
    // ==============================

    if (
        Array.isArray(
            measurements
        ) &&
        measurements.length > 0
    ) {

        categoryDetailsY =
            ensureSpace(
                doc,
                categoryDetailsY,
                100
            );


        doc
            .setFont(
                "helvetica",
                "bold"
            )
            .setFontSize(11);


        doc.text(
            "Measurement Record",
            40,
            categoryDetailsY
        );


        const tableStartY =
            categoryDetailsY +
            12;


        autoTable(
            doc,
            {

                startY:
                    tableStartY,

                head: [
                    [
                        ...(isWorkRfi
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
                    ]
                ],

                body:
                    measurements.map(
                        (m) => [

                            ...(isWorkRfi
                                ? [
                                    m?.component || "",
                                    m?.element || "",
                                    m?.activityName || "",
                                    m?.description || "-",
                                    ...(rfiData?.isBillItemSelected ? [m?.billItem || "-"] : [])
                                ]
                                : []),

                            m?.type ||
                                "",

                            m?.units ||
                                "",

                            m?.l ||
                                "",

                            m?.b ||
                                "",

                            m?.h ||
                                "",

                            m?.weight ||
                                "",

                            m?.no ||
                                "",

                            m?.total ||
                                ""

                        ]
                    ),

                styles: {
                    fontSize: 8,
                    cellPadding: 3
                },

                headStyles: {
                    fillColor: [
                        220,
                        220,
                        220
                    ],

                    textColor: 0,

                    fontStyle:
                        "bold"
                },

                bodyStyles: {
                    textColor: 0
                },

                theme:
                    "grid",

                didDrawPage:
                    () =>
                        drawPageBorder(
                            doc
                        )

            }
        );


        categoryDetailsY =
            doc.lastAutoTable?.finalY

                ? doc.lastAutoTable.finalY +
                  20

                : tableStartY +
                  20;
    }


    // ==============================
    // BOQ DETAILS (bill item = Yes)
    // ==============================

    const boqRows =
        Array.isArray(rfiData?.boqRows)
            ? rfiData.boqRows
            : [];

    if (boqRows.length > 0) {

        categoryDetailsY = ensureSpace(doc, categoryDetailsY, 100);

        doc.setFont("helvetica", "bold").setFontSize(11);
        doc.text("BOQ Details", 40, categoryDetailsY);

        autoTable(doc, {
            startY: categoryDetailsY + 12,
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
            theme: "grid",
            didDrawPage: () => drawPageBorder(doc)
        });

        categoryDetailsY = doc.lastAutoTable.finalY + 20;
    }


    // ==============================
    // SITE IMAGES
    // ==============================

    let encY =
        categoryDetailsY;


    const renderSiteImages =
        (
            sectionTitle,
            imageArray
        ) => {

            if (
                !Array.isArray(
                    imageArray
                ) ||
                imageArray.length === 0
            ) {

                return;
            }


            const imageWidth =
                220;

            const imageHeight =
                140;

            const imagesPerRow =
                2;

            const columnSpacing =
                250;

            const rowSpacing =
                180;

            const imgStartX =
                60;


            encY =
                ensureSpace(
                    doc,
                    encY,
                    210
                );


            doc
                .setFont(
                    "helvetica",
                    "bold"
                )
                .setFontSize(12);


            doc.text(
                sectionTitle,
                40,
                encY + 10
            );


            let currentY =
                encY + 25;


            imageArray.forEach(
                (img, i) => {

                    if (
                        typeof img !==
                            "string" ||
                        !img.startsWith(
                            "data:image"
                        )
                    ) {

                        console.warn(
                            `${sectionTitle} - Skipping invalid image`,
                            img
                        );

                        return;
                    }


                    const col =
                        i %
                        imagesPerRow;


                    const x =
                        imgStartX +
                        col *
                        columnSpacing;


                    const currentPageHeight =
                        doc.internal.pageSize.getHeight();


                    if (
                        currentY +
                            imageHeight >
                        currentPageHeight -
                            80
                    ) {

                        currentY =
                            addBorderedPage(
                                doc,
                                60
                            );


                        doc
                            .setFont(
                                "helvetica",
                                "bold"
                            )
                            .setFontSize(12);


                        doc.text(
                            `${sectionTitle} (continuation):`,
                            40,
                            currentY
                        );


                        currentY +=
                            20;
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

                    }
                    catch (e) {

                        console.warn(
                            `${sectionTitle} - Failed to add image`,
                            e
                        );

                    }


                    const isEndOfRow =
                        col ===
                        imagesPerRow - 1;


                    const isLastImage =
                        i ===
                        imageArray.length - 1;


                    if (
                        isEndOfRow ||
                        isLastImage
                    ) {

                        currentY +=
                            rowSpacing;
                    }

                }
            );


            encY =
                currentY + 40;
        };


    renderSiteImages(
        "Contractor Site Images:",
        images.contractor
    );


    renderSiteImages(
        "Engineer Site Images:",
        images.engineer
    );


    // =====================================================
    // SUPPORTING DOCUMENT PDFs
    // =====================================================

    if (
        supportingDocs.length > 0
    ) {

        for (
            const docItem
                of supportingDocs
        ) {

            const blob =
                await getValidPdfBlob(
                    docItem?.file
                );


            if (!blob) {

                console.warn(
                    "Skipping invalid Supporting PDF"
                );

                continue;
            }


            supportingPdfBlobs.push(
                blob
            );


            console.log(
                "Supporting PDF Added"
            );

        }
    }


    // =====================================================
    // ATTACHMENT PDFs
    // =====================================================

    if (
        attachementFiles.length > 0
    ) {

        for (
            const docItem
                of attachementFiles
        ) {

            const blob =
                await getValidPdfBlob(
                    docItem?.file
                );


            if (!blob) {

                console.warn(
                    "Skipping invalid Attachment PDF"
                );

                continue;
            }


            attachmentPdfBlobs.push(
                blob
            );


            console.log(
                "Attachment PDF Added"
            );

        }
    }


    // =====================================================
    // RETURN
    // =====================================================

    return {

        doc,

        pdfGroups: {

            supporting:
                supportingPdfBlobs,

            attachments:
                attachmentPdfBlobs

        }

    };
}


// ============================================================
// GENERATE + MERGE RFI-NO PDF
// ============================================================

// ==========================================================
// GENERATE + MERGE RFI REQUIRED = NO
// ==========================================================

export async function generateAndMergeInspectionPdfRfiNo(
    rfiData
) {

    console.log(
        "=========================================="
    );

    console.log(
        "GENERATE RFI-NO INSPECTION PDF"
    );

    console.log(
        "=========================================="
    );

    // ==========================================
    // Generate main inspection PDF
    // ==========================================

    const result =
        await generateInspectionPdfRfiNo(
            rfiData
        );

    // ==========================================
    // Safely extract generated document
    // ==========================================

    const doc =
        result?.doc;

    if (!doc) {

        throw new Error(
            "RFI-NO PDF generation did not return a valid jsPDF document."
        );
    }

    // ==========================================
    // Safely normalize PDF groups
    // ==========================================

    const pdfGroups = {

        supporting:
            Array.isArray(
                result?.pdfGroups?.supporting
            )
                ? result.pdfGroups.supporting
                : [],

        attachments:
            Array.isArray(
                result?.pdfGroups?.attachments
            )
                ? result.pdfGroups.attachments
                : []
    };

    console.log(
        "=========================================="
    );

    console.log(
        "RFI-NO PDF GROUPS"
    );

    console.log(
        "Supporting:",
        pdfGroups.supporting.length
    );

    console.log(
        "Attachments:",
        pdfGroups.attachments.length
    );

    console.log(
        "=========================================="
    );

    // ==========================================
    // Merge generated PDF + external PDFs
    // ==========================================

    const mergedBlob =
        await mergeWithExternalPdfs(
            doc,
            pdfGroups
        );

    // ==========================================
    // Validate final result
    // ==========================================

    if (
        !mergedBlob ||
        mergedBlob.size === 0
    ) {

        throw new Error(
            "RFI-NO PDF merge returned an empty PDF."
        );
    }

    console.log(
        "Final RFI-NO PDF size:",
        mergedBlob.size
    );

    console.log(
        "=========================================="
    );

    console.log(
        "RFI-NO PDF GENERATION COMPLETED"
    );

    console.log(
        "=========================================="
    );

    return mergedBlob;
}