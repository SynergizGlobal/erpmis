import React, { useEffect, useState, useRef } from "react";
import styles from "./WorkRFI.module.css";
import { API_BASE_URL } from "../../config";
import api from "../../api/axiosInstance";
import { getRfiContext, clearRfiContext } from "../Formation/services/rfiContextStore";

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

    const [activityRows, setActivityRows] = useState([]);
    const [saving, setSaving] = useState(false);

    const hadContext = useRef(false);
    const [pendingCtx, setPendingCtx] = useState(() => {
        const ctx = getRfiContext();
        if (ctx) hadContext.current = true;
        return ctx;
    });

    useEffect(() => {
        clearRfiContext();
    }, []);

    const loadInitialData = () => {
        api.post(`${API_BASE_URL}/newActivitiesUpdate`, {}, { withCredentials: true })
            .then(res => {
                setProjects(res.data.projectsList || []);
                setContracts(res.data.contractsList || []);
            })
            .catch(err => {
                console.error("Error loading initial data:", err);
                setProjects([]);
                setContracts([]);
            });
    };

    useEffect(() => {
        loadInitialData();

        api.post(`${API_BASE_URL}/rfi/api/rfiTypes`, {}, { withCredentials: true })
            .then(res => setRfiTypes(Array.isArray(res.data) ? res.data : []))
            .catch(() => setRfiTypes([]));

        api.post(`${API_BASE_URL}/rfi/api/contractorRepresentatives`, {}, { withCredentials: true })
            .then(res => setContractorReps(Array.isArray(res.data) ? res.data : []))
            .catch(() => setContractorReps([]));
    }, []);

    useEffect(() => {
        if (!form.project) {
            loadInitialData();
            return;
        }
        api.post(
            `${API_BASE_URL}/getContractListForProject`,
            { project_id_fk: form.project },
            { withCredentials: true }
        )
            .then(res => setContracts(res.data?.contractsList || []))
            .catch(err => {
                console.error("Error loading contracts:", err);
                setContracts([]);
            });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [form.project]);

    useEffect(() => {
        if (!form.contract) {
            setStructureTypes([]);
            return;
        }
        api.post(
            `${API_BASE_URL}/ajax/getStructureTypesInActivitiesUpdate`,
            { contract_id_fk: form.contract },
            { withCredentials: true }
        )
            .then(res => setStructureTypes(res.data || []))
            .catch(() => setStructureTypes([]));
    }, [form.contract]);

    useEffect(() => {
        if (!form.contract || !form.structureType) {
            setStructures([]);
            return;
        }
        api.post(
            `${API_BASE_URL}/ajax/getNewActivitiesUpdateStructures`,
            { contract_id_fk: form.contract, structure_type_fk: form.structureType },
            { withCredentials: true }
        )
            .then(res => setStructures(res.data || []))
            .catch(() => setStructures([]));
    }, [form.contract, form.structureType]);

    useEffect(() => {
        if (!form.contract || !form.structure || !form.structureType) {
            setComponents([]);
            return;
        }
        api.post(
            `${API_BASE_URL}/ajax/getNewActivitiesUpdateComponentsList`,
            {
                contract_id_fk: form.contract,
                strip_chart_structure_id_fk: form.structure,
                structure_type_fk: form.structureType,
            },
            { withCredentials: true }
        )
            .then(res => setComponents(res.data || []))
            .catch(() => setComponents([]));
    }, [form.contract, form.structure, form.structureType]);

    useEffect(() => {
        if (!form.contract || !form.structure || !form.structureType || !form.component) {
            setElements([]);
            return;
        }
        api.post(
            `${API_BASE_URL}/ajax/getNewActivitiesUpdateComponentIdsList`,
            {
                contract_id_fk: form.contract,
                strip_chart_structure_id_fk: form.structure,
                strip_chart_component: form.component,
                structure_type_fk: form.structureType,
            },
            { withCredentials: true }
        )
            .then(res => setElements(res.data || []))
            .catch(() => setElements([]));
    }, [form.contract, form.structure, form.structureType, form.component]);

    useEffect(() => {
        if (!form.contract || !form.structure || !form.structureType || !form.component) {
            setActivities([]);
            return;
        }
        api.post(
            `${API_BASE_URL}/ajax/getNewActivitiesfiltersList`,
            {
                contract_id_fk: form.contract,
                strip_chart_structure_id_fk: form.structure,
                structure_type_fk: form.structureType,
                strip_chart_component: form.component,
                strip_chart_component_id: form.element || null,
            },
            { withCredentials: true }
        )
            .then(res => setActivities(res.data || []))
            .catch(() => setActivities([]));
    }, [form.contract, form.structure, form.structureType, form.component, form.element]);

    useEffect(() => {
        if (!form.activity) {
            setRfiDescriptions([]);
            return;
        }
        api.post(
            `${API_BASE_URL}/rfi/api/rfiDescriptions`,
            { activityId: form.activity },
            { withCredentials: true }
        )
            .then(res => setRfiDescriptions(Array.isArray(res.data) ? res.data : []))
            .catch(() => setRfiDescriptions([]));
    }, [form.activity]);

    useEffect(() => {
        if (form.boqItemRequired !== "Yes" || !form.contract) {
            setBoqItems([]);
            return;
        }
        api.post(
            `${API_BASE_URL}/rfi/api/boqItems`,
            { contractId: form.contract },
            { withCredentials: true }
        )
            .then(res => setBoqItems(Array.isArray(res.data) ? res.data : []))
            .catch(() => setBoqItems([]));
    }, [form.boqItemRequired, form.contract]);

    useEffect(() => {
        if (!pendingCtx || !pendingCtx.project || !projects.length || form.project) return;
        const hit = projects.find(p => String(p.project_id) === String(pendingCtx.project));
        if (hit) handleChange("project", String(hit.project_id));
        setPendingCtx(prev => (prev ? { ...prev, project: null } : prev));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [projects]);

    useEffect(() => {
        if (!pendingCtx || !pendingCtx.contract || !contracts.length || form.contract) return;
        const hit =
            contracts.find(c => String(c.contract_id) === String(pendingCtx.contract)) ||
            findByName(contracts, pendingCtx.contract, ["contract_short_name"]);
        if (hit) handleChange("contract", String(hit.contract_id));
        setPendingCtx(prev => (prev ? { ...prev, contract: null } : prev));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [contracts]);

    useEffect(() => {
        if (!pendingCtx || !pendingCtx.structureType || !structureTypes.length || form.structureType) return;
        const hit = findByName(structureTypes, pendingCtx.structureType, ["structure_type"]);
        if (hit) handleChange("structureType", hit.structure_type);
        setPendingCtx(prev => (prev ? { ...prev, structureType: null } : prev));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [structureTypes]);

    useEffect(() => {
        if (!pendingCtx || !pendingCtx.structure || !structures.length || form.structure) return;
        const hit = findByName(structures, pendingCtx.structure, ["strip_chart_structure_id_fk"]);
        if (hit) handleChange("structure", hit.strip_chart_structure_id_fk);
        setPendingCtx(prev => (prev ? { ...prev, structure: null } : prev));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [structures]);

    useEffect(() => {
        if (!pendingCtx || !pendingCtx.element || !components.length || form.component || !form.contract || !form.structure || !form.structureType) return;
        let cancelled = false;
        (async () => {
            for (const c of components) {
                const compVal = c.strip_chart_component;
                if (!compVal) continue;
                try {
                    const res = await api.post(
                        `${API_BASE_URL}/ajax/getNewActivitiesUpdateComponentIdsList`,
                        {
                            contract_id_fk: form.contract,
                            strip_chart_structure_id_fk: form.structure,
                            strip_chart_component: compVal,
                            structure_type_fk: form.structureType,
                        },
                        { withCredentials: true }
                    );
                    const list = res.data || [];
                    const hit = findByName(list, pendingCtx.element, ["strip_chart_component_id"]);
                    if (hit && !cancelled) {
                        handleChange("component", compVal);
                        break;
                    }
                } catch {
                    // try next component
                }
            }
        })();
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [components]);

    useEffect(() => {
        if (!pendingCtx || !pendingCtx.element || !elements.length || form.element) return;
        const hit = findByName(elements, pendingCtx.element, ["strip_chart_component_id"]);
        if (hit) handleChange("element", hit.strip_chart_component_id);
        setPendingCtx(prev => (prev ? { ...prev, element: null } : prev));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [elements]);

    const handleChange = (field, value) => {
        setForm(prev => {
            const next = { ...prev, [field]: value };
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
            if (field === "rfiRequired" && value === "No") {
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
            return next;
        });
    };

    const addActivityRow = () => {
        if (!form.activity) return;
        const activityObj = activities.find(a => String(a.activity_id) === String(form.activity));
        if (!activityObj) return;

        setActivityRows(prev => {
            const exists = prev.find(r => r.id === activityObj.activity_id);
            if (exists) return prev;
            return [
                ...prev,
                {
                    id: activityObj.activity_id,
                    activity: activityObj.strip_chart_activity_name,
                    unit: activityObj.unit || "",
                    scope: activityObj.scope || "",
                    completed: activityObj.completed || "",
                    inspectionQty: "",
                },
            ];
        });
    };

    const handleInspectionQtyChange = (rowId, value) => {
        setActivityRows(prev =>
            prev.map(row => (row.id === rowId ? { ...row, inspectionQty: value } : row))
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

        const payload = { ...form, activities: activityRows };

        setSaving(true);
        try {
            await api.post(`${API_BASE_URL}/rfi/api/workRfi/create`, payload, { withCredentials: true });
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

                <div className="form-row">

                    <div className="form-field">
                        <label>Project *</label>
                        <select
                            value={form.project}
                            onChange={e => handleChange("project", e.target.value)}
                        >
                            <option value="">Select...</option>
                            {projects.map(p => (
                                <option key={p.project_id} value={p.project_id}>
                                    {p.project_name}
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
                                <option key={c.contract_id} value={c.contract_id}>
                                    {c.contract_short_name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="form-field">
                        <label>Structure Type *</label>
                        <select
                            value={form.structureType}
                            onChange={e => handleChange("structureType", e.target.value)}
                            disabled={!form.contract}
                        >
                            <option value="">Select...</option>
                            {structureTypes.map(t => (
                                <option key={t.structure_type} value={t.structure_type}>
                                    {t.structure_type}
                                </option>
                            ))}
                        </select>
                    </div>

                </div>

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
                                <option key={s.strip_chart_structure_id_fk} value={s.strip_chart_structure_id_fk}>
                                    {s.strip_chart_structure_id_fk}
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
                                <option key={c.strip_chart_component} value={c.strip_chart_component}>
                                    {c.strip_chart_component}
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
                                <option key={el.strip_chart_component_id} value={el.strip_chart_component_id}>
                                    {el.strip_chart_component_id}
                                </option>
                            ))}
                        </select>
                    </div>

                </div>

                <div className="form-row">

                    <div className="form-field">
                        <label>Activity *</label>
                        <select
                            className="form-control"
                            value={form.activity}
                            onChange={e => handleChange("activity", e.target.value)}
                            disabled={!form.component}
                        >
                            <option value="">Select Activity...</option>
                            {activities.map(a => (
                                <option key={a.activity_id} value={a.activity_id}>
                                    {a.strip_chart_activity_name}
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
                                onChange={e => handleChange("boqItem", e.target.value)}
                            >

                                <option value="">Select BOQ Item</option>

                                {boqItems.map(b => (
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
