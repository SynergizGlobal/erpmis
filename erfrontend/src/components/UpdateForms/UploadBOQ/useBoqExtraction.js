import { useCallback, useEffect, useRef, useState } from "react";
import { getExtraction, startExtraction } from "./boqReviewApi";

const POLL_MS = 2500;
const GIVE_UP_MS = 20 * 60 * 1000; // a 40 page scan can take several minutes; stop polling after 20

/**
 * Drives the extraction of one document.
 *
 *   phase: "loading"    first status request is running
 *          "extracting" the backend is reading the PDF (we poll)
 *          "ready"      data is available (status EXTRACTED or APPROVED)
 *          "failed"     the extraction failed, or a request failed (see `error`)
 *
 * NOT_STARTED documents are started automatically. FAILED documents are NOT retried automatically:
 * the user decides with retry().
 */
export default function useBoqExtraction(documentId) {
  const [phase, setPhase] = useState("loading");
  const [view, setView] = useState(null);
  const [error, setError] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const timerRef = useRef(null);
  const aliveRef = useRef(true);
  const startedAtRef = useRef(Date.now());

  const stopTimer = () => window.clearTimeout(timerRef.current);

  const apply = useCallback((next) => {
    setView(next);
    if (next.status === "EXTRACTED" || next.status === "APPROVED") {
      setPhase("ready");
      setError("");
    } else if (next.status === "FAILED") {
      setPhase("failed");
      setError(next.error || "Extraction failed.");
    } else {
      setPhase("extracting");
    }
    return next.status;
  }, []);

  const poll = useCallback(async () => {
    if (!aliveRef.current) return;
    try {
      const next = await getExtraction(documentId);
      if (!aliveRef.current) return;
      const status = apply(next);
      if (status === "IN_PROGRESS") {
        if (Date.now() - startedAtRef.current > GIVE_UP_MS) {
          setPhase("failed");
          setError("Extraction is taking longer than expected. Close this window and open the file again later.");
          return;
        }
        timerRef.current = window.setTimeout(poll, POLL_MS);
      }
    } catch (e) {
      if (!aliveRef.current) return;
      setPhase("failed");
      setError(e.message);
    }
  }, [apply, documentId]);

  const begin = useCallback(
    async ({ force = false } = {}) => {
      stopTimer();
      startedAtRef.current = Date.now();
      setElapsed(0);
      setError("");
      setPhase("loading");
      try {
        let current = force ? null : await getExtraction(documentId);
        if (!aliveRef.current) return;
        if (force || current.status === "NOT_STARTED") {
          const started = await startExtraction(documentId, { force });
          if (!aliveRef.current) return;
          current = { ...(current ?? {}), status: started.status, error: started.error };
        }
        if (current.status === "IN_PROGRESS") {
          setPhase("extracting");
          timerRef.current = window.setTimeout(poll, POLL_MS);
        } else {
          // EXTRACTED / APPROVED / FAILED: ask once more to get the data
          apply(await getExtraction(documentId));
        }
      } catch (e) {
        if (!aliveRef.current) return;
        setPhase("failed");
        setError(e.message);
      }
    },
    [apply, documentId, poll],
  );

  useEffect(() => {
    aliveRef.current = true;
    begin();
    return () => {
      aliveRef.current = false;
      stopTimer();
    };
  }, [begin]);

  // seconds counter shown while the backend is working
  useEffect(() => {
    if (phase !== "extracting" && phase !== "loading") return undefined;
    const id = window.setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  const retry = useCallback(() => begin({ force: true }), [begin]);

  /** Use after an action that returns a fresh ExtractionView (Excel import, approve). */
  const replaceView = useCallback((next) => {
    setView(next);
    setPhase("ready");
    setError("");
  }, []);

  return { phase, view, error, elapsed, retry, replaceView };
}
