import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Check, FileText, Lock, X } from "lucide-react";
import ExtractedBOQTable from "./ExtractedBOQTable";
import PdfViewer from "./PdfViewer";
import {
  createReviewFixture,
  getEffectiveValue,
  validateReview,
} from "./boqReviewFixtures";
import styles from "./BOQReviewModal.module.css";

const FOCUSABLE_SELECTOR =
  'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

const BOQReviewModal = ({ document, contract, onClose }) => {
  const fixture = useMemo(
    () => createReviewFixture(document, contract),
    [contract, document],
  );
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);
  const approvalTimerRef = useRef(null);
  const triggerElementRef = useRef(null);
  const [draftChanges, setDraftChanges] = useState({});
  const [validationErrors, setValidationErrors] = useState({});
  const [approvedSnapshot, setApprovedSnapshot] = useState(null);
  const [reviewStatus, setReviewStatus] = useState("idle");
  const [exitLocked, setExitLocked] = useState(false);
  const [liveMessage, setLiveMessage] = useState("");
  const [tableSearch, setTableSearch] = useState("");
  const [tableFilter, setTableFilter] = useState("all");
  const [tableExpanded, setTableExpanded] = useState(false);
  const [requestedPdfPage, setRequestedPdfPage] = useState(1);
  const [pdfPage, setPdfPage] = useState(1);
  const [pdfPageCount, setPdfPageCount] = useState(0);
  const [pdfFullscreen, setPdfFullscreen] = useState(false);
  const [pdfExitFullscreenSignal, setPdfExitFullscreenSignal] = useState(0);
  const [focusTarget, setFocusTarget] = useState(null);

  const approved = reviewStatus === "approved";
  const saving = reviewStatus === "saving";

  const requestPdfFullscreenExit = useCallback(() => {
    setPdfExitFullscreenSignal((signal) => signal + 1);
    setPdfFullscreen(false);
  }, []);

  const closeModal = useCallback(() => {
    if (exitLocked || saving) return;
    onClose();
  }, [exitLocked, onClose, saving]);

  useEffect(() => {
    triggerElementRef.current = window.document.activeElement;
    const previousOverflow = window.document.body.style.overflow;
    window.document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    return () => {
      window.document.body.style.overflow = previousOverflow;
      window.clearTimeout(approvalTimerRef.current);
      triggerElementRef.current?.focus?.();
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        if (pdfFullscreen || window.document.fullscreenElement) {
          requestPdfFullscreenExit();
          return;
        }
        closeModal();
        return;
      }

      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusableElements = Array.from(
        dialogRef.current.querySelectorAll(FOCUSABLE_SELECTOR),
      );
      if (!focusableElements.length) return;

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];
      if (event.shiftKey && window.document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && window.document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    };

    window.document.addEventListener("keydown", handleKeyDown);
    return () => window.document.removeEventListener("keydown", handleKeyDown);
  }, [closeModal, pdfFullscreen, requestPdfFullscreenExit]);

  const handleCellChange = (rowId, columnKey, value) => {
    setDraftChanges((currentChanges) => ({
      ...currentChanges,
      [rowId]: {
        ...(currentChanges[rowId] ?? {}),
        [columnKey]: value,
      },
    }));
    setValidationErrors((currentErrors) => {
      const nextErrors = { ...currentErrors };
      delete nextErrors[`${rowId}:${columnKey}`];
      return nextErrors;
    });
    setReviewStatus("dirty");
    setExitLocked(true);
    setLiveMessage(
      "Review values changed. Closing is locked until Approve and Save is attempted.",
    );
  };

  const buildApprovedSnapshot = () =>
    fixture.rows.map((row) => ({
      ...row,
      values: fixture.columns.reduce(
        (values, column) => ({
          ...values,
          [column.key]: getEffectiveValue(row, column.key, draftChanges),
        }),
        {},
      ),
    }));

  const handleApprove = () => {
    setReviewStatus("validating");
    setExitLocked(true);
    setLiveMessage("Validating all extracted BOQ rows.");

    const nextErrors = validateReview(
      fixture.columns,
      fixture.rows,
      draftChanges,
    );

    if (Object.keys(nextErrors).length) {
      const [firstErrorKey] = Object.keys(nextErrors);
      const [rowId, columnKey] = firstErrorKey.split(":");
      setValidationErrors(nextErrors);
      setTableSearch("");
      setTableFilter("all");
      setTableExpanded(true);
      requestPdfFullscreenExit();
      setReviewStatus("validationError");
      setExitLocked(false);
      setLiveMessage(
        `Approval was unsuccessful. ${Object.keys(nextErrors).length} validation ${
          Object.keys(nextErrors).length === 1 ? "error" : "errors"
        } found. Close is now available, but closing will discard the current corrections.`,
      );
      setFocusTarget({ rowId, columnKey, attempt: Date.now() });
      return;
    }

    setValidationErrors({});
    setReviewStatus("saving");
    setLiveMessage("Approving the BOQ review for this frontend preview.");

    approvalTimerRef.current = window.setTimeout(() => {
      setApprovedSnapshot(buildApprovedSnapshot());
      setReviewStatus("approved");
      setExitLocked(false);
      setLiveMessage(
        "BOQ review approved for this preview. Closing the modal will reset the data.",
      );
    }, 450);
  };

  const handleTableExpansion = () => {
    if (!tableExpanded && pdfFullscreen) requestPdfFullscreenExit();
    setTableExpanded((expanded) => !expanded);
  };

  const handlePdfFullscreenChange = useCallback((active) => {
    setPdfFullscreen(active);
    if (active) setTableExpanded(false);
  }, []);

  const handleDocumentLoaded = useCallback((pageCount) => {
    setPdfPageCount(pageCount);
  }, []);

  const handleBackdropMouseDown = (event) => {
    if (event.target === event.currentTarget) closeModal();
  };

  const validationErrorList = Object.entries(validationErrors).slice(0, 5);

  return (
    <div
      className={styles.modalOverlay}
      onMouseDown={handleBackdropMouseDown}
      aria-hidden="false"
    >
      <div
        ref={dialogRef}
        className={styles.reviewDialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="boq-review-title"
        aria-describedby="boq-review-status"
        aria-busy={saving}
      >
        <header className={styles.modalHeader}>
          <div className={styles.modalTitleGroup}>
            <span className={styles.modalTitleIcon} aria-hidden="true">
              <FileText size={21} />
            </span>
            <div>
              <h2 id="boq-review-title">Review BOQ Extraction</h2>
              <span>{fixture.metadata.contractName}</span>
            </div>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            className={styles.closeButton}
            onClick={closeModal}
            disabled={exitLocked || saving}
            aria-label="Close BOQ review"
            title={
              exitLocked || saving
                ? "Complete an Approve and Save attempt before closing"
                : "Close review"
            }
          >
            {exitLocked || saving ? (
              <Lock size={17} aria-hidden="true" />
            ) : (
              <X size={19} aria-hidden="true" />
            )}
          </button>
        </header>

        <div className={styles.metadataBar}>
          <div className={`${styles.metadataItem} ${styles.documentMetadata}`}>
            <span>Document Source</span>
            <strong>{fixture.metadata.documentName}</strong>
          </div>
          <div className={styles.metadataItem}>
            <span>Version</span>
            <strong>{fixture.metadata.version}</strong>
          </div>
          <div className={styles.metadataItem}>
            <span>BOQ Type</span>
            <strong>{fixture.metadata.boqType}</strong>
          </div>
          <div className={styles.metadataItem}>
            <span>Agreement Date</span>
            <strong>{fixture.metadata.agreementDate}</strong>
          </div>
          <div className={styles.metadataItem}>
            <span>Pages</span>
            <strong>{pdfPageCount ? `1–${pdfPageCount}` : "Loading…"}</strong>
          </div>
        </div>

        <div
          id="boq-review-status"
          className={`${styles.statusMessage} ${
            reviewStatus === "approved"
              ? styles.successStatus
              : reviewStatus === "validationError" || reviewStatus === "saveError"
                ? styles.errorStatus
                : exitLocked
                  ? styles.lockedStatus
                  : ""
          }`}
          role="status"
          aria-live="polite"
        >
          {reviewStatus === "approved" ? (
            <Check size={16} aria-hidden="true" />
          ) : exitLocked ? (
            <Lock size={15} aria-hidden="true" />
          ) : null}
          <span>
            {liveMessage ||
              "Review the extracted values against the PDF before approval."}
          </span>
        </div>

        {validationErrorList.length ? (
          <div className={styles.validationSummary} role="alert">
            <strong>
              Resolve {Object.keys(validationErrors).length} validation {Object.keys(validationErrors).length === 1 ? "error" : "errors"}
            </strong>
            <ul>
              {validationErrorList.map(([key, message]) => (
                <li key={key}>{message}</li>
              ))}
            </ul>
          </div>
        ) : null}

        <div
          className={`${styles.reviewWorkspace} ${
            tableExpanded ? styles.tableExpandedWorkspace : ""
          }`}
        >
          {!tableExpanded ? (
            <PdfViewer
              fileUrl={fixture.pdfUrl}
              downloadName={fixture.downloadName}
              requestedPage={requestedPdfPage}
              onPageChange={setPdfPage}
              onDocumentLoaded={handleDocumentLoaded}
              onFullscreenChange={handlePdfFullscreenChange}
              exitFullscreenSignal={pdfExitFullscreenSignal}
            />
          ) : null}

          <ExtractedBOQTable
            columns={fixture.columns}
            rows={approvedSnapshot ?? fixture.rows}
            draftChanges={approved ? {} : draftChanges}
            errors={validationErrors}
            onCellChange={handleCellChange}
            onSelectPage={(page) => {
              setRequestedPdfPage(page);
              setPdfPage(page);
            }}
            disabled={saving}
            approved={approved}
            searchQuery={tableSearch}
            onSearchChange={setTableSearch}
            activeFilter={tableFilter}
            onFilterChange={setTableFilter}
            expanded={tableExpanded}
            onToggleExpanded={handleTableExpansion}
            focusTarget={focusTarget}
          />
        </div>

        <footer className={styles.modalFooter}>
          <span className={styles.pageContext}>
            PDF page {pdfPage || 1}
          </span>
          <div className={styles.footerActions}>
            <button
              type="button"
              className={styles.approveButton}
              onClick={handleApprove}
              disabled={saving || approved}
            >
              <Check size={17} aria-hidden="true" />
              {saving ? "Approving…" : approved ? "Approved" : "Approve & Save"}
            </button>
            <button
              type="button"
              className={styles.secondaryButton}
              onClick={closeModal}
              disabled={exitLocked || saving}
              title={
                exitLocked || saving
                  ? "Complete an Approve and Save attempt before closing"
                  : "Close review"
              }
            >
              {exitLocked || saving ? <Lock size={16} aria-hidden="true" /> : null}
              Close
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default BOQReviewModal;

