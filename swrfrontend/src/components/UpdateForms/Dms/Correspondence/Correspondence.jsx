import React, { useEffect, useState, useRef } from "react";
import { useLocation } from "react-router-dom";
import api from "../../../../api/axiosInstance";
import AsyncSelect from "react-select/async";
import Select from "react-select";
import DmsTable from "../DmsTable/DmsTable";
import Drafts from "./Drafts";
import styles from "./Correspondence.module.css";

const formatDate = (v) => {
  if (!v) return "";
  if (Array.isArray(v)) {
    const [year, month, day] = v;
    return `${String(day).padStart(2, "0")}-${String(month).padStart(2, "0")}-${year}`;
  }
  const d = new Date(v);
  if (isNaN(d)) return v;
  return `${String(d.getDate()).padStart(2, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${d.getFullYear()}`;
};

// ── inline styles for validation ──────────────────────────────────────────────
const errorOutline = { border: "1.5px solid #dc3545", borderRadius: "4px" };
const errorMsg     = { color: "#dc3545", fontSize: "11px", marginTop: "3px" };
// react-select custom styles that add a red border when invalid
const selectErrorStyles = {
  control: (base) => ({ ...base, borderColor: "#dc3545", "&:hover": { borderColor: "#dc3545" } }),
};
// ──────────────────────────────────────────────────────────────────────────────

function TagChipInput({ value, onChange, loadOptions, hasError }) {
  const [inputVal, setInputVal] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const inputRef = useRef(null);
  const dropdownRef = useRef(null);
  const abortControllerRef = useRef(null);

  useEffect(() => {
    const handleClick = (e) => {
      if (
        dropdownRef.current && !dropdownRef.current.contains(e.target) &&
        inputRef.current && !inputRef.current.contains(e.target)
      ) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  useEffect(() => {
    return () => { if (abortControllerRef.current) abortControllerRef.current.abort(); };
  }, []);

  const fetchSuggestions = async (val) => {
    if (!val.trim()) return [];
    if (abortControllerRef.current) abortControllerRef.current.abort();
    abortControllerRef.current = new AbortController();
    try {
      const opts = await loadOptions(val);
      return opts.filter((o) => !value.find((v) => v.value === o.value));
    } catch (err) {
      if (err.name !== "AbortError") console.error("Fetch error:", err);
      return [];
    }
  };

  const handleInput = async (e) => {
    const val = e.target.value;
    setInputVal(val);
    if (val.trim()) {
      setIsLoading(true);
      const filtered = await fetchSuggestions(val);
      setIsLoading(false);
      setSuggestions(filtered);
      setShowDropdown(true);
    } else {
      setSuggestions([]);
      setShowDropdown(false);
    }
  };

  const addChip = (chip) => {
    if (!value.find((v) => v.value === chip.value)) onChange([...value, chip]);
    setInputVal(""); setSuggestions([]); setShowDropdown(false);
    inputRef.current?.focus();
  };

  const removeChip = (chipValue) => onChange(value.filter((v) => v.value !== chipValue));

  const handleKeyDown = (e) => {
    if (e.key === "Escape") setShowDropdown(false);
    if (e.key === "Backspace" && !inputVal && value.length > 0) onChange(value.slice(0, -1));
  };

  return (
    <div className={styles.tagChipContainer}>
      <div
        onClick={() => inputRef.current?.focus()}
        className={styles.chipWrapper}
        style={hasError ? errorOutline : {}}
      >
        {value.map((chip) => (
          <span key={chip.value} className={styles.chip}>
            {chip.label}
            <button type="button" onClick={(e) => { e.stopPropagation(); removeChip(chip.value); }} className={styles.chipRemove}>×</button>
          </span>
        ))}
        <input
          ref={inputRef}
          value={inputVal}
          onChange={handleInput}
          onKeyDown={handleKeyDown}
          onFocus={async () => {
            if (inputVal.trim()) {
              setIsLoading(true);
              const filtered = await fetchSuggestions(inputVal);
              setIsLoading(false);
              setSuggestions(filtered);
              setShowDropdown(true);
            }
          }}
          placeholder={value.length === 0 ? "Search reference letter..." : ""}
          className={styles.chipInput}
        />
      </div>
      {showDropdown && (
        <div ref={dropdownRef} className={styles.dropdown}>
          {isLoading && <div className={styles.loadingState}>Loading...</div>}
          {!isLoading && suggestions.map((opt) => (
            <div key={opt.value} onMouseDown={(e) => { e.preventDefault(); addChip(opt); }} className={styles.suggestionItem}>{opt.label}</div>
          ))}
          {!isLoading && suggestions.length === 0 && !inputVal.trim() && (
            <div className={styles.emptyState}>No suggestions</div>
          )}
        </div>
      )}
    </div>
  );
}

export default function Correspondence() {
  const [showUpload, setShowUpload]           = useState(false);
  const [showDrafts, setShowDrafts]           = useState(false);
  const [tableData, setTableData]             = useState([]);
  const [loading, setLoading]                 = useState(false);
  const [toUser, setToUser]                   = useState(null);
  const [ccUsers, setCcUsers]                 = useState([]);
  const [projects, setProjects]               = useState([]);
  const [contracts, setContracts]             = useState([]);
  const [departments, setDepartments]         = useState([]);
  const [detailsData, setDetailsData]         = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [referenceLetters, setReferenceLetters] = useState([]);
  const [statuses, setStatuses]               = useState([]);
  const [existingFiles, setExistingFiles]     = useState([]);
  const [refreshDrafts, setRefreshDrafts]     = useState(0);
  const [currentPage, setCurrentPage]         = useState(1);
  const [pageSize, setPageSize]               = useState(10);
  const [totalRecords, setTotalRecords]       = useState(0);
  const [removedExistingFileIds, setRemovedExistingFileIds] = useState([]);

  const location = useLocation();

  const [sending, setSending] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);

  // ── NEW: per-field error state ─────────────────────────────────────────────
  const [fieldErrors, setFieldErrors] = useState({});
  // ──────────────────────────────────────────────────────────────────────────

  const [form, setForm] = useState({
    correspondenceId: null,
    category: "",
    projectName: "",
    contractName: "",
    letterNumber: "",
    letterDate: "",
    to: "",
    subject: "",
    keyInformation: "",
    requiredResponse: "",
    dueDate: "",
    currentStatus: "",
    department: "",
  });

  const [file, setFile] = useState(null);

  useEffect(() => { fetchInitialData(); }, []);

  useEffect(() => {
    if (!showDrafts) fetchCorrespondence(currentPage, pageSize);
  }, [currentPage, pageSize, showDrafts]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);

    const letterId = params.get("letterId");

    if (letterId) {
      openLetterDetailsFromMail(letterId);
    }
  }, [location.search]);

  useEffect(() => {

    const params = new URLSearchParams(location.search);

    const isReply = params.get("reply");

    if (isReply === "true") {

      const referenceLetter =
        params.get("referenceLetter");

      const subject =
        params.get("subject");

      const to =
        params.get("to");

      if (referenceLetter) {

        setReferenceLetters([
          {
            value: referenceLetter,
            label: referenceLetter,
          },
        ]);

      }


      if (subject) {

        setForm((prev) => ({
          ...prev,
          subject: decodeURIComponent(subject),
        }));

      }

      if (to) {

        setToUser({
          value: decodeURIComponent(to),
          label: decodeURIComponent(to),
        });

      }

      setShowUpload(true);

    }

  }, [location.search]);

  const fetchInitialData = async () => {
    try {
      const [projectsRes, contractsRes, departmentsRes, statusesRes] = await Promise.all([
        api.get("/projects/get-project-name"),
        api.get("/contract/get-contract-name"),
        api.get("/api/departments/get"),
        api.get("/api/statuses/get"),
      ]);
      setProjects(projectsRes.data || []);
      setContracts(contractsRes.data || []);
      setDepartments(departmentsRes.data || []);
      setStatuses(statusesRes.data || []);
    } catch (error) {
      console.error("Error fetching initial data:", error);
    }
  };

  const projectOptions    = projects.map((p) => ({ value: p.name, label: p.name }));
  const contractOptions   = contracts.map((c) => ({ value: c.name, label: c.name }));
  const departmentOptions = departments.map((d) => ({ value: d.id, label: d.name }));

  const fetchCorrespondence = async (page = 1, size = 10) => {
    try {
      setLoading(true);
      const res = await api.post("/api/correspondence/filter-data", {
        draw: page,
        start: (page - 1) * size,
        length: size,
        columnFilters: { "-1": ["send", "Send"] },
      });
      const rows = res.data?.data || [];
      setTotalRecords(res.data?.recordsTotal || 0);
      const mapped = rows.map((r) => ({
        correspondenceId: r.correspondenceId,
        "Reference Number": r.referenceNumber || "",
        Category: r.category || "",
        "Letter No": (
          <span
            style={{ color: "#0d6efd", cursor: "pointer", textDecoration: "underline" }}
            onClick={() => openLetterDetails(r.correspondenceId)}
          >
            {r.letterNumber}
          </span>
        ),
        From: r.from || "",
        To: r.to || "",
        Subject: r.subject || "",
        "Required Response": r.requiredResponse || "",
        "Due Date": formatDate(r.dueDate),
        Project: r.projectName || "",
        Contract: r.contractName || "",
        Status: r.currentStatus || "",
        Department: r.department || "",
        Attachment: r.attachment || "",
        Type: r.type || "",
      }));
      mapped.sort((a, b) => {
        if (a.Type === "Incoming" && b.Type === "Outgoing") return -1;
        if (a.Type === "Outgoing" && b.Type === "Incoming") return 1;
        return 0;
      });
      setTableData(mapped);
    } catch (error) {
      console.error("Fetch error:", error);
    } finally {
      setLoading(false);
    }
  };

  const handlePageChange     = (newPage) => setCurrentPage(newPage + 1);
  const handlePageSizeChange = (newSize) => { setPageSize(newSize); setCurrentPage(1); };

  const openLetterDetails = async (correspondenceId) => {
    try {
      if (!correspondenceId) { console.error("Missing correspondenceId"); return; }
      setShowDetailsModal(true);
      const res = await api.get(`/api/correspondence/view/${correspondenceId}`);
      const transformedData = {
        ...res.data,
        referenceLetters: res.data.refLetters || [],
        attachments: (res.data.files || []).map((f) => ({
          name: f.fileName, url: f.downloadUrl, type: f.fileType, path: f.filePath,
        })),
        status: res.data.currentStatus,
      };
      setDetailsData(transformedData);
    } catch (err) {
      console.error("Letter details error", err);
      alert("Failed to load letter details");
    }
  };

  const openLetterDetailsFromMail = async (correspondenceId) => {
    try {

      if (!correspondenceId) return;

      const res = await api.get(
        `/api/correspondence/view/${correspondenceId}`
      );

      const transformedData = {
        ...res.data,
        referenceLetters: res.data.refLetters || [],
        attachments: (res.data.files || []).map((f) => ({
          name: f.fileName,
          url: f.downloadUrl,
          type: f.fileType,
          path: f.filePath,
        })),
        status: res.data.currentStatus,
      };

      setDetailsData(transformedData);

      setShowDetailsModal(true);

    } catch (err) {
      console.error("Letter details error", err);
      alert("Failed to load correspondence details");
    }
  };

  const searchReferenceLetters = async (inputValue) => {
    try {
      const res = await api.get("/api/correspondence/serchReferenceLetters", { params: { query: inputValue || "" } });
      return (res.data || []).map((item) => ({ value: item, label: item }));
    } catch (err) { console.error(err); return []; }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    // Clear error for this field as user types
    if (fieldErrors[name]) setFieldErrors((prev) => ({ ...prev, [name]: false }));
  };

  const handleSelectChange = (name, option) => {
    setForm((prev) => ({ ...prev, [name]: option ? option.value : "" }));
    if (fieldErrors[name]) setFieldErrors((prev) => ({ ...prev, [name]: false }));
  };

  // ── NEW: returns object { fieldKey: true } for every empty required field ──
  const getFieldErrors = () => {
    const errs = {};
    if (!form.category)         errs.category         = true;
    if (!form.projectName)      errs.projectName      = true;
    if (!form.contractName)     errs.contractName     = true;
    if (!form.letterNumber)     errs.letterNumber     = true;
    if (!form.letterDate)       errs.letterDate       = true;
    if (!toUser?.value)         errs.to               = true;
    if (!form.subject)          errs.subject          = true;
    if (!form.requiredResponse) errs.requiredResponse = true;
    if (!form.currentStatus)    errs.currentStatus    = true;
    if (!form.department)       errs.department       = true;
    if (!file && existingFiles.length === 0) errs.attachment = true;
    return errs;
  };
  // ──────────────────────────────────────────────────────────────────────────

  const handleSend = async () => {

    if (sending) return;

    const errs = getFieldErrors();
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return; // stop — red outlines will appear on every empty required field
    }

    try {

      setSending(true);


      const fd  = new FormData();
      const dto = {
        ...form,
        department:      form.department      ? Number(form.department)      : null,
        currentStatus:   form.currentStatus   ? Number(form.currentStatus)   : null,
        to:              toUser?.value,
        cc:              ccUsers?.map((x) => x.value) || [],
        referenceLetters: referenceLetters?.map((x) => x.value) || [],
        projectName:     form.projectName,
        contractName:    form.contractName,
        action:          "Send",
        removedExistingFiles: removedExistingFileIds,
      };
      fd.append("dto", new Blob([JSON.stringify(dto)], { type: "application/json" }));
      if (file) fd.append("document", file);

      await api.post("/api/correspondence/uploadLetter", fd);
      alert("Letter sent successfully");
      setCurrentPage(1);
      fetchCorrespondence(1, pageSize);
      setShowUpload(false);
      setShowDrafts(false);
      resetForm();
    } catch (error) {
      console.error(error);
      alert(error.response?.data || "Failed to send letter");
    } finally {

      setSending(false);
    }
  };

  const handleDraft = async () => {

    if (savingDraft) return;


    try {

      setSavingDraft(true);

      const fd  = new FormData();
      const dto = {
        ...form,
        department:      form.department      ? Number(form.department)      : null,
        currentStatus:   form.currentStatus   ? Number(form.currentStatus)   : null,
        to:              toUser?.value || "",
        cc:              ccUsers?.map((x) => x.value) || [],
        referenceLetters: referenceLetters?.map((x) => x.value) || [],
        projectName:     form.projectName,
        contractName:    form.contractName,
        action:          "Save as Draft",
        removedExistingFiles: removedExistingFileIds,
      };
      fd.append("dto", new Blob([JSON.stringify(dto)], { type: "application/json" }));
      if (file) fd.append("document", file);

      await api.post("/api/correspondence/uploadLetter", fd);
      alert("Draft saved successfully");
      setShowUpload(false);
      resetForm();
      setRefreshDrafts((prev) => prev + 1);
    } catch (error) {
      console.error(error);
      alert(error.response?.data || "Failed to save draft");
    }finally {

    setSavingDraft(false);
  }
  };

  const searchUsers = async (inputValue) => {
    try {
      const res = await api.get("/users/search", { params: { query: inputValue || "" } });
      return (res.data || []).map((u) => ({ value: u.userName, label: `${u.userName} (${u.emailId})` }));
    } catch (err) { console.error(err); return []; }
  };

  const toInputDate = (v) => {
    if (!v) return "";
    if (Array.isArray(v)) {
      const [year, month, day] = v;
      return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }
    return String(v).slice(0, 10);
  };

  const handleEditDraft = async (correspondenceId) => {
    try {
      const res  = await api.get(`/api/correspondence/view/${correspondenceId}`);
      const data = res.data;

      setReferenceLetters((data.refLetters || []).map((r) => ({ value: r, label: r })));
      setToUser(data.copiedTo ? { value: data.copiedTo, label: data.copiedTo } : null);
      setCcUsers(data.ccRecipient ? [{ value: data.ccRecipient, label: data.ccRecipient }] : []);

      const matchedStatus = statuses.find((s) => s.name === data.currentStatus);
      const matchedDept   = departments.find((d) => d.name === data.department);

      setForm({
        correspondenceId,
        category:         data.category || "",
        projectName:      data.projectName || "",
        contractName:     data.contractName || "",
        letterNumber:     data.letterNumber || "",
        letterDate:       toInputDate(data.letterDate),
        to:               data.copiedTo || "",
        subject:          data.subject || "",
        keyInformation:   data.keyInformation || "",
        requiredResponse: data.requiredResponse || "",
        dueDate:          toInputDate(data.dueDate),
        currentStatus:    matchedStatus ? matchedStatus.id : "",
        department:       matchedDept   ? matchedDept.id   : "",
      });

      setExistingFiles(
        (data.files || []).map((f) => ({ id: f.id, name: f.fileName, url: f.downloadUrl, path: f.filePath }))
      );
      setShowUpload(true);
    } catch (err) {
      console.error("Edit draft error:", err);
    }
  };

  const resetForm = () => {
    setForm({
      correspondenceId: null,
      category: "", projectName: "", contractName: "", letterNumber: "",
      letterDate: "", to: "", subject: "", keyInformation: "",
      requiredResponse: "", dueDate: "", currentStatus: "", department: "",
    });
    setToUser(null);
    setCcUsers([]);
    setReferenceLetters([]);
    setFile(null);
    setExistingFiles([]);
    setRemovedExistingFileIds([]);
    setFieldErrors({}); // ← clear errors on reset
  };

  const handleBackFromDrafts = () => { setShowDrafts(false); setCurrentPage(1); };

  const handleReferenceLetterClick = (letterNumber) => {

    const url = `/swrpmis/letter-view?letterNumber=${encodeURIComponent(letterNumber)}`;
    window.open(url, "_blank");
  };
  // ──────────────────────────────────────────────────────────────────────────

  // ── helper: react-select styles (red border when error, normal otherwise) ──
  const rsStyles = (fieldKey) =>
    fieldErrors[fieldKey] ? selectErrorStyles : undefined;
  // ──────────────────────────────────────────────────────────────────────────

  return (
    <>
      <div className={styles.actionBar}>
        <button className="btn-2 btn-primary" onClick={() => { resetForm(); setShowUpload(true); }}>
          Upload Letter
        </button>
        {!showDrafts ? (
          <button className="btn-2 btn-secondary" onClick={() => setShowDrafts(true)}>Drafts</button>
        ) : (
          <button className="btn-2 btn-secondary" onClick={handleBackFromDrafts}>Correspondence</button>
        )}
      </div>

      <div className={styles.tableWrapper}>
        {showDrafts ? (
          <Drafts key={refreshDrafts} onBack={handleBackFromDrafts} onEdit={handleEditDraft} />
        ) : (
          <DmsTable
            loading={loading}
            columns={[
              "Reference Number","Category","Letter No","From","To","Subject",
              "Required Response","Due Date","Project","Contract","Status","Department","Attachment","Type",
            ]}
            mockData={tableData}
            pagination={{
              currentPage: currentPage - 1,
              totalPages: Math.ceil(totalRecords / pageSize),
              pageSize,
              totalRecords,
              onPageChange: handlePageChange,
              onPageSizeChange: handlePageSizeChange,
            }}
          />
        )}
      </div>

      {/* ── Upload / Edit Letter Modal ── */}
      {showUpload && (
        <div className={styles.overlay}>
          <div className={styles.modal}>
            <div className={styles.header}>
              <h3>{form.correspondenceId ? "Edit Draft" : "Upload Letter"}</h3>
              <span onClick={() => { setShowUpload(false); resetForm(); }}>×</span>
            </div>

            <div className={styles.body}>
              <div className="form-row">

                {/* Category */}
                <div className="form-field">
                  <label>Category *</label>
                  <Select
                    options={[
                      { value: "Contract",       label: "Contract" },
                      { value: "Technical",      label: "Technical" },
                      { value: "Commercial",     label: "Commercial" },
                      { value: "Legal",          label: "Legal" },
                      { value: "Administrative", label: "Administrative" },
                    ]}
                    value={form.category ? { value: form.category, label: form.category } : null}
                    placeholder="Select Category"
                    onChange={(opt) => { handleSelectChange("category", opt); }}
                    styles={rsStyles("category")}
                  />
                  {fieldErrors.category && <p style={errorMsg}>Please select a category</p>}
                </div>

                {/* Project Name */}
                <div className="form-field">
                  <label>Project Name *</label>
                  <Select
                    options={projectOptions}
                    value={form.projectName ? { value: form.projectName, label: form.projectName } : null}
                    placeholder="Search Project..."
                    isClearable
                    onChange={(opt) => { handleSelectChange("projectName", opt); }}
                    styles={rsStyles("projectName")}
                  />
                  {fieldErrors.projectName && <p style={errorMsg}>Please select a project</p>}
                </div>

                {/* Contract Name */}
                <div className="form-field">
                  <label>Contract Name *</label>
                  <Select
                    options={contractOptions}
                    value={form.contractName ? { value: form.contractName, label: form.contractName } : null}
                    placeholder="Search Contract..."
                    isClearable
                    onChange={(opt) => { handleSelectChange("contractName", opt); }}
                    styles={rsStyles("contractName")}
                  />
                  {fieldErrors.contractName && <p style={errorMsg}>Please select a contract</p>}
                </div>

                {/* Letter Number */}
                <div className="form-field">
                  <label>Letter Number *</label>
                  <input
                    name="letterNumber"
                    value={form.letterNumber}
                    onChange={handleChange}
                    placeholder="Enter letter number"
                    style={fieldErrors.letterNumber ? errorOutline : {}}
                  />
                  {fieldErrors.letterNumber && <p style={errorMsg}>Please enter a letter number</p>}
                </div>

                {/* Letter Date */}
                <div className="form-field">
                  <label>Letter Date *</label>
                  <input
                    type="date"
                    name="letterDate"
                    value={form.letterDate}
                    onChange={handleChange}
                    style={fieldErrors.letterDate ? errorOutline : {}}
                  />
                  {fieldErrors.letterDate && <p style={errorMsg}>Please select a letter date</p>}
                </div>

                {/* To */}
                <div className="form-field">
                  <label>To *</label>
                  <AsyncSelect
                    placeholder="Search recipient..."
                    loadOptions={searchUsers}
                    value={toUser}
                    onChange={(selected) => {
                      setToUser(selected);
                      setForm((prev) => ({ ...prev, to: selected ? selected.value : "" }));
                      if (fieldErrors.to) setFieldErrors((prev) => ({ ...prev, to: false }));
                    }}
                    isClearable
                    cacheOptions
                    defaultOptions={true}
                    styles={rsStyles("to")}
                  />
                  {fieldErrors.to && <p style={errorMsg}>Please select a recipient</p>}
                </div>

                {/* CC (optional – no validation) */}
                <div className="form-field">
                  <label>CC</label>
                  <AsyncSelect
                    isMulti
                    placeholder="Search CC recipients..."
                    defaultOptions={true}
                    loadOptions={searchUsers}
                    onChange={setCcUsers}
                    value={ccUsers}
                    closeMenuOnSelect={false}
                    cacheOptions
                  />
                </div>

                {/* Reference Letters (optional) */}
                <div className="form-field">
                  <label>Reference Letters</label>
                  <TagChipInput
                    value={referenceLetters}
                    onChange={setReferenceLetters}
                    loadOptions={searchReferenceLetters}
                  />
                </div>

                {/* Subject */}
                <div className="form-field">
                  <label>Subject *</label>
                  <textarea
                    name="subject"
                    value={form.subject}
                    onChange={handleChange}
                    rows={3}
                    style={fieldErrors.subject ? errorOutline : {}}
                  />
                  {fieldErrors.subject && <p style={errorMsg}>Please enter a subject</p>}
                </div>

                {/* Key Information (optional) */}
                <div className="form-field">
                  <label>Key Information</label>
                  <textarea name="keyInformation" value={form.keyInformation} onChange={handleChange} rows={4} />
                </div>

                {/* Required Response */}
                <div className="form-field">
                  <label>Required Response *</label>
                  <select
                    name="requiredResponse"
                    value={form.requiredResponse}
                    onChange={handleChange}
                    style={fieldErrors.requiredResponse ? errorOutline : {}}
                  >
                    <option value="">Select Required Response</option>
                    <option value="Yes">Yes</option>
                    <option value="No">No</option>
                  </select>
                  {fieldErrors.requiredResponse && <p style={errorMsg}>Please select a required response</p>}
                </div>

                {/* Due Date (optional) */}
                <div className="form-field">
                  <label>Due Date</label>
                  <input type="date" name="dueDate" value={form.dueDate} onChange={handleChange} />
                </div>

                {/* Status */}
                <div className="form-field">
                  <label>Status *</label>
                  <Select
                    options={statuses.map((s) => ({ value: s.id, label: s.name }))}
                    value={
                      statuses.map((s) => ({ value: s.id, label: s.name }))
                             .find((o) => o.value === form.currentStatus) || null
                    }
                    placeholder="Select Status"
                    isClearable
                    onChange={(opt) => {
                      setForm((prev) => ({ ...prev, currentStatus: opt ? opt.value : "" }));
                      if (fieldErrors.currentStatus) setFieldErrors((prev) => ({ ...prev, currentStatus: false }));
                    }}
                    styles={rsStyles("currentStatus")}
                  />
                  {fieldErrors.currentStatus && <p style={errorMsg}>Please select a status</p>}
                </div>

                {/* Department */}
                <div className="form-field">
                  <label>Department *</label>
                  <Select
                    options={departmentOptions}
                    value={departmentOptions.find((o) => o.value === form.department) || null}
                    placeholder="Search Department..."
                    isClearable
                    onChange={(opt) => { handleSelectChange("department", opt); }}
                    styles={rsStyles("department")}
                  />
                  {fieldErrors.department && <p style={errorMsg}>Please select a department</p>}
                </div>

                {/* Attachment */}
                <div className="form-field">
                  <label>Attachment *</label>

                  {existingFiles.length > 0 && (
                    <div style={{ marginBottom: "8px", display: "flex", flexDirection: "column", gap: "4px" }}>
                      {existingFiles.map((f, i) => (
                        <div key={i} style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px" }}>
                          <a href={f.url} target="_blank" rel="noopener noreferrer" style={{ color: "#0d6efd", textDecoration: "underline" }}>
                            📎 {f.name}
                          </a>
                          <button
                            type="button"
                            onClick={() => {
                              const removed = existingFiles[i];
                              if (removed.id) setRemovedExistingFileIds((prev) => [...prev, String(removed.id)]);
                              setExistingFiles((prev) => prev.filter((_, idx) => idx !== i));
                            }}
                            style={{ color: "red", background: "none", border: "none", cursor: "pointer", fontSize: "16px" }}
                            title="Remove"
                          >×</button>
                        </div>
                      ))}
                    </div>
                  )}

                  <input
                    type="file"
                    onChange={(e) => {
                      setFile(e.target.files[0]);
                      if (fieldErrors.attachment) setFieldErrors((prev) => ({ ...prev, attachment: false }));
                    }}
                    style={fieldErrors.attachment ? { outline: "1.5px solid #dc3545", borderRadius: "4px" } : {}}
                  />
                  {fieldErrors.attachment && <p style={errorMsg}>Please attach a file</p>}
                </div>

              </div>
            </div>

            <div className={styles.footer}>
              <button className="btn btn-primary" onClick={handleSend} disabled={sending}>
                {sending ? (
                    <>
                      <span className={styles.sendSpinner}></span>
                      Sending...
                    </>
                  ) : (
                    "Send"
                  )}
              </button>
              <button className="btn btn-white"   onClick={handleDraft} disabled={savingDraft}>
                {savingDraft ? (
                  <>
                    <span className={styles.sendSpinner}></span>
                    Saving...
                  </>
                ) : (
                  "Save as Draft"
                )}
              </button>
              <button className="btn btn-red" onClick={() => { setShowUpload(false); resetForm(); }}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Letter Details Modal ── */}
      {showDetailsModal && detailsData && (
        <div className={styles.overlay}>
          <div className={styles.modal} style={{ maxWidth: "900px" }}>
            <div className={styles.header}>
              <h3>Letter Details</h3>
              <span onClick={() => setShowDetailsModal(false)}>×</span>
            </div>

            <div className={styles.body}>
              <div className="form-row">
                <div className="form-field"><label>Category</label><input value={detailsData.category || ""} readOnly /></div>
                <div className="form-field"><label>Letter No</label><input value={detailsData.letterNumber || ""} readOnly /></div>
                <div className="form-field"><label>Letter Date</label><input value={formatDate(detailsData.letterDate) || ""} readOnly /></div>
                <div className="form-field"><label>Project Name</label><input value={detailsData.projectName || ""} readOnly /></div>
                <div className="form-field"><label>Contract Name</label><input value={detailsData.contractName || ""} readOnly /></div>
                <div className="form-field"><label>Sender</label><input value={detailsData.sender || ""} readOnly /></div>
                <div className="form-field"><label>Copied To</label><input value={detailsData.copiedTo || ""} readOnly /></div>
                <div className="form-field"><label>CC</label><input value={detailsData.ccRecipient || ""} readOnly /></div>
                <div className="form-field"><label>Department</label><input value={detailsData.department || ""} readOnly /></div>
                <div className="form-field"><label>Current Status</label><input value={detailsData.currentStatus || detailsData.status || ""} readOnly /></div>

                <div className="form-field full">
                  <label>Reference Letters</label>
                  <div className={styles.referenceList}>
                    {detailsData.referenceLetters?.length > 0
                      ? detailsData.referenceLetters.map((ref, index) => (
                          <div
                            key={index}
                            className={styles.referenceChip}
                            onClick={() => handleReferenceLetterClick(ref)}
                            style={{ cursor: "pointer" }}
                            title="Click to open in new tab"
                          >
                            📄 <span style={{ textDecoration: "underline", color: "#0d6efd" }}>{ref}</span>
                          </div>
                        ))
                      : <span className={styles.emptyText}>No reference letters</span>
                    }
                  </div>
                </div>

                <div className="form-field full"><label>Subject</label><textarea value={detailsData.subject || ""} readOnly rows={3} /></div>
                <div className="form-field full"><label>Key Information</label><textarea value={detailsData.keyInformation || ""} readOnly rows={4} /></div>
                <div className="form-field"><label>Required Response</label><input value={detailsData.requiredResponse || ""} readOnly /></div>
                <div className="form-field"><label>Due Date</label><input value={formatDate(detailsData.dueDate) || ""} readOnly /></div>

                <div className="form-field full">
                  <label>Attachments</label>
                  <div className={styles.attachmentsGrid}>
                    {detailsData.attachments?.length > 0
                      ? detailsData.attachments.map((file, index) => (
                          <a key={index} href={file.url} target="_blank" rel="noopener noreferrer" className={styles.attachmentCard}>
                            <div className={styles.attachmentIcon}>📎</div>
                            <div className={styles.attachmentInfo}>
                              <span className={styles.attachmentName}>{file.name}</span>
                              <span className={styles.attachmentAction}>Open</span>
                            </div>
                          </a>
                        ))
                      : <span className={styles.emptyText}>No attachments</span>
                    }
                  </div>
                </div>
              </div>
            </div>

            <div className={styles.footer}>
               <button
                className="btn btn-primary"
                onClick={() => {

                  const matchedStatus = statuses.find(
                    (s) => s.name === detailsData.currentStatus
                  );

                  const matchedDept = departments.find(
                    (d) => d.name === detailsData.department
                  );

                  setForm({

                    correspondenceId: null,

                    /* KEEP EMPTY */
                    category: "",

                    projectName: "",

                    contractName: "",

                    letterNumber: "",

                    /* TODAY DATE */
                    letterDate: "",

                    /* ONLY TO USER */
                    to: "",

                    /* ONLY SUBJECT */
                    subject: detailsData.subject
                      ? `Re: ${detailsData.subject}`
                      : "",

                    keyInformation: "",

                    /* KEEP EMPTY */
                    requiredResponse: "",

                    dueDate: "",

                    /* KEEP EMPTY */
                    currentStatus: "",

                    department: "",

                  });

                  setReferenceLetters([
                    {
                      value: detailsData.letterNumber,
                      label: detailsData.letterNumber,
                    },
                  ]);

                  setToUser(null);

                  setCcUsers([]);

                  setFile(null);

                  setExistingFiles([]);

                  setRemovedExistingFileIds([]);

                  setFieldErrors({});

                  setShowDetailsModal(false);

                  setShowUpload(true);

                }}
              >
                Reply
              </button>

              <button className="btn btn-red" onClick={() => setShowDetailsModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}