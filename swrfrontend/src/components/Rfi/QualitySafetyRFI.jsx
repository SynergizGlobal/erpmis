import React, { useEffect, useState } from "react";
import styles from "./QualitySafetyRFI.module.css";
import { API_BASE_URL } from "../../config";

export default function QualitySafetyRFI() {

    const [projects, setProjects] = useState([]);
    const [contracts, setContracts] = useState([]);
    const [structureTypes, setStructureTypes] = useState([]);
    const [rfiDescriptions, setRfiDescriptions] = useState([]);
    const [rfiTypes, setRfiTypes] = useState([]);
    const [contractorReps, setContractorReps] = useState([]);

    const [form, setForm] = useState({
        project: "",
        contract: "",
        structureType: "",
        rfiDescription: "",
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
    }, []);

    // Structure Type -> RFI Description options (Quality/Safety RFI
    // skips Structure/Component/Element/Activity entirely)
    useEffect(() => {
        if (!form.structureType) {
            setRfiDescriptions([]);
            return;
        }
        fetch(`${API_BASE_URL}/rfi/api/rfiDescriptions?structureTypeId=${form.structureType}`)
            .then(r => r.json())
            .then(data => setRfiDescriptions(Array.isArray(data) ? data : []))
            .catch(() => setRfiDescriptions([]));
    }, [form.structureType]);

    const handleChange = (field, value) => {
        setForm(prev => {
            const next = { ...prev, [field]: value };
            if (field === "structureType") {
                next.rfiDescription = "";
            }
            return next;
        });
    };

    const resetForm = () => {
        setForm({
            project: "",
            contract: "",
            structureType: "",
            rfiDescription: "",
            action: "",
            typeOfRfi: "",
            contractorRepresentative: "",
            dateOfSubmission: "",
            timeOfInspection: "",
            dateOfInspection: "",
            description: "",
        });
    };

    const handleCreate = async () => {
        if (!form.project || !form.contract) {
            alert("Please select Project and Contract before creating the RFI.");
            return;
        }
        if (!form.rfiDescription) {
            alert("Please select an RFI Description.");
            return;
        }

        setSaving(true);
        try {
            const res = await fetch(`${API_BASE_URL}/rfi/api/qualitySafetyRfi/create`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify(form),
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
        <div className={styles.pageWrapper}>
            <div className={styles.formCard}>

                <h2 className={styles.title}>Quality/Safety RFI</h2>

                {/* ── Row 1: Project / Contract / Structure Type ── */}
                <div className={styles.grid}>

                    <div className={styles.field}>
                        <label className={styles.fieldLabel}>Project *</label>
                        <select
                            className={styles.select}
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

                    <div className={styles.field}>
                        <label className={styles.fieldLabel}>Contract *</label>
                        <select
                            className={styles.select}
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

                    <div className={styles.field}>
                        <label className={styles.fieldLabel}>Structure Type *</label>
                        <select
                            className={styles.select}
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

                </div>

                {/* ── RFI Description ── */}
                <div className={styles.gridSingle}>
                    <div className={styles.field}>
                        <label className={styles.fieldLabel}>RFI Description *</label>
                        <select
                            className={styles.select}
                            value={form.rfiDescription}
                            onChange={e => handleChange("rfiDescription", e.target.value)}
                            disabled={!form.structureType}
                        >
                            <option value="">Select...</option>
                            {rfiDescriptions.map(d => (
                                <option key={d.id} value={d.id}>
                                    {d.name ?? d.description}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* ── Action / Type of RFI / Contractor Representative ── */}
                <div className={styles.grid}>

                    <div className={styles.field}>
                        <label className={styles.fieldLabel}>Action *</label>
                        <input
                            className={styles.input}
                            type="text"
                            placeholder="Action"
                            value={form.action}
                            onChange={e => handleChange("action", e.target.value)}
                        />
                    </div>

                    <div className={styles.field}>
                        <label className={styles.fieldLabel}>Type of RFI</label>
                        <select
                            className={styles.select}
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

                    <div className={styles.field}>
                        <label className={styles.fieldLabel}>Name of Contractor's Representative *</label>
                        <select
                            className={styles.select}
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

                </div>

                {/* ── Date of Submission / Time / Date of Inspection ── */}
                <div className={styles.grid}>

                    <div className={styles.field}>
                        <label className={styles.fieldLabel}>Date of Submission of RFI *</label>
                        <input
                            className={styles.input}
                            type="date"
                            value={form.dateOfSubmission}
                            onChange={e => handleChange("dateOfSubmission", e.target.value)}
                        />
                    </div>

                    <div className={styles.field}>
                        <label className={styles.fieldLabel}>Time of Inspection *</label>
                        <input
                            className={styles.input}
                            type="time"
                            value={form.timeOfInspection}
                            onChange={e => handleChange("timeOfInspection", e.target.value)}
                        />
                    </div>

                    <div className={styles.field}>
                        <label className={styles.fieldLabel}>Date of Inspection *</label>
                        <input
                            className={styles.input}
                            type="date"
                            value={form.dateOfInspection}
                            onChange={e => handleChange("dateOfInspection", e.target.value)}
                        />
                    </div>

                </div>

                {/* ── Description ── */}
                <div className={styles.descriptionWrap}>
                    <textarea
                        className={styles.descriptionBox}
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