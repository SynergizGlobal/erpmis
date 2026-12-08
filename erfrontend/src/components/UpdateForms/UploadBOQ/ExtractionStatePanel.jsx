import { useRef } from "react";
import { AlertTriangle, FileSpreadsheet, Loader2, RotateCcw, Upload } from "lucide-react";
import styles from "./ExtractionStatePanel.module.css";

const formatElapsed = (seconds) => {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m ? `${m} min ${String(s).padStart(2, "0")} s` : `${s} s`;
};

/**
 * variant: "loading" | "extracting" | "failed" | "importG"
 *   importG = Schedule G has no rows yet (the PDF is not read automatically): offer the Excel import.
 */
const ExtractionStatePanel = ({
  variant,
  elapsed = 0,
  error = "",
  note = "",
  importing = false,
  onRetry,
  onImportFile,
}) => {
  const fileInputRef = useRef(null);

  return (
    <section className={styles.panel} aria-live="polite">
      {variant === "loading" || variant === "extracting" ? (
        <>
          <Loader2 className={styles.spinner} size={34} aria-hidden="true" />
          <h3>{variant === "loading" ? "Checking the document…" : "Reading the PDF…"}</h3>
          <p>
            {variant === "loading"
              ? "Please wait."
              : "Scanned pages are read page by page, this can take a few minutes. You can scroll the PDF meanwhile."}
          </p>
          {variant === "extracting" ? <span className={styles.timer}>{formatElapsed(elapsed)}</span> : null}
        </>
      ) : null}

      {variant === "failed" ? (
        <>
          <AlertTriangle className={styles.errorIcon} size={34} aria-hidden="true" />
          <h3>Extraction did not finish</h3>
          <p className={styles.errorText}>{error || "Something went wrong while reading the PDF."}</p>
          <button type="button" className={styles.primaryButton} onClick={onRetry}>
            <RotateCcw size={16} aria-hidden="true" /> Try again
          </button>
        </>
      ) : null}

      {variant === "importG" ? (
        <>
          <FileSpreadsheet className={styles.excelIcon} size={34} aria-hidden="true" />
          <h3>Schedule G is loaded from Excel</h3>
          <p>
            {note ||
              "Schedule G PDFs are not read automatically because their layouts vary too much."}{" "}
            Import the Schedule G sheet of the data-structure template to fill this table.
          </p>
          <input
            ref={fileInputRef}
            type="file"
            hidden
            onChange={onImportFile}
          />
          <button
            type="button"
            className={styles.primaryButton}
            disabled={importing}
            onClick={() => fileInputRef.current?.click()}
          >
            {importing ? <Loader2 className={styles.spinnerSmall} size={16} aria-hidden="true" /> : <Upload size={16} aria-hidden="true" />}
            {importing ? "Importing…" : "Import from Excel"}
          </button>
        </>
      ) : null}
    </section>
  );
};

export default ExtractionStatePanel;
