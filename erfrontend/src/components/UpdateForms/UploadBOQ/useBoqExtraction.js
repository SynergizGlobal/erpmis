import { useCallback, useEffect, useRef, useState } from "react";
import { getExtraction, startExtraction } from "./boqReviewApi";

const POLL_MS = 2500;
const GIVE_UP_MS = 20 * 60 * 1000;

export default function useBoqExtraction(documentId) {
  const [phase, setPhase] = useState("loading");
  const [view, setView] = useState(null);
  const [error, setError] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const timerRef = useRef(null);
  const aliveRef = useRef(true);
  const startedAtRef = useRef(Date.now());
  const runIdRef = useRef(0);   // guard against overlapping runs

  const stopTimer = () => window.clearTimeout(timerRef.current);

  const apply = useCallback((next) => {
    setView(next);
    if (next.status === "EXTRACTED" || next.status === "APPROVED") {
      setPhase("ready");
      setError("");
    } else if (next.status === "FAILED") {
      setPhase("failed");
      setError(next.error || "Extraction failed.");
    } else if (next.status === "IN_PROGRESS" || next.status === "PROCESSING") {
      setPhase("extracting");
      setError("");
    } else if (next.status === "NOT_STARTED") {
      setPhase("loading");
      setError("");
    } else {
      setPhase("extracting");
      setError("");
    }
    return next.status;
  }, []);

  const poll = useCallback(async (runId) => {
    if (!aliveRef.current || runId !== runIdRef.current) return;
    try {
      const next = await getExtraction(documentId);
      if (!aliveRef.current || runId !== runIdRef.current) return;
      const status = apply(next);
      if (status === "IN_PROGRESS" || status === "PROCESSING") {
        if (Date.now() - startedAtRef.current > GIVE_UP_MS) {
          setPhase("failed");
          setError("Extraction is taking longer than expected. Close and try again later.");
          return;
        }
        timerRef.current = window.setTimeout(() => poll(runId), POLL_MS);
      }
    } catch (e) {
      if (!aliveRef.current || runId !== runIdRef.current) return;
      setPhase("failed");
      setError(e.message);
    }
  }, [apply, documentId]);

  const begin = useCallback(
    async ({ force = false } = {}) => {
      stopTimer();
      const runId = ++runIdRef.current;
      startedAtRef.current = Date.now();
      setElapsed(0);
      setError("");
      setPhase("loading");
      try {
        if (force) {
          // Force: always start a new extraction, then poll
          const started = await startExtraction(documentId, { force: true });
          if (!aliveRef.current || runId !== runIdRef.current) return;
          if (started.status === "IN_PROGRESS" || started.status === "PROCESSING") {
            setPhase("extracting");
            timerRef.current = window.setTimeout(() => poll(runId), POLL_MS);
          } else {
            apply(await getExtraction(documentId));
          }
          return;
        }
        const current = await getExtraction(documentId);
        if (!aliveRef.current || runId !== runIdRef.current) return;
        if (current.status === "NOT_STARTED") {
          const started = await startExtraction(documentId, { force: false });
          if (!aliveRef.current || runId !== runIdRef.current) return;
          if (started.status === "IN_PROGRESS" || started.status === "PROCESSING") {
            setPhase("extracting");
            timerRef.current = window.setTimeout(() => poll(runId), POLL_MS);
          } else {
            apply(await getExtraction(documentId));
          }
        } else {
          apply(current);
          if (current.status === "IN_PROGRESS" || current.status === "PROCESSING") {
            timerRef.current = window.setTimeout(() => poll(runId), POLL_MS);
          }
        }
      } catch (e) {
        if (!aliveRef.current || runId !== runIdRef.current) return;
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

  useEffect(() => {
    if (phase !== "extracting" && phase !== "loading") return undefined;
    const id = window.setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  const retry = useCallback(() => begin({ force: true }), [begin]);

  const replaceView = useCallback((next) => {
    setView(next);
    setPhase("ready");
    setError("");
  }, []);

  return { phase, view, error, elapsed, retry, replaceView };
}