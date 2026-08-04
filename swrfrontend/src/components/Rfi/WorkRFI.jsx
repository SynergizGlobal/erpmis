import React, { useEffect, useState } from "react";
import styles from "./WorkRFI.module.css";
import { API_BASE_URL } from "../../config";

export default function WorkRFI() {

    const [projects, setProjects] = useState([]);
    const [contracts, setContracts] = useState([]);
    const [structureTypes, setStructureTypes] = useState([]);
    const [structures, setStructures] = useState([]);
    const [components, setComponents] = useState([]);
    const [elements, setElements] = useState([]);
    const [activities, setActivities] = useState([]);
    const [rfiDescriptions, setRfiDescriptions] = useState([]);
    const [rfiTypes, setRfiTypes] = useState([]);
    const [contractorReps, setContractorReps] = useState([]);
    const [boqItems, setBoqItems] = useState([]);

    const [form, setForm] = useState({
        project: "",
        contract: "",
        structureType: "",
        structure: "",
        component: "",
        element: "",
        activity: "",
        rfiDescription: "",
        rfiRequired: "",       // "Yes" | "No"
        action: "",
        typeOfRfi: "",
        contractorRepresentative: "",
        dateOfSubmission: "",
        timeOfInspection: "",
        dateOfInspection: "",
        boqItemRequired: "",   // "Yes" | "No"
        boqItem: "",
        description: "",
    });

    const [activityRows, setActivityRows] = useState([]); // [{id, activity, unit, scope, completed, inspectionQty}]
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

    // Cascading fetch: Structure Type -> Structures
    useEffect(() => {
        if (!form.structureType) {
            setStructures([]);
            return;
        }
        fetch(`${API_BASE_URL}/rfi/api/structures?structureTypeId=${form.structureType}`)
            .then(r => r.json())
            .then(data => setStructures(Array.isArray(data) ? data : []))
            .catch(() => setStructures([]));
    }, [form.structureType]);

    // Cascading fetch: Structure -> Components
    useEffect(() => {
        if (!form.structure) {
            setComponents([]);
            return;
        }
        fetch(`${API_BASE_URL}/rfi/api/components?structureId=${form.structure}`)
            .then(r => r.json())
            .then(data => setComponents(Array.isArray(data) ? data : []))
            .catch(() => setComponents([]));
    }, [form.structure]);

    // Cascading fetch: Component -> Elements
    useEffect(() => {
        if (!form.component) {
            setElements([]);
            return;
        }
        fetch(`${API_BASE_URL}/rfi/api/elements?componentId=${form.component}`)
            .then(r => r.json())
            .then(data => setElements(Array.isArray(data) ? data : []))
            .catch(() => setElements([]));
    }, [form.component]);

    // Cascading fetch: Element -> Activities
    useEffect(() => {
        if (!form.element) {
            setActivities([]);
            return;
        }
        fetch(`${API_BASE_URL}/rfi/api/activities?elementId=${form.element}`)
            .then(r => r.json())
            .then(data => setActivities(Array.isArray(data) ? data : []))
            .catch(() => setActivities([]));
    }, [form.element]);

    // Activity -> RFI Description options
    useEffect(() => {
        if (!form.activity) {
            setRfiDescriptions([]);
            return;
        }
        fetch(`${API_BASE_URL}/rfi/api/rfiDescriptions?activityId=${form.activity}`)
            .then(r => r.json())
            .then(data => setRfiDescriptions(Array.isArray(data) ? data : []))
            .catch(() => setRfiDescriptions([]));
    }, [form.activity]);

    // Contract -> BOQ items (only fetched when the toggle is Yes)
    useEffect(() => {
        if (form.boqItemRequired !== "Yes" || !form.contract) {
            setBoqItems([]);
            return;
        }
        fetch(`${API_BASE_URL}/rfi/api/boqItems?contractId=${form.contract}`)
            .then(r => r.json())
            .then(data => setBoqItems(Array.isArray(data) ? data : []))
            .catch(() => setBoqItems([]));
    }, [form.boqItemRequired, form.contract]);

    const handleChange = (field, value) => {
        setForm(prev => {
            const next = { ...prev, [field]: value };
            // reset dependent fields when a parent field changes
            if (field === "structureType") {
                next.structure = "";
                next.component = "";
                next.element = "";
                next.activity = "";
            }
            if (field === "structure") {
                next.component = "";
                next.element = "";
                next.activity = "";
            }
            if (field === "component") {
                next.element = "";
                next.activity = "";
            }
            if (field === "element") {
                next.activity = "";
            }
            if (field === "boqItemRequired" && value !== "Yes") {
                next.boqItem = "";
            }
            if (field === "rfiRequired") {

                if (value === "No") {

                    next.action = "";
                    next.typeOfRfi = "";
                    next.contractorRepresentative = "";
                    next.dateOfSubmission = "";
                    next.timeOfInspection = "";
                    next.dateOfInspection = "";
                    next.boqItemRequired = "";
                    next.boqItem = "";
                    next.description = "";
                }

            }
            if (field === "boqItemRequired" && value === "No") {
                next.boqItem = "";
            }
            return next;
        });
    };

    // When an activity is selected, add/update a row in the table
    const addActivityRow = () => {
        if (!form.activity) return;
        const activityObj = activities.find(
            a => String(a.id ?? a.activity_id) === String(form.activity)
        );
        if (!activityObj) return;

        const activityId = activityObj.id ?? activityObj.activity_id;
        const activityName = activityObj.name ?? activityObj.activity_name;
        const unit = activityObj.unit || "";
        const scope = activityObj.scope || "";
        const completed = activityObj.completed_till_date || activityObj.completed || "";

        setActivityRows(prev => {
            const exists = prev.find(r => r.id === activityId);
            if (exists) return prev;
            return [
                ...prev,
                {
                    id: activityId,
                    activity: activityName,
                    unit,
                    scope,
                    completed,
                    inspectionQty: "",
                },
            ];
        });
    };

    const handleInspectionQtyChange = (rowId, value) => {
        setActivityRows(prev =>
            prev.map(row =>
                row.id === rowId ? { ...row, inspectionQty: value } : row
            )
        );
    };

    const removeActivityRow = (rowId) => {
        setActivityRows(prev => prev.filter(r => r.id !== rowId));
    };

    const resetForm = () => {
        setForm({
            project: "",
            contract: "",
            structureType: "",
            structure: "",
            component: "",
            element: "",
            activity: "",
            rfiDescription: "",
            rfiRequired: "",
            action: "",
            typeOfRfi: "",
            contractorRepresentative: "",
            dateOfSubmission: "",
            timeOfInspection: "",
            dateOfInspection: "",
            boqItemRequired: "",
            boqItem: "",
            description: "",
        });
        setActivityRows([]);
    };

    const handleCreate = async () => {
        if (!form.project || !form.contract) {
            alert("Please select Project and Contract before creating the RFI.");
            return;
        }
        if (activityRows.length === 0) {
            alert("Please add at least one activity.");
            return;
        }

        const payload = {
            ...form,
            activities: activityRows,
        };

        setSaving(true);
        try {
            const res = await fetch(`${API_BASE_URL}/rfi/api/workRfi/create`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify(payload),
            });
            if (!res.ok) throw new Error("Failed to create RFI");
            alert("Work RFI created successfully.");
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
                Create Works RFI
                </h2>
            </div>

            <div className="innerPage">

                {/* ── Row 1: Project / Contract / Structure Type ── */}
                <div className="form-row">

                    <div className="form-field">
                        <label>Project *</label>
                        <select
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

                {/* ── Row 2: Structure / Component / Element (cascading) ── */}
                <div className="form-row">

                    <div className="form-field">
                        <label>Structure *</label>
                        <select
                            className="form-control"
                            value={form.structure}
                            onChange={e => handleChange("structure", e.target.value)}
                            disabled={!form.structureType}
                        >
                            <option value="">Select Structure...</option>
                            {structures.map(s => (
                                <option key={s.id ?? s.structure_id} value={s.id ?? s.structure_id}>
                                    {s.name ?? s.structure_name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="form-field">
                        <label>Component *</label>
                        <select
                            className="form-control"
                            value={form.component}
                            onChange={e => handleChange("component", e.target.value)}
                            disabled={!form.structure}
                        >
                            <option value="">Select Component...</option>
                            {components.map(c => (
                                <option key={c.id ?? c.component_id} value={c.id ?? c.component_id}>
                                    {c.name ?? c.component_name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="form-field">
                        <label>Element *</label>
                        <select
                            className="form-control"
                            value={form.element}
                            onChange={e => handleChange("element", e.target.value)}
                            disabled={!form.component}
                        >
                            <option value="">Select Element...</option>
                            {elements.map(el => (
                                <option key={el.id ?? el.element_id} value={el.id ?? el.element_id}>
                                    {el.name ?? el.element_name}
                                </option>
                            ))}
                        </select>
                    </div>

                </div>

                {/* ── Row 3: Activity / RFI Description ── */}
                <div className="form-row">

                    <div className="form-field">
                        <label>Activity *</label>
                        <select
                            className="form-control"
                            value={form.activity}
                            onChange={e => {
                                handleChange("activity", e.target.value);
                            }}
                            disabled={!form.element}
                        >
                            <option value="">Select Activity...</option>
                            {activities.map(a => (
                                <option key={a.id ?? a.activity_id} value={a.id ?? a.activity_id}>
                                    {a.name ?? a.activity_name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="form-field">
                        <label>RFI Description *</label>
                        <select
                            className="form-control"
                            value={form.rfiDescription}
                            onChange={e => handleChange("rfiDescription", e.target.value)}
                            disabled={!form.activity}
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

                {/* Add button for the activity row (add-to-table) */}
                <div className="d-flex align-center">
                    <button
                        type="button"
                        className="btn btn-2 btn-green"
                        onClick={addActivityRow}
                        disabled={!form.activity}
                    >
                        + Add Activity to Table
                    </button>
                </div>

                {/* ── RFI Required Yes/No ── */}
                <div className={styles.toggleField}>
                    <label className={styles.toggleLabel}>RFI Required</label>
                    <div className={styles.toggleGroup}>
                        <label className={styles.radioOption}>
                            <input
                                type="radio"
                                name="rfiRequired"
                                checked={form.rfiRequired === "Yes"}
                                onChange={() => handleChange("rfiRequired", "Yes")}
                            />
                            Yes
                        </label>
                        <label className={styles.radioOption}>
                            <input
                                type="radio"
                                name="rfiRequired"
                                checked={form.rfiRequired === "No"}
                                onChange={() => handleChange("rfiRequired", "No")}
                            />
                            No
                        </label>
                    </div>
                </div>

            {form.rfiRequired === "Yes" && (
                <>

                {/* ── Action / Type of RFI / Contractor Representative ── */}
                <div className="form-row">

                    <div className="form-field">
                        <label>Action *</label>
                        <input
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

                </div>

                {/* ── Date of Submission / Time / Date of Inspection ── */}
                <div className="form-row">

                    <div className="form-field">
                        <label>Date of Submission of RFI *</label>
                        <input
                            type="date"
                            value={form.dateOfSubmission}
                            onChange={e => handleChange("dateOfSubmission", e.target.value)}
                        />
                    </div>

                    <div className="form-field">
                        <label>Time of Inspection *</label>
                        <input
                            type="time"
                            value={form.timeOfInspection}
                            onChange={e => handleChange("timeOfInspection", e.target.value)}
                        />
                    </div>

                    <div className="form-field">
                        <label>Date of Inspection *</label>
                        <input
                            type="date"
                            value={form.dateOfInspection}
                            onChange={e => handleChange("dateOfInspection", e.target.value)}
                        />
                    </div>

                </div>

                </>
            )}

                {/* ── BOQ Item toggle + select ── */}
                <div className={styles.boqRow}>

                    <div className={styles.toggleField}>
                        <label className={styles.toggleLabel}>BOQ Item</label>
                        <div className={styles.toggleGroup}>
                            <label className={styles.radioOption}>
                                <input
                                    type="radio"
                                    name="boqItemRequired"
                                    checked={form.boqItemRequired === "Yes"}
                                    onChange={() => handleChange("boqItemRequired", "Yes")}
                                />
                                Yes
                            </label>
                            <label className={styles.radioOption}>
                                <input
                                    type="radio"
                                    name="boqItemRequired"
                                    checked={form.boqItemRequired === "No"}
                                    onChange={() => handleChange("boqItemRequired", "No")}
                                />
                                No
                            </label>
                        </div>
                    </div>

                    {form.boqItemRequired === "Yes" && (

                        <div className="form-field">

                            <label>Select BOQ Item</label>

                            <select
                                value={form.boqItem}
                                onChange={e=>handleChange("boqItem",e.target.value)}
                            >

                                <option value="">Select BOQ Item</option>

                                {boqItems.map(b=>(
                                    <option
                                        key={b.id}
                                        value={b.id}
                                    >
                                        {b.name ?? b.boq_item_name}
                                    </option>
                                ))}

                            </select>

                        </div>

                        )}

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

                {/* ── Activity table ── */}
                <div className={`dataTable table-responsive ${styles.tableWrapper}`}>
                    <table className={styles.activityTable}>
                        <thead>
                            <tr>
                                <th className={styles.colSNo}>S. No.</th>
                                <th>Activity</th>
                                <th>Unit</th>
                                <th>Scope</th>
                                <th>Completed till date</th>
                                <th>Inspection Qty</th>
                                <th className={styles.colAction}></th>
                            </tr>
                        </thead>
                        <tbody>
                            {activityRows.length === 0 && (
                                <tr>
                                    <td colSpan={7} className={styles.emptyRow}>
                                        Select an activity above and click "Add Activity to Table"
                                    </td>
                                </tr>
                            )}
                            {activityRows.map((row, idx) => (
                                <tr key={row.id}>
                                    <td className={styles.colSNo}>{idx + 1}</td>
                                    <td>{row.activity}</td>
                                    <td>{row.unit}</td>
                                    <td>{row.scope}</td>
                                    <td>{row.completed}</td>
                                    <td>
                                        <input
                                            type="number"
                                            min="0"
                                            className={styles.qtyInput}
                                            value={row.inspectionQty}
                                            onChange={e => handleInspectionQtyChange(row.id, e.target.value)}
                                            placeholder="Enter qty"
                                        />
                                    </td>
                                    <td className={styles.colAction}>
                                        <button
                                            type="button"
                                            className={styles.removeRowBtn}
                                            onClick={() => removeActivityRow(row.id)}
                                            title="Remove row"
                                        >
                                            ✕
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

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