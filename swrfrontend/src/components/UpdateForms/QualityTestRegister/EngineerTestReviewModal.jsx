import React, { useEffect } from "react";
import { Download, FileImage, FileText, Info, X } from "lucide-react";
import styles from "./QualityTestRegister.module.css";
import TestDetailsSummary from "./TestDetailsSummary";

const REVIEWER_OPTIONS = [
  "JE Civil – S. Prakash",
  "AEN Civil – R. Kumar",
  "SSE Civil – P. Sharma"
];

const CONTRACTOR_SUBMISSION = [
  ["Test Date", "07/08/2026"],
  ["Reported Result", "12.5% Passing 75 Micron"],
  ["Overall Status (Contractor)", "Pass"],
  ["Submitted By", "Ramesh Kumar"],
  ["Submitted On", "07/08/2026 10:30 AM"],
  ["Remarks", "Material conforms to specification."]
];

const ATTACHMENTS = [
  { name: "Grain_Size_Analysis_Report.pdf", size: "1.24 MB", type: "pdf" },
  { name: "Test_Sample_Photo.jpg", size: "1.02 MB", type: "image" }
];

export default function EngineerTestReviewModal({ onClose }) {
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

  return (
    <div className={styles.modalOverlay} onMouseDown={handleBackdropClick}>
      <section
        className={`${styles.modalContent} ${styles.editModalContent}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="engineer-test-review-title"
      >
        <header className={styles.editModalHeader}>
          <h2 id="engineer-test-review-title">
            Engineer Review &amp; Approval – Test Result
          </h2>
          <button
            type="button"
            className={styles.modalClose}
            onClick={onClose}
            aria-label="Close Engineer Review and Approval"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        <div className={styles.editModalBody}>
          <section className={styles.editSection} aria-labelledby="engineer-test-details">
            <h3 id="engineer-test-details"><span>1.</span> Test Details</h3>
            <TestDetailsSummary />
          </section>

          <section className={styles.editSection} aria-labelledby="contractor-submitted-details">
            <h3 id="contractor-submitted-details"><span>2.</span> Contractor Submitted Details</h3>
            <div className={styles.submittedDetailsGrid}>
              {CONTRACTOR_SUBMISSION.map(([label, value]) => (
                <div className={styles.submittedDetailItem} key={label}>
                  <span>{label}</span>
                  <strong className={label.includes("Status") ? styles.submittedPass : ""}>
                    {value}
                  </strong>
                </div>
              ))}
            </div>
          </section>

          <section className={styles.editSection} aria-labelledby="submitted-attachments">
            <h3 id="submitted-attachments"><span>3.</span> Submitted Attachments</h3>
            <div className={styles.submittedAttachmentList}>
              {ATTACHMENTS.map((attachment) => (
                <div className={styles.submittedAttachmentCard} key={attachment.name}>
                  {attachment.type === "pdf" ? (
                    <FileText className={styles.pdfIcon} size={25} aria-hidden="true" />
                  ) : (
                    <FileImage className={styles.imageIcon} size={25} aria-hidden="true" />
                  )}
                  <div>
                    <strong>{attachment.name}</strong>
                    <span>{attachment.size}</span>
                  </div>
                  <Download size={18} aria-hidden="true" />
                </div>
              ))}
            </div>
          </section>

          <section className={styles.editSection} aria-labelledby="engineer-review">
            <h3 id="engineer-review"><span>4.</span> Engineer Review</h3>
            <div className={styles.editFormGrid}>
              <div className={styles.formGroup}>
                <label htmlFor="engineer-review-date">
                  Review Date <span className={styles.requiredMark}>*</span>
                </label>
                <input id="engineer-review-date" type="date" />
              </div>

              <div className={styles.formGroup}>
                <label htmlFor="engineer-reviewed-by">
                  Reviewed By <span className={styles.requiredMark}>*</span>
                </label>
                <select id="engineer-reviewed-by" defaultValue="">
                  <option value="" disabled>Select Engineer</option>
                  {REVIEWER_OPTIONS.map((reviewer) => (
                    <option key={reviewer} value={reviewer}>{reviewer}</option>
                  ))}
                </select>
              </div>

              <div className={`${styles.formGroup} ${styles.reviewCommentsField}`}>
                <label htmlFor="engineer-review-comments">
                  Review Comments <span className={styles.requiredMark}>*</span>
                </label>
                <div className={styles.textareaWrapper}>
                  <textarea
                    id="engineer-review-comments"
                    placeholder="Enter review comments"
                    maxLength="250"
                  />
                  <span className={styles.characterCounter}>0/250</span>
                </div>
              </div>
            </div>

            <fieldset className={styles.statusFieldset}>
              <legend>
                Engineer Decision <span className={styles.requiredMark}>*</span>
              </legend>
              <div className={styles.statusRadioGroup}>
                <label className={`${styles.statusRadioOption} ${styles.statusPass}`}>
                  <input type="radio" name="engineer-decision" value="approve" />
                  <span>Approve</span>
                </label>
                <label className={`${styles.statusRadioOption} ${styles.statusConditional}`}>
                  <input type="radio" name="engineer-decision" value="return" />
                  <span>Return for Correction</span>
                </label>
                <label className={`${styles.statusRadioOption} ${styles.statusFail}`}>
                  <input type="radio" name="engineer-decision" value="ncr" />
                  <span>Raise NCR / Observation</span>
                </label>
              </div>
            </fieldset>
          </section>

          <p className={styles.approvalInfo}>
            <Info size={15} aria-hidden="true" />
            Approved test will be marked as “Completed” and made available for records.
          </p>
        </div>

        <footer className={styles.editModalFooter}>
          <button type="button" className="btn btn-white" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Submit
          </button>
        </footer>
      </section>
    </div>
  );
}
