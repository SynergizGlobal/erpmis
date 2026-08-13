import React, { useEffect, useState } from "react";
import styles from "./MaterialRFI.module.css";
import { API_BASE_URL } from "../../config";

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
    }, []);

    const handleChange = (field, value) => {
        setForm(prev => ({ ...prev, [field]: value }));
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

        const payload = {
            ...form,
            materials: materialRows,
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