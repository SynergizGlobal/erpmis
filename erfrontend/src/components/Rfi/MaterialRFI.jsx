import React, { useEffect, useState, useRef } from "react";
import styles from "./MaterialRFI.module.css";
import { API_BASE_URL } from "../../config";

// rfi_enclosure_master columns: id, action, encloser_name, check_list_title,
// rfi_category. Chip label prefers check_list_title, falls back to
// encloser_name -- same tolerant lookup used on the Work RFI page, since
// this master table's check_list_title is NULL for every current row.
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

// Chip-style multi-select, styled via this file's own CSS module classes
// (tagBox / tagChip / tagDropdown / tagOption) rather than inline styles,
// so it matches the underline-field design system already used on this page.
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
        <div ref={containerRef} className={styles.tagWrapper}>
            <div
                className={`${styles.tagBox} ${disabled ? styles.tagBoxDisabled : ""} ${open ? styles.tagBoxOpen : ""}`}
                onClick={() => !disabled && setOpen(o => !o)}
            >
                {selectedOptions.length === 0 && (
                    <span className={styles.tagPlaceholder}>{placeholder}</span>
                )}
                {selectedOptions.map(opt => (
                    <span key={opt.key} className={styles.tagChip}>
                        {opt.label}
                        <span
                            className={styles.tagChipRemove}
                            role="button"
                            aria-label={`Remove ${opt.label}`}
                            onClick={e => {
                                e.stopPropagation();
                                if (!disabled) onToggle(opt.key);
                            }}
                        >
                            ✕
                        </span>
                    </span>
                ))}

                <span className={styles.tagBoxControls}>
                    {selectedOptions.length > 0 && !disabled && (
                        <span
                            className={styles.tagClearAll}
                            role="button"
                            aria-label="Clear all"
                            onClick={e => {
                                e.stopPropagation();
                                onClearAll();
                            }}
                        >
                            ✕
                        </span>
                    )}
                    <span className={styles.tagChevron}>▾</span>
                </span>
            </div>

            {open && !disabled && (
                <div className={styles.tagDropdown}>
                    {remainingOptions.length === 0 && (
                        <div className={styles.tagDropdownEmpty}>{emptyLabel || "No more options"}</div>
                    )}
                    {remainingOptions.map(opt => (
                        <div key={opt.key} className={styles.tagOption} onClick={() => onToggle(opt.key)}>
                            {opt.label}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default function MaterialRFI() {

    const [projects, setProjects] = useState([]);
    const [contracts, setContracts] = useState([]);
    const [items, setItems] = useState([]);
    const [materials, setMaterials] = useState([]);
    const [locations, setLocations] = useState([]);
    const [inspectionTypes, setInspectionTypes] = useState([]);
    const [contractorReps, setContractorReps] = useState([]);

    const [form, setForm] = useState({
        project: "",
        contract: "",
        item: "",
        batchLotNo: "",
        location: "",
        inspectionType: "",
        dateOfInspection: "",
        timeOfInspection: "",
        contractorRepresentative: "",
        description: "",
    });

    const [selectedMaterials, setSelectedMaterials] = useState([]); // array of material ids
    const [materialRows, setMaterialRows] = useState([]); // [{ id, materialName, inspectionQuantity }]

    const [rfiDescriptions, setRfiDescriptions] = useState([]);
    const [selectedRfiDescriptions, setSelectedRfiDescriptions] = useState([]);

    const [enclosures, setEnclosures] = useState([]);
    const [selectedEnclosures, setSelectedEnclosures] = useState([]);

    const [saving, setSaving] = useState(false);

    useEffect(() => {
        Promise.all([
            fetch(`${API_BASE_URL}/rfi/api/projects`).then(r => r.json()).catch(() => []),
            fetch(`${API_BASE_URL}/rfi/api/contracts`).then(r => r.json()).catch(() => []),
            fetch(`${API_BASE_URL}/rfi/api/items`).then(r => r.json()).catch(() => []),
            fetch(`${API_BASE_URL}/rfi/api/materials`).then(r => r.json()).catch(() => []),
            fetch(`${API_BASE_URL}/rfi/api/locations`).then(r => r.json()).catch(() => []),
            fetch(`${API_BASE_URL}/rfi/api/inspectionTypes`).then(r => r.json()).catch(() => []),
            fetch(`${API_BASE_URL}/rfi/api/contractorRepresentatives`).then(r => r.json()).catch(() => []),
        ])
            .then(([projs, conts, itms, mats, locs, insTypes, reps]) => {
                setProjects(Array.isArray(projs) ? projs : []);
                setContracts(Array.isArray(conts) ? conts : []);
                setItems(Array.isArray(itms) ? itms : []);
                setMaterials(Array.isArray(mats) ? mats : []);
                setLocations(Array.isArray(locs) ? locs : []);
                setInspectionTypes(Array.isArray(insTypes) ? insTypes : []);
                setContractorReps(Array.isArray(reps) ? reps : []);
            })
            .catch(err => console.error(err));

        // Enclosures master list (rfi_enclosure_master), scoped to Material RFIs.
        // Reuses the same /rfi/api/enclosures endpoint built for Work RFI --
        // only the rfiCategory changes.
        fetch(`${API_BASE_URL}/rfi/api/enclosures?rfiCategory=MATERIAL`, { credentials: "include" })
            .then(r => r.json())
            .then(data => setEnclosures(Array.isArray(data) ? data : []))
            .catch(() => setEnclosures([]));
    }, []);

    // RFI Description options depend on which materials are selected, same
    // pattern as Work RFI's activity-driven description fetch.
    // ASSUMPTION: /rfi/rfi-type-descriptions takes an "activity" query param
    // regardless of RFI type, with "rfitype" distinguishing the category --
    // confirm with backend whether Material RFI should instead key this off
    // material names under a different param name.
    useEffect(() => {
        if (selectedMaterials.length === 0) {
            setRfiDescriptions([]);
            setSelectedRfiDescriptions([]);
            return;
        }

        const selectedMaterialNames = selectedMaterials
            .map(id => {
                const m = materials.find(mat => String(mat.id ?? mat.material_id) === String(id));
                return m ? (m.name ?? m.material_name) : null;
            })
            .filter(Boolean);

        if (!selectedMaterialNames.length) {
            setRfiDescriptions([]);
            return;
        }

        const params = new URLSearchParams();
        selectedMaterialNames.forEach(name => params.append("activity", name));
        params.append("rfitype", "MATERIAL");

        fetch(`${API_BASE_URL}/rfi/rfi-type-descriptions?${params.toString()}`, { credentials: "include" })
            .then(r => r.json())
            .then(data => setRfiDescriptions(Array.isArray(data) ? data : []))
            .catch(() => setRfiDescriptions([]));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedMaterials, materials]);

    const handleChange = (field, value) => {
        setForm(prev => ({ ...prev, [field]: value }));

        // Materials belong to the selected item. When the item changes, clear
        // the previous item's materials, table rows and RFI descriptions.
        if (field === "item") {
            setSelectedMaterials([]);
            setMaterialRows([]);
            setRfiDescriptions([]);
            setSelectedRfiDescriptions([]);
        }
    };

    // Multi-select material handling
    const toggleMaterial = (materialId) => {
        setSelectedMaterials(prev => {
            const exists = prev.includes(materialId);
            const next = exists
                ? prev.filter(id => id !== materialId)
                : [...prev, materialId];
            return next;
        });
    };

    // Keep the table rows in sync with the multi-select above it
    useEffect(() => {
        setMaterialRows(prev => {
            const existingById = Object.fromEntries(prev.map(r => [r.id, r]));
            return selectedMaterials.map(id => {
                const material = materials.find(m => String(m.id ?? m.material_id) === String(id));
                const name = material
                    ? (material.name ?? material.material_name ?? String(id))
                    : String(id);
                return (
                    existingById[id] || { id, materialName: name, inspectionQuantity: "" }
                );
            });
        });
    }, [selectedMaterials, materials]);

    const handleQuantityChange = (rowId, value) => {
        setMaterialRows(prev =>
            prev.map(row =>
                row.id === rowId ? { ...row, inspectionQuantity: value } : row
            )
        );
    };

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

    const resetForm = () => {
        setForm({
            project: "",
            contract: "",
            item: "",
            batchLotNo: "",
            location: "",
            inspectionType: "",
            dateOfInspection: "",
            timeOfInspection: "",
            contractorRepresentative: "",
            description: "",
        });
        setSelectedMaterials([]);
        setMaterialRows([]);
        setSelectedRfiDescriptions([]);
        setSelectedEnclosures([]);
    };

    const handleCreate = async () => {
        if (!form.project || !form.contract) {
            alert("Please select Project and Contract before creating the RFI.");
            return;
        }
        if (materialRows.length === 0) {
            alert("Please select at least one material.");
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
            materials: materialRows,
            rfiDescriptions: selectedRfiDescriptions,
            enclosures: selectedEnclosures,
        };

        setSaving(true);
        try {
            const res = await fetch(`${API_BASE_URL}/rfi/api/materialRfi/create`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify(payload),
            });
            if (!res.ok) throw new Error("Failed to create RFI");
            alert("Material RFI created successfully.");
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
        <div className={styles.pageWrapper}>
            <div className={styles.formCard}>

                <h2 className={styles.title}>Material RFI</h2>

                <div className={styles.grid}>

                    <div className={styles.field}>
                        <select
                            className={styles.underlineSelect}
                            value={form.project}
                            onChange={e => handleChange("project", e.target.value)}
                        >
                            <option value="">Select Project</option>
                            {projects.map(p => (
                                <option key={p.project_id ?? p.id} value={p.project_id ?? p.id}>
                                    {p.project_name ?? p.name}
                                </option>
                            ))}
                        </select>
                        <label className={styles.fieldLabel}>Project</label>
                    </div>

                    <div className={styles.field}>
                        <select
                            className={styles.underlineSelect}
                            value={form.contract}
                            onChange={e => handleChange("contract", e.target.value)}
                        >
                            <option value="">Select Contract</option>
                            {contracts.map(c => (
                                <option key={c.contract_id ?? c.id} value={c.contract_id ?? c.id}>
                                    {c.contract_name ?? c.name}
                                </option>
                            ))}
                        </select>
                        <label className={styles.fieldLabel}>Contract</label>
                    </div>

                    <div className={styles.field}>
                        <select
                            className={styles.underlineSelect}
                            value={form.item}
                            onChange={e => handleChange("item", e.target.value)}
                        >
                            <option value="">Select Item</option>
                            {items.map(it => (
                                <option key={it.item_id ?? it.id} value={it.item_id ?? it.id}>
                                    {it.item_name ?? it.name}
                                </option>
                            ))}
                        </select>
                        <label className={styles.fieldLabel}>Item</label>
                    </div>

                    <div className={styles.field}>
                        <div className={styles.multiSelectBox}>
                            {materials.length === 0 && (
                                <span className={styles.multiSelectPlaceholder}>
                                    No materials available
                                </span>
                            )}
                            {materials.map(m => {
                                const id = m.id ?? m.material_id;
                                const name = m.name ?? m.material_name;
                                const checked = selectedMaterials.includes(id);
                                return (
                                    <label key={id} className={styles.multiSelectOption}>
                                        <input
                                            type="checkbox"
                                            checked={checked}
                                            onChange={() => toggleMaterial(id)}
                                        />
                                        {name}
                                    </label>
                                );
                            })}
                        </div>
                        <label className={styles.fieldLabel}>Material</label>
                    </div>

                    <div className={styles.field}>
                        <input
                            className={styles.underlineInput}
                            type="text"
                            value={form.batchLotNo}
                            onChange={e => handleChange("batchLotNo", e.target.value)}
                        />
                        <label className={styles.fieldLabel}>Batch/Lot No.</label>
                    </div>

                    <div className={styles.field}>
                        <select
                            className={styles.underlineSelect}
                            value={form.location}
                            onChange={e => handleChange("location", e.target.value)}
                        >
                            <option value="">Select Location</option>
                            {locations.map(l => (
                                <option key={l.id ?? l.location_id} value={l.id ?? l.location_id}>
                                    {l.name ?? l.location_name}
                                </option>
                            ))}
                        </select>
                        <label className={styles.fieldLabel}>Location</label>
                    </div>

                    <div className={styles.field}>
                        <select
                            className={styles.underlineSelect}
                            value={form.inspectionType}
                            onChange={e => handleChange("inspectionType", e.target.value)}
                        >
                            <option value="">Select Inspection Type</option>
                            {inspectionTypes.map(t => (
                                <option key={t.id ?? t.inspection_type_id} value={t.id ?? t.inspection_type_id}>
                                    {t.name ?? t.inspection_type_name}
                                </option>
                            ))}
                        </select>
                        <label className={styles.fieldLabel}>Inspection Type</label>
                    </div>

                    <div className={styles.field}>
                        <input
                            className={styles.underlineInput}
                            type="date"
                            value={form.dateOfInspection}
                            onChange={e => handleChange("dateOfInspection", e.target.value)}
                        />
                        <label className={styles.fieldLabel}>Date of Inspection</label>
                    </div>

                    <div className={styles.field}>
                        <input
                            className={styles.underlineInput}
                            type="time"
                            value={form.timeOfInspection}
                            onChange={e => handleChange("timeOfInspection", e.target.value)}
                        />
                        <label className={styles.fieldLabel}>Time of Inspection</label>
                    </div>

                    <div className={styles.field}>
                        <select
                            className={styles.underlineSelect}
                            value={form.contractorRepresentative}
                            onChange={e => handleChange("contractorRepresentative", e.target.value)}
                        >
                            <option value="">Select Representative</option>
                            {contractorReps.map(r => (
                                <option key={r.id ?? r.user_id} value={r.id ?? r.user_id}>
                                    {r.name ?? r.user_name}
                                </option>
                            ))}
                        </select>
                        <label className={styles.fieldLabel}>Contractor Representative</label>
                    </div>

                    <div className={styles.field}>
                        <TagMultiSelect
                            options={rfiDescriptions.map((d, idx) => ({
                                key: getRfiDescriptionId(d, idx),
                                label: d.rfiDescription ?? d.description ?? d.name,
                            }))}
                            selectedKeys={selectedRfiDescriptions}
                            onToggle={handleRfiDescriptionToggle}
                            onClearAll={clearAllRfiDescriptions}
                            placeholder="Select RFI description(s)..."
                            disabled={selectedMaterials.length === 0}
                            emptyLabel="No descriptions available"
                        />
                        <label className={styles.fieldLabel}>RFI Description</label>
                    </div>

                    <div className={styles.field}>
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
                        <label className={styles.fieldLabel}>Enclosures</label>
                    </div>

                </div>

                <div className={styles.descriptionWrap}>
                    <textarea
                        className={styles.descriptionBox}
                        placeholder="Add Description"
                        value={form.description}
                        onChange={e => handleChange("description", e.target.value)}
                        rows={2}
                    />
                </div>

                <table className={styles.materialTable}>
                    <thead>
                        <tr>
                            <th className={styles.colSNo}>S. No.</th>
                            <th>Material</th>
                            <th>Inspection Quantity</th>
                        </tr>
                    </thead>
                    <tbody>
                        {materialRows.length === 0 && (
                            <tr>
                                <td colSpan={3} className={styles.emptyRow}>
                                    Select materials above to add rows
                                </td>
                            </tr>
                        )}
                        {materialRows.map((row, idx) => (
                            <tr key={row.id}>
                                <td className={styles.colSNo}>{idx + 1}</td>
                                <td>{row.materialName}</td>
                                <td>
                                    <input
                                        type="number"
                                        min="0"
                                        className={styles.qtyInput}
                                        value={row.inspectionQuantity}
                                        onChange={e => handleQuantityChange(row.id, e.target.value)}
                                        placeholder="Enter quantity"
                                    />
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>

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
