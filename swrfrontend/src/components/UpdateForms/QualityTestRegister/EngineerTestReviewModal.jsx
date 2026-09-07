import React, { useCallback, useEffect, useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { CloudUpload, Download, FileImage, FileText, Info, X } from "lucide-react";
import styles from "./QualityTestRegister.module.css";
import TestDetailsSummary from "./TestDetailsSummary";
import {
  getEngineerTestReviewSchema
} from "./EngineerTestReviewModal.schema";

const REVIEWER_OPTIONS = ["JE Civil – S. Prakash", "AEN Civil – R. Kumar", "SSE Civil – P. Sharma"];
const CONTRACTOR_SUBMISSION = [["Test Date", "07/08/2026"], ["Reported Result", "12.5% Passing 75 Micron"], ["Overall Status (Contractor)", "Pass"], ["Submitted By", "Ramesh Kumar"], ["Submitted On", "07/08/2026 10:30 AM"], ["Remarks", "Material conforms to specification."]];
const ATTACHMENTS = [{ name: "Grain_Size_Analysis_Report.pdf", size: "1.24 MB", type: "pdf" }, { name: "Test_Sample_Photo.jpg", size: "1.02 MB", type: "image" }];
const NCR_SEVERITIES = { NCR: ["Critical", "Major", "Minor", "Moderate"], Observation: ["Moderate", "Minor"] };

const getErrorProps = (error, errorId) => ({
  "aria-invalid": Boolean(error),
  "aria-describedby": error ? errorId : undefined
});

function FieldError({ error, id }) {
  if (!error) return null;
  return <span id={id} className={styles.fieldError} role="alert">{error.message}</span>;
}

export default function EngineerTestReviewModal({ onClose }) {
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
      reviewedBy: "",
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
  const reviewComments = watch("reviewComments") || "";
  const returnComments = watch("returnComments") || "";
  const returnContractorAction = watch("returnContractorAction") || "";
  const ncrComments = watch("ncrComments") || "";
  const ncrContractorAction = watch("ncrContractorAction") || "";
  const ncrTypeField = register("ncrType");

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

  const handleValidSubmit = () => {
    if (activePhase === "initial") {
      if (decision === "approve") {
        handleClose();
        return;
      }

      clearErrors();
      setPostSubmissionView(decision);
      return;
    }

    handleClose();
  };

  const renderReturnContent = () => (
    <div className={`${styles.editModalBody} ${styles.postSubmissionBody}`}>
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
        <label>Upload Supporting Document <span>(Optional)</span></label>
        <div className={styles.postSubmissionUpload}><CloudUpload size={24} aria-hidden="true" /><strong>Click to upload or drag and drop</strong><span>Images, video, PDF, Excel, Word</span></div>
      </div>
      <p className={styles.postSubmissionInfo}><Info size={16} aria-hidden="true" />An NCR/Observation will be raised. Contractor will be notified. The item will be tracked under the NCR module till closure.</p>
    </div>
  );

  const renderInitialContent = () => (
    <div className={styles.editModalBody}>
      <section className={styles.editSection} aria-labelledby="engineer-test-details"><h3 id="engineer-test-details"><span>1.</span> Test Details</h3><TestDetailsSummary /></section>
      <section className={styles.editSection} aria-labelledby="contractor-submitted-details"><h3 id="contractor-submitted-details"><span>2.</span> Contractor Submitted Details</h3><div className={styles.submittedDetailsGrid}>{CONTRACTOR_SUBMISSION.map(([label, value]) => <div className={styles.submittedDetailItem} key={label}><span>{label}</span><strong className={label.includes("Status") ? styles.submittedPass : ""}>{value}</strong></div>)}</div></section>
      <section className={styles.editSection} aria-labelledby="submitted-attachments"><h3 id="submitted-attachments"><span>3.</span> Submitted Attachments</h3><div className={styles.submittedAttachmentList}>{ATTACHMENTS.map((attachment) => <div className={styles.submittedAttachmentCard} key={attachment.name}>{attachment.type === "pdf" ? <FileText className={styles.pdfIcon} size={25} aria-hidden="true" /> : <FileImage className={styles.imageIcon} size={25} aria-hidden="true" />}<div><strong>{attachment.name}</strong><span>{attachment.size}</span></div><Download size={18} aria-hidden="true" /></div>)}</div></section>
      <section className={styles.editSection} aria-labelledby="engineer-review">
        <h3 id="engineer-review"><span>4.</span> Engineer Review</h3>
        <div className={styles.editFormGrid}>
          <div className={styles.formGroup}>
            <label htmlFor="engineer-review-date">Review Date <span className={styles.requiredMark}>*</span></label>
            <input id="engineer-review-date" type="date" className={errors.reviewDate ? styles.invalidControl : ""} {...register("reviewDate")} {...getErrorProps(errors.reviewDate, "engineer-review-date-error")} />
            <FieldError error={errors.reviewDate} id="engineer-review-date-error" />
          </div>
          <div className={styles.formGroup}>
            <label htmlFor="engineer-reviewed-by">Reviewed By <span className={styles.requiredMark}>*</span></label>
            <select id="engineer-reviewed-by" defaultValue="" className={errors.reviewedBy ? styles.invalidControl : ""} {...register("reviewedBy")} {...getErrorProps(errors.reviewedBy, "engineer-reviewed-by-error")}><option value="" disabled>Select Engineer</option>{REVIEWER_OPTIONS.map((reviewer) => <option key={reviewer} value={reviewer}>{reviewer}</option>)}</select>
            <FieldError error={errors.reviewedBy} id="engineer-reviewed-by-error" />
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
        <form noValidate onSubmit={handleSubmit(handleValidSubmit)}>
          {postSubmissionView === "return" ? renderReturnContent() : postSubmissionView === "ncr" ? renderNcrContent() : renderInitialContent()}
          <footer className={styles.editModalFooter}>
            <button type="button" className="btn btn-white" onClick={handleClose}>Cancel</button>
            <button type="submit" className={`btn ${postSubmissionView === "return" ? styles.returnActionButton : postSubmissionView === "ncr" ? styles.ncrActionButton : "btn-primary"}`}>{postSubmissionView === "return" ? "Return" : postSubmissionView === "ncr" ? "Raise NCR / Observation" : "Submit"}</button>
          </footer>
        </form>
      </section>
    </div>
  );
}
