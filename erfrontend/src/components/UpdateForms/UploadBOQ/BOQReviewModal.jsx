import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, FileText, Lock, RotateCcw, X } from "lucide-react";
import ExtractedBOQTable from "./ExtractedBOQTable";
import ScheduleGTable from "./ScheduleGTable";
import ExtractionStatePanel from "./ExtractionStatePanel";
import PdfViewer from "./PdfViewer";
import useBoqExtraction from "./useBoqExtraction";
import { approveExtraction, pdfUrlFor } from "./boqReviewApi";
import {
  buildReview,
  toApprovePayload,
  validateExtraction,
} from "./boqReviewAdapter";
import styles from "./BOQReviewModal.module.css";

const FOCUSABLE_SELECTOR =
  'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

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
  const mountedRef = useRef(true);
  const [draftChanges, setDraftChanges] = useState({});
  const [validationErrors, setValidationErrors] = useState({});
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
  const approvedOnServer = view?.status === "APPROVED";
  const saving = reviewStatus === "saving";
  const busy = saving;

  const requestPdfFullscreenExit = useCallback(() => {
    setPdfExitFullscreenSignal((s) => s + 1);
    setPdfFullscreen(false);
  }, []);

  const closeModal = useCallback(() => {
    if (exitLocked || busy) return;
    onClose();
  }, [busy, exitLocked, onClose]);

  useEffect(() => {
    mountedRef.current = true;
    triggerElementRef.current = window.document.activeElement;
    const prev = window.document.body.style.overflow;
    window.document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();
    return () => {
      mountedRef.current = false;
      window.document.body.style.overflow = prev;
      triggerElementRef.current?.focus?.();
    };
  }, []);

  useEffect(() => {
  if (phase === "loading" || phase === "extracting") {
    setLiveMessage("");
    setValidationErrors({});
    setDraftChanges({});
    setReviewStatus("idle");
  }
}, [phase]);

  useEffect(() => {
    if (!fixture) return;
    const needReview = fixture.rows.filter((r) => r.status && r.status !== "OK").length;
    const firstNote = (fixture.note || "").split("\n")[0];
    if (view?.status === "APPROVED") {
      setReviewStatus("approved");
      setLiveMessage("This BOQ has been approved and saved.");
      return;
    }
    setLiveMessage(
      [
        firstNote,
        needReview
          ? `${needReview} row${needReview === 1 ? "" : "s"} need${needReview === 1 ? "s" : ""} review.`
          : fixture.rows.length
            ? "Review the extracted values against the PDF before approval."
            : "",
      ].filter(Boolean).join(" "),
    );
  }, [fixture, view?.status]);

  useEffect(() => {
    const onKey = (event) => {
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
      const els = Array.from(dialogRef.current.querySelectorAll(FOCUSABLE_SELECTOR));
      if (!els.length) return;
      const first = els[0], last = els[els.length - 1];
      if (event.shiftKey && window.document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && window.document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    window.document.addEventListener("keydown", onKey);
    return () => window.document.removeEventListener("keydown", onKey);
  }, [closeModal, pdfFullscreen, requestPdfFullscreenExit]);

  const handleCellChange = (rowId, columnKey, value) => {
    setDraftChanges((c) => ({ ...c, [rowId]: { ...(c[rowId] ?? {}), [columnKey]: value } }));
    setValidationErrors((e) => {
      const next = { ...e };
      delete next[`${rowId}:${columnKey}`];
      return next;
    });
    setReviewStatus("dirty");
    setExitLocked(true);
    setLiveMessage("Review values changed. Closing is locked until Approve and Save is attempted.");
  };

  const handleApprove = async () => {
    if (!fixture) return;
    setReviewStatus("validating");
    setExitLocked(true);
    setLiveMessage("Validating all extracted BOQ rows.");

    const nextErrors = validateExtraction(fixture.kind, fixture.columns, fixture.rows, draftChanges);
    if (Object.keys(nextErrors).length) {
      const [firstKey] = Object.keys(nextErrors);
      const [rowId, columnKey] = firstKey.split(":");
      setValidationErrors(nextErrors);
      setTableSearch("");
      setTableFilter("all");
      setTableExpanded(true);
      requestPdfFullscreenExit();
      setReviewStatus("validationError");
      setExitLocked(false);
      setLiveMessage(
        `Approval was unsuccessful. ${Object.keys(nextErrors).length} validation ${Object.keys(nextErrors).length === 1 ? "error" : "errors"} found.`,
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
      if (!mountedRef.current) { onApproved?.(saved); return; }
      setDraftChanges({});
      replaceView(saved);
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

  const handleReExtract = () => {
    if (busy || approved || approvedOnServer) return;
    const ok = window.confirm(
      "Re-run OCR extraction for this document? This will replace the current extracted rows."
    );
    if (!ok) return;
    setDraftChanges({});
    setValidationErrors({});
    setReviewStatus("idle");
    setExitLocked(false);
    setLiveMessage("Re-running extraction on the same document…");
    retry();
  };

  const handleTableExpansion = () => {
    if (!tableExpanded && pdfFullscreen) requestPdfFullscreenExit();
    setTableExpanded((e) => !e);
  };

  const handlePdfFullscreenChange = useCallback((active) => {
    setPdfFullscreen(active);
    if (active) setTableExpanded(false);
  }, []);

  const handleDocumentLoaded = useCallback((n) => setPdfPageCount(n), []);
  const handleBackdropMouseDown = (event) => {
    if (event.target === event.currentTarget) closeModal();
  };

  const validationErrorList = Object.entries(validationErrors).slice(0, 5);
  const showTable = fixture !== null;

  const renderRightPane = () => {
    if (phase === "loading" || phase === "extracting") {
      return <ExtractionStatePanel variant={phase} elapsed={elapsed} />;
    }
    if (phase === "failed") {
      return <ExtractionStatePanel variant="failed" error={error} onRetry={retry} />;
    }
    if (fixture.kind === "SCHEDULE_G") {
      return (
        <ScheduleGTable
          columns={fixture.columns}
          rows={fixture.rows}
          draftChanges={approved ? {} : draftChanges}
          errors={validationErrors}
          onCellChange={handleCellChange}
          onSelectPage={(page) => { setRequestedPdfPage(page); setPdfPage(page); }}
          disabled={busy}
          approved={approved}
          searchQuery={tableSearch}
          onSearchChange={setTableSearch}
          expanded={tableExpanded}
          onToggleExpanded={handleTableExpansion}
          focusTarget={focusTarget}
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
        onSelectPage={(page) => { setRequestedPdfPage(page); setPdfPage(page); }}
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
    <div className={styles.modalOverlay} onMouseDown={handleBackdropMouseDown} aria-hidden="false">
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
          >
            {exitLocked || busy ? <Lock size={17} /> : <X size={19} />}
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
            reviewStatus === "approved" || approvedOnServer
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
          {reviewStatus === "approved" || approvedOnServer ? <Check size={16} /> : exitLocked ? <Lock size={15} /> : null}
          <span>
            {liveMessage ||
              (phase === "extracting"
                ? "Reading the PDF. The table appears here when it is ready."
                : phase === "failed"
                  ? "The PDF could not be read."
                  : "Review the extracted values against the PDF before approval.")}
          </span>
        </div>

        {validationErrorList.length ? (
          <div className={styles.validationSummary} role="alert">
            <strong>
              Resolve {Object.keys(validationErrors).length} validation {Object.keys(validationErrors).length === 1 ? "error" : "errors"}
            </strong>
            <ul>
              {validationErrorList.map(([key, msg]) => <li key={key}>{msg}</li>)}
            </ul>
          </div>
        ) : null}

        <div className={`${styles.reviewWorkspace} ${tableExpanded ? styles.tableExpandedWorkspace : ""}`}>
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
          <span className={styles.pageContext}>PDF page {pdfPage || 1}</span>
          <div className={styles.footerActions}>
            {phase === "ready" && !approved && !approvedOnServer && !busy ? (
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={handleReExtract}
                title="Re-run OCR extraction on the same document (replaces current rows)"
              >
                <RotateCcw size={16} />
                Re-extract
              </button>
            ) : null}
            <button
              type="button"
              className={styles.approveButton}
              onClick={handleApprove}
              disabled={!showTable || busy || approved || approvedOnServer}
            >
              <Check size={17} />
              {saving ? "Saving…" : (approved || approvedOnServer) ? "Approved" : "Approve & Save"}
            </button>
            <button
              type="button"
              className={styles.secondaryButton}
              onClick={closeModal}
              disabled={exitLocked || busy}
            >
              {exitLocked || busy ? <Lock size={16} /> : null}
              Close
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default BOQReviewModal;