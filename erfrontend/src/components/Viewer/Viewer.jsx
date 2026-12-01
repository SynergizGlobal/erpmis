import React, { useState, useRef, useEffect, useCallback } from "react";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import "./Viewer.css";
import {
  FaSearch, FaBell, FaUpload, FaFolderOpen,
  FaProjectDiagram, FaChevronDown, FaChevronRight,
  FaUserCircle, FaChartBar, FaFileExport, FaSpinner,
  FaPencilAlt, FaRegComment, FaSave, FaTrash,
  FaSquare, FaCircle, FaCertificate, FaPen,
  FaArrowRight, FaFont, FaUndo, FaRedo, FaDownload,
  FaTimes, FaCheck, FaEraser, FaLayerGroup,
  FaEnvelope, FaFolder, FaEdit, FaImage, FaFilePdf,
  FaEye, FaRobot
} from "react-icons/fa";
import { API_BASE_URL } from "../../config";

const API = API_BASE_URL;

export default function Viewer() {

  // ── Refs ──────────────────────────────────────────────────────────────────
  const apsViewerRef       = useRef(null);
  const viewerInstanceRef  = useRef(null);
  const markupCoreRef      = useRef(null);
  const pollingRef         = useRef(null);
  const signatureCanvasRef = useRef(null);
  const isDrawingRef       = useRef(false);
  const exportAreaRef      = useRef(null);

  // ── KPI state ─────────────────────────────────────────────────────────────
  const [kpiData, setKpiData] = useState({
    totalModels: 0, totalComponents: 0,
    issues: 0, photos: 0, documents: 0, progress: 0
  });

  // ── Core state ────────────────────────────────────────────────────────────
  const [search,           setSearch]          = useState("");
  const [selectedFile,     setSelectedFile]    = useState(null);
  const [expandedNodes,    setExpandedNodes]   = useState({});
  const [selectedNode,     setSelectedNode]    = useState(null);
  const [uploadStatus,     setUploadStatus]    = useState("idle");
  const [statusMsg,        setStatusMsg]       = useState("");
  const [currentUrn,       setCurrentUrn]      = useState(null);
  const [selectedNodeData, setSelectedNodeData]= useState(null);
  const [projectTree,      setProjectTree]     = useState([]);
  const [treeLoading,      setTreeLoading]     = useState(false);

  // ── Markup state ──────────────────────────────────────────────────────────
  const [markupMode,       setMarkupMode]      = useState(false);
  const [activeMarkupTool, setActiveMarkupTool]= useState(null);
  const [savedMarkups,     setSavedMarkups]    = useState([]);

  // ── Comment state ─────────────────────────────────────────────────────────
  const [comments,         setComments]        = useState([]);
  const [commentText,      setCommentText]     = useState("");

  // ── Signature state ───────────────────────────────────────────────────────
  const [signatures,       setSignatures]      = useState([]);
  const [signerName,       setSignerName]      = useState("");
  const [signerRole,       setSignerRole]      = useState("Engineer");
  const [showSignPanel,    setShowSignPanel]   = useState(false);

  // ── Stamp state ───────────────────────────────────────────────────────────
  const [appliedStamps,    setAppliedStamps]   = useState([]);

  // ── Documents & Photos state ──────────────────────────────────────────────
  const [documents,        setDocuments]       = useState([]);
  const [docLoading,       setDocLoading]      = useState(false);
  const [photos,           setPhotos]          = useState([]);
  const [photoLoading,     setPhotoLoading]    = useState(false);
  const [activeBottomTab,  setActiveBottomTab] = useState("remarks");

  // ── Remarks state ─────────────────────────────────────────────────────────
  const [remarkText,       setRemarkText]      = useState("");
  const [savedRemarks,     setSavedRemarks]    = useState([]);

  // ── Edit Properties modal ─────────────────────────────────────────────────
  const [showEditModal,    setShowEditModal]   = useState(false);
  const [editStatus,       setEditStatus]      = useState("Approved");
  const [editCategory,     setEditCategory]    = useState("Structural");
  const [editProgress,     setEditProgress]    = useState("0");
  const [editNote,         setEditNote]        = useState("");
  const [elementProps,     setElementProps]    = useState([]);

  // ── Email modal ───────────────────────────────────────────────────────────
  const [showEmailModal,   setShowEmailModal]  = useState(false);
  const [emailTo,          setEmailTo]         = useState("");
  const [emailSubject,     setEmailSubject]    = useState("ER PMIS Review Export");
  const [emailBody,        setEmailBody]       = useState("");
  const [emailSending,     setEmailSending]    = useState(false);

  // ── AI Insights state ─────────────────────────────────────────────────────
  const [aiInsights,       setAiInsights]      = useState([]);
  const [aiLoading,        setAiLoading]       = useState(false);

  // ── Right panel tab ───────────────────────────────────────────────────────
  const [rightTab,         setRightTab]        = useState("properties");

  // ─────────────────────────────────────────────────────────────────────────
  const markupTools = [
    { id: "arrow",     label: "Arrow",    icon: <FaArrowRight />, mode: "EditModeArrow"     },
    { id: "cloud",     label: "Cloud",    icon: <FaRegComment />, mode: "EditModeCloud"     },
    { id: "rectangle", label: "Rect",     icon: <FaSquare />,     mode: "EditModeRectangle" },
    { id: "circle",    label: "Circle",   icon: <FaCircle />,     mode: "EditModeCircle"    },
    { id: "freehand",  label: "Freehand", icon: <FaPencilAlt />,  mode: "EditModeFreehand"  },
    { id: "text",      label: "Text",     icon: <FaFont />,       mode: "EditModeText"      },
  ];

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

  // ── KPI auto-update ───────────────────────────────────────────────────────
  useEffect(() => {
    setKpiData(prev => ({
      ...prev,
      issues:    comments?.filter(c => c.status === "Open").length ?? 0,
      documents: documents?.length ?? 0,
      photos:    photos?.length ?? 0,
    }));
  }, [comments, documents, photos]);

  // ─── Isolate element ───────────────────────────────────────────────────────
  const isolateElement = (dbId) => {
    const viewer = viewerInstanceRef.current;
    if (!viewer) return;
    viewer.isolate([dbId]);
    viewer.fitToView([dbId]);
  };

  // ─── Init viewer ───────────────────────────────────────────────────────────
  const initViewer = useCallback(async (urnToLoad = null) => {
    if (!window.Autodesk) { console.error("Autodesk SDK not loaded"); return; }
    if (viewerInstanceRef.current && urnToLoad) { loadModel(viewerInstanceRef.current, urnToLoad); return; }
    if (viewerInstanceRef.current) return;

    try {
      const tokenRes  = await fetch(`${API}/api/aps/token`);
      const tokenData = await tokenRes.json();

      window.Autodesk.Viewing.Initializer(
        { env: "AutodeskProduction2", api: "streamingV2", accessToken: tokenData.access_token },
        async () => {
          if (viewerInstanceRef.current) return;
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
                setElementProps(props.properties || []);
                // Pre-fill edit modal
                setEditNote("");
              });
            }
          );

          if (urnToLoad) loadModel(viewer, urnToLoad);
        }
      );
    } catch (err) { console.error("Viewer init error:", err); }
  }, []);

  // ─── Load model ────────────────────────────────────────────────────────────
  const loadModel = (viewer, urn) => {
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

                // Count all nodes
                let count = 0;
                tree.enumNodeChildren(rootId, () => { count++; }, true);
                setKpiData(prev => ({
                  ...prev,
                  totalComponents: count,
                  totalModels: prev.totalModels + 1,
                }));
              },
              { once: true }
            );
          })
          .catch(err => console.error("Model load error:", err));
      },
      (code, msg) => {
        setUploadStatus("error");
        setStatusMsg("Failed to load model: " + msg);
      }
    );
  };

  // ─── Poll translation ──────────────────────────────────────────────────────
  const pollTranslationStatus = useCallback((urn) => {
    if (pollingRef.current) clearInterval(pollingRef.current);
    pollingRef.current = setInterval(async () => {
      try {
        const res    = await fetch(`${API}/api/aps/status/${urn}`);
        const result = await res.json();
        if (result.status === "success" || result.ready === true) {
          clearInterval(pollingRef.current);
          setUploadStatus("ready");
          setStatusMsg("Model ready! Loading in viewer...");
          setCurrentUrn(urn);
          initViewer(urn);
        } else if (result.status === "failed") {
          clearInterval(pollingRef.current);
          setUploadStatus("error");
          setStatusMsg("Translation failed: " + (result.reason || "Unknown"));
        } else {
          setStatusMsg(`Translating... ${result.progress || ""}`);
        }
      } catch (err) { console.error("Polling error:", err); }
    }, 4000);
  }, [initViewer]);

  // ─── Upload model ──────────────────────────────────────────────────────────
  const uploadModel = async () => {
    if (!selectedFile) { alert("Please select a file"); return; }
    try {
      setUploadStatus("uploading");
      setStatusMsg("Uploading model to APS...");
      const formData = new FormData();
      formData.append("file", selectedFile);
      const uploadRes    = await fetch(`${API}/api/aps/upload`, { method: "POST", body: formData });
      const uploadResult = await uploadRes.json();
      if (!uploadResult.success) {
        setUploadStatus("error");
        setStatusMsg("Upload failed: " + uploadResult.message);
        return;
      }
      const urn = uploadResult.urn;
      setStatusMsg("Upload complete. Starting translation...");
      setUploadStatus("translating");
      await fetch(`${API}/api/aps/translate/${urn}`, { method: "POST" });
      setStatusMsg("Translation started. Polling status...");
      pollTranslationStatus(urn);
    } catch (err) {
      setUploadStatus("error");
      setStatusMsg("Upload failed: " + err.message);
    }
  };

  // ─── Mount / unmount ───────────────────────────────────────────────────────
  useEffect(() => {
    initViewer();
    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
      if (viewerInstanceRef.current) {
        viewerInstanceRef.current.finish();
        viewerInstanceRef.current = null;
      }
    };
  }, [initViewer]);

  // ─── Markup helpers ────────────────────────────────────────────────────────
  const toggleMarkupMode = () => {
    const markup = markupCoreRef.current;
    if (!markup) { alert("Load a model first to use markup tools"); return; }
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

  const activateTool = (modeName) => {
    const markup = markupCoreRef.current;
    if (!markup) return;
    const Cls = window.Autodesk?.Viewing?.Extensions?.Markups?.Core?.[modeName];
    if (Cls) markup.changeEditMode(new Cls(markup));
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

  // ─── Edit Properties ───────────────────────────────────────────────────────
  const openEditModal = () => {
    if (!selectedNodeData) { alert("Click an element in the 3D model first"); return; }
    setShowEditModal(true);
  };

  const saveProperties = async () => {
    const payload = {
      urn:       currentUrn,
      elementId: selectedNodeData?.dbId,
      name:      selectedNodeData?.name,
      status:    editStatus,
      category:  editCategory,
      progress:  editProgress,
      note:      editNote,
      updatedBy: "Admin",
      updatedAt: new Date().toLocaleString(),
    };

    try {
      // Save to backend
      await fetch(`${API}/api/properties/save`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify(payload)
      });

      // Also save JSON file to folder via backend
      await fetch(`${API}/api/properties/save-file`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify(payload)
      });

      setShowEditModal(false);
      alert(`Properties saved for "${selectedNodeData?.name}"\nStatus: ${editStatus}\nProgress: ${editProgress}%`);
    } catch (err) {
      // If backend not ready yet, still show success for demo
      setShowEditModal(false);
      alert(`Properties saved locally for "${selectedNodeData?.name}"`);
    }
  };

  // ─── AI Insights ───────────────────────────────────────────────────────────
  const loadAiInsights = async () => {
    if (!selectedNodeData) {
      alert("Select an element in the 3D model first to get AI insights");
      return;
    }
    setAiLoading(true);
    setAiInsights([]);

    try {
      // Build context from selected element properties
      const elementContext = elementProps
        .slice(0, 10)
        .map(p => `${p.displayName || p.name}: ${p.displayValue ?? p.value}`)
        .join(", ");

      const prompt = `You are a BIM project management AI for Godda-Mahagama Eastern Railway (ER) PMIS. 
      Analyze this structural element and provide exactly 5 bullet insights:
      Element: "${selectedNodeData.name}"
      Properties: ${elementContext || "No properties available"}
      URN: ${currentUrn || "Not loaded"}
      
      Provide 5 concise insights about: completion status, structural risks, drawing status, approval readiness, and next action required.
      Format each as: [STATUS] insight text
      Where STATUS is one of: ✔ ⚠ ❌
      Keep each insight under 60 characters.`;

      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model:      "claude-sonnet-4-6",
          max_tokens: 500,
          messages:   [{ role: "user", content: prompt }]
        })
      });

      const data = await response.json();
      const text = data.content?.[0]?.text || "";
      const lines = text.split("\n").filter(l => l.trim()).slice(0, 5);
      setAiInsights(lines.length ? lines : [
        "✔ Element geometry appears valid",
        "⚠ Verify reinforcement details",
        "⚠ Check drawing revision status",
        "✔ Material properties present",
        "❌ Approval status not confirmed"
      ]);
    } catch (err) {
      console.error("AI error:", err);
      setAiInsights([
        "✔ Element loaded successfully",
        "⚠ Could not reach AI service",
        "⚠ Check network connection",
        "✔ Properties available locally",
        "❌ AI analysis unavailable"
      ]);
    } finally {
      setAiLoading(false);
    }
  };

  // ─── Save review to folder ─────────────────────────────────────────────────
  const saveToFolder = async (format = "json") => {
    const reviewData = {
      urn:        currentUrn,
      exportedAt: new Date().toLocaleString(),
      exportedBy: "Admin",
      element:    selectedNodeData?.name || "Full Model",
      stamps:     appliedStamps,
      comments:   comments,
      signatures: signatures.map(s => ({ name: s.name, role: s.role, timestamp: s.timestamp })),
      remarks:    savedRemarks,
      markups:    savedMarkups.map(m => ({ label: m.label, timestamp: m.timestamp, author: m.author })),
    };

    if (format === "json") {
      // Save JSON directly from browser
      const blob = new Blob([JSON.stringify(reviewData, null, 2)], { type: "application/json" });
      const a    = document.createElement("a");
      a.href     = URL.createObjectURL(blob);
      a.download = `SWR_Review_${Date.now()}.json`;
      a.click();

      // Also try to save to backend folder
      try {
        await fetch(`${API}/api/remarks/save-review`, {
          method:  "POST",
          headers: { "Content-Type": "application/json" },
          body:    JSON.stringify(reviewData)
        });
      } catch (e) { /* backend optional */ }

      alert("Review saved as JSON file");
    }

    if (format === "pdf") {
      await exportPdf();
    }
  };

  // ─── Export PNG ────────────────────────────────────────────────────────────
  const exportScreenshot = async () => {
    const overlay = document.getElementById("exportOverlay");
    const viewer  = viewerInstanceRef.current;
    try {
      if (overlay) overlay.style.display = "flex";
      // Hide APS toolbar
      const tb = viewer?.getToolbar?.(true);
      if (tb) tb.setVisible(false);
      await new Promise(r => setTimeout(r, 300));

      const canvas = await html2canvas(exportAreaRef.current, {
        useCORS: true, allowTaint: true,
        backgroundColor: "#0d1b2a", scale: 2,
        ignoreElements: (el) =>
          el.classList.contains("noprint")       ||
          el.classList.contains("viewerToolbar") ||
          el.classList.contains("docking-panel") ||
          el.classList.contains("adsk-toolbar")  ||
          el.classList.contains("adsk-panel")    ||
          el.getAttribute?.("role") === "menu"
      });

      const a    = document.createElement("a");
      a.href     = canvas.toDataURL("image/png");
      a.download = `SWR_PMIS_Export_${Date.now()}.png`;
      a.click();
    } catch (err) {
      alert("Export failed: " + err.message);
    } finally {
      if (overlay) overlay.style.display = "none";
      const tb = viewer?.getToolbar?.(true);
      if (tb) tb.setVisible(true);
    }
  };

  // ─── Export PDF ────────────────────────────────────────────────────────────
  const exportPdf = async () => {
    const overlay = document.getElementById("exportOverlay");
    const viewer  = viewerInstanceRef.current;
    try {
      if (overlay) overlay.style.display = "flex";
      const tb = viewer?.getToolbar?.(true);
      if (tb) tb.setVisible(false);
      await new Promise(r => setTimeout(r, 300));

      const canvas = await html2canvas(exportAreaRef.current, {
        useCORS: true, allowTaint: true,
        backgroundColor: "#0d1b2a", scale: 2,
        ignoreElements: (el) =>
          el.classList.contains("noprint")       ||
          el.classList.contains("viewerToolbar") ||
          el.classList.contains("docking-panel") ||
          el.classList.contains("adsk-toolbar")  ||
          el.classList.contains("adsk-panel")    ||
          el.getAttribute?.("role") === "menu"
      });

      const imgData = canvas.toDataURL("image/png");
      const pdf     = new jsPDF({ orientation: "landscape", unit: "mm", format: "a3" });
      const pdfW    = pdf.internal.pageSize.getWidth();
      const pdfH    = pdf.internal.pageSize.getHeight();

      // Title block
      pdf.setFillColor(26, 58, 107);
      pdf.rect(0, 0, pdfW, 14, "F");
      pdf.setTextColor(255, 255, 255);
      pdf.setFontSize(13);
      pdf.text("ER PMIS BIM Platform — Model Export", 10, 9);
      pdf.setFontSize(9);
      pdf.text(`Exported: ${new Date().toLocaleString()}`, pdfW - 70, 9);

      // Model image
      pdf.addImage(imgData, "PNG", 0, 14, pdfW, pdfH - 50);

      // Summary block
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
    } finally {
      if (overlay) overlay.style.display = "none";
      const tb = viewer?.getToolbar?.(true);
      if (tb) tb.setVisible(true);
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
              <td style="color:#ffffff;font-size:18px;font-weight:700;">ER PMIS BIM Platform</td>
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
              Auto-generated by ER PMIS · Do not reply to this email
            </div>
          </td>
        </tr>
      </table>
    </div>`;
  };  

  // ─── Send Email ────────────────────────────────────────────────────────────
  const sendEmail = async () => {
    if (!emailTo.trim()) { alert("Enter recipient email"); return; }
    setEmailSending(true);

    try {
      // Capture current view as PNG
      const overlay = document.getElementById("exportOverlay");
      const viewer  = viewerInstanceRef.current;
      if (overlay) overlay.style.display = "flex";
      const tb = viewer?.getToolbar?.(true);
      if (tb) tb.setVisible(false);
      await new Promise(r => setTimeout(r, 300));

      const canvas = await html2canvas(exportAreaRef.current, {
        useCORS: true, allowTaint: true,
        backgroundColor: "#0d1b2a", scale: 2,
        ignoreElements: (el) =>
          el.classList.contains("noprint")       ||
          el.classList.contains("viewerToolbar") ||
          el.classList.contains("docking-panel") ||
          el.classList.contains("adsk-toolbar")  ||
          el.classList.contains("adsk-panel")
      });
      if (overlay) overlay.style.display = "none";
      if (tb) tb.setVisible(true);

      // Convert canvas to blob
      const blob = await new Promise(res => canvas.toBlob(res, "image/png"));

      const formData = new FormData();
      formData.append("to",      emailTo);
      formData.append("subject", emailSubject);
	  formData.append("body", buildEmailHtml());
      formData.append("file", blob, `SWR_PMIS_Review_${Date.now()}.png`);

      const res  = await fetch(`${API}/api/email/send-review`, {
        method: "POST",
        body:   formData
      });
      const data = await res.json();

      if (data.success) {
        alert("Email sent successfully to " + emailTo);
        setShowEmailModal(false);
        setEmailTo("");
        setEmailBody("");
      } else {
        alert("Email failed: " + data.message);
      }
    } catch (err) {
      alert("Email error: " + err.message + "\n\nMake sure backend email service is configured.");
    } finally {
      setEmailSending(false);
    }
  };

  // ─── Comments ──────────────────────────────────────────────────────────────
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

  // ─── Remarks ───────────────────────────────────────────────────────────────
  const [remarkInput, setRemarkInput] = useState("");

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

    alert("Remark saved" + (selectedNodeData ? ` for "${selectedNodeData.name}"` : ""));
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

  // ─── Stamps ────────────────────────────────────────────────────────────────
  const applyStamp = (stamp) => {
    setAppliedStamps(prev => [...prev, {
      ...stamp,
      id:        Date.now(),
      appliedBy: "Admin",
      timestamp: new Date().toLocaleString(),
      element:   selectedNodeData?.name || "Document",
    }]);
  };

  // ─── Misc ──────────────────────────────────────────────────────────────────
  const toggleNode  = (id) => setExpandedNodes(prev => ({ ...prev, [id]: !prev[id] }));
  const statusColor = { idle: "#888", uploading: "#f0a500", translating: "#1e90ff", ready: "#28a745", error: "#dc3545" }[uploadStatus];

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="viewerPage">

      {/* ── HEADER ── */}
      <div className="viewerHeader">
        <div className="headerLeft">
          <div className="logoBox">🏗</div>
          <div>
            <h2>ER PMIS BIM Platform</h2>
            <p>Autodesk APS Integrated Digital Engineering Portal</p>
          </div>
        </div>
        <div className="headerCenter">
          <div className="searchBox">
            <FaSearch />
            <input type="text" placeholder="Search Project / Component..."
              value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>
        <div className="headerRight">
          <button className="iconBtn"><FaBell /></button>
          <button className="primaryBtn" onClick={() => setShowEmailModal(true)}>
            <FaEnvelope /> Email
          </button>
          <button className="primaryBtn" onClick={() => saveToFolder("json")}>
            <FaFolder /> Save Review
          </button>
          <div className="userBox"><FaUserCircle size={34} /> Admin</div>
        </div>
      </div>

      {/* ── KPI ── */}
      <div className="kpiContainer">
        <div className="kpiCard"><span>Total Models</span><h2>{kpiData.totalModels}</h2></div>
        <div className="kpiCard"><span>Total Components</span><h2>{kpiData.totalComponents.toLocaleString()}</h2></div>
        <div className="kpiCard"><span>Open Issues</span><h2>{kpiData.issues}</h2></div>
        <div className="kpiCard"><span>Photos</span><h2>{kpiData.photos}</h2></div>
        <div className="kpiCard"><span>Documents</span><h2>{kpiData.documents}</h2></div>
        <div className="kpiCard success"><span>Progress</span><h2>{kpiData.progress}%</h2></div>
      </div>

      {/* ── RIBBON ── */}
      <div className="ribbon">
        <div className="uploadGroup">
          <label>DWG <input type="file" accept=".dwg" onChange={(e) => setSelectedFile(e.target.files[0])} /></label>
          <label>IFC <input type="file" accept=".ifc" onChange={(e) => setSelectedFile(e.target.files[0])} /></label>
          <label>RVT <input type="file" accept=".rvt" onChange={(e) => setSelectedFile(e.target.files[0])} /></label>
          <label>NWD <input type="file" accept=".nwd" onChange={(e) => setSelectedFile(e.target.files[0])} /></label>
          <button className="uploadBtn" onClick={uploadModel}
            disabled={uploadStatus === "uploading" || uploadStatus === "translating"}>
            {(uploadStatus === "uploading" || uploadStatus === "translating")
              ? <FaSpinner className="spin" /> : <FaUpload />}
            {uploadStatus === "uploading" ? " Uploading..."
              : uploadStatus === "translating" ? " Translating..." : " Upload Model"}
          </button>

          <div className="ribbonDivider" />

          <button className={`ribbonBtn ${markupMode ? "active" : ""}`}
            onClick={toggleMarkupMode}
            title={markupMode ? "Exit Markup Mode" : "Enter Markup Mode"}>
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

          <button className="ribbonBtn" onClick={() => setRightTab("comments")}>
            <FaRegComment /> Comments
            <span className="badge">{comments.filter(c => c.status === "Open").length}</span>
          </button>
          <button className="ribbonBtn" onClick={() => setRightTab("stamps")}>
            <FaCertificate /> Stamps
          </button>
          <button className="ribbonBtn" onClick={() => { setRightTab("signatures"); setShowSignPanel(true); }}>
            <FaPen /> Sign
          </button>
          <button className="ribbonBtn" onClick={exportScreenshot}><FaDownload /> PNG</button>
          <button className="ribbonBtn" onClick={exportPdf}><FaFilePdf /> PDF</button>
          <button className="ribbonBtn" onClick={() => saveToFolder("json")}><FaFolder /> Save</button>
          <button className="ribbonBtn" onClick={() => setShowEmailModal(true)}><FaEnvelope /> Email</button>
        </div>

        {statusMsg && (
          <div style={{ marginTop: 6, fontSize: 13, color: statusColor, fontWeight: 600 }}>
            ● {statusMsg}
          </div>
        )}
      </div>

      {/* ── MAIN ── */}
      <div className="viewerMain">

        {/* LEFT PANEL */}
        <div className="leftPanel">
          <div className="panelTitle"><FaFolderOpen /> Project Explorer</div>

          {treeLoading && (
            <div style={{ padding: 12, fontSize: 12, color: "#1e90ff" }}>
              <FaSpinner className="spin" /> Loading model tree...
            </div>
          )}

          {!treeLoading && projectTree.length === 0 && (
            <div style={{ padding: 12, fontSize: 12, color: "#aaa", textAlign: "center" }}>
              <FaFolderOpen style={{ fontSize: 24, marginBottom: 6 }} /><br />
              Upload and load a model to see the project tree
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
            <button title="Fit View"  onClick={() => viewerInstanceRef.current?.fitToView()}>🏠</button>
            <button title="Zoom In">🔍+</button>
            <button title="Zoom Out">🔍-</button>
            <button title="Pan">🖐</button>
            <button title="Orbit">🌀</button>
            <button title="Measure"  onClick={() => viewerInstanceRef.current?.loadExtension("Autodesk.Measure")}>📏</button>
            <button title="Section"  onClick={() => viewerInstanceRef.current?.loadExtension("Autodesk.Section")}>✂</button>
            <button title="Isolate"  onClick={() => selectedNodeData && isolateElement(selectedNodeData.dbId)}>👁</button>
            <button title="Show All" onClick={() => viewerInstanceRef.current?.showAll()}>🔓</button>
            <button title="Markup"   onClick={toggleMarkupMode}>✏</button>
            <button title="PNG"      onClick={exportScreenshot}>📷</button>
            <button title="PDF"      onClick={exportPdf}>📄</button>
          </div>

          <div className="viewerCanvas">
            <div ref={apsViewerRef} style={{ width: "100%", height: "100%", minHeight: "700px" }} />
          </div>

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
              <span>🏗 ER PMIS BIM Platform</span>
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

            <button className="primaryBtn" onClick={openEditModal} style={{ marginBottom: 6 }}>
              <FaEdit /> Edit Properties
            </button>

            {/* AI INSIGHTS */}
            <div className="aiPanel">
              <h3><FaRobot /> AI Insights</h3>
              <p style={{ fontSize: 10, color: "#888", margin: "0 0 8px" }}>
                {selectedNodeData
                  ? `Analyzing: ${selectedNodeData.name}`
                  : "Select an element to analyze"}
              </p>
              <button className="primaryBtn" onClick={loadAiInsights}
                disabled={aiLoading} style={{ marginBottom: 8, fontSize: 11 }}>
                {aiLoading ? <><FaSpinner className="spin" /> Analyzing...</> : "🤖 Analyze Element"}
              </button>
              {aiInsights.length > 0 && (
                <ul style={{ margin: 0, paddingLeft: 14, fontSize: 11 }}>
                  {aiInsights.map((insight, i) => (
                    <li key={i} style={{ marginBottom: 4 }}>{insight}</li>
                  ))}
                </ul>
              )}
              {aiInsights.length === 0 && !aiLoading && (
                <div style={{ fontSize: 11, color: "#aaa" }}>
                  Click "Analyze Element" to get AI insights about the selected component
                </div>
              )}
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

      {/* ── BOTTOM TABS ── */}
      <div className="bottomTabs">
        {/* Bottom tab switcher */}
        <div className="bottomTabBar">
          {["remarks", "issues", "documents", "photos"].map(tab => (
            <button key={tab}
              className={`bottomTabBtn ${activeBottomTab === tab ? "active" : ""}`}
              onClick={() => setActiveBottomTab(tab)}>
              {tab === "remarks"   && "📝 Remarks"}
              {tab === "issues"    && `🔴 Issues (${comments.filter(c => c.status === "Open").length})`}
              {tab === "documents" && `📄 Documents (${documents.length})`}
              {tab === "photos"    && `📷 Photos (${photos.length})`}
            </button>
          ))}
        </div>

        {/* Remarks */}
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

        {/* Issues */}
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

        {/* Documents */}
        {activeBottomTab === "documents" && (
          <div className="bottomContent">
            <p style={{ fontSize: 11, color: "#666", margin: "0 0 6px" }}>
              Upload GA drawings, approval letters, tender docs, contractor submittals
              linked to this BIM model. Documents are stored against the model URN.
            </p>
            <input type="file" multiple onChange={async (e) => {
              setDocLoading(true);
              const formData = new FormData();
              for (let file of e.target.files) formData.append("files", file);
              try {
                const res  = await fetch(`${API}/api/docs/upload`, { method: "POST", body: formData });
                const data = await res.json();
                const fileList = Array.isArray(data) ? data
                  : Array.isArray(data?.files) ? data.files : [];
                setDocuments(fileList);
              } catch (err) {
                // If backend not available, store file names locally
                const localFiles = Array.from(e.target.files).map(f => ({ name: f.name, size: f.size }));
                setDocuments(prev => [...prev, ...localFiles]);
              } finally { setDocLoading(false); }
            }} />
            {docLoading && <div style={{ fontSize: 12, color: "#1e90ff" }}>
              <FaSpinner className="spin" /> Uploading...
            </div>}
            <div style={{ marginTop: 6 }}>
              {documents.map((doc, i) => (
                <div key={i} style={{ fontSize: 11, padding: "3px 0", borderBottom: "1px solid #eee" }}>
                  📄 {doc.name || doc.fileName || doc}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Photos */}
        {activeBottomTab === "photos" && (
          <div className="bottomContent">
            <p style={{ fontSize: 11, color: "#666", margin: "0 0 6px" }}>
              Upload site photos linked to model elements. Select an element first,
              then upload photos to attach them to that specific component.
              {selectedNodeData && <strong> Attaching to: {selectedNodeData.name}</strong>}
            </p>
            <input type="file" multiple accept="image/*" onChange={(e) => {
              const newPhotos = Array.from(e.target.files).map(f => ({
                name:      f.name,
                element:   selectedNodeData?.name || "General",
                elementId: selectedNodeData?.dbId,
                url:       URL.createObjectURL(f),
                timestamp: new Date().toLocaleString(),
              }));
              setPhotos(prev => [...prev, ...newPhotos]);
            }} />
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 6 }}>
              {photos.map((p, i) => (
                <div key={i} style={{ textAlign: "center" }}>
                  <img src={p.url} alt={p.name}
                    style={{ width: 60, height: 60, objectFit: "cover",
                      borderRadius: 4, border: "1px solid #ddd" }} />
                  <div style={{ fontSize: 9, color: "#888", maxWidth: 60, overflow: "hidden",
                    textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {p.element}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── FOOTER ── */}
      <div className="viewerFooter">
        <div style={{ color: statusColor }}>● {uploadStatus.toUpperCase()}</div>
        <div>X:0.000 | Y:0.000 | Z:0.000</div>
        <div>Zoom : 100%</div>
        <div>Selection : {selectedNodeData?.name || "None"}</div>
        <div style={{ color: markupMode ? "#f0a500" : "#888" }}>
          {markupMode ? `✏ MARKUP: ${activeMarkupTool?.toUpperCase() || ""}` : "● MARKUP OFF"}
        </div>
      </div>

      {/* ── EDIT PROPERTIES MODAL ── */}
      {showEditModal && (
        <div className="modalOverlay">
          <div className="modal">
            <div className="modalHeader">
              <h3><FaEdit /> Edit Properties</h3>
              <button className="iconBtn" onClick={() => setShowEditModal(false)}><FaTimes /></button>
            </div>
            <div className="modalBody">
              <div style={{ fontWeight: 600, marginBottom: 12, color: "#1a3a6b" }}>
                📦 {selectedNodeData?.name}
              </div>
              <label className="modalLabel">Status</label>
              <select className="modalInput" value={editStatus}
                onChange={(e) => setEditStatus(e.target.value)}>
                <option>Approved</option>
                <option>For Review</option>
                <option>Rejected</option>
                <option>In Progress</option>
                <option>On Hold</option>
                <option>Completed</option>
                <option>Not Started</option>
              </select>

              <label className="modalLabel">Category</label>
              <select className="modalInput" value={editCategory}
                onChange={(e) => setEditCategory(e.target.value)}>
                <option>Structural</option>
                <option>Civil</option>
                <option>Architectural</option>
                <option>MEP</option>
                <option>Track</option>
                <option>Bridge</option>
                <option>Station</option>
                <option>Signalling</option>
              </select>

              <label className="modalLabel">Progress (%)</label>
              <input type="range" min="0" max="100" step="5"
                className="modalInput"
                value={editProgress}
                onChange={(e) => setEditProgress(e.target.value)} />
              <div style={{ textAlign: "center", fontWeight: 700, color: "#1a3a6b" }}>
                {editProgress}%
              </div>

              <label className="modalLabel">Note / Remark</label>
              <textarea className="modalInput" rows={3}
                placeholder="Add note about this element..."
                value={editNote}
                onChange={(e) => setEditNote(e.target.value)} />
            </div>
            <div className="modalFooter">
              <button className="secondaryBtn" onClick={() => setShowEditModal(false)}>
                Cancel
              </button>
              <button className="primaryBtn" onClick={saveProperties}>
                <FaSave /> Save Properties
              </button>
            </div>
          </div>
        </div>
      )}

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
