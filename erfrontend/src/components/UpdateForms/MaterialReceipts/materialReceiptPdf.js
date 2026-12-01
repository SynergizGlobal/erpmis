import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { SWR_LOGO_BASE64 } from "./materialReceiptLogo";

/**
 * Builds ONE PDF for a Material Receipt:
 *   1. Summary pages  - receipt details, material items, engineer review,
 *                       and an index of every attachment (with its status)
 *   2. Every attached PDF, appended page by page
 *      (images - PNG/JPG - are placed on their own A4 page)
 *
 * Attachments of other types (Excel, Word, ...) cannot be merged into a PDF;
 * they are listed in the index as "Not included" so nothing is silently lost.
 *
 * @param {object}   args
 * @param {object}   args.receipt        details object from fetchMaterialReceiptDetails
 * @param {function} args.fetchDocument  async (doc) => ArrayBuffer  (downloads one attachment)
 * @param {function} [args.onProgress]   (done, total) => void
 * @returns {Promise<Uint8Array>}
 */

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MARGIN = 40;
const CONTENT_W = PAGE_W - MARGIN * 2;

const COLOR = {
  ink: rgb(0.1, 0.1, 0.12),
  muted: rgb(0.42, 0.42, 0.47),
  line: rgb(0.8, 0.8, 0.84),
  head: rgb(0.92, 0.94, 0.97),
  accent: rgb(0.1, 0.27, 0.58),
  warn: rgb(0.7, 0.3, 0.05),
  ok: rgb(0.1, 0.5, 0.25)
};

/* ---------- text helpers ---------- */

// Standard PDF fonts only support Latin-1; anything else would throw.
const clean = (value) =>
  String(value ?? "")
    .replace(/[–—]/g, "-")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/…/g, "...")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, "?")
    .trim();

const orDash = (value) => clean(value) || "-";

const formatDate = (value) => {
  if (!value) return "-";
  if (Array.isArray(value) && value.length === 3) {
    const [y, m, d] = value;
    return `${String(d).padStart(2, "0")}-${String(m).padStart(2, "0")}-${y}`;
  }
  const text = String(value).trim();
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(text);
  return iso ? `${iso[3]}-${iso[2]}-${iso[1]}` : clean(text) || "-";
};

const prettyStatus = (value) =>
  String(value ?? "")
    .trim()
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase()) || "-";

function wrapText(text, font, size, maxWidth) {
  const words = clean(text).split(" ").filter(Boolean);
  if (words.length === 0) return [""];

  const lines = [];
  let current = "";

  const pushLongWord = (word) => {
    let chunk = "";
    for (const ch of word) {
      if (font.widthOfTextAtSize(chunk + ch, size) > maxWidth && chunk) {
        lines.push(chunk);
        chunk = ch;
      } else {
        chunk += ch;
      }
    }
    return chunk;
  };

  words.forEach((word) => {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      current = candidate;
      return;
    }
    if (current) lines.push(current);
    current = font.widthOfTextAtSize(word, size) > maxWidth
      ? pushLongWord(word)
      : word;
  });

  if (current) lines.push(current);
  return lines;
}

/* ---------- attachment preparation ---------- */

const looksLikePdf = (bytes) => {
  const head = new TextDecoder("latin1").decode(bytes.subarray(0, 1024));
  return head.includes("%PDF-");
};
const looksLikePng = (b) =>
  b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
const looksLikeJpg = (b) => b[0] === 0xff && b[1] === 0xd8;

async function prepareAttachment(doc, fetchDocument) {
  const base = {
    docType: doc.docType ?? doc.name ?? "Document",
    fileName: doc.fileName ?? ""
  };

  let bytes;
  try {
    const buffer = await fetchDocument(doc);
    bytes = new Uint8Array(buffer);
  } catch (error) {
    const httpStatus = error?.response?.status;
    const reason = httpStatus
      ? `HTTP ${httpStatus}`
      : error?.message || "unknown error";
    return { ...base, status: `Not included - download failed (${reason})` };
  }

  if (bytes.length === 0) {
    return { ...base, status: "Not included - file is empty" };
  }

  try {
    if (looksLikePdf(bytes)) {
      const source = await PDFDocument.load(bytes, {
        ignoreEncryption: true,
        updateMetadata: false
      });
      return {
        ...base,
        kind: "pdf",
        source,
        pageCount: source.getPageCount(),
        status: `Included - ${source.getPageCount()} page(s)`
      };
    }
    if (looksLikePng(bytes)) {
      return { ...base, kind: "png", bytes, pageCount: 1, status: "Included - 1 page" };
    }
    if (looksLikeJpg(bytes)) {
      return { ...base, kind: "jpg", bytes, pageCount: 1, status: "Included - 1 page" };
    }
  } catch (error) {
    return { ...base, status: "Not included - file could not be read" };
  }

  return {
    ...base,
    status: "Not included - format cannot be merged into PDF (download it separately)"
  };
}

/* ---------- main ---------- */

export async function buildMaterialReceiptPdf({
  receipt,
  fetchDocument,
  onProgress,
  logoBase64 = SWR_LOGO_BASE64,
  orgTitle = "Eastern Railway",
  orgSubtitle = "(Ministry of Railways, Government of India)"
}) {
  const documents = Array.isArray(receipt?.documents) ? receipt.documents : [];
  const items = Array.isArray(receipt?.items) ? receipt.items : [];

  // 1. Download + inspect every attachment first, so the index can show results.
  const attachments = [];
  for (let i = 0; i < documents.length; i += 1) {
    attachments.push(await prepareAttachment(documents[i], fetchDocument));
    onProgress?.(i + 1, documents.length);
  }

  // 2. Summary pages.
  const pdf = await PDFDocument.create();
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

  let page = pdf.addPage([PAGE_W, PAGE_H]);
  let y = PAGE_H - MARGIN;

  const newPage = () => {
    page = pdf.addPage([PAGE_W, PAGE_H]);
    y = PAGE_H - MARGIN;
  };
  const ensure = (height) => {
    if (y - height < MARGIN) newPage();
  };
  const text = (value, x, yy, { font = regular, size = 9, color = COLOR.ink } = {}) =>
    page.drawText(clean(value), { x, y: yy, font, size, color });

  const sectionHeading = (label) => {
    ensure(34);
    y -= 10;
    text(label, MARGIN, y - 10, { font: bold, size: 11, color: COLOR.accent });
    y -= 16;
    page.drawLine({
      start: { x: MARGIN, y },
      end: { x: PAGE_W - MARGIN, y },
      thickness: 0.8,
      color: COLOR.accent
    });
    y -= 8;
  };

  // ---- Letterhead: logo + organisation title, then Contract / Contractor bands ----
  let logoImage = null;
  try {
    logoImage = await pdf.embedPng(
      Uint8Array.from(atob(logoBase64), (c) => c.charCodeAt(0))
    );
  } catch (error) {
    logoImage = null; // header still renders without the logo
  }

  const LOGO_H = 62;
  const logoW = logoImage ? (logoImage.width / logoImage.height) * LOGO_H : 0;
  if (logoImage) {
    page.drawImage(logoImage, { x: MARGIN, y: y - LOGO_H, width: logoW, height: LOGO_H });
  }
  const titleArea = CONTENT_W - logoW;
  const centerIn = (str, font, size) =>
    MARGIN + logoW + (titleArea - font.widthOfTextAtSize(clean(str), size)) / 2;

  text(orgTitle, centerIn(orgTitle, bold, 20), y - 28, { font: bold, size: 20 });
  text(orgSubtitle, centerIn(orgSubtitle, regular, 10), y - 46, { size: 10 });
  y -= LOGO_H + 8;

  const band = (label, yellow) => {
    const lines = wrapText(label, bold, 11, CONTENT_W - 16);
    const h = lines.length * 14 + 12;
    page.drawRectangle({
      x: MARGIN, y: y - h, width: CONTENT_W, height: h,
      color: yellow ? rgb(1, 1, 0) : rgb(1, 1, 1),
      borderColor: COLOR.ink, borderWidth: 0.8
    });
    lines.forEach((line, li) =>
      text(line, MARGIN + 8, y - 16 - li * 14, { font: yellow ? bold : regular, size: 11 })
    );
    y -= h;
  };

  const contractLabel = [receipt?.contractId, receipt?.contractShortName]
    .filter(Boolean).join(" - ");
  band(`Contract :- ${orDash(contractLabel)}`, true);
  if (receipt?.engineerName) band(`Engineer :- ${receipt.engineerName}`, false);
  const contractorName = receipt?.contractorName || receipt?.createdByName;
  if (contractorName) band(`Contractor :- ${contractorName}`, true);

  // "Part - I" row: document name left, receipt number right
  y -= 14;
  text("Part - I : Material Receipt", MARGIN, y - 4, { font: bold, size: 13 });
  const rcptStr = `Receipt No. : ${orDash(receipt?.receiptId)}`;
  text(rcptStr, PAGE_W - MARGIN - bold.widthOfTextAtSize(clean(rcptStr), 13), y - 4, {
    font: bold, size: 13
  });
  y -= 20;
  text(
    `Status: ${prettyStatus(receipt?.status)}        Generated on: ${new Date().toLocaleString("en-GB")}`,
    MARGIN, y - 6, { size: 8.5, color: COLOR.muted }
  );
  y -= 12;

  // Receipt details (2-column key/value grid)
  sectionHeading("Receipt Details");

  const project = [receipt?.projectId, receipt?.projectName].filter(Boolean).join(" - ");
  const section = [receipt?.sectionId, receipt?.sectionName].filter(Boolean).join(" - ");
  const contract = [receipt?.contractId, receipt?.contractShortName]
    .filter(Boolean)
    .join(" - ");

  const fields = [
    ["Project", project],
    ["Section", section],
    ["Contract", contract],
    ["Source / Supplier", receipt?.sourceSupplier],
    ["Batch / Lot No.", receipt?.batchLotNo],
    ["Invoice No.", receipt?.invoiceNo],
    ["Vehicle / Challan No.", receipt?.vehicleChallanNo],
    ["Date of Delivery", formatDate(receipt?.deliveryDate)],
    ["Place / Chainage", receipt?.placeChainage],
    ["Remarks", receipt?.remarks]
  ];

  const colW = CONTENT_W / 2 - 6;
  for (let i = 0; i < fields.length; i += 2) {
    const pair = fields.slice(i, i + 2).map(([label, value]) => ({
      label,
      lines: wrapText(orDash(value), regular, 9.5, colW)
    }));
    const rowH = Math.max(...pair.map((p) => 12 + p.lines.length * 12)) + 4;
    ensure(rowH);
    pair.forEach((cell, idx) => {
      const x = MARGIN + idx * (colW + 12);
      text(cell.label, x, y - 9, { size: 7.5, color: COLOR.muted });
      cell.lines.forEach((line, li) =>
        text(line, x, y - 21 - li * 12, { size: 9.5 })
      );
    });
    y -= rowH;
  }

  // Table helper
  const drawTable = (columns, rows) => {
    const drawHeader = () => {
      ensure(24);
      page.drawRectangle({
        x: MARGIN,
        y: y - 18,
        width: CONTENT_W,
        height: 18,
        color: COLOR.head
      });
      let x = MARGIN;
      columns.forEach((col) => {
        text(col.label, x + 3, y - 12, { font: bold, size: 8 });
        x += col.w;
      });
      y -= 18;
    };

    drawHeader();

    rows.forEach((row) => {
      const cells = columns.map((col) =>
        wrapText(orDash(row[col.key]), regular, 8, col.w - 6)
      );
      const rowH = Math.max(...cells.map((c) => c.length)) * 10 + 8;

      if (y - rowH < MARGIN) {
        newPage();
        drawHeader();
      }

      let x = MARGIN;
      cells.forEach((lines, ci) => {
        lines.forEach((line, li) =>
          text(line, x + 3, y - 11 - li * 10, { size: 8 })
        );
        x += columns[ci].w;
      });
      y -= rowH;
      page.drawLine({
        start: { x: MARGIN, y },
        end: { x: PAGE_W - MARGIN, y },
        thickness: 0.4,
        color: COLOR.line
      });
    });
  };

  // Material items
  sectionHeading(`Material Details (${items.length} item${items.length === 1 ? "" : "s"})`);

  if (items.length === 0) {
    text("No material items.", MARGIN, y - 10, { size: 9, color: COLOR.muted });
    y -= 16;
  } else {
    drawTable(
      [
        { key: "sr", label: "#", w: 22 },
        { key: "material", label: "Material", w: 100 },
        { key: "spec", label: "Spec / Grade", w: 72 },
        { key: "size", label: "Size / Type", w: 62 },
        { key: "unit", label: "Unit", w: 34 },
        { key: "qty", label: "Qty Recd", w: 46 },
        { key: "verified", label: "Qty Verified", w: 52 },
        { key: "decision", label: "Decision", w: 56 },
        { key: "remarks", label: "Remarks", w: CONTENT_W - 444 }
      ],
      items.map((item, idx) => ({
        sr: idx + 1,
        material: item.materialName || item.materialCode,
        spec: item.gradeSpec,
        size: item.sizeType,
        unit: item.unit,
        qty: item.quantity,
        verified: item.verifiedQuantity,
        decision: prettyStatus(item.itemDecision) === "-" ? "" : prettyStatus(item.itemDecision),
        remarks: [item.remarks, item.engineerItemRemarks && `Engr: ${item.engineerItemRemarks}`]
          .filter(Boolean)
          .join(" | ")
      }))
    );
  }

  // Engineer remarks
  if (receipt?.engineerRemarks) {
    sectionHeading("Engineer Remarks");
    wrapText(receipt.engineerRemarks, regular, 9.5, CONTENT_W).forEach((line) => {
      ensure(13);
      text(line, MARGIN, y - 10, { size: 9.5 });
      y -= 13;
    });
  }

  // Attachment index
  sectionHeading(`Attachments (${attachments.length})`);

  if (attachments.length === 0) {
    text("No attachments uploaded for this receipt.", MARGIN, y - 10, {
      size: 9,
      color: COLOR.muted
    });
    y -= 16;
  } else {
    drawTable(
      [
        { key: "sr", label: "#", w: 22 },
        { key: "docType", label: "Document", w: 150 },
        { key: "fileName", label: "File Name", w: 170 },
        { key: "status", label: "In this PDF", w: CONTENT_W - 342 }
      ],
      attachments.map((a, idx) => ({ sr: idx + 1, ...a }))
    );
  }

  // 3. Append attachments.
  // Every attachment (however many the receipt has) gets a heading page
  // followed by its own pages, then the next heading, and so on.
  const drawHeadingPage = (att, number) => {
    const target = pdf.addPage([PAGE_W, PAGE_H]);
    const midY = PAGE_H / 2 + 40;

    target.drawText(clean(`ATTACHMENT ${number} OF ${attachments.length}`), {
      x: MARGIN, y: midY + 50, size: 11, font: bold, color: COLOR.muted
    });
    wrapText(att.docType || "Document", bold, 26, CONTENT_W).forEach((line, li) =>
      target.drawText(line, {
        x: MARGIN, y: midY + 14 - li * 32, size: 26, font: bold, color: COLOR.accent
      })
    );
    target.drawLine({
      start: { x: MARGIN, y: midY - 20 },
      end: { x: PAGE_W - MARGIN, y: midY - 20 },
      thickness: 1,
      color: COLOR.accent
    });
    const detail = [
      att.fileName && `File: ${att.fileName}`,
      `Material Receipt: ${receipt?.receiptId ?? "-"}`,
      att.kind ? `Pages that follow: ${att.pageCount}` : att.status
    ].filter(Boolean);
    detail.forEach((rawLine, li) =>
      wrapText(rawLine, regular, 11, CONTENT_W).forEach((line, wi) =>
        target.drawText(line, {
          x: MARGIN,
          y: midY - 42 - li * 18 - wi * 14,
          size: 11,
          font: regular,
          color: att.kind || li < detail.length - 1 ? COLOR.ink : COLOR.warn
        })
      )
    );
  };

  for (let i = 0; i < attachments.length; i += 1) {
    const att = attachments[i];
    drawHeadingPage(att, i + 1);
    if (!att.kind) continue;

    const label = clean(
      `Attachment ${i + 1} of ${attachments.length}: ${att.docType}${att.fileName ? ` (${att.fileName})` : ""} - Receipt ${receipt?.receiptId ?? ""}`
    );
    const stamp = (target) =>
      target.drawText(label, {
        x: 10,
        y: 8,
        size: 7,
        font: regular,
        color: COLOR.muted,
        maxWidth: target.getWidth() - 20
      });

    try {
      if (att.kind === "pdf") {
        const copied = await pdf.copyPages(att.source, att.source.getPageIndices());
        copied.forEach((p) => {
          pdf.addPage(p);
          stamp(p);
        });
      } else {
        const image =
          att.kind === "png"
            ? await pdf.embedPng(att.bytes)
            : await pdf.embedJpg(att.bytes);
        const target = pdf.addPage([PAGE_W, PAGE_H]);
        const maxW = PAGE_W - 60;
        const maxH = PAGE_H - 80;
        const scale = Math.min(maxW / image.width, maxH / image.height, 1);
        const w = image.width * scale;
        const h = image.height * scale;
        target.drawImage(image, {
          x: (PAGE_W - w) / 2,
          y: (PAGE_H - h) / 2 + 10,
          width: w,
          height: h
        });
        stamp(target);
      }
    } catch (error) {
      // Copy failed mid-way: add a placeholder page so the problem is visible.
      const target = pdf.addPage([PAGE_W, PAGE_H]);
      target.drawText(clean(`Attachment could not be merged: ${att.docType} (${att.fileName})`), {
        x: MARGIN,
        y: PAGE_H / 2,
        size: 11,
        font: bold,
        color: COLOR.warn
      });
    }
  }

  pdf.setTitle(`Material Receipt ${receipt?.receiptId ?? ""}`);
  pdf.setProducer("SWR PMIS");

  return pdf.save();
}