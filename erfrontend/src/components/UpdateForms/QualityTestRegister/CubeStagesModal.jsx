import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import styles from "./QualityTestRegister.module.css";
import { getTestObligationDetail, saveTestStage } from "../../../api/qualityTestApi";

// Jackson may send LocalDate as [yyyy, m, d]; <input type="date"> needs "yyyy-MM-dd".
const toInputDate = (v) => {
  if (!v) return "";
  if (Array.isArray(v)) return `${v[0]}-${String(v[1]).padStart(2, "0")}-${String(v[2]).padStart(2, "0")}`;
  return String(v).slice(0, 10);
};
const toDisplayDate = (v) => {
  const iso = toInputDate(v);
  if (!iso) return "—";
  const [y, m, d] = iso.split("-");
  return `${d}-${m}-${y}`;
};

function currentUserId() {
  const direct = localStorage.getItem("userId");
  if (direct) return direct;
  for (let i = 0; i < localStorage.length; i++) {
    try {
      const parsed = JSON.parse(localStorage.getItem(localStorage.key(i)));
      if (parsed && typeof parsed === "object" && parsed.userId) return parsed.userId;
    } catch {
      /* not JSON */
    }
  }
  return null;
}

/**
 * Cube Compressive Strength record raised from a concrete RFI: one record,
 * three timed entries (1 / 7 / 28 day). The contractor fills each in as it
 * falls due and saves it row by row; once all three are in, the record goes
 * to the Engineer for review.
 */
export default function CubeStagesModal({ obligationId, onClose, onSubmitted }) {
  const [detail, setDetail] = useState(null);
  const [rows, setRows] = useState({}); // stageId -> { testDate, resultValue, remarks }
  const [loadError, setLoadError] = useState(null);
  const [savingId, setSavingId] = useState(null);
  const [error, setError] = useState(null);

  const hydrate = (data) => {
    setDetail(data);
    const next = {};
    (data.stages || []).forEach((s) => {
      next[s.id] = {
        testDate: toInputDate(s.testDate),
        resultValue: s.resultValue || "",
        remarks: s.remarks || "",
      };
    });
    setRows(next);
  };

  useEffect(() => {
    let active = true;
    getTestObligationDetail(obligationId)
      .then((d) => active && hydrate(d))
      .catch((e) => active && setLoadError(e?.response?.data?.message || "Failed to load test details."));
    return () => {
      active = false;
    };
  }, [obligationId]);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const setField = (id, field, value) =>
    setRows((prev) => ({ ...prev, [id]: { ...prev[id], [field]: value } }));

  const handleSave = async (stage) => {
    setError(null);
    const r = rows[stage.id];
    if (!r.testDate || !r.resultValue.trim()) {
      setError(`${stage.stageLabel}: Test Date and Reported Result are required.`);
      return;
    }
    setSavingId(stage.id);
    try {
      const updated = await saveTestStage(obligationId, stage.id, {
        testDate: r.testDate,
        resultValue: r.resultValue,
        remarks: r.remarks,
        submittedBy: currentUserId(),
      });
      hydrate(updated);
      if (updated.contractorStatus === "SUBMITTED" && onSubmitted) onSubmitted();
    } catch (e) {
      setError(e?.response?.data?.message || `Failed to save the ${stage.stageLabel} result.`);
    } finally {
      setSavingId(null);
    }
  };

  const stages = detail?.stages || [];
  const doneCount = stages.filter((s) => s.status === "SUBMITTED").length;
  const locked =
    detail && (["APPROVED", "NCR_RAISED"].includes(detail.engineerStatus) || detail.canEdit === false);

  return (
    <div className={styles.modalOverlay} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <section className={`${styles.modalContent} ${styles.editModalContent}`} role="dialog" aria-modal="true">
        <header className={styles.editModalHeader}>
          <h2>Cube Compressive Strength Test — 1 / 7 / 28 Day Results</h2>
          <button type="button" className={styles.modalClose} onClick={onClose} aria-label="Close">
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        {!detail && !loadError && <div className={styles.editModalBody}>Loading…</div>}
        {loadError && <div className={styles.editModalBody}>{loadError}</div>}

        {detail && (
          <div className={styles.editModalBody}>
            {error && <span className={styles.fieldError} role="alert">{error}</span>}

            {detail.rfiId && (
              <section className={styles.editSection}>
                <h3>RFI Details</h3>
                <div className={styles.testDetailsGrid}>
                  {[
                    ["RFI No.", detail.rfiNo || "—"],
                    ["RFI Raised On", toDisplayDate(detail.rfiDate)],
                    ["Activity", detail.rfiActivity || "—"],
                    ["Engineer", detail.rfiEngineer || "—"],
                    ["Contractor", detail.rfiContractor || "—"],
                    ["Structure Type / Structure / Component / Element / Chainage From / Chainage To / Layer / RFI Description", detail.rfiLocationDetails || "—"],
                    ["RFI Description", detail.rfiDescription || "—"],
                  ].map(([label, value]) => (
                    <div className={styles.testDetailItem} key={label}>
                      <span>{label}</span>
                      <strong>{value}</strong>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <section className={styles.editSection}>
              <h3>Test Details</h3>
              <div className={styles.testDetailsGrid}>
                {[
                  ["Material", detail.materialName || "—"],
                  ["Test Name", detail.testName],
                  ["Test Method / Standard", detail.testMethodStandard || "—"],
                  ["Acceptance Criteria", detail.acceptanceCriteria || "—"],
                  ["Obligation Basis / Coverage", detail.obligationBasisCoverage || "—"],
                ].map(([label, value]) => (
                  <div className={styles.testDetailItem} key={label}>
                    <span>{label}</span>
                    <strong>{value}</strong>
                  </div>
                ))}
              </div>
            </section>

            <section className={styles.editSection}>
              <h3>Strength Results ({doneCount} of {stages.length} entered)</h3>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ textAlign: "left" }}>
                    <th>Stage</th>
                    <th>Due On</th>
                    <th>Test Date *</th>
                    <th>Reported Result *</th>
                    <th>Remarks</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {stages.map((s) => {
                    const r = rows[s.id] || { testDate: "", resultValue: "", remarks: "" };
                    return (
                      <tr key={s.id} style={{ borderTop: "1px solid #edf0f6" }}>
                        <td><strong>{s.stageLabel}</strong></td>
                        <td>{toDisplayDate(s.dueDate)}</td>
                        <td>
                          <input
                            type="date"
                            value={r.testDate}
                            disabled={locked}
                            onChange={(e) => setField(s.id, "testDate", e.target.value)}
                          />
                        </td>
                        <td>
                          <input
                            type="text"
                            value={r.resultValue}
                            disabled={locked}
                            placeholder="e.g. 14.2 N/mm²"
                            onChange={(e) => setField(s.id, "resultValue", e.target.value)}
                          />
                        </td>
                        <td>
                          <input
                            type="text"
                            value={r.remarks}
                            disabled={locked}
                            onChange={(e) => setField(s.id, "remarks", e.target.value)}
                          />
                        </td>
                        <td>{s.status === "SUBMITTED" ? "Entered" : "Pending"}</td>
                        <td>
                          {!locked && (
                            <button
                              type="button"
                              className="btn btn-primary"
                              disabled={savingId === s.id}
                              onClick={() => handleSave(s)}
                            >
                              {savingId === s.id ? "Saving…" : s.status === "SUBMITTED" ? "Update" : "Save"}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <span className={styles.fieldHint}>
                Enter each result as its test falls due. When all three are entered the record goes to the Engineer for review.
              </span>
            </section>
          </div>
        )}

        <footer className={styles.editModalFooter}>
          <button type="button" className="btn btn-white" onClick={onClose}>Close</button>
        </footer>
      </section>
    </div>
  );
}