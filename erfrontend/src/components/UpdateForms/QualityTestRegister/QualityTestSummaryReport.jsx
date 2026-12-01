import React, { useEffect, useState } from "react";
import { FaFilter, FaPrint, FaFileCsv, FaFilePdf } from "react-icons/fa";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import api from "../../../api/axiosInstance";
import { API_BASE_URL } from "../../../config";
import styles from "./QualityTestSummaryReport.module.css";
import { SWR_LOGO_BASE64 } from "./materialReceiptLogo"; // copy materialReceiptLogo.js next to this file, or fix the path

/** "Summary of Quality Control Tests during <From - To>" — client's report format. */

const toDisplayDate = (iso) => {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return `${d}-${m}-${y}`;
};

// Accepts [yyyy, m, d] (Jackson array) or "yyyy-MM-dd".
const normalizeDate = (value) => {
  if (Array.isArray(value)) {
    const [y, m, d] = value;
    return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  }
  return value || "";
};

const show = (n) => (n === 0 ? "-" : n);

export default function QualityTestSummaryReport() {
  const [projectOptions, setProjectOptions] = useState([]);
  const [contractOptions, setContractOptions] = useState([]);
  const [projectId, setProjectId] = useState("");
  const [contractId, setContractId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [contractorName, setContractorName] = useState("");
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api
      .get(`${API_BASE_URL}/material-receipt/dropdown-projects`)
      .then((res) => res.data?.success && setProjectOptions(res.data.data ?? []))
      .catch((err) => console.error("Error loading projects:", err));
  }, []);

  useEffect(() => {
    setContractId("");
    setContractOptions([]);
    if (!projectId) return;
    api
      .get("/api/quality/test-obligations/contracts", { params: { projectId } })
      .then((res) => setContractOptions(Array.isArray(res.data) ? res.data : []))
      .catch((err) => console.error("Error loading contracts:", err));
  }, [projectId]);

  const selectedProject = projectOptions.find(
    (p) => String(p.projectIdFk) === String(projectId)
  );
  const selectedContract = contractOptions.find(
    (c) => String(c.id) === String(contractId)
  );

  const handleGenerate = async () => {
    if (!contractId || !from || !to) {
      toast.error("Select a contract and the period (From - To).");
      return;
    }
    if (to < from) {
      toast.error("'To' date cannot be before 'From' date.");
      return;
    }
    setLoading(true);
    try {
      const res = await api.get("/api/quality/summary-report", {
        params: {
          contractId,
          from,
          to,
          projectName: selectedProject?.projectName,
          contractShortName: selectedContract?.name,
          contractorName: contractorName || undefined,
        },
      });
      setReport(res.data);
    } catch (err) {
      setReport(null);
      toast.error(err?.response?.data?.message || "Failed to generate the report.");
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setProjectId("");
    setContractId("");
    setFrom("");
    setTo("");
    setContractorName("");
    setReport(null);
  };

  const periodLabel = report
    ? `${toDisplayDate(normalizeDate(report.periodFrom))} - ${toDisplayDate(
        normalizeDate(report.periodTo)
      )}`
    : "";

  const handleCsv = () => {
    if (!report) return;
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = [
      [`Project Name: ${report.projectName ?? ""}`],
      [`Contract Name: ${report.contractShortName ?? ""}`],
      [`Contractor Name: ${report.contractorName ?? ""}`],
      [`Summary of Quality Control Tests during ${periodLabel}`],
      [],
      [
        "Sr No", "Material Description", "Unit", "Frequency of Test",
        "Prev Performed", "Prev Passed", "Prev Failed",
        "This Period Performed", "This Period Passed", "This Period Failed",
        "Cumulative Performed", "Cumulative Passed", "Cumulative Failed",
      ],
    ];
    (report.sections ?? []).forEach((s) => {
      lines.push([s.srNo, s.title]);
      s.rows.forEach((r) =>
        lines.push([
          r.label, r.testName, r.unit, r.frequency,
          r.previous.performed, r.previous.passed, r.previous.failed,
          r.current.performed, r.current.passed, r.current.failed,
          r.cumulative.performed, r.cumulative.passed, r.cumulative.failed,
        ])
      );
    });
    const csv = lines.map((l) => l.map(esc).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `Quality_Control_Tests_Summary_${report.periodFrom ? normalizeDate(report.periodFrom) : ""}_${normalizeDate(report.periodTo)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  // Direct PDF download (A3 landscape) - no print dialog.
  const handlePdf = async () => {
    if (!report) return;
    try {
      const { default: jsPDF } = await import("jspdf");
      const { default: autoTable } = await import("jspdf-autotable");
      const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a3" });

      // ---- Letterhead: logo + title, yellow contract band (same look as the Material Receipt PDF) ----
      const pageW = doc.internal.pageSize.getWidth();
      const left = 10;
      const right = pageW - 10;
      const logoH = 24;
      let logoW = 0;
      try {
        const dataUrl = `data:image/png;base64,${SWR_LOGO_BASE64}`;
        const p = doc.getImageProperties(dataUrl);
        logoW = (p.width / p.height) * logoH;
        doc.addImage(dataUrl, "PNG", left, 8, logoW, logoH);
      } catch (e) {
        logoW = 0; // header still renders without the logo
      }
      const centerX = left + logoW + (right - left - logoW) / 2;
      doc.setTextColor(0);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(22);
      doc.text("Godda-Mahagama Eastern Railway", centerX, 19, { align: "center" });
      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      doc.text("(Ministry of Railways, Government of India)", centerX, 26, { align: "center" });

      let y = 8 + logoH + 5;
      const contractLabel = [report.contractId || contractId, report.contractShortName]
        .filter((v, i, a) => v && a.indexOf(v) === i)
        .join(" - ");
      doc.setFillColor(255, 255, 0);
      doc.setDrawColor(0);
      doc.setLineWidth(0.4);
      doc.rect(left, y, right - left, 9, "FD");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.text(`Contract :- ${contractLabel || "-"}`, left + 3, y + 6);
      y += 16;

      doc.setFontSize(11);
      [
        `Project Name: ${report.projectName || "-"}`,
        `Contractor Name: ${report.contractorName || "-"}`,
        `Summary of Quality Control Tests during ${periodLabel}`,
      ].forEach((line) => {
        doc.text(line, left, y);
        y += 6;
      });

      const n = (v) => (v === 0 ? "-" : String(v));
      const c3 = (c) => [n(c.performed), n(c.passed), n(c.failed)];
      const head = [
        [
          { content: "Sr No", rowSpan: 2 },
          { content: "Material Description", rowSpan: 2 },
          { content: "Unit", rowSpan: 2 },
          { content: "Frequency of Test as per specification / ITP / Manual", rowSpan: 2 },
          { content: "Test Conducted upto Previous Period", colSpan: 3 },
          { content: "Test Conducted in this Period", colSpan: 3 },
          { content: "Cumulative Conducted upto end of the Period", colSpan: 3 },
        ],
        Array.from({ length: 3 }).flatMap(() => ["Performed", "Passed", "Failed"]),
      ];
      const body = [];
      (report.sections ?? []).forEach((s) => {
        body.push([
          { content: s.srNo, styles: { fontStyle: "bold", fillColor: [240, 240, 240] } },
          { content: s.title, colSpan: 12, styles: { fontStyle: "bold", fillColor: [240, 240, 240], halign: "left" } },
        ]);
        s.rows.forEach((r) =>
          body.push([
            r.label,
            { content: r.testName, styles: { halign: "left" } },
            r.unit,
            r.frequency,
            ...c3(r.previous),
            ...c3(r.current),
            ...c3(r.cumulative),
          ])
        );
      });

      autoTable(doc, {
        head,
        body,
        startY: y + 2,
        theme: "grid",
        styles: { fontSize: 8, halign: "center", valign: "middle", lineColor: [0, 0, 0], lineWidth: 0.2, textColor: 0 },
        headStyles: { fillColor: [255, 255, 255], textColor: 0, fontStyle: "bold" },
        margin: { left: 10, right: 10 },
      });

      doc.save(`Quality_Control_Tests_Summary_${normalizeDate(report.periodFrom)}_${normalizeDate(report.periodTo)}.pdf`);
    } catch (err) {
      console.error(err);
      toast.error("Could not create the PDF. Make sure jspdf and jspdf-autotable are installed.");
    }
  };

  const cells = (c) => (
    <>
      <td>{show(c.performed)}</td>
      <td>{show(c.passed)}</td>
      <td>{show(c.failed)}</td>
    </>
  );

  return (
    <div className={styles.container}>
      <div className={`pageHeading ${styles.noPrint}`}>
        <h2>Quality Control Tests Summary</h2>
        {report && (
          <div className={styles.actions}>
            <button className="btn btn-white" onClick={handleCsv}>
              <FaFileCsv /> Download Excel (CSV)
            </button>
            <button className="btn btn-primary" onClick={handlePdf}>
              <FaFilePdf /> Download PDF
            </button>
            <button className="btn btn-white" onClick={() => window.print()}>
              <FaPrint /> Print
            </button>
          </div>
        )}
      </div>

      <div className={`${styles.filterCard} ${styles.noPrint}`}>
        <div className="filterRow">
          <div className="filterOptions">
            <label>Select Project</label>
            <select value={projectId} onChange={(e) => setProjectId(e.target.value)}>
              <option value="">Select Project</option>
              {projectOptions.map((p) => (
                <option key={p.projectIdFk} value={p.projectIdFk}>
                  {`${p.projectIdFk}- ${p.projectName}`}
                </option>
              ))}
            </select>
          </div>

          <div className="filterOptions">
            <label>Select Contract</label>
            <select
              value={contractId}
              onChange={(e) => setContractId(e.target.value)}
              disabled={!projectId}
            >
              <option value="">Select Contract</option>
              {contractOptions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name && c.name !== c.id ? `${c.id}- ${c.name}` : c.id}
                </option>
              ))}
            </select>
          </div>

          <div className="filterOptions">
            <label>From</label>
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>

          <div className="filterOptions">
            <label>To</label>
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>

          <div className="filterOptions">
            <label>Contractor Name</label>
            <input
              type="text"
              value={contractorName}
              onChange={(e) => setContractorName(e.target.value)}
              placeholder=""
            />
          </div>

          <button className="btn btn-primary" onClick={handleGenerate} disabled={loading}>
            {loading ? "Generating..." : "Generate"}
          </button>
          <button type="button" className="btn btn-2 btn-primary" onClick={handleClear}>
            <FaFilter /> <span>Clear</span>
          </button>
        </div>
      </div>

      {report && (
        <div className={styles.report}>
          <p className={styles.heading}>Project Name: {report.projectName || "-"}</p>
          <p className={styles.heading}>Contract Name: {report.contractShortName || "-"}</p>
          <p className={styles.heading}>Contractor Name: {report.contractorName || "-"}</p>
          <p className={styles.heading}>Summary of Quality Control Tests during {periodLabel}</p>

          <table className={styles.table}>
            <thead>
              <tr>
                <th rowSpan="2">Sr No</th>
                <th rowSpan="2">Material Description</th>
                <th rowSpan="2">Unit</th>
                <th rowSpan="2">Frequency of Test as per specification / ITP / Manual</th>
                <th colSpan="3">Test Conducted upto Previous Period</th>
                <th colSpan="3">Test Conducted in this Period</th>
                <th colSpan="3">Cumulative Conducted upto end of the Period</th>
              </tr>
              <tr>
                {[0, 1, 2].map((i) => (
                  <React.Fragment key={i}>
                    <th>Performed</th>
                    <th>Passed</th>
                    <th>Failed</th>
                  </React.Fragment>
                ))}
              </tr>
            </thead>
            <tbody>
              {(report.sections ?? []).length === 0 ? (
                <tr>
                  <td colSpan="13">No tests configured.</td>
                </tr>
              ) : (
                report.sections.map((s) => (
                  <React.Fragment key={s.srNo}>
                    <tr className={styles.sectionRow}>
                      <td>{s.srNo}</td>
                      <td colSpan="12">{s.title}</td>
                    </tr>
                    {s.rows.map((r) => (
                      <tr key={`${s.srNo}-${r.label}`}>
                        <td>{r.label}</td>
                        <td className={styles.left}>{r.testName}</td>
                        <td>{r.unit}</td>
                        <td>{r.frequency}</td>
                        {cells(r.previous)}
                        {cells(r.current)}
                        {cells(r.cumulative)}
                      </tr>
                    ))}
                  </React.Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      <ToastContainer position="top-right" autoClose={4000} newestOnTop closeOnClick pauseOnHover />
    </div>
  );
}