import React, { useEffect } from "react";
import { CloudUpload, X } from "lucide-react";
import styles from "./QualityTestRegister.module.css";
import TestDetailsSummary from "./TestDetailsSummary";

export default function ContractorTestResultModal({ onClose }) {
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

        <div className={styles.editModalBody}>
          <section className={styles.editSection} aria-labelledby="contractor-test-details">
            <h3 id="contractor-test-details">Test Details</h3>
            <TestDetailsSummary />
          </section>

          <section className={styles.editSection} aria-labelledby="contractor-test-result">
            <h3 id="contractor-test-result">Test Result</h3>
            <div className={styles.editFormGrid}>
              <div className={styles.formGroup}>
                <label htmlFor="contractor-test-date">
                  Test Date <span className={styles.requiredMark}>*</span>
                </label>
                <input id="contractor-test-date" type="date" />
              </div>

              <div className={`${styles.formGroup} ${styles.reportedResultField}`}>
                <label htmlFor="contractor-reported-result">
                  Reported Result <span className={styles.requiredMark}>*</span>
                </label>
                <input
                  id="contractor-reported-result"
                  type="text"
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
                    <input type="radio" name="contractor-overall-status" value="pass" />
                    <span>Pass</span>
                  </label>
                  <label className={`${styles.statusRadioOption} ${styles.statusFail}`}>
                    <input type="radio" name="contractor-overall-status" value="fail" />
                    <span>Fail</span>
                  </label>
                  <label className={`${styles.statusRadioOption} ${styles.statusConditional}`}>
                    <input
                      type="radio"
                      name="contractor-overall-status"
                      value="conditional-pass"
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
                    placeholder="Enter remarks (if any)"
                    maxLength="250"
                  />
                  <span className={styles.characterCounter}>0/250</span>
                </div>
              </div>
            </div>
          </section>

          <section className={styles.editSection} aria-labelledby="contractor-attachments">
            <h3 id="contractor-attachments">
              Attachments <span className={styles.requiredMark}>*</span>
            </h3>
            <p className={styles.attachmentLabel}>Upload Test Report</p>
            <div className={styles.staticDropZone} aria-label="Upload test report area">
              <CloudUpload size={24} aria-hidden="true" />
              <strong>Click to upload or drag and drop</strong>
              <span>Images, video, PDF, Excel, Word</span>
            </div>
          </section>
        </div>

        <footer className={styles.editModalFooter}>
          <button type="button" className="btn btn-white" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Save &amp; Submit
          </button>
        </footer>
      </section>
    </div>
  );
}
