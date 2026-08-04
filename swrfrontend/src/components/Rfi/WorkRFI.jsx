import React, { useEffect, useState, useRef } from "react";
import styles from "./WorkRFI.module.css";
import { API_BASE_URL } from "../../config";
// Adjust this path to wherever Formation/services/rfiContextStore.js actually
// sits relative to this file - this assumes a sibling "Formation" folder.
import { getRfiContext, clearRfiContext } from "../Formation/services/rfiContextStore";

// ── name-matching helpers for auto-filling cascading dropdowns ──────────
// We only get NAMES from the 3D viewer (structure name, element name), not
// the master-data IDs this form's <select> values actually use, so every
// auto-fill step below re-resolves by name against whatever each endpoint
// returns - exact match first, then a loose contains-either-way fallback.
// If nothing matches, the field is left on "Select..." rather than guessed.
function norm(s) {
    return (s || "").toString().trim().toLowerCase();
}
function findByName(list, name, keys) {
    const target = norm(name);
    if (!target || !Array.isArray(list) || !list.length) return null;
    let hit = list.find(item => keys.some(k => norm(item[k]) === target));
    if (hit) return hit;
    hit = list.find(item =>
        keys.some(k => {
            const v = norm(item[k]);
            return v && (v.includes(target) || target.includes(v));
        })
    );
    return hit || null;
}
function idOf(item, keys) {
    if (!item) return "";
    for (const k of keys) if (item[k] != null) return String(item[k]);
    return "";
}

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

    // ── right-click-from-3D-viewer context, read once and consumed as each
    // cascading list arrives (project/contract by id, the rest by name) ──
    // IMPORTANT: the read here must stay side-effect-free. React 18
    // StrictMode calls useState initializer functions TWICE on mount to
    // surface impure code - if this initializer also cleared sessionStorage,
    // the first call would read the real context and clear it, then the
    // second call would read nothing and React would keep THAT result,
    // silently breaking every auto-fill in development. The clear is done
    // separately below in a useEffect instead, where running twice is
    // harmless (clearing an already-cleared key is a no-op).
    const hadContext = useRef(false);
    const [pendingCtx, setPendingCtx] = useState(() => {
        const ctx = getRfiContext(); // pure read only - no clearRfiContext() here
        if (ctx) hadContext.current = true;
        return ctx;
    });
    useEffect(() => {
        clearRfiContext();
    }, []);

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

    // ── auto-fill step 1: Project, by id, once /rfi/api/projects resolves ──
    useEffect(() => {
        if (!pendingCtx || !pendingCtx.project || !projects.length || form.project) return;
        const hit = projects.find(p => String(p.project_id ?? p.id) === String(pendingCtx.project));
        if (hit) handleChange("project", String(hit.project_id ?? hit.id));
        setPendingCtx(prev => (prev ? { ...prev, project: null } : prev));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [projects]);

    // ── auto-fill step 2: Contract, by id if the backend ever populates it ──
    useEffect(() => {
        if (!pendingCtx || !pendingCtx.contract || !contracts.length || form.contract) return;
        const hit =
            contracts.find(c => String(c.contract_id ?? c.id) === String(pendingCtx.contract)) ||
            findByName(contracts, pendingCtx.contract, ["name", "contract_name"]);
        if (hit) handleChange("contract", idOf(hit, ["contract_id", "id"]));
        setPendingCtx(prev => (prev ? { ...prev, contract: null } : prev));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [contracts]);

    // ── auto-fill step 3: Structure Type, by name (best-effort - see note above) ──
    useEffect(() => {
        if (!pendingCtx || !pendingCtx.structureType || !structureTypes.length || form.structureType) return;
        const hit = findByName(structureTypes, pendingCtx.structureType, ["name", "structure_type_name"]);
        if (hit) handleChange("structureType", idOf(hit, ["id", "structure_type_id"]));
        setPendingCtx(prev => (prev ? { ...prev, structureType: null } : prev));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [structureTypes]);

    // ── auto-fill step 4: Structure, by name (high-confidence - same DB field on both sides) ──
    useEffect(() => {
        if (!pendingCtx || !pendingCtx.structure || !structures.length || form.structure) return;
        const hit = findByName(structures, pendingCtx.structure, ["name", "structure_name"]);
        if (hit) handleChange("structure", idOf(hit, ["id", "structure_id"]));
        setPendingCtx(prev => (prev ? { ...prev, structure: null } : prev));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [structures]);

    // ── auto-fill step 5: Component, resolved indirectly - we only have an
    // Element name from the viewer, so search each component's own element
    // list and pick the first component whose elements contain a match ──
    useEffect(() => {
        if (!pendingCtx || !pendingCtx.element || !components.length || form.component) return;
        let cancelled = false;
        (async () => {
            for (const c of components) {
                const cid = idOf(c, ["id", "component_id"]);
                if (!cid) continue;
                try {
                    const res = await fetch(`${API_BASE_URL}/rfi/api/elements?componentId=${cid}`);
                    const list = await res.json();
                    const hit = findByName(Array.isArray(list) ? list : [], pendingCtx.element, ["name", "element_name"]);
                    if (hit && !cancelled) {
                        handleChange("component", cid);
                        break;
                    }
                } catch {
                    // try the next component
                }
            }
        })();
        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [components]);

    // ── auto-fill step 6: Element, by name, once the real cascading effect
    // above has fetched the elements for the component step 5 landed on ──
    useEffect(() => {
        if (!pendingCtx || !pendingCtx.element || !elements.length || form.element) return;
        const hit = findByName(elements, pendingCtx.element, ["name", "element_name"]);
        if (hit) handleChange("element", idOf(hit, ["id", "element_id"]));
        setPendingCtx(prev => (prev ? { ...prev, element: null } : prev));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [elements]);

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

                {hadContext.current && (
                    <div className={styles.prefillNote}>
                        Pre-filled from the 3D bridge viewer — please double-check the selections below before submitting.
                    </div>
                )}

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
