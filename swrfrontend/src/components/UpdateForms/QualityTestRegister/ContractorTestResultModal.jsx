import React, { useEffect, useRef, useState } from "react";
import { CloudUpload, X, FileText, FileImage } from "lucide-react";
import styles from "./QualityTestRegister.module.css";
import {
  getTestObligationDetail,
  submitTestResult,
  uploadTestAttachment,
  deleteTestAttachment,
} from "../../../api/qualityTestApi";

// Handles a date coming back as [yyyy, m, d] (Jackson LocalDate serialized
// as an array — JavaTimeModule not registered on the backend) and converts
// it to the "yyyy-MM-dd" string <input type="date"> actually requires.
// Same pattern already used for requiredByDate in the register grid.
function toDateInputValue(value) {
  if (!value) return "";
  if (Array.isArray(value)) {
    const [y, m, d] = value;
    return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  }
  if (typeof value === "string") return value.slice(0, 10);
  return "";
}

// "Overall Status" (Pass/Fail/Conditional Pass) has no dedicated database
// column — it's folded into contractorRemarks as a "[STATUS]" prefix on
// submit (see handleSubmit below). This pulls it back out on reopen so the
// matching radio button re-checks and the remarks textarea shows just the
// actual remarks, not the raw tag.
const STATUS_PREFIX_PATTERN = /^\[(PASS|FAIL|CONDITIONAL-PASS)\]\s*/i;

function parseStoredRemarks(remarks) {
  const match = STATUS_PREFIX_PATTERN.exec(remarks || "");
  if (!match) {
    return { overallStatus: "", remarks: remarks || "" };
  }
  return {
    overallStatus: match[1].toLowerCase(),
    remarks: remarks.slice(match[0].length),
  };
}


/**
 * currentUserId: whoever is logged in as the submitting contractor.
 * TODO confirm the real localStorage key this app uses for the logged-in
 * user's id — "userId" is a best guess (matching the "userRoleNameFk"
 * pattern already used in MaterialReceipts.jsx).
 */
/**
 * Best-effort lookup for the logged-in user's id. Tries a flat "userId" key
 * first (matching the "userRoleNameFk" pattern used elsewhere in this app);
 * if that's not how this app actually stores it, falls back to scanning all
 * localStorage entries for a JSON blob with a "userId" property (matching
 * the {userId, userName, userRoleNameFk, ...} object shape confirmed in
 * DevTools for a contractor session).
 * TODO: replace this with a direct localStorage.getItem("<real key>") once
 * confirmed, and delete the scan fallback — it's a stopgap, not the right
 * long-term approach.
 */
function getCurrentUserId() {
  const direct = localStorage.getItem("userId");
  if (direct) return direct;

  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    const raw = localStorage.getItem(key);
    if (!raw) continue;
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && parsed.userId) {
        return parsed.userId;
      }
    } catch {
      // not JSON, skip
    }
  }
  return null;
}

export default function ContractorTestResultModal({ obligationId, onClose, onSubmitted }) {
  const currentUserId = getCurrentUserId();

  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [testDate, setTestDate] = useState("");
  const [finalResult, setFinalResult] = useState("");
  const [contractorRemarks, setContractorRemarks] = useState("");
  const [overallStatus, setOverallStatus] = useState("");

  const [uploadedAttachments, setUploadedAttachments] = useState([]);
  const [uploading, setUploading] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);
    getTestObligationDetail(obligationId)
      .then((data) => {
        if (!active) return;
        setDetail(data);
        setTestDate(toDateInputValue(data.testDate));
        setFinalResult(data.finalResult || "");
        const parsed = parseStoredRemarks(data.contractorRemarks);
        setContractorRemarks(parsed.remarks);
        setOverallStatus(parsed.overallStatus);
        setUploadedAttachments(data.attachments || []);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(err?.response?.data?.message || "Failed to load test details.");
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [obligationId]);

  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [onClose]);

  const handleBackdropClick = (event) => {
    if (event.target === event.currentTarget) onClose();
  };

  // Uploads immediately on selection/drop — no separate "confirm upload"
  // step to forget, since that two-step flow was causing submits with an
  // empty attachmentPaths even after a file was picked.
  const uploadFiles = async (files) => {
    const fileList = Array.from(files);
    if (fileList.length === 0) return;
    setUploading(true);
    setError(null);
    try {
      for (const file of fileList) {
        const result = await uploadTestAttachment(obligationId, file, currentUserId);
        // Some endpoints in this app wrap the payload as { success, data },
        // others return the object directly — handle both rather than
        // assume one shape.
        const attachment = result?.data ?? result;
        setUploadedAttachments((prev) => [...prev, attachment]);
      }
    } catch (err) {
      console.error("Attachment upload failed:", err);
      setError(err?.response?.data?.message || "Failed to upload one or more attachments.");
    } finally {
      setUploading(false);
    }
  };

  const [deletingId, setDeletingId] = useState(null);

  const handleDeleteAttachment = async (attachmentId) => {
    setDeletingId(attachmentId);
    setError(null);
    try {
      await deleteTestAttachment(obligationId, attachmentId);
      setUploadedAttachments((prev) => prev.filter((a) => a.id !== attachmentId));
    } catch (err) {
      console.error("Failed to delete attachment:", err);
      setError(err?.response?.data?.message || "Failed to remove the attachment.");
    } finally {
      setDeletingId(null);
    }
  };

  const handleDrop = (event) => {
    event.preventDefault();
    if (event.dataTransfer.files?.length) {
      uploadFiles(event.dataTransfer.files);
    }
  };

  const handleSubmit = async () => {
    setError(null);
    if (!testDate || !finalResult.trim()) {
      setError("Test Date and Reported Result are required.");
      return;
    }
    if (!overallStatus) {
      setError("Select an Overall Status.");
      return;
    }
    if (uploading) {
      setError("Please wait for the attachment to finish uploading.");
      return;
    }
    // NOTE: attachment requirement relaxed to optional — the original
    // static mockup had a "*" next to Attachments, but that hasn't been
    // confirmed as a real backend/business rule. Re-add this check if
    // attachments should actually be mandatory:
    // if (uploadedAttachments.length === 0) {
    //   setError("At least one attachment (test report) is required.");
    //   return;
    // }

    setSubmitting(true);
    try {
      await submitTestResult(obligationId, {
        testDate,
        finalResult,
        // NOTE: overallStatus (pass/fail/conditional-pass) has no dedicated
        // column on TestObligation today — folding it into contractorRemarks
        // so it isn't silently dropped. Confirm with your backend team
        // whether this needs its own field.
        contractorRemarks: `[${overallStatus.toUpperCase()}] ${contractorRemarks}`.trim(),
        submittedBy: currentUserId,
        attachmentPaths: uploadedAttachments.map((a) => a.filePath),
      });
      onSubmitted ? onSubmitted() : onClose();
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to submit the test result.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.modalOverlay} onMouseDown={handleBackdropClick}>
      <section
        className={`${styles.modalContent} ${styles.editModalContent}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="contractor-test-result-title"
      >
        <header className={styles.editModalHeader}>
          <h2 id="contractor-test-result-title">Update Test Result</h2>
          <button
            type="button"
            className={styles.modalClose}
            onClick={onClose}
            aria-label="Close Update Test Result"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        {loading && <div className={styles.editModalBody}>Loading…</div>}
        {!loading && loadError && <div className={styles.editModalBody}>{loadError}</div>}

        {!loading && !loadError && detail && (
          <>
            <div className={styles.editModalBody}>
              {error && <span className={styles.fieldError} role="alert">{error}</span>}

              <section className={styles.editSection} aria-labelledby="contractor-test-details">
                <h3 id="contractor-test-details">Test Details</h3>
                <div className={styles.testDetailsGrid}>
                  {[
                    ["Material", detail.materialName || "—"],
                    ["Batch / Lot No.", detail.batchLotNo || "—"],
                    ["Test Name", detail.testName],
                    ["Test Method / Standard", detail.testMethodStandard || "—"],
                    ["Acceptance Criteria", detail.acceptanceCriteria || "—"],
                  ].map(([label, value]) => (
                    <div className={styles.testDetailItem} key={label}>
                      <span>{label}</span>
                      <strong>{value}</strong>
                    </div>
                  ))}
                </div>
              </section>

              <section className={styles.editSection} aria-labelledby="contractor-test-result">
                <h3 id="contractor-test-result">Test Result</h3>
                <div className={styles.editFormGrid}>
                  <div className={styles.formGroup}>
                    <label htmlFor="contractor-test-date">
                      Test Date <span className={styles.requiredMark}>*</span>
                    </label>
                    <input
                      id="contractor-test-date"
                      type="date"
                      value={testDate}
                      onChange={(e) => setTestDate(e.target.value)}
                    />
                  </div>

                  <div className={`${styles.formGroup} ${styles.reportedResultField}`}>
                    <label htmlFor="contractor-reported-result">
                      Reported Result <span className={styles.requiredMark}>*</span>
                    </label>
                    <input
                      id="contractor-reported-result"
                      type="text"
                      value={finalResult}
                      onChange={(e) => setFinalResult(e.target.value)}
                      placeholder="Enter result"
                    />
                    <span className={styles.fieldHint}>
                      Enter the final result as per test report (e.g., 12.5%, 2.65 etc.).
                    </span>
                  </div>
                </div>

                <div className={styles.contractorResultBottomRow}>
                  <fieldset className={styles.statusFieldset}>
                    <legend>
                      Overall Status <span className={styles.requiredMark}>*</span>
                    </legend>
                    <div className={styles.statusRadioGroup}>
                      <label className={`${styles.statusRadioOption} ${styles.statusPass}`}>
                        <input
                          type="radio"
                          name="contractor-overall-status"
                          value="pass"
                          checked={overallStatus === "pass"}
                          onChange={(e) => setOverallStatus(e.target.value)}
                        />
                        <span>Pass</span>
                      </label>
                      <label className={`${styles.statusRadioOption} ${styles.statusFail}`}>
                        <input
                          type="radio"
                          name="contractor-overall-status"
                          value="fail"
                          checked={overallStatus === "fail"}
                          onChange={(e) => setOverallStatus(e.target.value)}
                        />
                        <span>Fail</span>
                      </label>
                      <label className={`${styles.statusRadioOption} ${styles.statusConditional}`}>
                        <input
                          type="radio"
                          name="contractor-overall-status"
                          value="conditional-pass"
                          checked={overallStatus === "conditional-pass"}
                          onChange={(e) => setOverallStatus(e.target.value)}
                        />
                        <span>Conditional Pass</span>
                      </label>
                    </div>
                  </fieldset>

                  <div className={styles.formGroup}>
                    <label htmlFor="contractor-remarks">Remarks</label>
                    <div className={styles.textareaWrapper}>
                      <textarea
                        id="contractor-remarks"
                        value={contractorRemarks}
                        onChange={(e) => setContractorRemarks(e.target.value)}
                        placeholder="Enter remarks (if any)"
                        maxLength="250"
                      />
                      <span className={styles.characterCounter}>{contractorRemarks.length}/250</span>
                    </div>
                  </div>
                </div>
              </section>

              <section className={styles.editSection} aria-labelledby="contractor-attachments">
                <h3 id="contractor-attachments">
                  Attachments <span className={styles.requiredMark}>*</span>
                </h3>
                <p className={styles.attachmentLabel}>Upload Test Report</p>
                <div
                  className={styles.staticDropZone}
                  aria-label="Upload test report area"
                  onClick={() => !uploading && fileInputRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={handleDrop}
                  role="button"
                  tabIndex={0}
                >
                  <CloudUpload size={24} aria-hidden="true" />
                  <strong>{uploading ? "Uploading…" : "Click to upload or drag and drop"}</strong>
                  <span>Images, video, PDF, Excel, Word</span>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  hidden
                  disabled={uploading}
                  onChange={(e) => {
                    if (e.target.files?.length) uploadFiles(e.target.files);
                    e.target.value = "";
                  }}
                />

                {uploadedAttachments.length > 0 && (
                  <div className={styles.submittedAttachmentList}>
                    {uploadedAttachments.map((a, i) => {
                      const isImage = /\.(png|jpe?g|gif|webp)$/i.test(a.fileName || a.filePath || "");
                      return (
                        <div
                          key={a.id ?? i}
                          className={styles.submittedAttachmentCard}
                          style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}
                        >
                          <a
                            href={`${process.env.PUBLIC_URL}${a.filePath}`}
                            target="_blank"
                            rel="noreferrer"
                            style={{ display: "flex", alignItems: "center", gap: 8, textDecoration: "none", color: "inherit", overflow: "hidden" }}
                          >
                            {isImage ? (
                              <FileImage className={styles.imageIcon} size={20} aria-hidden="true" />
                            ) : (
                              <FileText className={styles.pdfIcon} size={20} aria-hidden="true" />
                            )}
                            <div>
                              <strong>{a.fileName || a.filePath?.split("/").pop()}</strong>
                            </div>
                          </a>
                          {detail?.engineerStatus === "PENDING" && (
                            <button
                              type="button"
                              onClick={() => handleDeleteAttachment(a.id)}
                              disabled={deletingId === a.id}
                              title="Remove this attachment"
                              aria-label={`Remove ${a.fileName}`}
                              style={{ background: "none", border: "none", cursor: "pointer", color: "#b3261e", padding: 4 }}
                            >
                              <X size={16} aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>

            <footer className={styles.editModalFooter}>
              <button type="button" className="btn btn-white" onClick={onClose}>
                Cancel
              </button>
              <button type="button" className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>
                {submitting ? "Submitting…" : "Save & Submit"}
              </button>
            </footer>
          </>
        )}
      </section>
    </div>
  );
}