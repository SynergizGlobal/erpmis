import React, { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import DmsTable from "../DmsTable/DmsTable";
import Drafts from "./Drafts";
import BulkUpload from "./BulkUpload";
import styles from "./DmsDocuments.module.css";
import api from "../../../../api/axiosInstance";
import AsyncSelect from "react-select/async";
import Select from "react-select";
import { API_BASE_URL } from "../../../../config";

const MAX_DEPTH = 10;

const errorOutline  = { border: "1.5px solid #dc3545", borderRadius: "4px" };
const errorMsg      = { color: "#dc3545", fontSize: "11px", marginTop: "3px" };
const selectErrorStyles = {
  control: (base) => ({ ...base, borderColor: "#dc3545", "&:hover": { borderColor: "#dc3545" } }),
};


export default function DmsDocuments() {
  const [showUpload, setShowUpload] = useState(false);
  const [showDrafts, setShowDrafts] = useState(false);
  const [activeTab, setActiveTab] = useState("single");
  const [expandedFolders, setExpandedFolders] = useState(new Set());
  const [folderSearch, setFolderSearch] = useState("");
  const [renamingId, setRenamingId] = useState(null);
  const [renameValue, setRenameValue] = useState("");
  const [fileName, setFileName] = useState("");
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedPath, setSelectedPath] = useState([]);
  const [newFolderName, setNewFolderName] = useState("");
  const [openMenu, setOpenMenu] = useState(null);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [showSendPopup, setShowSendPopup] = useState(false);
  const [showUpdatePopup, setShowUpdatePopup] = useState(false);
  const [showVersionsPopup, setShowVersionsPopup] = useState(false);
  const [pendingFolderId, setPendingFolderId] = useState(null);

  const [projects, setProjects] = useState([]);
  const [contracts, setContracts] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [statuses, setStatuses] = useState([]);

  const [toUser, setToUser] = useState(null);

  const location = useLocation();
  
  const [showDetailsPopup, setShowDetailsPopup] = useState(false);

  const [detailsData, setDetailsData] = useState(null);

  const [sending, setSending] = useState(false);

  const [savingDraft, setSavingDraft] = useState(false);

  const [uploading, setUploading] = useState(false);

  const [updating, setUpdating] = useState(false);

  const [pagination, setPagination] = useState({
    page: 0, pageSize: 10, totalRecords: 0, totalPages: 0,
  });
  const [columnFilters, setColumnFilters] = useState({});

  const [docForm, setDocForm] = useState({
    fileName: "", fileNumber: "", revisionNo: "R01", revisionDate: "",
    projectName: "", contractName: "", department: "", currentStatus: "", path: "",
  });

  const [sendForm, setSendForm] = useState({
    sendDocumentId: "", toUser: null, sendSubject: "",
    sendReason: "", responseExpected: "Yes", targetResponseDate: "",
  });

  const [documentFile, setDocumentFile] = useState(null);
  const [folders, setFolders] = useState([]);

  // ── NEW: per-field error states ────────────────────────────────────────────
  const [uploadErrors, setUploadErrors] = useState({});
  const [sendErrors,   setSendErrors]   = useState({});
  // ──────────────────────────────────────────────────────────────────────────

  const rsUploadStyles = (key) => uploadErrors[key] ? selectErrorStyles : undefined;

  const toggleMenu = (e, id) => {
    e.stopPropagation();
    setOpenMenu(prev => (prev === id ? null : id));
  };

  const handleSend = (doc) => {
    if (!doc?.id) { alert("Document ID missing. Cannot send."); return; }
    setSelectedDoc(doc);
    setSendForm({
      sendDocumentId: "", toUser: null, sendSubject: doc.subject || "",
      sendReason: "", responseExpected: "Yes", targetResponseDate: "",
    });
    setSendErrors({});
    setShowSendPopup(true);
    setOpenMenu(null);
  };

  const findFolderPathByNames = (nodes, names, index = 0, path = []) => {
    for (const node of nodes) {
      if (node.name === names[index]) {
        const newPath = [...path, node];
        if (index === names.length - 1) return newPath;
        if (node.children?.length) {
          const result = findFolderPathByNames(node.children, names, index + 1, newPath);
          if (result) return result;
        }
      }
    }
    return null;
  };

  const handleUpdate = (doc) => {
    setSelectedDoc(doc);
    setDocForm({
      fileName: doc["File Name"] || "",
      fileNumber: doc["File Number"] || "",
      revisionNo: doc["Revision No"] || "",
      revisionDate: doc["Revision Date"]?.split("T")[0] || "",
      projectName: doc["Project Name"] || "",
      contractName: doc["Contract Name"] || "",
      department: departments.find(d => d.name === doc["Department"])?.id || "",
      currentStatus: statuses.find(s => s.name === doc["Status"])?.id || "",
      updateReason: "",
    });

    if (doc.Path) {
      const names = doc.Path.split("/").map(s => s.trim()).filter(Boolean);
      const path = findFolderPathByNames(folders, names);
      if (path) {
        setSelectedPath(path);
        setExpandedFolders(new Set(path.map(f => f.id)));
      }
    }
    setShowUpdatePopup(true);
  };

  useEffect(() => {
    if (selectedDoc && departments.length && statuses.length) {
      setDocForm(prev => ({
        ...prev,
        department: departments.find(d => d.name === selectedDoc["Department"])?.id || "",
        currentStatus: statuses.find(s => s.name === selectedDoc["Status"])?.id || "",
      }));
    }
  }, [departments, statuses]);

  useEffect(() => {
    
        const params = new URLSearchParams(location.search);
    
        const documentId = params.get("documentId");
    
        if (documentId) {
    
          openDocumentDetailsFromMail(documentId);
        }
    
      }, [location.search]);

  const handleVersions = (doc) => { setSelectedDoc(doc); setShowVersionsPopup(true); setOpenMenu(null); };

  const handleNotRequired = async (doc) => {
    if (!window.confirm("Mark this document as Not Required?")) return;
    try {
      await api.post("/api/documents/not-required", { documentId: doc.id, path: doc.Path });
      fetchDocuments();
    } catch (err) { console.error(err); }
  };

  const handleSaveDraft = async () => {

    if (savingDraft) return;

    try {

      setSavingDraft(true);

      const payload = {
        id: sendForm.sendDocumentId, docId: selectedDoc.id,
        sendTo: sendForm.toUser?.email || "", sendToUserId: sendForm.toUser?.value || "",
        sendSubject: sendForm.sendSubject, sendReason: sendForm.sendReason,
        responseExpected: sendForm.responseExpected,
        targetResponseDate: sendForm.targetResponseDate,
        attachmentName: selectedDoc["File Name"], status: "Draft",
      };
      await api.post("/api/documents/send-document", payload);
      alert("Draft saved successfully");
      setShowSendPopup(false);
    } catch (err) {
      console.error(err);
      alert(err?.response?.data?.message || err?.response?.data || "Failed to save draft");
    }finally {
      setSavingDraft(false);
    }
  };

  // ── Send Document with validation ─────────────────────────────────────────
  const handleSendDocument = async () => {

    if (sending) return;

    const errs = {};
    if (!sendForm.toUser) errs.toUser = true;
    if (!selectedDoc?.id) { alert("Document ID missing"); return; }

    if (Object.keys(errs).length) { setSendErrors(errs); return; }

    try {

      setSending(true);

      const payload = {
        id: sendForm.sendDocumentId, docId: selectedDoc.id,
        sendTo: sendForm.toUser?.email || "", sendToUserId: sendForm.toUser?.value || "",
        sendSubject: sendForm.sendSubject, sendReason: sendForm.sendReason,
        responseExpected: sendForm.responseExpected,
        targetResponseDate: sendForm.targetResponseDate,
        attachmentName: selectedDoc["File Name"], status: "Send",
      };
      await api.post("/api/documents/send-document", payload);
      alert("Document sent successfully");
      setShowSendPopup(false);
    } catch (err) { console.error(err); }
    finally {
      setSending(false);
    }
  };
  // ──────────────────────────────────────────────────────────────────────────

  const handlePrint = (id, fileName) => {
    const url = `${API_BASE_URL}/api/documents/download/${id}`;
    const lower = fileName.toLowerCase();
    const isPrintable = lower.endsWith(".pdf") || lower.endsWith(".jpg") || lower.endsWith(".jpeg") || lower.endsWith(".png");
    if (!isPrintable) { window.open(url, "_blank"); return; }
    const iframe = document.createElement("iframe");
    iframe.style.display = "none"; iframe.src = url;
    document.body.appendChild(iframe);
    iframe.onload = () => { iframe.contentWindow.focus(); iframe.contentWindow.print(); };
  };

  const openDocumentDetailsFromMail = async (documentId) => {
    
        try {
    
          if (!documentId) return;
    
          const res = await api.get(`/api/documents/view/${documentId}`);
    
          setDetailsData(res.data);
    
          setShowDetailsPopup(true);
    
        } catch (err) {
    
          console.error("Document details error", err);
    
          alert("Failed to load document details");
        }
      };

  const fetchDocuments = async (page = 0, pageSize = 10, filters = {}) => {
    try {
      setLoading(true);
      const payload = { draw: page + 1, start: page * pageSize, length: pageSize, columnFilters: filters };
      const res  = await api.post("/api/documents/filter-data", payload);
      const rows = res.data?.data || [];
      const mapped = rows.map((d) => ({
        id: d.id, folderId: d.folderId,
        "File Type": d.fileType ? d.fileType.replace(/^[^/]+\//, "") : "", "File Number": d.fileNumber || "",
        "File Name": d.fileName || "", "Revision No": d.revisionNumber || "",
        Status: d.status || "", "Project Name": d.projectName || "",
        "Contract Name": d.contractName || "",
        Path: d.folder ? `${d.folder}/${d.subFolder || ""}` : "",
        "Created By": d.createdBy || d.createdByUser || "", "Date Uploaded": (() => { const v = d.dateUploaded || d.createdAt; if (!v) return ""; const dt = new Date(v.replace(" ", "T")); if (isNaN(dt.getTime())) return v; return `${String(dt.getDate()).padStart(2,"0")}-${String(dt.getMonth()+1).padStart(2,"0")}-${dt.getFullYear()}`; })(),
        "Revision Date": (() => { const v = d.revisionDate; if (!v) return ""; const dt = new Date(v.replace(" ", "T")); if (isNaN(dt.getTime())) return v; return `${String(dt.getDate()).padStart(2,"0")}-${String(dt.getMonth()+1).padStart(2,"0")}-${dt.getFullYear()}`; })(), Department: d.department || "",
      }));
      setDocuments(mapped);
      setPagination({
        page, pageSize,
        totalRecords: res.data?.recordsTotal || 0,
        totalPages: Math.ceil((res.data?.recordsTotal || 0) / pageSize),
      });
    } catch (err) { console.error("Error fetching documents:", err); }
    finally      { setLoading(false); }
  };

  const handlePageChange     = (newPage)     => { if (newPage >= 0 && newPage < pagination.totalPages) fetchDocuments(newPage, pagination.pageSize, columnFilters); };
  const handlePageSizeChange = (newPageSize) => fetchDocuments(0, newPageSize, columnFilters);
  const handleFilterChange   = (newFilters)  => { setColumnFilters(newFilters); fetchDocuments(0, pagination.pageSize, newFilters); };

  useEffect(() => {
    const closeMenu = () => setOpenMenu(null);
    document.addEventListener("click", closeMenu);
    return () => document.removeEventListener("click", closeMenu);
  }, []);

  const buildTree = (list) => {
    const map = {};
    list.forEach(f => { map[f.id] = { ...f, children: [] }; });
    const roots = [];
    list.forEach(f => {
      if (f.parentId != null && map[f.parentId]) map[f.parentId].children.push(map[f.id]);
      else roots.push(map[f.id]);
    });
    return roots;
  };

  const fetchFolders = async () => {
    try {
      const res  = await api.get("/api/folders/get");
      const data = Array.isArray(res.data) ? res.data : [];
      setFolders(buildTree(data.map(f => ({ id: f.id, name: f.name, parentId: f.parentId ?? null }))));
    } catch (err) { console.error("Folders fetch error", err); }
  };

  useEffect(() => { fetchDocuments(); fetchFolders(); }, []);

  useEffect(() => {
    if (!pendingFolderId || folders.length === 0) return;
    const path = findFolderPath(folders, pendingFolderId);
    if (path) {
      setSelectedPath(path);
      setExpandedFolders(prev => { const next = new Set(prev); path.forEach(p => next.add(p.id)); return next; });
    }
    setPendingFolderId(null);
  }, [pendingFolderId, folders]);

  // ── Upload Save with validation ───────────────────────────────────────────
  const getUploadErrors = () => {
    const errs = {};
    if (!docForm.fileName)    errs.fileName    = true;
    if (!docForm.fileNumber)  errs.fileNumber  = true;
    if (!docForm.revisionNo)  errs.revisionNo  = true;
    if (!docForm.revisionDate) errs.revisionDate = true;
    if (!docForm.projectName) errs.projectName = true;
    if (!docForm.contractName) errs.contractName = true;
    if (!selectedPath.length) errs.folder      = true;
    return errs;
  };

  const handleSaveDocument = async () => {

     if (uploading) return;

    const errs = getUploadErrors();
    if (Object.keys(errs).length) { setUploadErrors(errs); return; }

    try {

      setUploading(true);

      const fd  = new FormData();
      const last = selectedPath[selectedPath.length - 1];
      const pathString = selectedPath.map(f => f.name).join("/");
      const dto = { ...docForm, folderId: last?.id, path: pathString };
      fd.append("dto", JSON.stringify(dto));
      if (documentFile) fd.append("file", documentFile);
      await api.post("/api/documents/upload", fd);
      alert("Document uploaded successfully");
      setShowUpload(false);
      setDocForm({ fileName: "", fileNumber: "", revisionNo: "R01", revisionDate: "", projectName: "", contractName: "", department: "", currentStatus: "", path: "" });
      setSelectedPath([]); setDocumentFile(null); setFileName("");
      setUploadErrors({});
      fetchDocuments();
    } catch (err) { console.error(err); alert("Upload failed"); }
    finally {
      setUploading(false);
    }
  };
  // ──────────────────────────────────────────────────────────────────────────

  const handleAddFolder = async () => {
    if (!newFolderName) return;
    try {
      const parent = selectedPath[selectedPath.length - 1];
      await api.post("/api/folders/create", { name: newFolderName, parentId: parent ? parent.id : null });
      setNewFolderName("");
      await fetchFolders();
    } catch (err) { console.error("Folder creation failed", err); alert("Failed to create folder"); }
  };

  const renderFolders = (nodes, path = []) =>
    nodes.map(folder => {
      const currentPath = [...path, folder];
      const isExpanded  = expandedFolders.has(folder.id);
      const isSelected  = String(selectedPath[selectedPath.length - 1]?.id) === String(folder.id);

      return (
        <div key={folder.id} className={styles.folderNode}>
          <div className={styles.folderRow}>
            {folder.children?.length > 0 && (
              <span className={styles.arrow} onClick={(e) => { e.stopPropagation(); toggleFolder(folder.id); }}>
                {isExpanded ? "▼" : "▶"}
              </span>
            )}

            {renamingId === folder.id ? (
              <input
                value={renameValue}
                onChange={e => setRenameValue(e.target.value)}
                onBlur={() => { handleRename(folder.id, renameValue); setRenamingId(null); }}
                autoFocus
              />
            ) : (
              <div
                className={`${styles.folderItem} ${isSelected ? styles.activeFolder : ""}`}
                onClick={() => {
                  setSelectedPath(currentPath);
                  // clear folder error as soon as user picks a folder
                  if (uploadErrors.folder) setUploadErrors(prev => ({ ...prev, folder: false }));
                }}
                onDoubleClick={() => { setRenamingId(folder.id); setRenameValue(folder.name); }}
              >
                {isExpanded ? "📂" : "📁"} {folder.name}
              </div>
            )}
          </div>

          {isExpanded && (
            <div className={styles.folderChildren}>
              {renderFolders(folder.children || [], currentPath)}
            </div>
          )}
        </div>
      );
    });

  const toggleFolder = (id) => {
    setExpandedFolders(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const filterFolders = (nodes, query) => {
    if (!query) return nodes;
    const q = query.toLowerCase();
    return nodes.map(node => {
      const children = filterFolders(node.children || [], query);
      const match    = node.name.toLowerCase().includes(q);
      if (match || children.length) return { ...node, children };
      return null;
    }).filter(Boolean);
  };

  const handleRename = async (id, name) => {
    try { await api.put(`/api/folders/rename/${id}`, null, { params: { name } }); fetchFolders(); }
    catch (err) { console.error(err); }
  };

  const livePreviewPath = () => {
    if (!selectedPath.length) return "";
    const base = selectedPath.map(f => f.name).join("/");
    return base + (fileName ? "/" + fileName : "");
  };

  useEffect(() => {
    api.get("/projects/get-project-name").then(r => setProjects(r.data || []));
    api.get("/contract/get-contract-name").then(r => setContracts(r.data || []));
    api.get("/api/departments/get").then(r => setDepartments(r.data || []));
    api.get("/api/statuses/get").then(r => setStatuses(r.data || []));
  }, []);

  const projectOptions    = projects.map(p => ({ value: p.name, label: p.name }));
  const contractOptions   = contracts.map(c => ({ value: c.name, label: c.name }));
  const departmentOptions = departments.map(d => ({ value: d.id, label: d.name }));

  const handleSelectChange = (name, option) => {
    setDocForm(prev => ({ ...prev, [name]: option ? option.value : "" }));
    if (uploadErrors[name]) setUploadErrors(prev => ({ ...prev, [name]: false }));
  };

  const searchUsers = async (inputValue) => {
    try {
      const res = await api.get(`/users/search?query=${inputValue}`);
      return (res.data || []).map(user => ({
        label: `${user.userName} (${user.emailId})`,
        value: user.userId,
        email: user.emailId,
      }));
    } catch (err) { console.error(err); return []; }
  };

  const handleDraftClick = (draft) => {
    setSelectedDoc({ id: draft.docId, docId: draft.docId, "File Name": draft.attachment });
    setSendForm({
      sendDocumentId: draft.id, toUser: draft.sendTo, sendSubject: draft.subject,
      sendReason: draft.reason, responseExpected: draft.responseExpected, targetResponseDate: draft.targetDate,
    });
    setShowDrafts(false);
    setShowSendPopup(true);
  };

  const handleUpdateDocument = async () => {

    if (updating) return;

    try {

      setUpdating(true);

      const fd = new FormData();
      const lastFolder = selectedPath[selectedPath.length - 1];
      const dto = {
        revisionNo: docForm.revisionNo, revisionDate: docForm.revisionDate,
        reasonForUpdate: docForm.updateReason, folderId: lastFolder?.id || null,
        projectName: docForm.projectName || null, contractName: docForm.contractName || null,
        department: docForm.department || null, currentStatus: docForm.currentStatus || null,
      };
      fd.append("dto", JSON.stringify(dto));
      if (documentFile) fd.append("file", documentFile);
      await api.put(`/api/documents/update/${selectedDoc.id}`, fd);
      alert("Document updated successfully");
      setShowUpdatePopup(false);
      fetchDocuments();
    } catch (err) { console.error(err); alert("Update failed"); }
    finally {
      setUpdating(false);
    }
  };

  const findFolderPath = (nodes, targetId, path = []) => {
    for (const node of nodes) {
      const newPath = [...path, node];
      if (String(node.id) === String(targetId)) return newPath;
      if (node.children?.length) {
        const result = findFolderPath(node.children, targetId, newPath);
        if (result) return result;
      }
    }
    return null;
  };

  return (
    <>
      {/* ACTION BAR */}
      <div className={styles.actionBar}>
        {!showDrafts && (
          <>
            <button className="btn btn-primary" onClick={() => { setUploadErrors({}); setShowUpload(true); }}>Upload</button>
            <button className="btn btn-secondary" onClick={() => setShowDrafts(true)}>Drafts</button>
          </>
        )}
        {showDrafts && (
          <button className="btn btn-secondary" onClick={() => setShowDrafts(false)}>Documents</button>
        )}
      </div>

      {/* DOCUMENT TABLE */}
      {showDrafts ? (
        <Drafts key="drafts" onDraftClick={handleDraftClick} />
      ) : (
        <DmsTable
          loading={loading}
          columns={[
            "File Type","File Number","File Name","Revision No","Status",
            "Project Name","Contract Name","Path","Created By","Date Uploaded",
            "Revision Date","Department","Actions",
          ]}
          mockData={documents}
          renderActions={(row) => (
            <div className={styles.actionMenu}>
              <span className={styles.menuIcon} onClick={(e) => toggleMenu(e, row.id)}>⋮</span>
              {openMenu === row.id && (
                <div className={styles.menuDropdown}>
                  <div onClick={() => handleSend(row)}>Send</div>
                  <div onClick={() => handleUpdate(row)}>Update</div>
                  <div onClick={() => handleVersions(row)}>View old versions</div>
                  <div onClick={() => handleNotRequired(row)}>Not required</div>
                  <div onClick={() => window.open(`${API_BASE_URL}/api/documents/download/${row.id}`, "_blank")}>Download</div>
                  <div onClick={() => handlePrint(row.id, row["File Name"])}>Print</div>
                </div>
              )}
            </div>
          )}
          pagination={{
            currentPage: pagination.page, pageSize: pagination.pageSize,
            totalRecords: pagination.totalRecords, totalPages: pagination.totalPages,
            onPageChange: handlePageChange, onPageSizeChange: handlePageSizeChange,
          }}
          onFilterChange={handleFilterChange}
        />
      )}

      {/* ================= UPLOAD MODAL ================= */}
      {showUpload && (
        <div className={styles.overlay}>
          <div className={styles.modal}>
            <div className={styles.header}>
              <h3>Upload Documents</h3>
              <span onClick={() => { setShowUpload(false); setUploadErrors({}); }}>×</span>
            </div>

            <div className={styles.tabs}>
              <button className={activeTab === "single" ? styles.active : ""} onClick={() => setActiveTab("single")}>Single Upload</button>
              <button className={activeTab === "bulk"   ? styles.active : ""} onClick={() => setActiveTab("bulk")}>Bulk Upload</button>
            </div>

            <div className={styles.body}>
              {activeTab === "single" && (
                <>
                  <div className={styles.formGrid}>
                    <div className="form-row">

                      {/* File Name */}
                      <div className="form-field">
                        <label>File Name *</label>
                        <input
                          value={docForm.fileName}
                          onChange={e => {
                            setDocForm({ ...docForm, fileName: e.target.value });
                            if (uploadErrors.fileName) setUploadErrors(prev => ({ ...prev, fileName: false }));
                          }}
                          style={uploadErrors.fileName ? errorOutline : {}}
                        />
                        {uploadErrors.fileName && <p style={errorMsg}>Please enter a file name</p>}
                      </div>

                      {/* File Number */}
                      <div className="form-field">
                        <label>File Number *</label>
                        <input
                          value={docForm.fileNumber}
                          onChange={e => {
                            setDocForm({ ...docForm, fileNumber: e.target.value });
                            if (uploadErrors.fileNumber) setUploadErrors(prev => ({ ...prev, fileNumber: false }));
                          }}
                          style={uploadErrors.fileNumber ? errorOutline : {}}
                        />
                        {uploadErrors.fileNumber && <p style={errorMsg}>Please enter a file number</p>}
                      </div>

                      {/* Revision No */}
                      <div className="form-field">
                        <label>Revision No *</label>
                        <input
                          value={docForm.revisionNo}
                          onChange={e => {
                            setDocForm({ ...docForm, revisionNo: e.target.value });
                            if (uploadErrors.revisionNo) setUploadErrors(prev => ({ ...prev, revisionNo: false }));
                          }}
                          style={uploadErrors.revisionNo ? errorOutline : {}}
                        />
                        {uploadErrors.revisionNo && <p style={errorMsg}>Please enter a revision number</p>}
                      </div>

                      {/* Revision Date */}
                      <div className="form-field">
                        <label>Revision Date *</label>
                        <input
                          type="date"
                          value={docForm.revisionDate}
                          onChange={e => {
                            setDocForm({ ...docForm, revisionDate: e.target.value });
                            if (uploadErrors.revisionDate) setUploadErrors(prev => ({ ...prev, revisionDate: false }));
                          }}
                          style={uploadErrors.revisionDate ? errorOutline : {}}
                        />
                        {uploadErrors.revisionDate && <p style={errorMsg}>Please select a revision date</p>}
                      </div>

                      {/* Project Name */}
                      <div className="form-field">
                        <label>Project Name *</label>
                        <Select
                          options={projectOptions}
                          value={docForm.projectName ? { value: docForm.projectName, label: docForm.projectName } : null}
                          placeholder="Search Project..."
                          isClearable
                          onChange={(opt) => handleSelectChange("projectName", opt)}
                          styles={rsUploadStyles("projectName")}
                        />
                        {uploadErrors.projectName && <p style={errorMsg}>Please select a project</p>}
                      </div>

                      {/* Contract Name */}
                      <div className="form-field">
                        <label>Contract Name *</label>
                        <Select
                          options={contractOptions}
                          value={docForm.contractName ? { value: docForm.contractName, label: docForm.contractName } : null}
                          placeholder="Search Contract..."
                          isClearable
                          onChange={(opt) => handleSelectChange("contractName", opt)}
                          styles={rsUploadStyles("contractName")}
                        />
                        {uploadErrors.contractName && <p style={errorMsg}>Please select a contract</p>}
                      </div>

                    </div>
                  </div>

                  {/* FOLDER TREE */}
                  <div
                    className={styles.folderSection}
                    style={uploadErrors.folder ? { border: "1.5px solid #dc3545", borderRadius: "6px", padding: "8px" } : {}}
                  >
                    <h4>Select Folder {uploadErrors.folder && <span style={{ color: "#dc3545", fontSize: "12px", fontWeight: "normal", marginLeft: "8px" }}>— Please select a folder</span>}</h4>
                    <input
                      className={styles.search}
                      placeholder="Search folders..."
                      value={folderSearch}
                      onChange={(e) => {
                        const value = e.target.value;
                        setFolderSearch(value);
                        if (value) {
                          const expandAll = new Set();
                          const collectIds = (nodes) => { nodes.forEach(n => { expandAll.add(n.id); if (n.children?.length) collectIds(n.children); }); };
                          collectIds(folders);
                          setExpandedFolders(expandAll);
                        }
                      }}
                    />
                    <div className={styles.breadcrumb}>
                      {selectedPath.map((p, i) => (
                        <span key={p.id} onClick={() => { setSelectedPath(selectedPath.slice(0, i + 1)); setExpandedFolders(new Set(selectedPath.slice(0, i + 1).map(x => x.id))); }}>
                          {p.name} /
                        </span>
                      ))}
                    </div>
                    <div style={{ marginBottom: "10px", fontWeight: "500" }}>
                      Selected Folder: {selectedPath.map(p => p.name).join(" / ") || "None"}
                    </div>
                    <div className={styles.folderTree}>
                      {renderFolders(filterFolders(folders, folderSearch))}
                    </div>
                    <div className="form-row">
                      <div className="form-field">
                        <input placeholder="New Folder Name" value={newFolderName} onChange={(e) => setNewFolderName(e.target.value)} />
                      </div>
                      <button className="btn btn-2 btn-primary" onClick={handleAddFolder}>+ Add Folder</button>
                    </div>
                    <div className={styles.pathPreview}>
                      <strong>Live Preview:</strong> <span>{livePreviewPath() || "—"}</span>
                    </div>
                  </div>

                  <div className={styles.formGrid}>
                    <div className="form-row">
                      <div className="form-field">
                        <label>Department</label>
                        <Select
                          options={departmentOptions}
                          value={departmentOptions.find(option => option.value === docForm.department) || null}
                          placeholder="Search Department..."
                          isClearable
                          onChange={(opt) => handleSelectChange("department", opt)}
                        />
                      </div>
                      <div className="form-field">
                        <label>Status</label>
                        <Select
                          options={statuses.map(s => ({ value: s.id, label: s.name }))}
                          value={statuses.map(s => ({ value: s.id, label: s.name })).find(option => option.value === docForm.currentStatus) || null}
                          placeholder="Select Status"
                          isClearable
                          onChange={(opt) => setDocForm(prev => ({ ...prev, currentStatus: opt ? opt.value : "" }))}
                        />
                      </div>
                      <div className="form-field">
                        <label>Document File</label>
                        <input type="file" onChange={(e) => setDocumentFile(e.target.files[0])} />
                      </div>
                    </div>
                  </div>
                </>
              )}

              {activeTab === "bulk" && <BulkUpload />}
            </div>

            <div className={styles.footer}>
              {activeTab === "single" && (
                <button className="btn btn-primary" onClick={handleSaveDocument} disabled={uploading}>
                  {uploading ? (
                    <>
                      <span className={styles.spinner}></span>
                      Uploading...
                    </>
                  ) : (
                    "Save"
                  )}
                </button>
              )}
              <button className="btn btn-white" onClick={() => { setShowUpload(false); setUploadErrors({}); }}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* ================= SEND POPUP ================= */}
      {showSendPopup && (
        <div className={styles.overlay}>
          <div className={styles.modal}>
            <div className={styles.header}>
              <h3>Send Document</h3>
              <span onClick={() => setShowSendPopup(false)}>×</span>
            </div>
            <div className={styles.body}>
              <div className="form-row">

                {/* To — required */}
                <div className="form-field">
                  <label>To *</label>
                  <AsyncSelect
                    placeholder="Search recipient..."
                    loadOptions={searchUsers}
                    value={sendForm.toUser}
                    onChange={(selected) => {
                      setToUser(selected);
                      setSendForm(prev => ({ ...prev, toUser: selected }));
                      if (sendErrors.toUser) setSendErrors(prev => ({ ...prev, toUser: false }));
                    }}
                    isClearable cacheOptions defaultOptions
                    styles={sendErrors.toUser ? selectErrorStyles : undefined}
                  />
                  {sendErrors.toUser && <p style={errorMsg}>Please select a recipient</p>}
                </div>

                <div className="form-field">
                  <label>Subject</label>
                  <input type="text" value={sendForm.sendSubject} onChange={(e) => setSendForm({ ...sendForm, sendSubject: e.target.value })} placeholder="Enter email subject" />
                </div>
                <div className="form-field">
                  <label>Reason for Sending</label>
                  <textarea value={sendForm.sendReason} onChange={(e) => setSendForm({ ...sendForm, sendReason: e.target.value })} placeholder="Enter reason for sending the document" />
                </div>
                <div className="form-field">
                  <label>Response Expected</label>
                  <select value={sendForm.responseExpected} onChange={(e) => setSendForm({ ...sendForm, responseExpected: e.target.value })}>
                    <option value="Yes">Yes</option>
                    <option value="No">No</option>
                  </select>
                </div>
                <div className="form-field">
                  <label>Target Response Date</label>
                  <input type="date" value={sendForm.targetResponseDate} onChange={(e) => setSendForm({ ...sendForm, targetResponseDate: e.target.value })} />
                </div>
                <div className="form-field">
                  <label>Attachments</label>
                  <div className={styles.attachmentsList}>
                    {selectedDoc && (
                      <div className={styles.attachmentItem}>
                        <a href={`/api/documents/download?path=${encodeURIComponent(selectedDoc.Path)}`} target="_blank" rel="noreferrer">
                          📎 {selectedDoc["File Name"]}
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
            <div className={styles.footer}>
              <button className="btn btn-primary" onClick={handleSendDocument} disabled={sending}>
                  {sending ? (
                    <>
                      <span className={styles.spinner}></span>
                      Sending...
                    </>
                  ) : (
                    "Send"
                  )}
                </button>
                <button className="btn btn-white"   onClick={handleSaveDraft} disabled={savingDraft}>
                  {savingDraft ? (
                    <>
                      <span className={styles.spinner}></span>
                      Saving...
                    </>
                  ) : (
                    "Save Draft"
                  )}
                </button>
              <button className="btn btn-red"     onClick={() => setShowSendPopup(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* ================= UPDATE POPUP ================= */}
      {showUpdatePopup && (
        <div className={styles.overlay}>
          <div className={styles.modal}>
            <div className={styles.header}>
              <h3>Update Document</h3>
              <span onClick={() => setShowUpdatePopup(false)}>×</span>
            </div>
            <div className={styles.body}>
              <div className="form-row">
                <div className="form-field"><label>File Name</label><input value={selectedDoc?.["File Name"] || ""} disabled /></div>
                <div className="form-field"><label>File Number</label><input value={selectedDoc?.["File Number"] || ""} disabled /></div>
                <div className="form-field">
                  <label>Revision No</label>
                  <input value={docForm.revisionNo} onChange={(e) => setDocForm({ ...docForm, revisionNo: e.target.value })} />
                </div>
                <div className="form-field">
                  <label>Revision Date</label>
                  <input type="date" value={docForm.revisionDate} onChange={(e) => setDocForm({ ...docForm, revisionDate: e.target.value })} />
                </div>
                <div className="form-field">
                  <label>Project Name</label>
                  <Select options={projectOptions} value={docForm.projectName ? { value: docForm.projectName, label: docForm.projectName } : null} onChange={(opt) => handleSelectChange("projectName", opt)} />
                </div>
                <div className="form-field">
                  <label>Contract Name</label>
                  <Select options={contractOptions} value={docForm.contractName ? { value: docForm.contractName, label: docForm.contractName } : null} onChange={(opt) => handleSelectChange("contractName", opt)} />
                </div>
                <div className="form-field">
                  <label>Department</label>
                  <Select options={departmentOptions} value={departmentOptions.find(o => o.value === docForm.department) || null} onChange={(opt) => handleSelectChange("department", opt)} />
                </div>
                <div className="form-field">
                  <label>Status</label>
                  <Select
                    options={statuses.map(s => ({ value: s.id, label: s.name }))}
                    value={statuses.map(s => ({ value: s.id, label: s.name })).find(o => o.value === docForm.currentStatus) || null}
                    onChange={(opt) => setDocForm({ ...docForm, currentStatus: opt?.value || "" })}
                  />
                </div>
                <div className="form-field">
                  <label>Reason for Update</label>
                  <textarea value={docForm.updateReason || ""} onChange={(e) => setDocForm({ ...docForm, updateReason: e.target.value })} />
                </div>
                <div className="form-field">
                  <label>Upload New Version</label>
                  <input type="file" onChange={(e) => setDocumentFile(e.target.files[0])} />
                </div>
              </div>

              <div className="form-row">
                <div className={styles.folderSection}>
                  <h4>Select Folder</h4>
                  <input className={styles.search} placeholder="Search folders..." value={folderSearch} onChange={(e) => setFolderSearch(e.target.value)} />
                  <div className={styles.breadcrumb}>
                    {selectedPath.map((p, i) => <span key={p.id}>{p.name} /</span>)}
                  </div>
                  <div className={styles.folderTree}>
                    {renderFolders(filterFolders(folders, folderSearch))}
                  </div>
                </div>
              </div>

              <div className="form-row">
                <div className="form-field">
                  <label>Current Document</label>
                  {selectedDoc && (
                    <a href={`/api/documents/download/${selectedDoc.id}`} target="_blank" rel="noreferrer">
                      📎 {selectedDoc["File Name"]}
                    </a>
                  )}
                </div>
              </div>
            </div>
            <div className={styles.footer}>
              <button className="btn btn-primary" onClick={handleUpdateDocument} disabled={updating}>
                {updating ? (
                  <>
                    <span className={styles.spinner}></span>
                    Updating...
                  </>
                ) : (
                  "Save"
                )}
              </button>
              <button className="btn btn-red"     onClick={() => setShowUpdatePopup(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* ================= VERSIONS POPUP ================= */}
      {showVersionsPopup && (
        <div className={styles.overlay}>
          <div className={styles.modal}>
            <div className={styles.header}><h3>Older Versions</h3></div>
            <div className={styles.body}>
              <div className="dataTable">
                <table className={styles.versionsTable}>
                  <thead>
                    <tr><th>File Name</th><th>File Number</th><th>Revision</th><th>Download</th></tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>{selectedDoc?.["File Name"]}</td>
                      <td>{selectedDoc?.["File Number"]}</td>
                      <td>{selectedDoc?.["Revision No"]}</td>
                      <td><a href={`/api/documents/download?path=${encodeURIComponent(selectedDoc?.Path)}`}>Download</a></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
            <div className={styles.footer}>
              <button className="btn btn-2 btn-white" onClick={() => setShowVersionsPopup(false)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {showDetailsPopup && detailsData && (
                    <div className={styles.overlay}>
                      <div className={styles.modal}>
                        
                        <div className={styles.header}>
                          <h3>Document Details</h3>
            
                          <span onClick={() => setShowDetailsPopup(false)}>
                            ×
                          </span>
                        </div>
            
                        <div className={styles.body}>

                          {/* Row 1 */}
                          <div className="form-row">

                            <div className="form-field">
                              <label>File Name</label>
                              <input value={detailsData.fileName || ""} readOnly />
                            </div>

                            <div className="form-field">
                              <label>File Number</label>
                              <input value={detailsData.fileNumber || ""} readOnly />
                            </div>

                            <div className="form-field">
                              <label>Revision No</label>
                              <input value={detailsData.revisionNo || ""} readOnly />
                            </div>

                          </div>

                          {/* Row 2 */}
                          <div className="form-row">

                            <div className="form-field">
                              <label>Revision Date</label>
                              <input
                                value={
                                  detailsData.revisionDate
                                    ? new Date(detailsData.revisionDate)
                                        .toLocaleDateString("en-GB")
                                    : ""
                                }
                                readOnly
                              />
                            </div>

                            <div className="form-field">
                              <label>Status</label>
                              <input
                                value={
                                  detailsData.currentStatus?.name ||
                                  detailsData.status?.name ||
                                  detailsData.currentStatus ||
                                  detailsData.status ||
                                  ""
                                }
                                readOnly
                              />
                            </div>

                            <div className="form-field">
                              <label>Department</label>
                              <input value={detailsData.department?.name || ""} readOnly />
                            </div>

                          </div>

                          {/* Row 3 */}
                          <div className="form-row">

                            <div className="form-field">
                              <label>Project</label>
                              <input value={detailsData.projectName || ""} readOnly />
                            </div>

                            <div className="form-field">
                              <label>Contract</label>
                              <input value={detailsData.contractName || ""} readOnly />
                            </div>

                            <div className="form-field">
                              <label>Uploaded By</label>
                              <input value={detailsData.createdBy || ""} readOnly />
                            </div>

                          </div>

                          {/* Row 4 */}
                          <div className="form-row">

                            <div className="form-field">
                              <label>Uploaded Date</label>
                               <input
                                  value={
                                    detailsData.createdDate
                                      ? new Date(
                                          detailsData.createdDate
                                        ).toLocaleDateString("en-GB")
                                      : ""
                                  }
                                  readOnly
                                />
                            </div>

                            <div className="form-field">
                              <label>Document Location</label>
                              <input value={detailsData.path || ""} readOnly />
                            </div>

                            <div className="form-field">
                              <label>File Type</label>
                              <input
                                value={
                                  detailsData.documentType ||
                                  detailsData.fileType ||
                                  detailsData.tableFileType ||
                                  detailsData.extension ||
                                  ""
                                }
                                readOnly
                              />
                            </div>

                          </div>

                          {/* Full Width Attachment */}
                          <div className="form-row">

                            <div className="form-field" style={{ width: "100%" }}>
                              <label>Attachment</label>

                              <div
                                style={{
                                  padding: "10px 12px",
                                  border: "1px solid #d6dbe4",
                                  borderRadius: "4px",
                                  background: "#fff",
                                  minHeight: "42px",
                                  display: "flex",
                                  alignItems: "center",
                                }}
                              >
                                {detailsData.fileName ? (
                                  <a
                                    href={`${API_BASE_URL}/api/documents/download/${detailsData.id}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    style={{
                                      color: "#0d6efd",
                                      textDecoration: "none",
                                      fontWeight: "500",
                                    }}
                                  >
                                    📎 {detailsData.fileName}
                                  </a>
                                ) : (
                                  "-"
                                )}
                              </div>

                            </div>

                          </div>

                        </div>
                      </div>
                    </div>
                  )}

    </>
  );
}