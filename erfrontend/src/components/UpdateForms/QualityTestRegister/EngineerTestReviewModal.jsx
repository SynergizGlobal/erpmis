import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { CloudUpload, Download, FileImage, FileText, Info, Trash2, X } from "lucide-react";
import styles from "./QualityTestRegister.module.css";
import {
  getEngineerTestReviewSchema
} from "./EngineerTestReviewModal.schema";
import { getTestObligationDetail, reviewTestResult } from "../../../api/qualityTestApi";

const NCR_SEVERITIES = { NCR: ["Critical", "Major", "Minor", "Moderate"], Observation: ["Moderate", "Minor"] };

// Handles a date coming back as [yyyy, m, d] (Jackson LocalDate serialized
// as an array — JavaTimeModule not registered on the backend). Display-only
// here (this field is read-only reference data, not an editable input).
function formatDisplayDate(value) {
  if (!value) return "—";
  if (Array.isArray(value)) {
    const [y, m, d] = value;
    return `${String(d).padStart(2, "0")}-${String(m).padStart(2, "0")}-${y}`;
  }
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) {
    const [y, m, d] = value.slice(0, 10).split("-");
    return `${d}-${m}-${y}`;
  }
  return value;
}

// For an editable <input type="date">, which requires exactly "yyyy-MM-dd" —
// different format than formatDisplayDate above.
function toDateInputValue(value) {
  if (!value) return "";
  if (Array.isArray(value)) {
    const [y, m, d] = value;
    return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  }
  if (typeof value === "string") return value.slice(0, 10);
  return "";
}

const getErrorProps = (error, errorId) => ({
  "aria-invalid": Boolean(error),
  "aria-describedby": error ? errorId : undefined
});

function FieldError({ error, id }) {
  if (!error) return null;
  return <span id={id} className={styles.fieldError} role="alert">{error.message}</span>;
}

/**
 * currentUserId / currentUserName: whoever is logged in as the reviewing
 * engineer. TODO confirm the real localStorage keys / auth context this app
 * uses for the logged-in user's id and display name — this currently reads
 * "userId" and "userName" as a best guess (matching the "userRoleNameFk"
 * pattern already used in MaterialReceipts.jsx), and needs correcting if
 * those aren't the real keys.
 */
/**
 * Best-effort lookup for the logged-in user's id/name. Tries flat "userId"/
 * "userName" keys first (matching the "userRoleNameFk" pattern used
 * elsewhere in this app); if that's not how this app actually stores it,
 * falls back to scanning all localStorage entries for a JSON blob with
 * userId/userName properties (matching the {userId, userName,
 * userRoleNameFk, ...} object shape confirmed in DevTools for a contractor
 * session — the engineer session almost certainly uses the same shape).
 * TODO: replace this with direct localStorage.getItem("<real key>") calls
 * once confirmed, and delete the scan fallback — it's a stopgap, not the
 * right long-term approach.
 */
function getCurrentUser() {
  const directId = localStorage.getItem("userId");
  if (directId) {
    return { id: directId, name: localStorage.getItem("userName") || "You" };
  }

  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    const raw = localStorage.getItem(key);
    if (!raw) continue;
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && parsed.userId) {
        return { id: parsed.userId, name: parsed.userName || "You" };
      }
    } catch {
      // not JSON, skip
    }
  }
  return { id: null, name: "You" };
}

export default function EngineerTestReviewModal({ obligationId, onClose, onReviewed }) {
  const { id: currentUserId, name: currentUserName } = getCurrentUser();

  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [ncrFile, setNcrFile] = useState(null);
  const ncrFileInputRef = useRef(null);

  const [postSubmissionView, setPostSubmissionView] = useState(null);
  const activePhase = postSubmissionView ?? "initial";
  const validationSchema = useMemo(
    () => getEngineerTestReviewSchema(activePhase),
    [activePhase]
  );
  const resolver = useMemo(() => zodResolver(validationSchema), [validationSchema]);
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    clearErrors,
    formState: { errors }
  } = useForm({
    resolver,
    defaultValues: {
      reviewDate: "",
      reviewedBy: currentUserName,
      reviewComments: "",
      decision: "approve",
      returnComments: "",
      returnContractorAction: "",
      ncrType: "NCR",
      ncrSeverity: "Major",
      ncrComments: "",
      ncrContractorAction: ""
    },
    mode: "onSubmit",
    reValidateMode: "onChange",
    shouldFocusError: true
  });

  const decision = watch("decision");
  const ncrType = watch("ncrType");
  const reviewDate = watch("reviewDate");
  const reviewComments = watch("reviewComments") || "";
  const returnComments = watch("returnComments") || "";
  const returnContractorAction = watch("returnContractorAction") || "";
  const ncrComments = watch("ncrComments") || "";
  const ncrContractorAction = watch("ncrContractorAction") || "";
  const ncrTypeField = register("ncrType");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);
    getTestObligationDetail(obligationId)
      .then((data) => {
        if (active) {
          setDetail(data);
          setLoading(false);
          // Prefill with the previously submitted review, if this obligation
          // has already been through a review cycle (e.g. reopening a
          // Returned or NCR Raised item) — otherwise these stay blank for a
          // brand-new review, as react-hook-form's defaultValues already do.
          if (data.reviewDate) setValue("reviewDate", toDateInputValue(data.reviewDate));
          if (data.reviewComments) setValue("reviewComments", data.reviewComments);
        }
      })
      .catch((err) => {
        if (active) {
          setLoadError(err?.response?.data?.message || "Failed to load test details.");
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [obligationId]);

  const handleClose = useCallback(() => onClose(), [onClose]);

  useEffect(() => {
    const handleEscape = (event) => event.key === "Escape" && handleClose();
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [handleClose]);

  const handleBackdropClick = (event) => {
    if (event.target === event.currentTarget) handleClose();
  };

  const handleNcrTypeChange = (event) => {
    ncrTypeField.onChange(event);
    const type = event.target.value;
    setValue("ncrSeverity", type === "NCR" ? "Major" : "Moderate", { shouldValidate: true });
    clearErrors("ncrSeverity");
  };

  const handleNcrFileChange = (event) => {
    setNcrFile(event.target.files?.[0] || null);
    event.target.value = "";
  };

  const removeNcrFile = () => {
    setNcrFile(null);
  };

  const submitReview = async (payload, file = null) => {
    setSubmitError(null);
    setSubmitting(true);
    try {
      await reviewTestResult(obligationId, payload, file);
      onReviewed ? onReviewed() : handleClose();
    } catch (err) {
      setSubmitError(err?.response?.data?.message || "Failed to submit the review.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleValidSubmit = async (formValues) => {
    if (activePhase === "initial") {
      if (decision === "approve") {
        await submitReview({
          reviewDate: formValues.reviewDate,
          reviewedBy: currentUserId,
          reviewComments: formValues.reviewComments,
          decision: "APPROVE",
        });
        return;
      }

      clearErrors();
      setPostSubmissionView(decision);
      return;
    }

    if (postSubmissionView === "return") {
      // NOTE: the backend's reviewTestResult only has one free-text
      // reviewComments field for a RETURN decision — "Action Required From
      // Contractor" has no dedicated column, so it's appended here rather
      // than silently dropped. Flag to your backend team if this should be
      // its own field on TestObligation.
      await submitReview({
        reviewDate,
        reviewedBy: currentUserId,
        reviewComments: `${formValues.returnComments}\n\nAction required from contractor: ${formValues.returnContractorAction}`,
        decision: "RETURN_FOR_CORRECTION",
      });
      return;
    }

    if (postSubmissionView === "ncr") {
      // NOTE: the backend's RAISE_NCR payload also expects
      // applicableRequirement and location (mandatory server-side for an
      // NCR type) which this simplified UI doesn't collect — sending
      // "N/A" as a placeholder so the request doesn't fail validation.
      // Confirm with your team whether this screen should collect those.
      await submitReview({
        reviewDate,
        reviewedBy: currentUserId,
        reviewComments: formValues.ncrComments,
        decision: "RAISE_NCR",
        ncrDescription: formValues.ncrComments,
        ncrType: formValues.ncrType === "NCR" ? "NCR" : "OBSERVATION",
        severity: formValues.ncrSeverity.toUpperCase(),
        applicableRequirement: "N/A",
        location: "N/A",
        correctiveActionRequired: formValues.ncrContractorAction,
      }, ncrFile);
      return;
    }
  };

  const renderReturnContent = () => (
    <div className={`${styles.editModalBody} ${styles.postSubmissionBody}`}>
      {submitError && <span className={styles.fieldError} role="alert">{submitError}</span>}
      <div className={styles.formGroup}>
        <label htmlFor="return-review-comments">Review Comments (Reason for return) <span className={styles.requiredMark}>*</span></label>
        <div className={styles.textareaWrapper}>
          <textarea id="return-review-comments" placeholder="Enter review comments" maxLength="250" className={errors.returnComments ? styles.invalidControl : ""} {...register("returnComments")} {...getErrorProps(errors.returnComments, "return-review-comments-error")} />
          <span className={styles.characterCounter}>{returnComments.length}/250</span>
        </div>
        <FieldError error={errors.returnComments} id="return-review-comments-error" />
      </div>
      <div className={styles.formGroup}>
        <label htmlFor="return-contractor-action">Action Required From Contractor <span className={styles.requiredMark}>*</span></label>
        <div className={styles.textareaWrapper}>
          <textarea id="return-contractor-action" placeholder="Enter action required from contractor" maxLength="250" className={errors.returnContractorAction ? styles.invalidControl : ""} {...register("returnContractorAction")} {...getErrorProps(errors.returnContractorAction, "return-contractor-action-error")} />
          <span className={styles.characterCounter}>{returnContractorAction.length}/250</span>
        </div>
        <FieldError error={errors.returnContractorAction} id="return-contractor-action-error" />
      </div>
      <p className={styles.postSubmissionInfo}><Info size={16} aria-hidden="true" />The test will be marked as “Returned for Correction”. Contractor will be notified to make the required corrections and re-submit. It will be available again under their “Pending Tests”.</p>
    </div>
  );

  const renderNcrContent = () => (
    <div className={`${styles.editModalBody} ${styles.postSubmissionBody}`}>
      {submitError && <span className={styles.fieldError} role="alert">{submitError}</span>}
      <div className={styles.postSubmissionSelectGrid}>
        <div className={styles.formGroup}>
          <label htmlFor="ncr-type">Type <span className={styles.requiredMark}>*</span></label>
          <select id="ncr-type" className={errors.ncrType ? styles.invalidControl : ""} {...ncrTypeField} onChange={handleNcrTypeChange} {...getErrorProps(errors.ncrType, "ncr-type-error")}><option value="NCR">NCR</option><option value="Observation">Observation</option></select>
          <FieldError error={errors.ncrType} id="ncr-type-error" />
        </div>
        <div className={styles.formGroup}>
          <label htmlFor="ncr-severity">Severity <span className={styles.requiredMark}>*</span></label>
          <select id="ncr-severity" className={errors.ncrSeverity ? styles.invalidControl : ""} {...register("ncrSeverity")} {...getErrorProps(errors.ncrSeverity, "ncr-severity-error")}>
            {NCR_SEVERITIES[ncrType].map((severity) => <option key={severity} value={severity}>{severity}</option>)}
          </select>
          <FieldError error={errors.ncrSeverity} id="ncr-severity-error" />
        </div>
      </div>
      <div className={styles.formGroup}>
        <label htmlFor="ncr-review-comments">Review Comments / Observation <span className={styles.requiredMark}>*</span></label>
        <div className={styles.textareaWrapper}>
          <textarea id="ncr-review-comments" placeholder="Enter review comments or observation" maxLength="250" className={errors.ncrComments ? styles.invalidControl : ""} {...register("ncrComments")} {...getErrorProps(errors.ncrComments, "ncr-review-comments-error")} />
          <span className={styles.characterCounter}>{ncrComments.length}/250</span>
        </div>
        <FieldError error={errors.ncrComments} id="ncr-review-comments-error" />
      </div>
      <div className={styles.formGroup}>
        <label htmlFor="ncr-contractor-action">Action Required From Contractor <span className={styles.requiredMark}>*</span></label>
        <div className={styles.textareaWrapper}>
          <textarea id="ncr-contractor-action" placeholder="Enter action required from contractor" maxLength="250" className={errors.ncrContractorAction ? styles.invalidControl : ""} {...register("ncrContractorAction")} {...getErrorProps(errors.ncrContractorAction, "ncr-contractor-action-error")} />
          <span className={styles.characterCounter}>{ncrContractorAction.length}/250</span>
        </div>
        <FieldError error={errors.ncrContractorAction} id="ncr-contractor-action-error" />
      </div>
      <div className={styles.formGroup}>
        <label>Upload Supporting Document <span>(Optional — one file)</span></label>
        <div
          className={styles.postSubmissionUpload}
          role="button"
          tabIndex={0}
          onClick={() => ncrFileInputRef.current?.click()}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              ncrFileInputRef.current?.click();
            }
          }}
        >
          <CloudUpload size={24} aria-hidden="true" />
          <strong>Click to upload</strong>
          <span>Images, video, PDF, Excel, Word</span>
        </div>
        <input
          ref={ncrFileInputRef}
          className={styles.fileInput}
          type="file"
          onChange={handleNcrFileChange}
        />
        {ncrFile && (
          <div className={styles.ncrSelectedFile}>
            <div className={styles.submittedAttachmentCard}>
              <div>
                <strong>{ncrFile.name}</strong>
              </div>
              <button
                type="button"
                className={styles.attachmentRemoveButton}
                onClick={removeNcrFile}
                aria-label={`Remove ${ncrFile.name}`}
                title={`Remove ${ncrFile.name}`}
              >
                <Trash2 size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>
      <p className={styles.postSubmissionInfo}><Info size={16} aria-hidden="true" />An NCR/Observation will be raised. Contractor will be notified. The item will be tracked under the NCR module till closure.</p>
    </div>
  );

  const renderInitialContent = () => (
    <div className={styles.editModalBody}>
      {submitError && <span className={styles.fieldError} role="alert">{submitError}</span>}

      <section className={styles.editSection} aria-labelledby="engineer-test-details">
        <h3 id="engineer-test-details"><span>1.</span> Test Details</h3>
        <div className={styles.testDetailsGrid}>
          {[
            ["Material", detail.materialName || "—"],
            ["Batch / Lot No.", detail.batchLotNo || "—"],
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

      <section className={styles.editSection} aria-labelledby="contractor-submitted-details">
        <h3 id="contractor-submitted-details"><span>2.</span> Contractor Submitted Details</h3>
        <div className={styles.submittedDetailsGrid}>
          {[
            ["Test Date", formatDisplayDate(detail.testDate)],
            ["Reported Result", detail.finalResult || "—"],
            ["Submitted On", formatDisplayDate(detail.submittedOn)],
            ["Remarks", detail.contractorRemarks || "—"],
          ].map(([label, value]) => (
            <div className={styles.submittedDetailItem} key={label}>
              <span>{label}</span>
              <strong>{value}</strong>
            </div>
          ))}
        </div>
      </section>

      <section className={styles.editSection} aria-labelledby="submitted-attachments">
        <h3 id="submitted-attachments"><span>3.</span> Submitted Attachments</h3>
        <div className={styles.submittedAttachmentList}>
          {detail.attachments && detail.attachments.length > 0 ? (
            detail.attachments.map((attachment) => {
              const isImage = /\.(png|jpe?g|gif|webp)$/i.test(attachment.fileName || "");
              return (
                <a
                  key={attachment.id}
                  className={styles.submittedAttachmentCard}
                  href={`${process.env.PUBLIC_URL}${attachment.filePath}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  {isImage ? (
                    <FileImage className={styles.imageIcon} size={25} aria-hidden="true" />
                  ) : (
                    <FileText className={styles.pdfIcon} size={25} aria-hidden="true" />
                  )}
                  <div>
                    <strong>{attachment.fileName}</strong>
                  </div>
                  <Download size={18} aria-hidden="true" />
                </a>
              );
            })
          ) : (
            <div>No attachments</div>
          )}
        </div>
      </section>

      <section className={styles.editSection} aria-labelledby="engineer-review">
        <h3 id="engineer-review"><span>4.</span> Engineer Review</h3>
        <div className={styles.editFormGrid}>
          <div className={styles.formGroup}>
            <label htmlFor="engineer-review-date">Review Date <span className={styles.requiredMark}>*</span></label>
            <input id="engineer-review-date" type="date" className={errors.reviewDate ? styles.invalidControl : ""} {...register("reviewDate")} {...getErrorProps(errors.reviewDate, "engineer-review-date-error")} />
            <FieldError error={errors.reviewDate} id="engineer-review-date-error" />
          </div>
          <div className={styles.formGroup}>
            <label htmlFor="engineer-reviewed-by">Reviewed By</label>
            <input id="engineer-reviewed-by" type="text" value={currentUserName} disabled />
          </div>
          <div className={`${styles.formGroup} ${styles.reviewCommentsField}`}>
            <label htmlFor="engineer-review-comments">Review Comments <span className={styles.requiredMark}>*</span></label>
            <div className={styles.textareaWrapper}>
              <textarea id="engineer-review-comments" placeholder="Enter review comments" maxLength="250" className={errors.reviewComments ? styles.invalidControl : ""} {...register("reviewComments")} {...getErrorProps(errors.reviewComments, "engineer-review-comments-error")} />
              <span className={styles.characterCounter}>{reviewComments.length}/250</span>
            </div>
            <FieldError error={errors.reviewComments} id="engineer-review-comments-error" />
          </div>
        </div>
        <fieldset className={styles.statusFieldset} aria-describedby={errors.decision ? "engineer-decision-error" : undefined}>
          <legend>Engineer Decision <span className={styles.requiredMark}>*</span></legend>
          <div className={styles.statusRadioGroup}>
            <label className={`${styles.statusRadioOption} ${styles.statusPass}`}><input type="radio" value="approve" {...register("decision")} /><span>Approve</span></label>
            <label className={`${styles.statusRadioOption} ${styles.statusConditional}`}><input type="radio" value="return" {...register("decision")} /><span>Return for Correction</span></label>
            <label className={`${styles.statusRadioOption} ${styles.statusFail}`}><input type="radio" value="ncr" {...register("decision")} /><span>Raise NCR / Observation</span></label>
          </div>
          <FieldError error={errors.decision} id="engineer-decision-error" />
        </fieldset>
      </section>
      <p className={styles.approvalInfo}><Info size={15} aria-hidden="true" />Approved test will be marked as “Completed” and made available for records.</p>
    </div>
  );

  const dialogTitle = postSubmissionView === "return" ? "Return for Correction – Test Result" : postSubmissionView === "ncr" ? "Raise NCR / Observation – Test Result" : "Engineer Review & Approval – Test Result";

  return (
    <div className={styles.modalOverlay} onMouseDown={handleBackdropClick}>
      <section className={`${styles.modalContent} ${styles.editModalContent}`} role="dialog" aria-modal="true" aria-labelledby="engineer-test-review-title">
        <header className={styles.editModalHeader}><h2 id="engineer-test-review-title">{dialogTitle}</h2><button type="button" className={styles.modalClose} onClick={handleClose} aria-label={`Close ${dialogTitle}`}><X size={20} aria-hidden="true" /></button></header>

        {loading && <div className={styles.editModalBody}>Loading…</div>}
        {!loading && loadError && <div className={styles.editModalBody}>{loadError}</div>}

        {!loading && !loadError && detail && (
          <form noValidate onSubmit={handleSubmit(handleValidSubmit)}>
            {postSubmissionView === "return" ? renderReturnContent() : postSubmissionView === "ncr" ? renderNcrContent() : renderInitialContent()}
            <footer className={styles.editModalFooter}>
              <button type="button" className="btn btn-white" onClick={handleClose}>Cancel</button>
              <button type="submit" className={`btn ${postSubmissionView === "return" ? styles.returnActionButton : postSubmissionView === "ncr" ? styles.ncrActionButton : "btn-primary"}`} disabled={submitting}>
                {submitting ? "Submitting…" : postSubmissionView === "return" ? "Return" : postSubmissionView === "ncr" ? "Raise NCR / Observation" : "Submit"}
              </button>
            </footer>
          </form>
        )}
      </section>
    </div>
  );
}