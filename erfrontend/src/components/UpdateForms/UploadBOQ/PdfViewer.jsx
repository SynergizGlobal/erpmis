import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  RefreshCw,
  RotateCw,
  Scan,
} from "lucide-react";
import * as pdfjsLib from "pdfjs-dist";
import styles from "./BOQReviewModal.module.css";

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.js",
  import.meta.url,
).toString();

const MIN_SCALE = 0.5;
const MAX_SCALE = 3;

const describePdfError = (error) => {
  if (error?.name === "PasswordException") {
    return "This PDF is password protected and cannot be opened by the preview.";
  }
  if (error?.name === "UnexpectedResponseException") {
    return "The developer-local PDF fixture is missing or could not be loaded.";
  }
  if (/worker/i.test(error?.message ?? "")) {
    return "The PDF rendering worker could not be started.";
  }
  if (/invalid|corrupt/i.test(error?.message ?? "")) {
    return "The PDF appears to be corrupt or is not a supported document.";
  }
  return "The PDF preview could not be loaded.";
};

const PdfViewer = ({
  fileUrl,
  downloadName,
  requestedPage,
  onPageChange,
  onDocumentLoaded,
  onFullscreenChange,
  exitFullscreenSignal,
}) => {
  const canvasRef = useRef(null);
  const panelRef = useRef(null);
  const scrollAreaRef = useRef(null);
  const loadingTaskRef = useRef(null);
  const pdfDocumentRef = useRef(null);
  const renderTaskRef = useRef(null);
  const [pdfDocument, setPdfDocument] = useState(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [pageInput, setPageInput] = useState("1");
  const [scale, setScale] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [fitMode, setFitMode] = useState(true);
  const [loading, setLoading] = useState(true);
  const [rendering, setRendering] = useState(false);
  const [error, setError] = useState("");
  const [reloadVersion, setReloadVersion] = useState(0);
  const [cssFullscreen, setCssFullscreen] = useState(false);
  const [browserFullscreen, setBrowserFullscreen] = useState(false);

  const numPages = pdfDocument?.numPages ?? 0;

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    setPdfDocument(null);
    setPageNumber(1);
    setPageInput("1");

    const loadingTask = pdfjsLib.getDocument(fileUrl);
    loadingTaskRef.current = loadingTask;

    loadingTask.promise
      .then((loadedDocument) => {
        if (!active) {
          loadedDocument.destroy();
          return;
        }
        pdfDocumentRef.current = loadedDocument;
        setPdfDocument(loadedDocument);
        setLoading(false);
        onDocumentLoaded(loadedDocument.numPages);
      })
      .catch((loadError) => {
        if (!active) return;
        setError(describePdfError(loadError));
        setLoading(false);
        onDocumentLoaded(0);
      });

    return () => {
      active = false;
      renderTaskRef.current?.cancel();
      renderTaskRef.current = null;
      loadingTaskRef.current?.destroy();
      loadingTaskRef.current = null;
      pdfDocumentRef.current?.destroy();
      pdfDocumentRef.current = null;
    };
  }, [fileUrl, onDocumentLoaded, reloadVersion]);

  const fitToWidth = useCallback(async () => {
    if (!pdfDocument || !scrollAreaRef.current) return;
    try {
      const page = await pdfDocument.getPage(pageNumber);
      const viewport = page.getViewport({ scale: 1, rotation });
      const availableWidth = Math.max(
        scrollAreaRef.current.clientWidth - 32,
        240,
      );
      const nextScale = Math.min(
        MAX_SCALE,
        Math.max(MIN_SCALE, availableWidth / viewport.width),
      );
      setScale(nextScale);
    } catch {
      // Page rendering reports actionable errors in the render effect.
    }
  }, [pageNumber, pdfDocument, rotation]);

  useEffect(() => {
    if (!fitMode || !scrollAreaRef.current) return undefined;
    fitToWidth();
    const observer = new ResizeObserver(() => fitToWidth());
    observer.observe(scrollAreaRef.current);
    return () => observer.disconnect();
  }, [fitMode, fitToWidth]);

  useEffect(() => {
    if (!pdfDocument || !canvasRef.current) return undefined;
    let active = true;
    setRendering(true);
    setError("");

    pdfDocument
      .getPage(pageNumber)
      .then((page) => {
        if (!active || !canvasRef.current) return;
        renderTaskRef.current?.cancel();

        const viewport = page.getViewport({ scale, rotation });
        const outputScale = window.devicePixelRatio || 1;
        const canvas = canvasRef.current;
        const context = canvas.getContext("2d", { alpha: false });

        canvas.width = Math.floor(viewport.width * outputScale);
        canvas.height = Math.floor(viewport.height * outputScale);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        const renderTask = page.render({
          canvasContext: context,
          viewport,
          transform:
            outputScale === 1
              ? null
              : [outputScale, 0, 0, outputScale, 0, 0],
        });
        renderTaskRef.current = renderTask;
        return renderTask.promise;
      })
      .then(() => {
        if (active) setRendering(false);
      })
      .catch((renderError) => {
        if (!active || renderError?.name === "RenderingCancelledException") return;
        setError("This PDF page could not be rendered. Try reloading the preview.");
        setRendering(false);
      });

    return () => {
      active = false;
      renderTaskRef.current?.cancel();
    };
  }, [pageNumber, pdfDocument, rotation, scale]);

  useEffect(() => {
    if (!requestedPage || !numPages) return;
    const nextPage = Math.min(Math.max(requestedPage, 1), numPages);
    setPageNumber(nextPage);
    setPageInput(String(nextPage));
  }, [numPages, requestedPage]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      const active = document.fullscreenElement === panelRef.current;
      setBrowserFullscreen(active);
      onFullscreenChange(active || cssFullscreen);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, [cssFullscreen, onFullscreenChange]);

  useEffect(() => {
    if (!exitFullscreenSignal) return;
    if (document.fullscreenElement === panelRef.current) {
      document.exitFullscreen?.();
    }
    setCssFullscreen(false);
    onFullscreenChange(false);
  }, [exitFullscreenSignal, onFullscreenChange]);

  const moveToPage = (nextPage) => {
    if (!numPages) return;
    const clampedPage = Math.min(Math.max(nextPage, 1), numPages);
    setPageNumber(clampedPage);
    setPageInput(String(clampedPage));
    onPageChange(clampedPage);
  };

  const commitPageInput = () => {
    const parsedPage = Number.parseInt(pageInput, 10);
    moveToPage(Number.isFinite(parsedPage) ? parsedPage : pageNumber);
  };

  const adjustZoom = (difference) => {
    setFitMode(false);
    setScale((currentScale) =>
      Math.min(MAX_SCALE, Math.max(MIN_SCALE, currentScale + difference)),
    );
  };

  const toggleFullscreen = async () => {
    if (browserFullscreen || cssFullscreen) {
      if (browserFullscreen) await document.exitFullscreen?.();
      setCssFullscreen(false);
      onFullscreenChange(false);
      return;
    }

    if (panelRef.current?.requestFullscreen) {
      try {
        await panelRef.current.requestFullscreen();
        onFullscreenChange(true);
        return;
      } catch {
        // Fall through to a CSS-based fullscreen presentation.
      }
    }

    setCssFullscreen(true);
    onFullscreenChange(true);
  };

  const downloadPdf = () => {
    const anchor = document.createElement("a");
    anchor.href = fileUrl;
    anchor.download = downloadName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  };

  return (
    <section
      ref={panelRef}
      className={`${styles.pdfPanel} ${cssFullscreen ? styles.cssFullscreen : ""}`}
      aria-labelledby="pdf-preview-title"
    >
      <div className={styles.pdfToolbar}>
        <h3 id="pdf-preview-title" className={styles.visuallyHidden}>
          PDF document preview
        </h3>
        <button
          type="button"
          className={styles.iconButton}
          onClick={() => moveToPage(pageNumber - 1)}
          disabled={!numPages || pageNumber <= 1}
          aria-label="Previous PDF page"
          title="Previous page"
        >
          <ChevronLeft size={17} aria-hidden="true" />
        </button>
        <label className={styles.pageControl}>
          <span>Page</span>
          <input
            type="number"
            min="1"
            max={numPages || 1}
            value={pageInput}
            onChange={(event) => setPageInput(event.target.value)}
            onBlur={commitPageInput}
            onKeyDown={(event) => {
              if (event.key === "Enter") commitPageInput();
            }}
            aria-label="PDF page number"
          />
          <span>of {numPages || "–"}</span>
        </label>
        <button
          type="button"
          className={styles.iconButton}
          onClick={() => moveToPage(pageNumber + 1)}
          disabled={!numPages || pageNumber >= numPages}
          aria-label="Next PDF page"
          title="Next page"
        >
          <ChevronRight size={17} aria-hidden="true" />
        </button>

        <span className={styles.toolbarDivider} aria-hidden="true" />

        <button
          type="button"
          className={styles.iconButton}
          onClick={() => adjustZoom(-0.1)}
          disabled={!numPages || scale <= MIN_SCALE}
          aria-label="Zoom out"
          title="Zoom out"
        >
          <Minus size={16} aria-hidden="true" />
        </button>
        <span className={styles.zoomValue}>{Math.round(scale * 100)}%</span>
        <button
          type="button"
          className={styles.iconButton}
          onClick={() => adjustZoom(0.1)}
          disabled={!numPages || scale >= MAX_SCALE}
          aria-label="Zoom in"
          title="Zoom in"
        >
          <Plus size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.iconButton}
          onClick={() => {
            setFitMode(true);
            fitToWidth();
          }}
          disabled={!numPages}
          aria-label="Fit PDF to width"
          title="Fit to width"
        >
          <Scan size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.iconButton}
          onClick={() => setRotation((current) => (current + 90) % 360)}
          disabled={!numPages}
          aria-label="Rotate PDF clockwise"
          title="Rotate clockwise"
        >
          <RotateCw size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.iconButton}
          onClick={toggleFullscreen}
          disabled={!numPages}
          aria-label={browserFullscreen || cssFullscreen ? "Exit PDF fullscreen" : "Open PDF fullscreen"}
          title={browserFullscreen || cssFullscreen ? "Exit fullscreen" : "Fullscreen"}
        >
          {browserFullscreen || cssFullscreen ? (
            <Minimize2 size={16} aria-hidden="true" />
          ) : (
            <Maximize2 size={16} aria-hidden="true" />
          )}
        </button>
        <button
          type="button"
          className={styles.iconButton}
          onClick={downloadPdf}
          aria-label={`Download ${downloadName}`}
          title={`Download ${downloadName}`}
        >
          <Download size={16} aria-hidden="true" />
        </button>
      </div>

      <div
        ref={scrollAreaRef}
        className={styles.pdfScrollArea}
        aria-busy={loading || rendering}
      >
        {loading ? (
          <div className={styles.viewerState} role="status">
            <RefreshCw className={styles.spinningIcon} size={24} aria-hidden="true" />
            Loading local PDF preview…
          </div>
        ) : null}

        {error ? (
          <div className={styles.viewerState} role="alert">
            <strong>Preview unavailable</strong>
            <span>{error}</span>
            <button
              type="button"
              className={styles.retryButton}
              onClick={() => setReloadVersion((version) => version + 1)}
            >
              Retry preview
            </button>
          </div>
        ) : null}

        {!loading && !error ? (
          <canvas
            ref={canvasRef}
            className={styles.pdfCanvas}
            role="img"
            aria-label={`Rendered PDF page ${pageNumber} of ${numPages}`}
          />
        ) : null}
      </div>

      <span className={styles.visuallyHidden} aria-live="polite">
        {rendering ? `Rendering PDF page ${pageNumber}` : ""}
      </span>
    </section>
  );
};

export default PdfViewer;

