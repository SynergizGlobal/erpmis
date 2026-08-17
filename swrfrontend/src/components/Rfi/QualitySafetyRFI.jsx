import React, { useEffect, useState, useRef } from "react";
import styles from "./QualitySafetyRFI.module.css";
import { API_BASE_URL } from "../../config";

// rfi_enclosure_master columns: id, action, encloser_name, check_list_title,
// rfi_category. Chip label prefers check_list_title, falls back to
// encloser_name (check_list_title is NULL for every current row).
function getEnclosureId(e) {
    const id = e.id ?? e.enclosureId ?? e.enclosure_id ?? e.encloserId ?? e.encloser_id;
    return id === undefined || id === null ? "" : String(id);
}

function getEnclosureLabel(e) {
    return (
        e.checkListTitle ?? e.check_list_title ?? e.checklist_title ??
        e.encloserName ?? e.encloser_name ?? e.enclosure_name ??
        getEnclosureId(e)
    );
}

function getRfiDescriptionId(d, idx) {
    const id = d.id ?? d.rfiDescriptionId ?? d.rfi_description_id ?? d.descriptionId ?? d.description_id;
    if (id === undefined || id === null || id === "") {
        // eslint-disable-next-line no-console
        console.warn(
            "RFI description object has no recognizable id field. Falling back to array index. Raw object:",
            d
        );
        return `idx-${idx}`;
    }
    return String(id);
}

// Chip-style multi-select, styled inline (this file uses plain "form-field"
// / "form-control" classes rather than a CSS-module design system like
// WorkRFI.module.css, so inline styles keep it self-contained without
// needing to guess at this file's real global CSS).
function TagMultiSelect({ options, selectedKeys, onToggle, onClearAll, placeholder, disabled, emptyLabel }) {
    const [open, setOpen] = useState(false);
    const containerRef = useRef(null);

    useEffect(() => {
        function handleClickOutside(e) {
            if (containerRef.current && !containerRef.current.contains(e.target)) {
                setOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const selectedOptions = selectedKeys
        .map(key => options.find(o => o.key === key))
        .filter(Boolean);
    const remainingOptions = options.filter(o => !selectedKeys.includes(o.key));

    return (
        <div ref={containerRef} style={{ position: "relative" }}>
            <div
                onClick={() => !disabled && setOpen(o => !o)}
                style={{
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    gap: 6,
                    minHeight: 36,
                    padding: "4px 8px",
                    border: `1px solid ${open ? "#3b82f6" : "#cbd5e1"}`,
                    borderRadius: 6,
                    background: disabled ? "#f1f5f9" : "#fff",
                    cursor: disabled ? "not-allowed" : "text",
                    boxShadow: open ? "0 0 0 3px rgba(59,130,246,0.15)" : "none",
                }}
            >
                {selectedOptions.length === 0 && (
                    <span style={{ color: "#94a3b8", fontSize: 14, padding: "0 4px" }}>
                        {placeholder}
                    </span>
                )}
                {selectedOptions.map(opt => (
                    <span
                        key={opt.key}
                        style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                            background: "#e2e8f0",
                            color: "#1e293b",
                            borderRadius: 4,
                            padding: "3px 6px",
                            fontSize: 13,
                        }}
                    >
                        {opt.label}
                        <span
                            role="button"
                            aria-label={`Remove ${opt.label}`}
                            onClick={e => {
                                e.stopPropagation();
                                if (!disabled) onToggle(opt.key);
                            }}
                            style={{ cursor: disabled ? "not-allowed" : "pointer", fontWeight: "bold", lineHeight: 1 }}
                        >
                            ✕
                        </span>
                    </span>
                ))}

                <span style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8 }}>
                    {selectedOptions.length > 0 && !disabled && (
                        <span
                            role="button"
                            aria-label="Clear all"
                            onClick={e => {
                                e.stopPropagation();
                                onClearAll();
                            }}
                            style={{ cursor: "pointer", color: "#64748b", fontWeight: "bold" }}
                        >
                            ✕
                        </span>
                    )}
                    <span style={{ color: "#94a3b8", fontSize: 11 }}>▾</span>
                </span>
            </div>

            {open && !disabled && (
                <div
                    style={{
                        position: "absolute",
                        zIndex: 20,
                        top: "calc(100% + 4px)",
                        left: 0,
                        right: 0,
                        maxHeight: 220,
                        overflowY: "auto",
                        background: "#fff",
                        border: "1px solid #cbd5e1",
                        borderRadius: 6,
                        boxShadow: "0 6px 16px rgba(15,23,42,0.12)",
                    }}
                >
                    {remainingOptions.length === 0 && (
                        <div style={{ padding: "8px 10px", fontSize: 13, color: "#94a3b8" }}>
                            {emptyLabel || "No more options"}
                        </div>
                    )}
                    {remainingOptions.map(opt => (
                        <div
                            key={opt.key}
                            onClick={() => onToggle(opt.key)}
                            style={{ padding: "8px 10px", fontSize: 14, cursor: "pointer" }}
                            onMouseEnter={e => (e.currentTarget.style.background = "#f1f5f9")}
                            onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
                        >
                            {opt.label}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default function QualitySafetyRFI() {

    const [projects, setProjects] = useState([]);
    const [contracts, setContracts] = useState([]);
    const [structureTypes, setStructureTypes] = useState([]);
    const [rfiDescriptions, setRfiDescriptions] = useState([]);
    const [selectedRfiDescriptions, setSelectedRfiDescriptions] = useState([]);

    const [enclosures, setEnclosures] = useState([]);
    const [selectedEnclosures, setSelectedEnclosures] = useState([]);

    const [rfiTypes, setRfiTypes] = useState([]);
    const [contractorReps, setContractorReps] = useState([]);

    const [form, setForm] = useState({
        project: "",
        contract: "",
        structureType: "",
        action: "",
        typeOfRfi: "",
        contractorRepresentative: "",
        dateOfSubmission: "",
        timeOfInspection: "",
        dateOfInspection: "",
        description: "",
    });

    const [saving, setSaving] = useState(false);

    useEffect(() => {
        Promise.all([
            fetch(`${API_BASE_URL}/rfi/api/projects`).then(r => r.json()).catch(() => []),
            fetch(`${API_BASE_URL}/rfi/api/contracts`).then(r => r.json()).catch(() => []),
            fetch(`${API_BASE_URL}/rfi/api/structureTypes`).then(r => r.json()).catch(() => []),
            fetch(`${API_BASE_URL}/rfi/api/rfiTypes`).then(r => r.json()).catch(() => []),
            fetch(`${API_BASE_URL}/rfi/api/contractorRepresentatives`).then(r => r.json()).catch(() => []),
        ])
            .then(([projs, conts, sTypes, rTypes, reps]) => {
                setProjects(Array.isArray(projs) ? projs : []);
                setContracts(Array.isArray(conts) ? conts : []);
                setStructureTypes(Array.isArray(sTypes) ? sTypes : []);
                setRfiTypes(Array.isArray(rTypes) ? rTypes : []);
                setContractorReps(Array.isArray(reps) ? reps : []);
            })
            .catch(err => console.error(err));

        // Enclosures master list (rfi_enclosure_master). NOTE: this combined
        // Quality/Safety page has no visible way to distinguish which of
        // the two RfiCategory values (QUALITY vs SAFETY) a given submission
        // belongs to -- using QUALITY as a placeholder rfiCategory filter
        // here. See the note at the end of this response.
        fetch(`${API_BASE_URL}/rfi/api/enclosures?rfiCategory=QUALITY`, { credentials: "include" })
            .then(r => r.json())
            .then(data => setEnclosures(Array.isArray(data) ? data : []))
            .catch(() => setEnclosures([]));
    }, []);

    // Structure Type -> RFI Description options (Quality/Safety RFI
    // skips Structure/Component/Element/Activity entirely)
    useEffect(() => {
        if (!form.structureType) {
            setRfiDescriptions([]);
            setSelectedRfiDescriptions([]);
            return;
        }
        fetch(`${API_BASE_URL}/rfi/api/rfiDescriptions?structureTypeId=${form.structureType}`)
            .then(r => r.json())
            .then(data => setRfiDescriptions(Array.isArray(data) ? data : []))
            .catch(() => setRfiDescriptions([]));
    }, [form.structureType]);

    const handleRfiDescriptionToggle = (idStr) => {
        setSelectedRfiDescriptions(prev =>
            prev.includes(idStr) ? prev.filter(id => id !== idStr) : [...prev, idStr]
        );
    };
    const clearAllRfiDescriptions = () => setSelectedRfiDescriptions([]);

    const handleEnclosureToggle = (idStr) => {
        setSelectedEnclosures(prev =>
            prev.includes(idStr) ? prev.filter(id => id !== idStr) : [...prev, idStr]
        );
    };
    const clearAllEnclosures = () => setSelectedEnclosures([]);

    const handleChange = (field, value) => {
        setForm(prev => {
            const next = { ...prev, [field]: value };
            if (field === "structureType") {
                setSelectedRfiDescriptions([]);
            }
            return next;
        });
    };

    const resetForm = () => {
        setForm({
            project: "",
            contract: "",
            structureType: "",
            action: "",
            typeOfRfi: "",
            contractorRepresentative: "",
            dateOfSubmission: "",
            timeOfInspection: "",
            dateOfInspection: "",
            description: "",
        });
        setSelectedRfiDescriptions([]);
        setSelectedEnclosures([]);
    };

    const handleCreate = async () => {
        if (!form.project || !form.contract) {
            alert("Please select Project and Contract before creating the RFI.");
            return;
        }
        if (selectedRfiDescriptions.length === 0) {
            alert("Please select at least one RFI Description.");
            return;
        }
        if (selectedEnclosures.length === 0) {
            alert("Please select at least one Enclosure.");
            return;
        }

        const payload = {
            ...form,
            rfiDescriptions: selectedRfiDescriptions,
            enclosures: selectedEnclosures,
        };

        setSaving(true);
        try {
            const res = await fetch(`${API_BASE_URL}/rfi/api/qualitySafetyRfi/create`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify(payload),
            });
            if (!res.ok) throw new Error("Failed to create RFI");
            alert("Quality/Safety RFI created successfully.");
            resetForm();
        } catch (err) {
            console.error(err);
            alert("Something went wrong while creating the RFI.");
        } finally {
            setSaving(false);
        }
    };

    const handleCancel = () => {
        resetForm();
    };

    return (
        <div className="card">

            <div className="formHeading">
                <h2 className="center-align">
                    Quality/Safety RFI
                </h2>
            </div>

            <div className="innerPage">

                {/* ── Row 1: Project / Contract / Structure Type ── */}
                <div className="form-row">

                    <div className="form-field">
                        <label>Project *</label>
                        <select
                            className="form-control"
                            value={form.project}
                            onChange={e => handleChange("project", e.target.value)}
                        >
                            <option value="">Select...</option>
                            {projects.map(p => (
                                <option key={p.project_id ?? p.id} value={p.project_id ?? p.id}>
                                    {p.project_name ?? p.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="form-field">
                        <label>Contract *</label>
                        <select
                            className="form-control"
                            value={form.contract}
                            onChange={e => handleChange("contract", e.target.value)}
                        >
                            <option value="">Select...</option>
                            {contracts.map(c => (
                                <option key={c.contract_id ?? c.id} value={c.contract_id ?? c.id}>
                                    {c.contract_name ?? c.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="form-field">
                        <label>Structure Type *</label>
                        <select
                            className="form-control"
                            value={form.structureType}
                            onChange={e => handleChange("structureType", e.target.value)}
                        >
                            <option value="">Select...</option>
                            {structureTypes.map(t => (
                                <option key={t.id ?? t.structure_type_id} value={t.id ?? t.structure_type_id}>
                                    {t.name ?? t.structure_type_name}
                                </option>
                            ))}
                        </select>
                    </div>


                {/* ── RFI Description ── */}
                    <div className="form-field">
                        <label>RFI Description *</label>
                        <TagMultiSelect
                            options={rfiDescriptions.map((d, idx) => ({
                                key: getRfiDescriptionId(d, idx),
                                label: d.name ?? d.description ?? d.rfiDescription,
                            }))}
                            selectedKeys={selectedRfiDescriptions}
                            onToggle={handleRfiDescriptionToggle}
                            onClearAll={clearAllRfiDescriptions}
                            placeholder="Select RFI description(s)..."
                            disabled={!form.structureType}
                            emptyLabel="No descriptions available"
                        />
                    </div>

                    <div className="form-field">
                        <label>Enclosures *</label>
                        <TagMultiSelect
                            options={enclosures.map(e => ({
                                key: getEnclosureId(e),
                                label: getEnclosureLabel(e),
                            }))}
                            selectedKeys={selectedEnclosures}
                            onToggle={handleEnclosureToggle}
                            onClearAll={clearAllEnclosures}
                            placeholder="Select enclosures..."
                            emptyLabel={enclosures.length === 0 ? "No enclosures available." : "All enclosures selected"}
                        />
                    </div>

                {/* ── Action / Type of RFI / Contractor Representative ── */}
                

                    <div className="form-field">
                        <label>Action *</label>
                        <input
                            className="form-control"
                            type="text"
                            placeholder="Action"
                            value={form.action}
                            onChange={e => handleChange("action", e.target.value)}
                        />
                    </div>

                    <div className="form-field">
                        <label>Type of RFI</label>
                        <select
                            className="form-control"
                            value={form.typeOfRfi}
                            onChange={e => handleChange("typeOfRfi", e.target.value)}
                        >
                            <option value="">Select...</option>
                            {rfiTypes.map(t => (
                                <option key={t.id} value={t.id}>
                                    {t.name ?? t.type_name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="form-field">
                        <label>Name of Contractor's Representative *</label>
                        <select
                            className="form-control"
                            value={form.contractorRepresentative}
                            onChange={e => handleChange("contractorRepresentative", e.target.value)}
                        >
                            <option value="">Select Representative...</option>
                            {contractorReps.map(r => (
                                <option key={r.id ?? r.user_id} value={r.id ?? r.user_id}>
                                    {r.name ?? r.user_name}
                                </option>
                            ))}
                        </select>
                    </div>


                {/* ── Date of Submission / Time / Date of Inspection ── */}

                    <div className="form-field">
                        <label>Date of Submission of RFI *</label>
                        <input
                            className="form-control"
                            type="date"
                            value={form.dateOfSubmission}
                            onChange={e => handleChange("dateOfSubmission", e.target.value)}
                        />
                    </div>

                    <div className="form-field">
                        <label>Time of Inspection *</label>
                        <input
                            className="form-control"
                            type="time"
                            value={form.timeOfInspection}
                            onChange={e => handleChange("timeOfInspection", e.target.value)}
                        />
                    </div>

                    <div className="form-field">
                        <label>Date of Inspection *</label>
                        <input
                            className="form-control"
                            type="date"
                            value={form.dateOfInspection}
                            onChange={e => handleChange("dateOfInspection", e.target.value)}
                        />
                    </div>

                    <div className="form-field"></div>

                    <div className="form-field"></div>

                </div>

                {/* ── Description ── */}
                <div className="form-field">
                    <label>Description</label>
                    <textarea
                        className="form-control"
                        placeholder="Add Description"
                        value={form.description}
                        onChange={e => handleChange("description", e.target.value)}
                        rows={3}
                    />
                </div>

                {/* ── Actions ── */}
                <div className={styles.actionsRow}>
                    <button
                        className={styles.btnCreate}
                        onClick={handleCreate}
                        disabled={saving}
                    >
                        {saving ? "Creating..." : "Create"}
                    </button>
                    <button
                        className={styles.btnCancel}
                        onClick={handleCancel}
                        disabled={saving}
                    >
                        Cancel
                    </button>
                </div>
            </div>
        </div>
    );
}