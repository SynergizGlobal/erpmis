import React, { useState, useRef, useEffect, useCallback } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { API_BASE_URL } from "../../config";
import "./Viewer.css";
import {
  FaFolderOpen, FaProjectDiagram, FaChevronDown, FaChevronRight,
  FaSpinner, FaExclamationTriangle, FaArrowLeft,
  FaPencilAlt, FaRegComment, FaSquare, FaCircle,
  FaFont, FaUndo, FaRedo, FaSave, FaEraser,
  FaArrowRight, FaCertificate, FaPen, FaLayerGroup, FaEye, FaTrash,
  FaEnvelope, FaFolder, FaEdit, FaFilePdf, FaDownload,
  FaTimes, FaCheck
} from "react-icons/fa";

const API = "http://localhost:8080";

/**
 * ReviewDesignFile
 * ─────────────────────────────────────────────────────────────────────────
 * Standalone review page reached via: /swrpmis/3dviewer?filename=<name>.dwg
 *
 * Auto-load flow:
 *  1. Read `filename` from the URL query string
 *  2. Fetch that file as a Blob from /design/<filename> (public/design folder)
 *  3. Upload it to the APS bucket           -> POST /api/aps/upload
 *  4. Start translation                     -> POST /api/aps/translate/{urn}
 *  5. Poll translation status                -> GET  /api/aps/status/{urn}
 *  6. Once ready, initialize the APS Viewer, load the model,
 *     build the Project Explorer tree, and enable markup/comments/
 *     stamps/signatures/email/export tools.
 * ─────────────────────────────────────────────────────────────────────────
 */
export default function ReviewDesignFile() {
  const [searchParams] = useSearchParams();
  const navigate         = useNavigate();
  const filename          = searchParams.get("filename");

  // ── Refs ──────────────────────────────────────────────────────────────
  const apsViewerRef      = useRef(null);
  const viewerInstanceRef = useRef(null);
  const markupCoreRef     = useRef(null);
  const pollingRef        = useRef(null);
  const signatureCanvasRef= useRef(null);
  const isDrawingRef      = useRef(false);
  const exportAreaRef     = useRef(null);
  const dwgFileRef = useRef(null);
  const [designId, setDesignId] = useState(null);

  // ── Load status ──────────────────────────────────────────────────────
  const [status,     setStatus]     = useState("idle"); // idle|fetching|uploading|translating|ready|error
  const [statusMsg,  setStatusMsg]  = useState("");
  const [currentUrn, setCurrentUrn] = useState(null);

  // ── Project Explorer ─────────────────────────────────────────────────
  const [projectTree,   setProjectTree]   = useState([]);
  const [treeLoading,   setTreeLoading]   = useState(false);
  const [expandedNodes, setExpandedNodes] = useState({});
  const [selectedNode,  setSelectedNode]  = useState(null);
  const [search,        setSearch]        = useState("");

  // ── Selected element ─────────────────────────────────────────────────
  const [selectedNodeData, setSelectedNodeData] = useState(null);

  // ── Markup ────────────────────────────────────────────────────────────
  const [markupMode,       setMarkupMode]       = useState(false);
  const [activeMarkupTool, setActiveMarkupTool] = useState(null);
  const [savedMarkups,     setSavedMarkups]     = useState([]);

  // ── Right panel tab ───────────────────────────────────────────────────
  const [rightTab, setRightTab] = useState("properties"); // properties|comments|stamps|signatures

  // ── Comments ──────────────────────────────────────────────────────────
  const [comments,    setComments]    = useState([]);
  const [commentText, setCommentText] = useState("");

  // ── Stamps ────────────────────────────────────────────────────────────
  const [appliedStamps, setAppliedStamps] = useState([]);
  const stampOptions = [
    { label: "APPROVED",          color: "#155724", bg: "#d4edda", border: "#28a745" },
    { label: "FOR REVIEW",        color: "#856404", bg: "#fff3cd", border: "#ffc107" },
    { label: "REJECTED",          color: "#721c24", bg: "#f8d7da", border: "#dc3545" },
    { label: "ISSUED FOR TENDER", color: "#004085", bg: "#cce5ff", border: "#007bff" },
    { label: "AS BUILT",          color: "#155724", bg: "#c3e6cb", border: "#28a745" },
    { label: "DRAFT",             color: "#383d41", bg: "#e2e3e5", border: "#6c757d" },
    { label: "CONFIDENTIAL",      color: "#491217", bg: "#f5c6cb", border: "#dc3545" },
    { label: "SUPERSEDED",        color: "#6c757d", bg: "#e9ecef", border: "#adb5bd" },
  ];

  // ── Signatures ────────────────────────────────────────────────────────
  const [signatures,    setSignatures]    = useState([]);
  const [signerName,    setSignerName]    = useState("");
  const [signerRole,    setSignerRole]    = useState("Engineer");
  const [showSignPanel, setShowSignPanel] = useState(false);

  // ── Email ─────────────────────────────────────────────────────────────
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [emailTo,        setEmailTo]        = useState("");
  const [emailSubject,   setEmailSubject]   = useState("SWR PMIS Review Export");
  const [emailBody,      setEmailBody]      = useState("");
  const [emailSending,   setEmailSending]   = useState(false);

  // ── Remarks / bottom tabs ─────────────────────────────────────────────
  const [activeBottomTab, setActiveBottomTab] = useState("remarks"); // remarks|issues
  const [remarkInput,     setRemarkInput]     = useState("");
  const [savedRemarks,    setSavedRemarks]    = useState([]);

  const markupTools = [
    { id: "arrow",     label: "Arrow",    icon: <FaArrowRight />, mode: "EditModeArrow"     },
    { id: "cloud",     label: "Cloud",    icon: <FaRegComment />, mode: "EditModeCloud"     },
    { id: "rectangle", label: "Rect",     icon: <FaSquare />,     mode: "EditModeRectangle" },
    { id: "circle",    label: "Circle",   icon: <FaCircle />,     mode: "EditModeCircle"    },
    { id: "freehand",  label: "Freehand", icon: <FaPencilAlt />,  mode: "EditModeFreehand"  },
    { id: "text",      label: "Text",     icon: <FaFont />,       mode: "EditModeText"      },
  ];

  const statusColor = {
    idle: "#888", fetching: "#f0a500", uploading: "#f0a500",
    translating: "#1e90ff", ready: "#28a745", error: "#dc3545"
  }[status];

  // ─── Isolate element ────────────────────────────────────────────────────
  const isolateElement = (dbId) => {
    const viewer = viewerInstanceRef.current;
    if (!viewer) return;
    viewer.isolate([dbId]);
    viewer.fitToView([dbId]);
  };

  // ─── Load model into an already-initialized viewer ─────────────────────
  const loadModel = useCallback((viewer, urn) => {
    window.Autodesk.Viewing.Document.load(
      "urn:" + urn,
      (doc) => {
        viewer.loadDocumentNode(doc, doc.getRoot().getDefaultGeometry())
          .then(() => {
            setTreeLoading(true);
            viewer.addEventListener(
              window.Autodesk.Viewing.OBJECT_TREE_CREATED_EVENT,
              () => {
                const tree = viewer.model.getInstanceTree();
                if (!tree) { setTreeLoading(false); return; }

                const rootId   = tree.getRootId();
                const sections = [];

                tree.enumNodeChildren(rootId, (sectionId) => {
                  const children = [];
                  tree.enumNodeChildren(sectionId, (childId) => {
                    children.push({ id: childId, name: tree.getNodeName(childId) });
                  });
                  sections.push({ id: sectionId, title: tree.getNodeName(sectionId), children });
                  setExpandedNodes(prev => ({ ...prev, [sectionId]: sections.length <= 2 }));
                });

                setProjectTree(sections);
                setTreeLoading(false);
              },
              { once: true }
            );
          })
          .catch(err => {
            setStatus("error");
            setStatusMsg("Model load error: " + err.message);
          });
      },
      (code, msg) => {
        setStatus("error");
        setStatusMsg("Failed to load model: " + msg);
      }
    );
  }, []);

  // ─── Init APS Viewer (markup extensions + selection listener) ──────────
  const initViewerWithUrn = useCallback(async (urn) => {
    if (!window.Autodesk) { console.error("Autodesk SDK not loaded"); return; }

    try {
      const tokenRes  = await fetch(`${API}/api/aps/token`);
      const tokenData = await tokenRes.json();

      window.Autodesk.Viewing.Initializer(
        { env: "AutodeskProduction2", api: "streamingV2", accessToken: tokenData.access_token },
        async () => {
          if (viewerInstanceRef.current) {
            loadModel(viewerInstanceRef.current, urn);
            return;
          }
          const viewer = new window.Autodesk.Viewing.GuiViewer3D(apsViewerRef.current);
          viewer.start();
          viewerInstanceRef.current = viewer;

          await viewer.loadExtension("Autodesk.Viewing.MarkupsCore");
          await viewer.loadExtension("Autodesk.Viewing.MarkupsGui");
          markupCoreRef.current = viewer.getExtension("Autodesk.Viewing.MarkupsCore");

          viewer.addEventListener(
            window.Autodesk.Viewing.SELECTION_CHANGED_EVENT,
            (event) => {
              const dbIds = event.dbIdArray;
              if (!dbIds.length) return;
              viewer.fitToView(dbIds);
              viewer.getProperties(dbIds[0], (props) => {
                setSelectedNodeData({
                  dbId: dbIds[0],
                  name: props.name,
                  externalId: props.externalId,
                  properties: props.properties,
                });
              });
            }
          );

          loadModel(viewer, urn);
        }
      );
    } catch (err) {
      setStatus("error");
      setStatusMsg("Viewer init error: " + err.message);
    }
  }, [loadModel]);

  // ─── Poll translation status ────────────────────────────────────────────
  const pollTranslationStatus = useCallback((urn) => {
    if (pollingRef.current) clearInterval(pollingRef.current);
    pollingRef.current = setInterval(async () => {
      try {
        const res    = await fetch(`${API}/api/aps/status/${urn}`);
        const result = await res.json();

        if (result.status === "success" || result.ready === true) {
          clearInterval(pollingRef.current);
          setStatus("ready");
          setStatusMsg("Model ready.");
          setCurrentUrn(urn);
          initViewerWithUrn(urn);
        } else if (result.status === "failed") {
          clearInterval(pollingRef.current);
          setStatus("error");
          setStatusMsg("Translation failed: " + (result.reason || "Unknown"));
        } else {
          setStatusMsg(`Translating... ${result.progress || ""}`);
        }
      } catch (err) {
        console.error("Polling error:", err);
      }
    }, 4000);
  }, [initViewerWithUrn]);

  // ─── Auto-load the file named in the URL ────────────────────────────────
  useEffect(() => {
    if (!filename) {
      setStatus("error");
      setStatusMsg("No filename specified in URL.");
      return;
    }

    (async () => {
      try {
        setStatus("fetching");
        setStatusMsg(`Fetching "${filename}"...`);

        const match = filename.match(/^(\d+)_(.*)$/);
        const parsedDesignId  = match ? match[1] : null;
        const actualFilename  = match ? match[2] : filename;

        setDesignId(parsedDesignId);   // ← store for fetchSubmitterEmail later
        console.log("Design ID:", parsedDesignId, "Filename:", actualFilename);

		const fileRes = await fetch(
		  `${API_BASE_URL}/DESIGN_STATUS_FILES/${encodeURIComponent(filename)}`
		);
        if (!fileRes.ok) throw new Error("File not found in design folder");
        const fileBlob = await fileRes.blob();
        const file = new File([fileBlob], actualFilename);
        dwgFileRef.current = file;   // ← keep original DWG for email attachment

        setStatus("uploading");
        setStatusMsg("Uploading to APS...");
        const formData = new FormData();
        formData.append("file", file);
        const uploadRes    = await fetch(`${API}/api/aps/upload`, { method: "POST", body: formData });
        const uploadResult = await uploadRes.json();

        if (!uploadResult.success) {
          setStatus("error");
          setStatusMsg("Upload failed: " + uploadResult.message);
          return;
        }

        const urn = uploadResult.urn;

        setStatus("translating");
        setStatusMsg("Starting translation...");
        await fetch(`${API}/api/aps/translate/${urn}`, { method: "POST" });

        pollTranslationStatus(urn);

      } catch (err) {
        setStatus("error");
        setStatusMsg("Auto-load failed: " + err.message);
      }
    })();

    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
      if (viewerInstanceRef.current) {
        viewerInstanceRef.current.finish();
        viewerInstanceRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filename]);
  
  const fetchSubmitterEmail = async () => {
    if (!designId) return;
    try {
      const res  = await fetch(`${API_BASE_URL}/design/ajax/getSubmitterEmail?designId=${encodeURIComponent(designId)}`);
      const data = await res.json();
      if (data.success && data.email) {
        setEmailTo(data.email);
      }
    } catch (err) {
      console.error("Failed to fetch submitter email:", err);
    }
  };

  // ─── Markup helpers ──────────────────────────────────────────────────────
  const activateTool = (modeName) => {
    const markup = markupCoreRef.current;
    if (!markup) return;
    const Cls = window.Autodesk?.Viewing?.Extensions?.Markups?.Core?.[modeName];
    if (Cls) markup.changeEditMode(new Cls(markup));
  };

  const toggleMarkupMode = () => {
    const markup = markupCoreRef.current;
    if (!markup) { alert("Wait for the model to finish loading first"); return; }
    if (!markupMode) {
      markup.enterEditMode();
      setMarkupMode(true);
      activateTool("EditModeArrow");
      setActiveMarkupTool("arrow");
    } else {
      markup.leaveEditMode();
      setMarkupMode(false);
      setActiveMarkupTool(null);
    }
  };

  const selectMarkupTool = (tool) => {
    if (!markupMode) { markupCoreRef.current?.enterEditMode(); setMarkupMode(true); }
    setActiveMarkupTool(tool.id);
    activateTool(tool.mode);
  };

  const saveMarkup = () => {
    const markup = markupCoreRef.current;
    if (!markup) return;
    setSavedMarkups(prev => [...prev, {
      id: Date.now(),
      label: `Markup ${prev.length + 1}`,
      timestamp: new Date().toLocaleString(),
      author: "Admin",
      data: markup.generateData(),
    }]);
    alert("Markup saved!");
  };

  const loadSavedMarkup = (entry) => {
    const markup = markupCoreRef.current;
    if (!markup) return;
    markup.leaveEditMode();
    markup.loadMarkups(entry.data, `layer_${entry.id}`);
    setMarkupMode(false);
  };

  const clearAllMarkups = () => markupCoreRef.current?.clear();

  const toggleNode = (id) => setExpandedNodes(prev => ({ ...prev, [id]: !prev[id] }));

  // ─── Comments ────────────────────────────────────────────────────────────
  const addComment = () => {
    if (!commentText.trim()) return;
    setComments(prev => [...prev, {
      id:        Date.now(),
      text:      commentText,
      author:    "Admin",
      timestamp: new Date().toLocaleString(),
      status:    "Open",
      element:   selectedNodeData?.name || "General"
    }]);
    setCommentText("");
  };

  const resolveComment = (id) =>
    setComments(prev => prev.map(c => c.id === id ? { ...c, status: "Resolved" } : c));

  const deleteComment = (id) =>
    setComments(prev => prev.filter(c => c.id !== id));

  // ─── Stamps ──────────────────────────────────────────────────────────────
  const applyStamp = (stamp) => {
    setAppliedStamps(prev => [...prev, {
      ...stamp,
      id:        Date.now(),
      appliedBy: "Admin",
      timestamp: new Date().toLocaleString(),
      element:   selectedNodeData?.name || "Document",
    }]);
  };

  // ─── Signature canvas ──────────────────────────────────────────────────────
  useEffect(() => {
    if (!showSignPanel || !signatureCanvasRef.current) return;
    const ctx = signatureCanvasRef.current.getContext("2d");
    ctx.strokeStyle = "#1a3a6b";
    ctx.lineWidth   = 2.5;
    ctx.lineCap     = "round";
    ctx.lineJoin    = "round";
  }, [showSignPanel]);

  const getCtx = () => signatureCanvasRef.current?.getContext("2d");

  const startDraw = (e) => {
    isDrawingRef.current = true;
    const ctx = getCtx();
    if (!ctx) return;
    ctx.beginPath();
    ctx.moveTo(e.nativeEvent.offsetX, e.nativeEvent.offsetY);
  };
  const draw = (e) => {
    if (!isDrawingRef.current) return;
    const ctx = getCtx();
    if (!ctx) return;
    ctx.lineTo(e.nativeEvent.offsetX, e.nativeEvent.offsetY);
    ctx.stroke();
  };
  const stopDraw = () => { isDrawingRef.current = false; };

  const clearSignatureCanvas = () => {
    const c = signatureCanvasRef.current;
    if (!c) return;
    c.getContext("2d").clearRect(0, 0, c.width, c.height);
  };

  const saveSignature = () => {
    if (!signerName.trim()) { alert("Enter signer name"); return; }
    const c = signatureCanvasRef.current;
    if (!c) return;
    setSignatures(prev => [...prev, {
      id:        Date.now(),
      name:      signerName,
      role:      signerRole,
      timestamp: new Date().toLocaleString(),
      image:     c.toDataURL("image/png"),
    }]);
    clearSignatureCanvas();
    setSignerName("");
    setShowSignPanel(false);
  };

  // ─── Remarks ───────────────────────────────────────────────────────────────
  const saveRemark = async () => {
    if (!remarkInput.trim()) return;
    const remark = {
      id:        Date.now(),
      text:      remarkInput,
      element:   selectedNodeData?.name || "General",
      elementId: selectedNodeData?.dbId,
      urn:       currentUrn,
      author:    "Admin",
      timestamp: new Date().toLocaleString(),
    };
    setSavedRemarks(prev => [...prev, remark]);
    setRemarkInput("");

    try {
      await fetch(`${API}/api/remarks`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify(remark)
      });
    } catch (e) { /* backend optional */ }
  };
  const buildReviewPdf = async () => {
    const canvas  = await captureCanvas();
    const imgData = canvas.toDataURL("image/png");
    const pdf     = new jsPDF({ orientation: "landscape", unit: "mm", format: "a3" });
    const pdfW    = pdf.internal.pageSize.getWidth();
    const pdfH    = pdf.internal.pageSize.getHeight();

    pdf.setFillColor(26, 58, 107);
    pdf.rect(0, 0, pdfW, 14, "F");
    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(13);
    pdf.text("SWR PMIS BIM Platform — Model Export", 10, 9);
    pdf.setFontSize(9);
    pdf.text(`Exported: ${new Date().toLocaleString()}`, pdfW - 70, 9);

    pdf.addImage(imgData, "PNG", 0, 14, pdfW, pdfH - 50);

    const yPos = pdfH - 34;
    pdf.setFillColor(240, 243, 248);
    pdf.rect(0, yPos, pdfW, 34, "F");
    pdf.setTextColor(26, 58, 107);
    pdf.setFontSize(9);
    pdf.setFont(undefined, "bold");
    pdf.text("REVIEW SUMMARY", 10, yPos + 6);
    pdf.setFont(undefined, "normal");
    pdf.setTextColor(50, 50, 50);

    if (appliedStamps.length > 0) {
      pdf.setFont(undefined, "bold");
      pdf.text("Stamps:", 10, yPos + 13);
      pdf.setFont(undefined, "normal");
      appliedStamps.forEach((s, i) => {
        pdf.text(`• ${s.label} — ${s.appliedBy} (${s.element})`, 10, yPos + 18 + i * 4);
      });
    }

    const openComments = comments.filter(c => c.status === "Open");
    if (openComments.length > 0) {
      const cx = pdfW / 3;
      pdf.setFont(undefined, "bold");
      pdf.text("Comments:", cx, yPos + 13);
      pdf.setFont(undefined, "normal");
      openComments.slice(0, 4).forEach((c, i) => {
        pdf.text(`• ${c.text} (${c.author})`, cx, yPos + 18 + i * 4);
      });
    }

    if (signatures.length > 0) {
      const sx = (pdfW / 3) * 2;
      pdf.setFont(undefined, "bold");
      pdf.text("Signatures:", sx, yPos + 13);
      pdf.setFont(undefined, "normal");
      let sigX = sx;
      for (const sig of signatures.slice(0, 3)) {
        try {
          pdf.addImage(sig.image, "PNG", sigX, yPos + 16, 28, 10);
          pdf.text(`${sig.name} (${sig.role})`, sigX, yPos + 28);
          sigX += 36;
        } catch (e) { /* skip */ }
      }
    }

    if (currentUrn) {
      pdf.setFontSize(7);
      pdf.setTextColor(150, 150, 150);
      pdf.text(`URN: ${currentUrn}`, 10, pdfH - 3);
    }

    return pdf.output("blob"); // return as Blob instead of triggering download
  };
  const [savingRevision, setSavingRevision] = useState(false);
  const saveToFolder = async () => {
    if (!filename) { alert("No file loaded"); return; }
    setSavingRevision(true);

    try {
      // Recover the plain filename (strip the "<designId>_" prefix if present)
      const match = filename.match(/^(\d+)_(.*)$/);
      const actualFilename = match ? match[2] : filename;

      const pdfBlob = await buildReviewPdf();

      const formData = new FormData();
      formData.append("originalFilename", actualFilename);
      formData.append("file", pdfBlob, "review.pdf");

      const res  = await fetch(`${API}/design/save-revision`, { method: "POST", body: formData });
      const data = await res.json();

      if (data.success) {
        alert(`Saved as ${data.fileName} in the design folder`);
      } else {
        alert("Save failed: " + data.message);
      }
    } catch (err) {
      alert("Save error: " + err.message);
    } finally {
      setSavingRevision(false);
    }
  };

  // ─── Export capture (shared by PNG / PDF / Email) ───────────────────────
  // NOTE: `allowTaint: true` was removed on purpose. It let html2canvas draw
  // cross-origin assets (APS viewer textures/sprites served from Autodesk's
  // CDN without CORS headers) onto the canvas, which "taints" the resulting
  // canvas. A tainted canvas silently fails on .toBlob()/.toDataURL() in
  // some browsers (returns null instead of throwing), which is exactly why
  // the email attachment was arriving empty ("no readable content for this
  // attachment"). `useCORS: true` alone is enough — any asset that truly
  // has no CORS support is just skipped/blank instead of poisoning the
  // whole capture.
  const captureCanvas = async (scale = 2) => {
    const overlay = document.getElementById("exportOverlay");
    const viewer  = viewerInstanceRef.current;
    if (overlay) overlay.style.display = "flex";
    const tb = viewer?.getToolbar?.(true);
    if (tb) tb.setVisible(false);
    await new Promise(r => setTimeout(r, 300));

    const canvas = await html2canvas(exportAreaRef.current, {
      useCORS: true,
      backgroundColor: "#0d1b2a", scale,
      ignoreElements: (el) =>
        el.classList.contains("noprint")       ||
        el.classList.contains("viewerToolbar") ||
        el.classList.contains("docking-panel") ||
        el.classList.contains("adsk-toolbar")  ||
        el.classList.contains("adsk-panel")    ||
        el.getAttribute?.("role") === "menu"
    });

    if (overlay) overlay.style.display = "none";
    if (tb) tb.setVisible(true);
    return canvas;
  };

  // Turns a captured <canvas> into a validated, non-empty PNG Blob.
  // Throws a clear error instead of letting a null/empty blob go anywhere.
  const canvasToValidPngBlob = (canvas) =>
    new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (!blob || blob.size === 0) {
          reject(new Error(
            "Could not capture a readable image of the viewer (the canvas came back empty). " +
            "Try again after the model has fully rendered."
          ));
          return;
        }
        resolve(blob);
      }, "image/png");
    });

  const exportScreenshot = async () => {
    try {
      const canvas = await captureCanvas();
      const a    = document.createElement("a");
      a.href     = canvas.toDataURL("image/png");
      a.download = `SWR_PMIS_Export_${Date.now()}.png`;
      a.click();
    } catch (err) {
      alert("Export failed: " + err.message);
    }
  };

  // ─── Export PDF ────────────────────────────────────────────────────────────
  const exportPdf = async () => {
    try {
      const canvas  = await captureCanvas();
      const imgData = canvas.toDataURL("image/png");
      const pdf     = new jsPDF({ orientation: "landscape", unit: "mm", format: "a3" });
      const pdfW    = pdf.internal.pageSize.getWidth();
      const pdfH    = pdf.internal.pageSize.getHeight();

      pdf.setFillColor(26, 58, 107);
      pdf.rect(0, 0, pdfW, 14, "F");
      pdf.setTextColor(255, 255, 255);
      pdf.setFontSize(13);
      pdf.text("SWR PMIS BIM Platform — Model Export", 10, 9);
      pdf.setFontSize(9);
      pdf.text(`Exported: ${new Date().toLocaleString()}`, pdfW - 70, 9);

      pdf.addImage(imgData, "PNG", 0, 14, pdfW, pdfH - 50);

      const yPos = pdfH - 34;
      pdf.setFillColor(240, 243, 248);
      pdf.rect(0, yPos, pdfW, 34, "F");
      pdf.setTextColor(26, 58, 107);
      pdf.setFontSize(9);
      pdf.setFont(undefined, "bold");
      pdf.text("REVIEW SUMMARY", 10, yPos + 6);
      pdf.setFont(undefined, "normal");
      pdf.setTextColor(50, 50, 50);

      if (appliedStamps.length > 0) {
        pdf.setFont(undefined, "bold");
        pdf.text("Stamps:", 10, yPos + 13);
        pdf.setFont(undefined, "normal");
        appliedStamps.forEach((s, i) => {
          pdf.text(`• ${s.label} — ${s.appliedBy} (${s.element})`, 10, yPos + 18 + i * 4);
        });
      }

      const openComments = comments.filter(c => c.status === "Open");
      if (openComments.length > 0) {
        const cx = pdfW / 3;
        pdf.setFont(undefined, "bold");
        pdf.text("Comments:", cx, yPos + 13);
        pdf.setFont(undefined, "normal");
        openComments.slice(0, 4).forEach((c, i) => {
          pdf.text(`• ${c.text} (${c.author})`, cx, yPos + 18 + i * 4);
        });
      }

      if (signatures.length > 0) {
        const sx = (pdfW / 3) * 2;
        pdf.setFont(undefined, "bold");
        pdf.text("Signatures:", sx, yPos + 13);
        pdf.setFont(undefined, "normal");
        let sigX = sx;
        for (const sig of signatures.slice(0, 3)) {
          try {
            pdf.addImage(sig.image, "PNG", sigX, yPos + 16, 28, 10);
            pdf.text(`${sig.name} (${sig.role})`, sigX, yPos + 28);
            sigX += 36;
          } catch (e) { /* skip */ }
        }
      }

      if (currentUrn) {
        pdf.setFontSize(7);
        pdf.setTextColor(150, 150, 150);
        pdf.text(`URN: ${currentUrn}`, 10, pdfH - 3);
      }

      pdf.save(`SWR_PMIS_Export_${Date.now()}.pdf`);
    } catch (err) {
      alert("PDF export failed: " + err.message);
    }
  };

  // ─── Build HTML email ──────────────────────────────────────────────────────
  const buildEmailHtml = () => {
    const stampsHtml = appliedStamps.length
      ? appliedStamps.map(s => `
          <span style="display:inline-block;margin:4px 6px 4px 0;padding:6px 12px;
            border-radius:6px;border:2px solid ${s.border};background:${s.bg};
            color:${s.color};font-weight:800;font-size:12px;letter-spacing:.5px;">
            ${s.label}
          </span>`).join("")
      : `<span style="color:#94a3b8;font-size:13px;">No stamps applied</span>`;

    const openComments = comments.filter(c => c.status === "Open");
    const commentsHtml = openComments.length
      ? openComments.slice(0, 6).map(c => `
          <tr>
            <td style="padding:8px 0;border-bottom:1px solid #e2e8f0;">
              <div style="font-size:13px;color:#1a3a6b;font-weight:700;">${c.element}</div>
              <div style="font-size:13px;color:#334155;margin-top:2px;">${c.text}</div>
              <div style="font-size:11px;color:#94a3b8;margin-top:2px;">${c.author} · ${c.timestamp}</div>
            </td>
          </tr>`).join("")
      : `<tr><td style="padding:8px 0;color:#94a3b8;font-size:13px;">No open comments</td></tr>`;

    const signaturesHtml = signatures.length
      ? `<tr>${signatures.slice(0, 3).map(s => `
          <td style="padding:0 10px 0 0;text-align:center;">
            <img src="${s.image}" width="90" style="border:1px solid #e2e8f0;border-radius:4px;background:#fff;" />
            <div style="font-size:12px;font-weight:700;color:#1a3a6b;margin-top:4px;">${s.name}</div>
            <div style="font-size:11px;color:#64748b;">${s.role}</div>
          </td>`).join("")}</tr>`
      : `<tr><td style="color:#94a3b8;font-size:13px;">No signatures yet</td></tr>`;

    return `
    <div style="font-family:'Segoe UI',Arial,sans-serif;background:#f1f5f9;padding:24px;">
      <table role="presentation" width="100%" style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0;">
        <tr>
          <td style="background:#1a3a6b;padding:20px 24px;">
            <table width="100%"><tr>
              <td style="color:#ffffff;font-size:18px;font-weight:700;">SWR PMIS BIM Platform</td>
              <td style="text-align:right;color:#cbd5e1;font-size:12px;">${new Date().toLocaleDateString()}</td>
            </tr></table>
            <div style="color:#93c5fd;font-size:12px;margin-top:2px;">Autodesk APS Integrated Digital Engineering Portal</div>
          </td>
        </tr>
        <tr>
          <td style="padding:24px;">
            <p style="font-size:14px;color:#334155;margin:0 0 16px;">
              ${emailBody ? emailBody.replace(/\n/g, "<br/>") : "Please find the model review export attached below."}
            </p>
            <div style="font-size:12px;color:#64748b;text-transform:uppercase;letter-spacing:.5px;font-weight:700;margin-bottom:6px;">Stamps</div>
            <div style="margin-bottom:18px;">${stampsHtml}</div>
            <div style="font-size:12px;color:#64748b;text-transform:uppercase;letter-spacing:.5px;font-weight:700;margin-bottom:6px;">Open Comments (${openComments.length})</div>
            <table width="100%" style="margin-bottom:18px;">${commentsHtml}</table>
            <div style="font-size:12px;color:#64748b;text-transform:uppercase;letter-spacing:.5px;font-weight:700;margin-bottom:6px;">Signatures</div>
            <table style="margin-bottom:6px;">${signaturesHtml}</table>
          </td>
        </tr>
        <tr>
          <td style="background:#f8fafc;padding:16px 24px;border-top:1px solid #e2e8f0;">
            <div style="font-size:11px;color:#94a3b8;">
              Element: ${selectedNodeData?.name || "Full Model"} &nbsp;·&nbsp;
              URN: ${currentUrn ? currentUrn.substring(0, 30) + "…" : "N/A"}
            </div>
            <div style="font-size:11px;color:#cbd5e1;margin-top:4px;">
              Auto-generated by SWR PMIS · Do not reply to this email
            </div>
          </td>
        </tr>
      </table>
    </div>`;
  };

  // Converts a Blob into a plain base64 string (no "data:...;base64," prefix),
  // for backends that expect attachments as base64 JSON rather than multipart.
  const blobToBase64 = (blob) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onloadend = () => {
        const result = reader.result || "";

        const base64 = result.includes(",")
          ? result.split(",")[1]
          : result;

        console.log("Blob size:", blob.size);
        console.log("Blob type:", blob.type);
        console.log("Base64 length:", base64.length);

        if (!base64 || base64.length === 0) {
          reject(
            new Error("Captured image is empty and cannot be attached.")
          );
          return;
        }

        resolve(base64);
      };

      reader.onerror = () =>
        reject(
          new Error("Could not read the captured image for attaching.")
        );

      reader.readAsDataURL(blob);
    });
	
	

  // ─── Send Email ────────────────────────────────────────────────────────────
  // NOTE: the backend's /api/email/send-review expects a JSON body with an
  // "attachments" array, each item needing filename / content_type (snake_case)
  // / content (base64) — not multipart FormData. Sending FormData (or using
  // "contentType" instead of "content_type") is what produced the 422
  // "field required: body.attachments.0.content_type" error.
  const sendEmail = async () => {
    if (!emailTo.trim()) {
      alert("Enter recipient email");
      return;
    }

    setEmailSending(true);

    try {
      const canvas = await captureCanvas(1);

      const blob = await canvasToValidPngBlob(canvas);

      console.log("Attachment blob size:", blob.size);
      console.log("Attachment content type:", blob.type);

      if (!blob || blob.size === 0) {
        throw new Error("Generated attachment is empty.");
      }

      const fileName = `SWR_PMIS_Review_${Date.now()}.png`;

      const formData = new FormData();

      formData.append("to", emailTo);
      formData.append("subject", emailSubject);
      formData.append("body", buildEmailHtml());

      // IMPORTANT: Spring controller expects "file"
      formData.append("file", blob, fileName);

      const res = await fetch(`${API}/api/email/send-review`, {
        method: "POST",
        body: formData
      });

      const rawText = await res.text();

      let data = null;

      try {
        data = rawText ? JSON.parse(rawText) : null;
      } catch (e) {
        // Response is not JSON
      }

      if (!res.ok) {
        const detail = data?.message || rawText || res.statusText;

        alert(
          `Email failed (HTTP ${res.status}): ${
            detail || "no further detail from server"
          }`
        );

        return;
      }

      if (data?.success) {
        alert("Email sent successfully to " + emailTo);

        setShowEmailModal(false);
        setEmailTo("");
        setEmailBody("");
      } else {
        alert(
          "Email failed: " +
            (data?.message || "Unknown error")
        );
      }

    } catch (err) {
      console.error("Email error:", err);
      alert("Email error: " + err.message);

    } finally {
      setEmailSending(false);
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="viewerPage">


      {/* ── RIBBON ── */}
      <div className="ribbon">
        <div className="uploadGroup">
          <button className={`ribbonBtn ${markupMode ? "active" : ""}`}
            onClick={toggleMarkupMode}
            title={markupMode ? "Exit Markup Mode" : "Enter Markup Mode"}
            disabled={status !== "ready"}>
            <FaPencilAlt /> {markupMode ? "Exit Markup" : "Markup"}
          </button>

          {markupMode && markupTools.map(tool => (
            <button key={tool.id}
              className={`ribbonBtn ${activeMarkupTool === tool.id ? "active" : ""}`}
              onClick={() => selectMarkupTool(tool)} title={tool.label}>
              {tool.icon} {tool.label}
            </button>
          ))}

          {markupMode && <>
            <button className="ribbonBtn" onClick={() => markupCoreRef.current?.undo()}><FaUndo /></button>
            <button className="ribbonBtn" onClick={() => markupCoreRef.current?.redo()}><FaRedo /></button>
            <button className="ribbonBtn" onClick={saveMarkup}><FaSave /> Save</button>
            <button className="ribbonBtn danger" onClick={clearAllMarkups}><FaEraser /> Clear</button>
          </>}

          <div className="ribbonDivider" />

          <button className="ribbonBtn" onClick={() => setRightTab("comments")} disabled={status !== "ready"}>
            <FaRegComment /> Comments
            <span className="badge">{comments.filter(c => c.status === "Open").length}</span>
          </button>
          <button className="ribbonBtn" onClick={() => setRightTab("stamps")} disabled={status !== "ready"}>
            <FaCertificate /> Stamps
          </button>
          <button className="ribbonBtn" onClick={() => { setRightTab("signatures"); setShowSignPanel(true); }} disabled={status !== "ready"}>
            <FaPen /> Sign
          </button>
          <button className="ribbonBtn" onClick={exportScreenshot} disabled={status !== "ready"}><FaDownload /> PNG</button>
          <button className="ribbonBtn" onClick={exportPdf} disabled={status !== "ready"}><FaFilePdf /> PDF</button>
          <button className="ribbonBtn" onClick={saveToFolder} disabled={status !== "ready"}><FaFolder /> Save</button>
          <button className="ribbonBtn" onClick={() => { fetchSubmitterEmail(); setShowEmailModal(true); }} disabled={status !== "ready"}><FaEnvelope /> Email</button>
        </div>

        {statusMsg && (
          <div style={{ marginTop: 6, fontSize: 13, color: statusColor, fontWeight: 600 }}>
            ● {statusMsg}
          </div>
        )}
      </div>

      {/* ── MAIN ── */}
      <div className="viewerMain">

        {/* LEFT PANEL — Project Explorer */}
        <div className="leftPanel">
          <div className="panelTitle"><FaFolderOpen /> Project Explorer</div>

          <div style={{ padding: "8px 12px" }}>
            <input
              type="text"
              placeholder="Search components..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                width: "100%", padding: "6px 10px", borderRadius: 6,
                border: "1px solid #334155", background: "#0f172a", color: "#fff", fontSize: 12
              }}
            />
          </div>

          {treeLoading && (
            <div style={{ padding: 12, fontSize: 12, color: "#1e90ff" }}>
              <FaSpinner className="spin" /> Loading model tree...
            </div>
          )}

          {!treeLoading && projectTree.length === 0 && (
            <div style={{ padding: 12, fontSize: 12, color: "#aaa", textAlign: "center" }}>
              <FaFolderOpen style={{ fontSize: 24, marginBottom: 6 }} /><br />
              {status === "ready" ? "No components found" : "Waiting for model to load..."}
            </div>
          )}

          {projectTree.map(section => (
            <div key={section.id} className="treeSection">
              <div className="treeHeader" onClick={() => toggleNode(section.id)}>
                {expandedNodes[section.id] ? <FaChevronDown /> : <FaChevronRight />}
                <FaProjectDiagram /> {section.title}
                <span style={{ marginLeft: "auto", fontSize: 10, color: "#aaa" }}>
                  ({section.children.length})
                </span>
              </div>
              {expandedNodes[section.id] && section.children
                .filter(item => item.name.toLowerCase().includes(search.toLowerCase()))
                .map(item => (
                  <div key={item.id}
                    className={`treeItem ${selectedNode === item.id ? "active" : ""}`}
                    onClick={() => { setSelectedNode(item.id); isolateElement(item.id); }}>
                    {item.name}
                  </div>
                ))}
            </div>
          ))}

          {savedMarkups.length > 0 && (
            <div style={{ marginTop: 16 }}>
              <div className="panelTitle"><FaLayerGroup /> Markup Layers</div>
              {savedMarkups.map(m => (
                <div key={m.id} className="markupLayerItem">
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 12 }}>{m.label}</div>
                    <div style={{ fontSize: 10, color: "#888" }}>{m.timestamp} · {m.author}</div>
                  </div>
                  <div style={{ display: "flex", gap: 4 }}>
                    <button className="iconBtn" onClick={() => loadSavedMarkup(m)}><FaEye /></button>
                    <button className="iconBtn danger"
                      onClick={() => setSavedMarkups(prev => prev.filter(x => x.id !== m.id))}>
                      <FaTrash />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* CENTER VIEWER */}
        <div className="viewerCenter" ref={exportAreaRef} style={{ position: "relative" }}>
          <div className="viewerToolbar noprint">
            <button title="Fit View" onClick={() => viewerInstanceRef.current?.fitToView()}>🏠</button>
            <button title="Zoom In">🔍+</button>
            <button title="Zoom Out">🔍-</button>
            <button title="Pan">🖐</button>
            <button title="Orbit">🌀</button>
            <button title="Measure" onClick={() => viewerInstanceRef.current?.loadExtension("Autodesk.Measure")}>📏</button>
            <button title="Section" onClick={() => viewerInstanceRef.current?.loadExtension("Autodesk.Section")}>✂</button>
            <button title="Isolate" onClick={() => selectedNodeData && isolateElement(selectedNodeData.dbId)}>👁</button>
            <button title="Show All" onClick={() => viewerInstanceRef.current?.showAll()}>🔓</button>
            <button title="Markup" onClick={toggleMarkupMode}>✏</button>
            <button title="PNG" onClick={exportScreenshot}>📷</button>
            <button title="PDF" onClick={exportPdf}>📄</button>
          </div>

          {status === "error" ? (
            <div style={{
              display: "flex", flexDirection: "column", alignItems: "center",
              justifyContent: "center", height: "100%", minHeight: 500, gap: 12
            }}>
              <FaExclamationTriangle size={40} color="#dc3545" />
              <div style={{ color: "#dc3545", fontWeight: 600 }}>{statusMsg}</div>
              <button className="secondaryBtn" onClick={() => navigate(-1)}>
                <FaArrowLeft /> Back to folder
              </button>
            </div>
          ) : (
            <div className="viewerCanvas">
              <div ref={apsViewerRef} style={{ width: "100%", height: "100%", minHeight: "700px" }} />
              {status !== "ready" && (
                <div style={{
                  position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
                  display: "flex", flexDirection: "column", alignItems: "center",
                  justifyContent: "center", gap: 10, background: "#0b1220"
                }}>
                  <FaSpinner className="spin" size={32} color="#2563eb" />
                  <div style={{ color: "#94a3b8", fontSize: 13 }}>{statusMsg}</div>
                </div>
              )}
            </div>
          )}

          {/* EXPORT OVERLAY */}
          <div className="exportOverlay" id="exportOverlay" style={{ display: "none" }}>
            {appliedStamps.length > 0 && (
              <div className="exportStampsArea">
                {appliedStamps.map(s => (
                  <div key={s.id} className="exportStampBadge"
                    style={{ color: s.color, background: s.bg, border: `2px solid ${s.border}` }}>
                    <div className="exportStampLabel">{s.label}</div>
                    <div className="exportStampMeta">{s.appliedBy} · {s.element}</div>
                    <div className="exportStampMeta">{s.timestamp}</div>
                  </div>
                ))}
              </div>
            )}

            {comments.filter(c => c.status === "Open").length > 0 && (
              <div className="exportCommentsArea">
                <div className="exportSectionTitle">💬 Comments</div>
                {comments.filter(c => c.status === "Open").map(c => (
                  <div key={c.id} className="exportCommentItem">
                    <span className="exportCommentBullet">●</span>
                    <div>
                      <div className="exportCommentText">{c.text}</div>
                      <div className="exportCommentMeta">{c.author} · {c.element} · {c.timestamp}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {signatures.length > 0 && (
              <div className="exportSignaturesArea">
                <div className="exportSectionTitle">✍ Signatures</div>
                <div className="exportSignRow">
                  {signatures.map(s => (
                    <div key={s.id} className="exportSignCard">
                      <img src={s.image} alt="sig" className="exportSignImage" />
                      <div className="exportSignName">{s.name}</div>
                      <div className="exportSignRole">{s.role}</div>
                      <div className="exportSignTime">{s.timestamp}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="exportBranding">
              <span>🏗 SWR PMIS BIM Platform</span>
              <span>Exported: {new Date().toLocaleString()}</span>
              {currentUrn && <span style={{ fontSize: 9 }}>URN: {currentUrn.substring(0, 40)}...</span>}
            </div>
          </div>
        </div>

        {/* RIGHT PANEL */}
        <div className="rightPanel">
          <div className="rightTabBar">
            {[
              { key: "properties", label: "Props" },
              { key: "comments",   label: `💬 (${comments.filter(c => c.status === "Open").length})` },
              { key: "stamps",     label: "🏷 Stamp" },
              { key: "signatures", label: "✍ Sign" },
            ].map(t => (
              <button key={t.key}
                className={`rightTabBtn ${rightTab === t.key ? "active" : ""}`}
                onClick={() => setRightTab(t.key)}>
                {t.label}
              </button>
            ))}
          </div>

          {/* PROPERTIES TAB */}
          {rightTab === "properties" && <>
            <div className="panelTitle">Properties</div>
            <div className="propertyCard">
              <div className="propertyLabel">Component</div>
              <div className="propertyValue">{selectedNodeData?.name || "— select element —"}</div>
            </div>
            {selectedNodeData?.properties?.slice(0, 8).map((p, i) => (
              <div key={i} className="propertyCard">
                <div className="propertyLabel">{p.displayName || p.name}</div>
                <div className="propertyValue">{p.displayValue ?? p.value ?? "-"}</div>
              </div>
            ))}
            <div className="propertyCard">
              <div className="propertyLabel">URN</div>
              <div className="propertyValue" style={{ fontSize: 10, wordBreak: "break-all" }}>
                {currentUrn ? currentUrn.substring(0, 40) + "..." : "-"}
              </div>
            </div>
          </>}

          {/* COMMENTS TAB */}
          {rightTab === "comments" && <>
            <div className="panelTitle"><FaRegComment /> Comments & Annotations</div>
            <div className="commentInputBox">
              <textarea rows={3}
                placeholder={`Comment on ${selectedNodeData?.name || "model"}...`}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)} />
              <button className="primaryBtn" onClick={addComment}>
                <FaRegComment /> Add Comment
              </button>
            </div>
            <div className="commentList">
              {comments.length === 0 && <div className="emptyState">No comments yet</div>}
              {comments.map(c => (
                <div key={c.id} className={`commentCard ${c.status === "Resolved" ? "resolved" : ""}`}>
                  <div className="commentHeader">
                    <span className="commentAuthor">👤 {c.author}</span>
                    <span className={`commentStatus ${c.status === "Resolved" ? "statusResolved" : "statusOpen"}`}>
                      {c.status}
                    </span>
                  </div>
                  <div className="commentElement">📌 {c.element}</div>
                  <div className="commentText">{c.text}</div>
                  <div className="commentTime">{c.timestamp}</div>
                  <div className="commentActions">
                    {c.status === "Open" && (
                      <button className="iconBtn success" onClick={() => resolveComment(c.id)}>
                        <FaCheck /> Resolve
                      </button>
                    )}
                    <button className="iconBtn danger" onClick={() => deleteComment(c.id)}>
                      <FaTrash />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>}

          {/* STAMPS TAB */}
          {rightTab === "stamps" && <>
            <div className="panelTitle"><FaCertificate /> Stamps & Seals</div>
            <p style={{ fontSize: 11, color: "#888", marginBottom: 8 }}>
              {selectedNodeData
                ? `Stamping: ${selectedNodeData.name}`
                : "Select element or stamp entire document"}
            </p>
            <div className="stampGrid">
              {stampOptions.map((s, i) => (
                <button key={i} className="stampOption"
                  style={{ color: s.color, background: s.bg, borderColor: s.border }}
                  onClick={() => applyStamp(s)}>
                  {s.label}
                </button>
              ))}
            </div>
            {appliedStamps.length > 0 && <>
              <div className="panelTitle" style={{ marginTop: 12 }}>Applied Stamps</div>
              {appliedStamps.map(s => (
                <div key={s.id} className="appliedStampRow" style={{ borderColor: s.border }}>
                  <div>
                    <span style={{ color: s.color, fontWeight: 700 }}>{s.label}</span>
                    <div style={{ fontSize: 10, color: "#888" }}>
                      {s.appliedBy} · {s.element} · {s.timestamp}
                    </div>
                  </div>
                  <button className="iconBtn danger"
                    onClick={() => setAppliedStamps(prev => prev.filter(x => x.id !== s.id))}>
                    <FaTrash />
                  </button>
                </div>
              ))}
            </>}
          </>}

          {/* SIGNATURES TAB */}
          {rightTab === "signatures" && <>
            <div className="panelTitle"><FaPen /> Digital Signatures</div>
            {showSignPanel ? (
              <div className="signatureBox">
                <input className="signInput" placeholder="Signer Name *"
                  value={signerName} onChange={(e) => setSignerName(e.target.value)} />
                <select className="signInput" value={signerRole}
                  onChange={(e) => setSignerRole(e.target.value)}>
                  <option>Engineer</option>
                  <option>Designer</option>
                  <option>Project Manager</option>
                  <option>Client</option>
                  <option>Reviewer</option>
                  <option>Approver</option>
                  <option>Contractor</option>
                  <option>DGM</option>
                  <option>AGM</option>
                </select>
                <div style={{ fontSize: 11, color: "#888", margin: "6px 0 4px" }}>
                  Draw your signature below:
                </div>
                <canvas ref={signatureCanvasRef} width={260} height={100}
                  className="signatureCanvas"
                  onMouseDown={startDraw} onMouseMove={draw}
                  onMouseUp={stopDraw} onMouseLeave={stopDraw} />
                <div className="signBtnRow">
                  <button className="secondaryBtn" onClick={clearSignatureCanvas}>
                    <FaEraser /> Clear
                  </button>
                  <button className="primaryBtn" onClick={saveSignature}>
                    <FaSave /> Save
                  </button>
                  <button className="iconBtn" onClick={() => setShowSignPanel(false)}>
                    <FaTimes />
                  </button>
                </div>
              </div>
            ) : (
              <button className="primaryBtn" style={{ marginBottom: 12 }}
                onClick={() => setShowSignPanel(true)}>
                <FaPen /> Add New Signature
              </button>
            )}
            {signatures.length === 0 && !showSignPanel && (
              <div className="emptyState">No signatures yet</div>
            )}
            {signatures.map(s => (
              <div key={s.id} className="signatureCard">
                <img src={s.image} alt="signature" className="signaturePreview" />
                <div className="signatureInfo">
                  <div className="signatureName">✍ {s.name}</div>
                  <div className="signatureRole">{s.role}</div>
                  <div className="signatureTime">{s.timestamp}</div>
                </div>
                <button className="iconBtn danger"
                  onClick={() => setSignatures(prev => prev.filter(x => x.id !== s.id))}>
                  <FaTrash />
                </button>
              </div>
            ))}
          </>}
        </div>
      </div>

      {/* ── BOTTOM TABS: Remarks / Issues ── */}
      <div className="bottomTabs">
        <div className="bottomTabBar">
          {["remarks", "issues"].map(tab => (
            <button key={tab}
              className={`bottomTabBtn ${activeBottomTab === tab ? "active" : ""}`}
              onClick={() => setActiveBottomTab(tab)}>
              {tab === "remarks" && "📝 Remarks"}
              {tab === "issues"  && `🔴 Issues (${comments.filter(c => c.status === "Open").length})`}
            </button>
          ))}
        </div>

        {activeBottomTab === "remarks" && (
          <div className="bottomContent">
            <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
              <textarea rows={2} style={{ flex: 1, resize: "none", padding: 6, fontSize: 12,
                border: "1px solid #ddd", borderRadius: 5 }}
                placeholder={`Remark on ${selectedNodeData?.name || "model"}...`}
                value={remarkInput}
                onChange={(e) => setRemarkInput(e.target.value)} />
              <button className="primaryBtn" onClick={saveRemark}><FaSave /> Save</button>
            </div>
            <div style={{ maxHeight: 80, overflowY: "auto" }}>
              {savedRemarks.length === 0 && (
                <div style={{ fontSize: 12, color: "#aaa" }}>No remarks yet</div>
              )}
              {savedRemarks.map(r => (
                <div key={r.id} style={{ fontSize: 11, borderBottom: "1px solid #eee", padding: "4px 0" }}>
                  <strong>{r.element}</strong> — {r.text}
                  <span style={{ color: "#aaa", marginLeft: 8 }}>{r.timestamp}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeBottomTab === "issues" && (
          <div className="bottomContent">
            {comments.filter(c => c.status === "Open").length === 0
              ? <div style={{ fontSize: 12, color: "#aaa" }}>No open issues</div>
              : comments.filter(c => c.status === "Open").map(c => (
                  <div key={c.id} className="issueItem">
                    🔴 {c.text}
                    <div style={{ fontSize: 10, color: "#888" }}>{c.element} · {c.timestamp}</div>
                  </div>
                ))
            }
          </div>
        )}
      </div>

      {/* ── FOOTER ── */}
      <div className="viewerFooter">
        <div style={{ color: statusColor }}>● {status.toUpperCase()}</div>
        <div>File: {filename || "None"}</div>
        <div>Selection: {selectedNodeData?.name || "None"}</div>
        <div style={{ color: markupMode ? "#f0a500" : "#888" }}>
          {markupMode ? `✏ MARKUP: ${activeMarkupTool?.toUpperCase() || ""}` : "● MARKUP OFF"}
        </div>
      </div>

      {/* ── EMAIL MODAL ── */}
      {showEmailModal && (
        <div className="modalOverlay">
          <div className="modal">
            <div className="modalHeader">
              <h3><FaEnvelope /> Send Review by Email</h3>
              <button className="iconBtn" onClick={() => setShowEmailModal(false)}><FaTimes /></button>
            </div>
            <div className="modalBody">
              <label className="modalLabel">To *</label>
              <input className="modalInput" type="email"
                placeholder="recipient@example.com"
                value={emailTo} onChange={(e) => setEmailTo(e.target.value)} />

              <label className="modalLabel">Subject</label>
              <input className="modalInput" type="text"
                value={emailSubject} onChange={(e) => setEmailSubject(e.target.value)} />

              <label className="modalLabel">Message (optional)</label>
              <textarea className="modalInput" rows={4}
                placeholder="Add a message..."
                value={emailBody} onChange={(e) => setEmailBody(e.target.value)} />

              <div style={{ fontSize: 11, color: "#666", background: "#f0f3f8",
                padding: 8, borderRadius: 5, marginTop: 6 }}>
                📎 Attachment: Current 3D view with stamps, comments & signatures as PNG
                {appliedStamps.length > 0 && <div>🏷 Stamps: {appliedStamps.map(s => s.label).join(", ")}</div>}
                {comments.filter(c => c.status === "Open").length > 0 &&
                  <div>💬 Open comments: {comments.filter(c => c.status === "Open").length}</div>}
                {signatures.length > 0 && <div>✍ Signatures: {signatures.map(s => s.name).join(", ")}</div>}
              </div>
            </div>
            <div className="modalFooter">
              <button className="secondaryBtn" onClick={() => setShowEmailModal(false)}>Cancel</button>
              <button className="primaryBtn" onClick={sendEmail} disabled={emailSending}>
                {emailSending ? <><FaSpinner className="spin" /> Sending...</> : <><FaEnvelope /> Send Email</>}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}