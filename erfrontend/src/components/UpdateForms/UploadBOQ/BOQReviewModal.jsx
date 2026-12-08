import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, FileText, Lock, Upload, X } from "lucide-react";
import ExtractedBOQTable from "./ExtractedBOQTable";
import ExtractionStatePanel from "./ExtractionStatePanel";
import PdfViewer from "./PdfViewer";
import useBoqExtraction from "./useBoqExtraction";
import {
  approveExtraction,
  importScheduleGExcel,
  pdfUrlFor,
} from "./boqReviewApi";
import {
  buildReview,
  getEffectiveValue,
  toApprovePayload,
  validateExtraction,
} from "./boqReviewAdapter";
import styles from "./BOQReviewModal.module.css";
import panelStyles from "./ExtractionStatePanel.module.css";

const FOCUSABLE_SELECTOR =
  'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

/**
 * Props:
 *   document   one entry of `documents` from the list API (id, fileName, documentTypeName, viewUrl, ...)
 *   contract   the list row (projectId, contractId, ...)
 *   onClose    close the modal
 *   onApproved optional, called with the saved extraction after Approve & Save (refresh your list here)
 */
const BOQReviewModal = ({ document, contract, onClose, onApproved }) => {
  const { phase, view, error, elapsed, retry, replaceView } = useBoqExtraction(document.id);

  const fixture = useMemo(
    () => (phase === "ready" && view ? buildReview(document, contract, view) : null),
    [phase, view, document, contract],
  );
  const pdfUrl = useMemo(() => pdfUrlFor(document), [document]);
  const downloadName = document.fileName ? `${document.fileName}.pdf` : "boq.pdf";
  const metadata = fixture?.metadata ?? {
    contractName: contract?.contractName ?? contract?.contractId ?? document.contractId,
    documentName: document.fileName,
    version: document.version ?? "V1",
    boqType: document.documentTypeName,
    agreementDate: "—",
  };

  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);
  const triggerElementRef = useRef(null);
  const importInputRef = useRef(null);
  const mountedRef = useRef(true);
  const [draftChanges, setDraftChanges] = useState({});
  const [validationErrors, setValidationErrors] = useState({});
  const [reviewStatus, setReviewStatus] = useState("idle");
  const [exitLocked, setExitLocked] = useState(false);
  const [importing, setImporting] = useState(false);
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
  const busy = saving || importing;
  const isScheduleG = fixture?.kind === "SCHEDULE_G";

  const requestPdfFullscreenExit = useCallback(() => {
    setPdfExitFullscreenSignal((signal) => signal + 1);
    setPdfFullscreen(false);
  }, []);

  const closeModal = useCallback(() => {
    if (exitLocked || busy) return;
    onClose();
  }, [busy, exitLocked, onClose]);

  useEffect(() => {
    mountedRef.current = true;
    triggerElementRef.current = window.document.activeElement;
    const previousOverflow = window.document.body.style.overflow;
    window.document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    return () => {
      mountedRef.current = false;
      window.document.body.style.overflow = previousOverflow;
      triggerElementRef.current?.focus?.();
    };
  }, []);

  // When the extracted data arrives (or is replaced by an Excel import / approval), describe it.
  useEffect(() => {
    if (!fixture) return;
    const needReview = fixture.rows.filter((row) => row.status && row.status !== "OK").length;
    const firstNoteLine = (fixture.note || "").split("\n")[0];
    if (view?.status === "APPROVED") {
      setReviewStatus("approved");
      setLiveMessage("This BOQ has been approved and saved.");
      return;
    }
    setLiveMessage(
      [
        firstNoteLine,
        needReview
          ? `${needReview} row${needReview === 1 ? "" : "s"} need${needReview === 1 ? "s" : ""} review (marked with a warning).`
          : fixture.rows.length
            ? "Review the extracted values against the PDF before approval."
            : "",
      ]
        .filter(Boolean)
        .join(" "),
    );
  }, [fixture, view?.status]);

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

  const handleApprove = async () => {
    if (!fixture) return;
    setReviewStatus("validating");
    setExitLocked(true);
    setLiveMessage("Validating all extracted BOQ rows.");

    const nextErrors = validateExtraction(
      fixture.kind,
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
    setLiveMessage("Saving the approved BOQ data.");

    try {
      const payload = toApprovePayload(fixture.kind, fixture.columns, fixture.rows, draftChanges);
      const saved = await approveExtraction(document.id, payload);
      if (!mountedRef.current) {
        onApproved?.(saved);
        return;
      }
      setDraftChanges({});
      replaceView(saved);               // rows now come back from the database
      setReviewStatus("approved");
      setExitLocked(false);
      setLiveMessage("BOQ review approved and saved.");
      onApproved?.(saved);
    } catch (e) {
      if (!mountedRef.current) return;
      setReviewStatus("saveError");
      setExitLocked(false);
      setLiveMessage(`Saving failed: ${e.message}. Your corrections are still on screen, try again.`);
    }
  };

  const handleExcelImport = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";            // allow choosing the same file again
    if (!file) return;
    setImporting(true);
    setLiveMessage("Importing Schedule G rows from Excel…");
    try {
      const next = await importScheduleGExcel(document.id, file);
      if (!mountedRef.current) return;
      setDraftChanges({});
      setValidationErrors({});
      setReviewStatus("idle");
      setExitLocked(false);
      replaceView(next);                // the effect above writes the status line
    } catch (e) {
      if (!mountedRef.current) return;
      setReviewStatus("saveError");
      setLiveMessage(`Excel import failed: ${e.message}`);
    } finally {
      if (mountedRef.current) setImporting(false);
    }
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
  const showTable = fixture && !(isScheduleG && fixture.rows.length === 0);

  const renderRightPane = () => {
    if (phase === "loading" || phase === "extracting") {
      return <ExtractionStatePanel variant={phase} elapsed={elapsed} />;
    }
    if (phase === "failed") {
      return <ExtractionStatePanel variant="failed" error={error} onRetry={retry} />;
    }
    if (!showTable) {
      return (
        <ExtractionStatePanel
          variant="importG"
          note={fixture?.note}
          importing={importing}
          onImportFile={handleExcelImport}
        />
      );
    }
    return (
      <ExtractedBOQTable
        columns={fixture.columns}
        rows={fixture.rows}
        draftChanges={approved ? {} : draftChanges}
        errors={validationErrors}
        onCellChange={handleCellChange}
        onSelectPage={(page) => {
          setRequestedPdfPage(page);
          setPdfPage(page);
        }}
        disabled={busy}
        approved={approved}
        searchQuery={tableSearch}
        onSearchChange={setTableSearch}
        activeFilter={tableFilter}
        onFilterChange={setTableFilter}
        expanded={tableExpanded}
        onToggleExpanded={handleTableExpansion}
        focusTarget={focusTarget}
      />
    );
  };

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
        aria-busy={busy || phase === "loading" || phase === "extracting"}
      >
        <header className={styles.modalHeader}>
          <div className={styles.modalTitleGroup}>
            <span className={styles.modalTitleIcon} aria-hidden="true">
              <FileText size={21} />
            </span>
            <div>
              <h2 id="boq-review-title">Review BOQ Extraction</h2>
              <span>{metadata.contractName}</span>
            </div>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            className={styles.closeButton}
            onClick={closeModal}
            disabled={exitLocked || busy}
            aria-label="Close BOQ review"
            title={
              exitLocked || busy
                ? "Complete an Approve and Save attempt before closing"
                : "Close review"
            }
          >
            {exitLocked || busy ? (
              <Lock size={17} aria-hidden="true" />
            ) : (
              <X size={19} aria-hidden="true" />
            )}
          </button>
        </header>

        <div className={styles.metadataBar}>
          <div className={`${styles.metadataItem} ${styles.documentMetadata}`}>
            <span>Document Source</span>
            <strong>{metadata.documentName}</strong>
          </div>
          <div className={styles.metadataItem}>
            <span>Version</span>
            <strong>{metadata.version}</strong>
          </div>
          <div className={styles.metadataItem}>
            <span>BOQ Type</span>
            <strong>{metadata.boqType}</strong>
          </div>
          <div className={styles.metadataItem}>
            <span>Agreement Date</span>
            <strong>{metadata.agreementDate}</strong>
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
              (phase === "extracting"
                ? "Reading the PDF. The table appears here when it is ready."
                : phase === "failed"
                  ? "The PDF could not be read."
                  : "Review the extracted values against the PDF before approval.")}
          </span>
        </div>

        {isScheduleG && fixture.rows.length > 0 && !approved ? (
          <div className={panelStyles.toolbar}>
            <input
              ref={importInputRef}
              type="file"
              accept=".xlsx,.xlsm"
              hidden
              onChange={handleExcelImport}
            />
            <button
              type="button"
              className={panelStyles.inlineButton}
              disabled={busy}
              onClick={() => importInputRef.current?.click()}
              title="Replace the rows with the Schedule G sheet of an Excel file"
            >
              <Upload size={15} aria-hidden="true" />
              {importing ? "Importing…" : "Re-import from Excel"}
            </button>
          </div>
        ) : null}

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
              fileUrl={pdfUrl}
              downloadName={downloadName}
              requestedPage={requestedPdfPage}
              onPageChange={setPdfPage}
              onDocumentLoaded={handleDocumentLoaded}
              onFullscreenChange={handlePdfFullscreenChange}
              exitFullscreenSignal={pdfExitFullscreenSignal}
            />
          ) : null}

          {renderRightPane()}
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
              disabled={!showTable || busy || approved}
            >
              <Check size={17} aria-hidden="true" />
              {saving ? "Saving…" : approved ? "Approved" : "Approve & Save"}
            </button>
            <button
              type="button"
              className={styles.secondaryButton}
              onClick={closeModal}
              disabled={exitLocked || busy}
              title={
                exitLocked || busy
                  ? "Complete an Approve and Save attempt before closing"
                  : "Close review"
              }
            >
              {exitLocked || busy ? <Lock size={16} aria-hidden="true" /> : null}
              Close
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default BOQReviewModal;