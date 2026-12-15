// The compatibility build replaces Promise.try implementations that drop callback arguments.
import { getDocument, PDFWorker, version } from "pdfjs-dist/legacy/build/pdf.mjs";

const WORKER_STARTUP_TIMEOUT_MS = 15_000;
const assetBase = `${process.env.PUBLIC_URL}/pdfjs/${version}/`;

function waitForWorker(port, signal) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      finish(new Error("The PDF worker took too long to start."));
    }, WORKER_STARTUP_TIMEOUT_MS);

    function finish(error) {
      clearTimeout(timeout);
      port.removeEventListener("message", onMessage);
      port.removeEventListener("error", onError);
      signal.removeEventListener("abort", onAbort);

      if (error) reject(error);
      else resolve();
    }

    function onMessage(event) {
      if (event.data?.action === "ready") finish();
    }

    function onError() {
      finish(new Error("The PDF worker could not start."));
    }

    function onAbort() {
      finish(signal.reason);
    }

    port.addEventListener("message", onMessage);
    port.addEventListener("error", onError);
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

export function loadPdf(source) {
  const controller = new AbortController();
  let port;
  let worker;
  let task;
  let cleanup;

  function destroy() {
    cleanup ??= (async () => {
      controller.abort();
      try {
        await task?.destroy();
      } finally {
        worker?.destroy();
        port?.terminate();
      }
    })();

    return cleanup;
  }

  async function open() {
    port = new Worker(
      new URL("pdfjs-dist/legacy/build/pdf.worker.mjs", import.meta.url),
      { type: "module" },
    );

    await waitForWorker(port, controller.signal);
    controller.signal.throwIfAborted();

    worker = new PDFWorker({ port });
    task = getDocument({
      wasmUrl: `${assetBase}wasm/`,
      cMapUrl: `${assetBase}cmaps/`,
      cMapPacked: true,
      standardFontDataUrl: `${assetBase}standard_fonts/`,
      iccUrl: `${assetBase}iccs/`,
      ...source,
      worker,
    });
    return task.promise;
  }

  const promise = open().catch(async (error) => {
    try {
      await destroy();
    } finally {
      throw error;
    }
  });

  return { promise, destroy };
}
