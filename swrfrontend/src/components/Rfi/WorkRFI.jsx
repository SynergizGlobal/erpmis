import React, { useEffect, useState, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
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

// Contractor-rep API responses have been observed with several different
// key names depending on backend/version. Resolve tolerantly instead of
// assuming `userId`/`userName`, which is what was silently breaking binding
// (every <option value> ended up undefined/"" so selecting one never stuck).
function getRepId(r) {
    const id = r.userId ?? r.user_id ?? r.id ?? r.repId ?? r.rep_id ??
        r.representativeId ?? r.representative_id ?? r.contractorRepresentativeId;
    return id === undefined || id === null ? "" : String(id);
}

function getRepName(r) {
    return (
        r.userName ?? r.user_name ?? r.name ?? r.repName ?? r.rep_name ??
        r.representativeName ?? r.representative_name ?? r.contractorRepresentativeName ??
        getRepId(r)
    );
}

// rfi_enclosure_master columns: id, action, encloser_name, check_list_title,
// rfi_category. The chip label shown to the user is the checklist title
// (falling back to encloser_name if a row has no checklist_title).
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

// RFI description API responses have been observed with different id key
// names too -- String(undefined) silently produces the literal string
// "undefined", which is how the payload ended up with rfiDescriptions:
// ["undefined"] instead of a real id or an empty selection.
function getRfiDescriptionId(d, idx) {
    const id = d.id ?? d.rfiDescriptionId ?? d.rfi_description_id ?? d.descriptionId ?? d.description_id ?? d.typeId ?? d.type_id;
    if (id === undefined || id === null || id === "") {
        // eslint-disable-next-line no-console
        console.warn(
            "RFI description object has no recognizable id field (checked id, rfiDescriptionId, descriptionId, typeId...). Falling back to array index. Raw object:",
            d
        );
        return `idx-${idx}`;
    }
    return String(id);
}

function getMinInspectionDate(typeOfRfi) {
    const today = new Date();
    const minDate = new Date(today);
    if (typeOfRfi === "Regular RFI") {
        minDate.setDate(today.getDate() + 2);
    }
    const yyyy = minDate.getFullYear();
    const mm = String(minDate.getMonth() + 1).padStart(2, "0");
    const dd = String(minDate.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
}

// Structure Types that use the simplified Chainage From/To entry flow
// instead of Structure/Component/Element dropdowns.
// "Search Work" is chainage-only: no Structure/Component/Element at all.
const SEARCH_WORK_LABEL = "search work";
// Earthwork/Blanketing show Chainage From/To ADDITIONALLY, alongside the
// normal Structure/Component/Element dropdowns -- not instead of them.
const CHAINAGE_ADDITIONAL_STRUCTURE_TYPES = ["earthwork", "blanketing"];

// Chip-style multi-select used for Activity and RFI Description, matching
// the tag input shown in the design (selected items as removable pills,
// a clear-all "x", and a dropdown of the remaining options).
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
                    gap: 7,
                    minHeight: 42,
                    padding: "6px 10px",
                    border: `1.5px solid ${open ? "#4f46e5" : "#d6dae3"}`,
                    borderRadius: 8,
                    background: disabled ? "#f3f4f6" : "#ffffff",
                    cursor: disabled ? "not-allowed" : "text",
                    boxShadow: open
                        ? "0 0 0 4px rgba(79,70,229,0.12)"
                        : "0 1px 2px rgba(15,23,42,0.04)",
                    transition: "border-color 0.15s ease, box-shadow 0.15s ease",
                }}
            >
                {selectedOptions.length === 0 && (
                    <span style={{ color: "#9ca3af", fontSize: 14.5, padding: "0 4px" }}>
                        {placeholder}
                    </span>
                )}
                {selectedOptions.map(opt => (
                    <span
                        key={opt.key}
                        style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 7,
                            background: "#eef2ff",
                            color: "#3730a3",
                            border: "1px solid #c7d2fe",
                            borderRadius: 6,
                            padding: "4px 9px",
                            fontSize: 13,
                            fontWeight: 600,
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
                            style={{
                                cursor: disabled ? "not-allowed" : "pointer",
                                fontWeight: "bold",
                                lineHeight: 1,
                                color: "#6366f1",
                                fontSize: 12,
                            }}
                        >
                            ✕
                        </span>
                    </span>
                ))}

                <span style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 10 }}>
                    {selectedOptions.length > 0 && !disabled && (
                        <span
                            role="button"
                            aria-label="Clear all"
                            onClick={e => {
                                e.stopPropagation();
                                onClearAll();
                            }}
                            style={{ cursor: "pointer", color: "#94a3b8", fontWeight: "bold", fontSize: 13 }}
                            onMouseEnter={e => (e.currentTarget.style.color = "#475569")}
                            onMouseLeave={e => (e.currentTarget.style.color = "#94a3b8")}
                        >
                            ✕
                        </span>
                    )}
                    <span style={{ color: "#818cf8", fontSize: 12, transform: open ? "rotate(180deg)" : "none", transition: "transform 0.15s ease" }}>▾</span>
                </span>
            </div>

            {open && !disabled && (
                <div
                    style={{
                        position: "absolute",
                        zIndex: 20,
                        top: "calc(100% + 6px)",
                        left: 0,
                        right: 0,
                        maxHeight: 240,
                        overflowY: "auto",
                        background: "#fff",
                        border: "1px solid #e2e4ea",
                        borderRadius: 10,
                        boxShadow: "0 10px 24px rgba(15,23,42,0.14)",
                        padding: "4px 0",
                    }}
                >
                    {remainingOptions.length === 0 && (
                        <div style={{ padding: "10px 14px", fontSize: 13, color: "#9ca3af", fontStyle: "italic" }}>
                            {emptyLabel || "No more options"}
                        </div>
                    )}
                    {remainingOptions.map(opt => (
                        <div
                            key={opt.key}
                            onClick={() => onToggle(opt.key)}
                            style={{
                                padding: "10px 14px",
                                fontSize: 14,
                                color: "#1f2937",
                                cursor: "pointer",
                                transition: "background 0.1s ease",
                            }}
                            onMouseEnter={e => (e.currentTarget.style.background = "#eef2ff")}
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

// Red asterisk marker for mandatory-field labels.
function Required() {
    return <span style={{ color: "#e11d48", marginLeft: 3, fontWeight: 700 }}>*</span>;
}

export default function WorkRFI() {

    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const editingRfiId = searchParams.get("workrfiid");
    const [isEditMode] = useState(!!editingRfiId);
    const [editLoaded, setEditLoaded] = useState(false);
    // Holds the saved works_rfi_activities rows from the fetched RFI until
    // the `activities` dropdown list has loaded far enough to resolve each
    // row's numeric `activity` id back into a real activity name -- see the
    // reconciliation effect below.
    const [pendingActivityRows, setPendingActivityRows] = useState(null);
    // Guards against the "clear stale selections/rows" effect (below) wiping
    // out the edit-mode prefill the instant it sets structure/component/
    // element -- that effect exists to reset the form when the *user*
    // changes those dropdowns, not when the prefill sets them programmatically.
    const suppressClearRef = useRef(false);

    const [projects, setProjects] = useState([]);
    const [contracts, setContracts] = useState([]);
    const [structureTypes, setStructureTypes] = useState([]);
    const [structures, setStructures] = useState([]);
    const [components, setComponents] = useState([]);
    const [elements, setElements] = useState([]);
    const [activities, setActivities] = useState([]);
    const [rfiDescriptions, setRfiDescriptions] = useState([]);
    const [contractorReps, setContractorReps] = useState([]);
    const [boqItems, setBoqItems] = useState([]);
    const [enclosures, setEnclosures] = useState([]);
    const [layerMin, setLayerMin] = useState(1);
    const [layerMax, setLayerMax] = useState(0);
    const [layerLoading, setLayerLoading] = useState(false);

    const [form, setForm] = useState({
        project: "",
        contract: "",
        structureType: "",
        structure: "",
        component: "",
        element: "",
        chainageFrom: "",
        chainageTo: "",
        layer: "",
        activity: "",
        selectedActivities: [],
        rfiDescription: "",
        selectedRfiDescriptions: [],
        rfiRequired: "",
        action: "Create",
        typeOfRfi: "",
        contractorRepresentative: "",
        dateOfSubmission: "",
        timeOfInspection: "",
        dateOfInspection: "",
        boqItemRequired: "",
        boqItem: "",
        selectedEnclosures: [],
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

    const isSearchWork = norm(form.structureType) === SEARCH_WORK_LABEL;
    const showsAdditionalChainage = CHAINAGE_ADDITIONAL_STRUCTURE_TYPES.includes(norm(form.structureType));

    // Layer range for Earthwork/Blanketing, derived from
    // vw_execution_stripchart_overview's "Layer N" activity_name values.
    useEffect(() => {
        if (!showsAdditionalChainage || !form.structureType) {
            setLayerMin(1);
            setLayerMax(0);
            return;
        }
        setLayerLoading(true);
        api.get(`${API_BASE_URL}/rfi/api/ajax/getLayerRangeForStructureType`, {
            params: { structure_type: form.structureType },
            withCredentials: true,
        })
            .then(res => {
                setLayerMin(Number(res.data?.minLayer) || 1);
                setLayerMax(Number(res.data?.maxLayer) || 0);
            })
            .catch(err => {
                // eslint-disable-next-line no-console
                console.error(
                    "Error fetching layer range for structure type",
                    form.structureType, "-- check that /ajax/getLayerRangeForStructureType is deployed:",
                    err
                );
                setLayerMin(1);
                setLayerMax(0);
            })
            .finally(() => setLayerLoading(false));
    }, [showsAdditionalChainage, form.structureType]);

    useEffect(() => {
        clearRfiContext();
    }, []);
	
	useEffect(() => {
	    loadInitialData();

	    api.get(`${API_BASE_URL}/api/work-representatives`, { withCredentials: true })
	        .then(res => {
	            const list = Array.isArray(res.data) ? res.data : (res.data?.data || []);
	            if (list.length && !getRepId(list[0])) {
	                // eslint-disable-next-line no-console
	                console.warn(
	                    "work-representatives response has no recognizable id field (checked userId, user_id, id, repId, representativeId...). Raw item:",
	                    list[0]
	                );
	            }
	            setContractorReps(list);
	        })
	        .catch(() => setContractorReps([]));

	    // Enclosures master list (rfi_enclosure_master), scoped to Work RFIs.
	    api.get(`${API_BASE_URL}/rfi/api/enclosures`, {
	        params: { rfiCategory: "WORK" },
	        withCredentials: true,
	    })
	        .then(res => setEnclosures(Array.isArray(res.data) ? res.data : (res.data?.data || [])))
	        .catch(() => setEnclosures([]));
	}, []);	

	// Edit mode: fetch the existing RFI when the URL carries ?workrfiid=,
	// then pre-fill the form. Fields are set directly on `form` (not
	// through handleChange, which resets dependent dropdowns) so the
	// existing cascading useEffects (project -> contract -> structureType
	// -> structure -> component -> element -> activities) fire naturally
	// off these new values and populate each dropdown's option list.
	useEffect(() => {
	    if (!editingRfiId) return;

	    api.get(`${API_BASE_URL}/rfi/api/workRfi/${editingRfiId}`, { withCredentials: true })
	        .then(res => {
	            const rfi = res.data;
	            if (!rfi) return;

	            // activity / rfiDescription / enclosures are stored comma-
	            // joined on the backend. RFI.getActivityList() etc. (added
	            // alongside setActivityList/setRfiDescriptionList) expose
	            // them as arrays in the JSON too -- prefer those, falling
	            // back to splitting the raw string ourselves if the backend
	            // hasn't been rebuilt with those getters yet.
	            const activityIds = rfi.activityList
	                ?? (rfi.activity ? rfi.activity.split(",") : []);
	            const rfiDescriptionIds = rfi.rfiDescriptionList
	                ?? (rfi.rfiDescription ? rfi.rfiDescription.split(",") : []);
	            const enclosureIds = rfi.enclosuresList
	                ?? (rfi.enclosures ? rfi.enclosures.split(",") : []);

	            // Prevent the "clear stale selections/rows" effect from
	            // wiping out structure/component/element the instant
	            // this setForm call below changes them.
	            suppressClearRef.current = true;

	            // Save the raw works_rfi_activities rows so the
	            // reconciliation effect below can resolve each one's
	            // numeric `activity` id into a real activity name once
	            // the `activities` dropdown list has loaded.
	            setPendingActivityRows(
	                Array.isArray(rfi.worksRfiActivities) ? rfi.worksRfiActivities : []
	            );

	            setForm(prev => ({
	                ...prev,
	                // NOTE: `project` on the backend entity is mapped to the
	                // "project_name" column, but this form's dropdown value
	                // is a project *id* -- if create() was storing the id
	                // string into that column (as opposed to the real
	                // project name), this round-trips correctly by
	                // coincidence; if it was storing the actual name, this
	                // won't match any <option value> and the Project
	                // dropdown will show blank. Verify against real data.
	                project: rfi.project ?? "",
	                contract: rfi.contractId ?? "",
	                structureType: rfi.structureType ?? "",
	                structure: rfi.structure ?? "",
	                component: rfi.component ?? "",
	                element: rfi.element ?? "",
	                chainageFrom: rfi.chainageFrom ?? "",
	                chainageTo: rfi.chainageTo ?? "",
	                layer: rfi.layer ?? "",
	                selectedActivities: activityIds,
	                selectedRfiDescriptions: rfiDescriptionIds,
	                selectedEnclosures: enclosureIds,
	                rfiRequired: rfi.rfiRequired ?? "",
	                action: rfi.action ?? "Create",
	                typeOfRfi: rfi.typeOfRFI ?? "",
	                contractorRepresentative: rfi.userIdOfRepresentative ?? "",
	                dateOfSubmission: rfi.dateOfSubmission ?? "",
	                timeOfInspection: rfi.timeOfInspection ?? "",
	                dateOfInspection: rfi.dateOfInspection ?? "",
	                boqItemRequired: rfi.boqItem ? "Yes" : "No",
	                boqItem: rfi.boqItem ?? "",
	                description: rfi.description ?? "",
	            }));

	            // KNOWN GAP: the per-activity table (unit/scope/completed/
	            // inspectionQty) can't be reconstructed here -- that data
	            // lives in RFIInspectionDetails, which create() never wired
	            // up (still pending from earlier in this thread). Until
	            // that's built, editing an RFI will restore the header
	            // fields and chip selections above, but the activity table
	            // will re-populate empty and need re-entering.
	            // ALSO KNOWN GAP: activityIds/rfiDescriptionIds may be
	            // "idx-N" fallback keys rather than stable backend ids (see
	            // getActivityKey's fallback) -- they will only re-select the
	            // correct chips if the activities/descriptions list re-fetches
	            // in the exact same order it did at creation time.

	            setEditLoaded(true);
	        })
	        .catch(err => {
	            console.error("Error loading Work RFI for edit:", err);
	            alert("Could not load this RFI for editing.");
	        });
	    // eslint-disable-next-line react-hooks/exhaustive-deps
	}, [editingRfiId]);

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
        if (isSearchWork || !form.contract || !form.structureType) {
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
    }, [form.contract, form.structureType, isSearchWork]);

    useEffect(() => {
        if (isSearchWork || !form.contract || !form.structure || !form.structureType) {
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
    }, [form.contract, form.structure, form.structureType, isSearchWork]);

    useEffect(() => {
        if (isSearchWork || !form.contract || !form.structure || !form.structureType || !form.component) {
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
    }, [form.contract, form.structure, form.structureType, form.component, isSearchWork]);

    // Layer dropdown removed for now -- vw_execution_stripchart_overview no
    // longer carries layer values in activity_name, so getMaxLayerForSearchWork
    // has nothing to derive a max layer from. Search Work just uses Chainage
    // From/To as plain entry fields until layer selection is revisited.

    useEffect(() => {
        // Earthwork/Blanketing: Activity is a fixed single value equal to
        // the Structure Type itself, not a real p6_activities list --
        // there's no genuine P6 activity behind it, so no API call.
        if (showsAdditionalChainage) {
            setActivities(form.structureType ? [{ strip_chart_activity_name: form.structureType }] : []);
            return;
        }

        if (isSearchWork) {
            if (!form.contract || !form.chainageFrom || !form.chainageTo || !form.layer) {
                setActivities([]);
                return;
            }
            api.post(
                `${API_BASE_URL}/ajax/getNewActivitiesUpdateActivitiesList`,
                {
                    contract_id_fk: form.contract,
                    chainage_from: form.chainageFrom,
                    chainage_to: form.chainageTo,
                    layer: form.layer,
                },
                { withCredentials: true }
            )
                .then(res => setActivities(res.data || []))
                .catch(() => setActivities([]));
            return;
        }

        if (!form.contract || !form.structure || !form.structureType || !form.component) {
            setActivities([]);
            return;
        }
        api.post(
            `${API_BASE_URL}/ajax/getNewActivitiesUpdateActivitiesList`,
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
    }, [showsAdditionalChainage, isSearchWork, form.contract, form.structure, form.structureType, form.component, form.element, form.chainageFrom, form.chainageTo, form.layer]);

    // Clear stale selections/rows whenever the activity-filtering context changes
    useEffect(() => {
        if (suppressClearRef.current) {
            // This firing was caused by the edit-mode prefill setting
            // structure/component/element programmatically, not by the user
            // changing a dropdown -- skip clearing just this once.
            suppressClearRef.current = false;
            return;
        }
        setActivityRows([]);
        setForm(prev => ({ ...prev, selectedActivities: [], activity: "", selectedRfiDescriptions: [], rfiDescription: "" }));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [form.contract, form.structure, form.component, form.element, form.chainageFrom, form.chainageTo, form.layer, isSearchWork]);

    // Reconcile the saved works_rfi_activities rows (captured as
    // pendingActivityRows during edit-mode prefill) into the actual table.
    //
    // NOTE: this deliberately does NOT use the `activities` dropdown state
    // to resolve names. That list still has no real ids (see getActivityKey's
    // "idx-N" fallback) -- meanwhile works_rfi_activities.activity genuinely
    // holds real corrected numeric ids (fixed up post-creation via
    // fetchScopeDetailsForActivity). Matching real ids against a fallback-
    // keyed list can never succeed. Instead, call getP6ActivityScopeDetails
    // with no activity-name filter -- omitting that filter makes it return
    // every activity for this structure/component, each carrying a real
    // strip_chart_activity_id, which IS something we can match against.
    useEffect(() => {
        if (!pendingActivityRows || !pendingActivityRows.length) return;
        if (!form.contract || !form.structureType || !form.structure || !form.component) return;

        const payload = {
            contract_id_fk: form.contract,
            structure_type_fk: form.structureType,
            strip_chart_structure_id_fk: form.structure,
            strip_chart_component: form.component,
            strip_chart_component_id: form.element || null,
        };

        api.post(`${API_BASE_URL}/ajax/getP6ActivityScopeDetails`, payload, { withCredentials: true })
            .then(res => {
                const list = Array.isArray(res.data) ? res.data : [];
                const rows = pendingActivityRows.map(saved => {
                    const match = list.find(
                        a => String(a.strip_chart_activity_id) === String(saved.activity)
                    );
                    return {
                        key: String(saved.activity),
                        id: String(saved.activity),
                        activity: match ? match.strip_chart_activity_name : `Activity #${saved.activity}`,
                        unit: saved.unit ?? match?.unit ?? "",
                        scope: saved.scope !== null && saved.scope !== undefined ? String(saved.scope) : "",
                        completed: saved.completedTillDate !== null && saved.completedTillDate !== undefined ? String(saved.completedTillDate) : "",
                        inspectionQty: saved.inspectionQty !== null && saved.inspectionQty !== undefined ? String(saved.inspectionQty) : "",
                    };
                });
                setActivityRows(rows);
                setPendingActivityRows(null);
            })
            .catch(err => {
                // eslint-disable-next-line no-console
                console.error("Error resolving saved activity names for edit:", err);
            });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pendingActivityRows, form.contract, form.structureType, form.structure, form.component, form.element]);

	useEffect(() => {
	    if (!form.selectedActivities.length) {
	        setRfiDescriptions([]);
	        return;
	    }

	    const selectedActivityNames = form.selectedActivities
	        .map(idStr => {
	            const match = activities.find((a, idx) => getActivityKey(a, idx) === idStr);
	            return match ? match.strip_chart_activity_name : null;
	        })
	        .filter(Boolean);

	    if (!selectedActivityNames.length) {
	        setRfiDescriptions([]);
	        return;
	    }

	    api.get(
	        `${API_BASE_URL}/rfi/rfi-type-descriptions`,
	        {
	            params: { activity: selectedActivityNames,rfitype: "WORK" },
	            paramsSerializer: params =>
	                Object.entries(params)
	                    .flatMap(([key, value]) =>
	                        Array.isArray(value)
	                            ? value.map(v => `${key}=${encodeURIComponent(v)}`)
	                            : `${key}=${encodeURIComponent(value)}`
	                    )
	                    .join("&"),
	            withCredentials: true,
	        }
	    )
	        .then(res => setRfiDescriptions(Array.isArray(res.data) ? res.data : []))
	        .catch(() => setRfiDescriptions([]));
	    // eslint-disable-next-line react-hooks/exhaustive-deps
	}, [form.selectedActivities, activities]);

	// Fetch Scope / Completed-till-date / Unit for a single activity from
	// /ajax/getP6ActivityScopeDetails (backend takes one StripChart obj per
	// call and returns List<StripChart>) and merge the first match into the
	// matching table row once the response arrives. Called from
	// handleActivityCheck right when a row is added -- this IS how the
	// response data gets appended to the <table>.
	const fetchScopeDetailsForActivity = (activityObj, rowKey) => {
	    const payload = {
	        contract_id_fk: form.contract,
	        structure_type_fk: form.structureType,
	        strip_chart_structure_id_fk: form.structure,
	        strip_chart_component: form.component,
	        strip_chart_component_id: form.element || null,
	        strip_chart_activity_name: activityObj.strip_chart_activity_name,
	    };

	    api.post(`${API_BASE_URL}/ajax/getP6ActivityScopeDetails`, payload, { withCredentials: true })
	        .then(res => {
	            const list = Array.isArray(res.data) ? res.data : [];
	            const match = list[0];
	            if (!match) return;
	            // strip_chart_activity_id is now a real numeric p6_activity_id
	            // (added to getP6ActivityScopeDetails). Overwrite the row's
	            // placeholder id (which may be an "idx-N" fallback from
	            // getActivityKey, since the dropdown-populating endpoint
	            // still doesn't reliably return one) with this real id --
	            // works_rfi_activities.activity is an integer column and
	            // rejects non-numeric placeholder ids on save.
	            const realActivityId = match.strip_chart_activity_id ?? match.strip_chart_activity_id_fk;
	            setActivityRows(prev =>
	                prev.map(row =>
	                    row.key === rowKey
	                        ? {
	                              ...row,
	                              id: realActivityId || row.id,
	                              unit: match.unit ?? row.unit,
	                              scope: match.scope ?? row.scope,
	                              completed: match.completed ?? row.completed,
	                          }
	                        : row
	                )
	            );
	        })
	        .catch(err => {
	            // eslint-disable-next-line no-console
	            console.error("Error loading P6 activity scope details for", activityObj.strip_chart_activity_name, err);
	        });
	};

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
                next.chainageFrom = "";
                next.chainageTo = "";
                next.layer = "";
                next.activity = "";
                next.selectedActivities = [];
                next.selectedRfiDescriptions = [];
            }
            if (field === "structure") {
                next.component = "";
                next.element = "";
                next.activity = "";
                next.selectedActivities = [];
                next.selectedRfiDescriptions = [];
            }
            if (field === "component") {
                next.element = "";
                next.activity = "";
                next.selectedActivities = [];
                next.selectedRfiDescriptions = [];
            }
            if (field === "element") {
                next.activity = "";
                next.selectedActivities = [];
                next.selectedRfiDescriptions = [];
            }
            if (field === "chainageFrom" || field === "chainageTo") {
                next.layer = "";
                next.activity = "";
                next.selectedActivities = [];
                next.selectedRfiDescriptions = [];
            }
            if (field === "layer") {
                next.activity = "";
                next.selectedActivities = [];
                next.selectedRfiDescriptions = [];
            }
            if (field === "boqItemRequired" && value !== "Yes") {
                next.boqItem = "";
            }
            if (field === "typeOfRfi") {
                next.dateOfInspection = "";
            }
            if (field === "rfiRequired" && value === "No") {
                next.action = "Create";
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

    // Earthwork/Blanketing require Chainage From/To to be whole numbers
    // divisible by 25 (see the note shown under those fields). Rather than
    // only catching this at submit time, clear an invalid value as soon as
    // the field loses focus so the user notices immediately.
    const handleChainageBlur = (field) => (e) => {
        const value = e.target.value.trim();
        if (value === "") return;
        const num = Number(value);
        if (!Number.isInteger(num) || num % 25 !== 0) {
            alert(
                `${field === "chainageFrom" ? "Chainage From" : "Chainage To"} must be a whole number divisible by 25. Please re-enter.`
            );
            handleChange(field, "");
        }
    };

	const handleRfiDescriptionCheck = (idStr) => {
	    setForm(prev => {
	        const already = prev.selectedRfiDescriptions.includes(idStr);
	        const nextSelected = already
	            ? prev.selectedRfiDescriptions.filter(id => id !== idStr)
	            : [...prev.selectedRfiDescriptions, idStr];
	        return { ...prev, selectedRfiDescriptions: nextSelected };
	    });
	};
	
	
	
	const handleActivityCheck = (idStr) => {
	    setForm(prev => {
	        const already = prev.selectedActivities.includes(idStr);
	        const nextSelected = already
	            ? prev.selectedActivities.filter(id => id !== idStr)
	            : [...prev.selectedActivities, idStr];

	        return {
	            ...prev,
	            selectedActivities: nextSelected,
	            activity: nextSelected.length ? nextSelected[nextSelected.length - 1] : "",
	            rfiDescription: "",
	            selectedRfiDescriptions: [],
	        };
	    });

	    setActivityRows(prev => {
	        const alreadyInTable = prev.some(row => row.key === idStr);

	        if (alreadyInTable) {
	            return prev.filter(row => row.key !== idStr);
	        }

	        const activityObj = activities.find((a, idx) => getActivityKey(a, idx) === idStr);
	        if (!activityObj) return prev;

	        if (showsAdditionalChainage) {
	            // Earthwork/Blanketing: no real p6_activities row exists for
	            // this synthetic "activity" (it's just the Structure Type
	            // itself), so there's nothing to look up scope/unit/completed
	            // from, and no real p6_activity_id to resolve. Save it with
	            // the agreed placeholder id "0" instead.
	            return [
	                ...prev,
	                {
	                    key: idStr,
	                    id: "0",
	                    activity: activityObj.strip_chart_activity_name,
	                    unit: "",
	                    scope: "",
	                    completed: "",
	                    inspectionQty: "",
	                },
	            ];
	        }

	        // Append the row immediately (so the table updates without waiting
	        // on the network), then fetch scope/unit/completed and merge them
	        // into this same row once the response comes back.
	        fetchScopeDetailsForActivity(activityObj, idStr);

	        return [
	            ...prev,
	            {
	                key: idStr,
	                id: activityObj.activity_id ?? activityObj.activityId ?? activityObj.p6_activity_id ?? activityObj.id ?? idStr,
	                activity: activityObj.strip_chart_activity_name,
	                unit: activityObj.unit || "",
	                scope: activityObj.scope || "",
	                completed: activityObj.completed || "",
	                inspectionQty: "",
	            },
	        ];
	    });
	};
	
	
	const handleInspectionQtyChange = (rowKey, value) => {
	    setActivityRows(prev =>
	        prev.map(row => (row.key === rowKey ? { ...row, inspectionQty: value } : row))
	    );
	};

	const removeActivityRow = (rowId) => {
	    const idStr = String(rowId);
	    setActivityRows(prev => prev.filter(r => String(r.id) !== idStr));
	    setForm(prev => ({
	        ...prev,
	        selectedActivities: prev.selectedActivities.filter(id => id !== idStr),
	    }));
	};

	const clearAllActivities = () => {
	    setForm(prev => ({
	        ...prev,
	        selectedActivities: [],
	        activity: "",
	        selectedRfiDescriptions: [],
	        rfiDescription: "",
	    }));
	    setActivityRows([]);
	};

	const clearAllRfiDescriptions = () => {
	    setForm(prev => ({ ...prev, selectedRfiDescriptions: [], rfiDescription: "" }));
	};

	const handleEnclosureCheck = (idStr) => {
	    setForm(prev => {
	        const already = prev.selectedEnclosures.includes(idStr);
	        const nextSelected = already
	            ? prev.selectedEnclosures.filter(id => id !== idStr)
	            : [...prev.selectedEnclosures, idStr];
	        return { ...prev, selectedEnclosures: nextSelected };
	    });
	};

	const clearAllEnclosures = () => {
	    setForm(prev => ({ ...prev, selectedEnclosures: [] }));
	};

    const resetForm = () => {
        setForm({
            project: "",
            contract: "",
            structureType: "",
            structure: "",
            component: "",
            element: "",
            chainageFrom: "",
            chainageTo: "",
            layer: "",
            activity: "",
            selectedActivities: [],
			selectedRfiDescriptions: [],
            rfiDescription: "",
            rfiRequired: "",
            action: "Create",
            typeOfRfi: "",
            contractorRepresentative: "",
            dateOfSubmission: "",
            timeOfInspection: "",
            dateOfInspection: "",
            boqItemRequired: "",
            boqItem: "",
            selectedEnclosures: [],
            description: "",
        });
        setActivityRows([]);
    };

    const handleCreate = async () => {
        if (!form.project) {
            alert("Please select Project.");
            return;
        }
        if (!form.contract) {
            alert("Please select Contract.");
            return;
        }
        if (!form.structureType) {
            alert("Please select Structure Type.");
            return;
        }
        if (isSearchWork) {
            if (!form.chainageFrom) {
                alert("Please enter Chainage From.");
                return;
            }
            if (!form.chainageTo) {
                alert("Please enter Chainage To.");
                return;
            }
            // Layer requirement deferred -- see note in the Search Work
            // JSX block above.
        } else {
            if (!form.structure) {
                alert("Please select Structure.");
                return;
            }
            if (!form.component) {
                alert("Please select Component.");
                return;
            }
            if (!showsAdditionalChainage && !form.element) {
                alert("Please select Element.");
                return;
            }
            if (showsAdditionalChainage) {
                if (!form.chainageFrom) {
                    alert("Please enter Chainage From.");
                    return;
                }
                if (!form.chainageTo) {
                    alert("Please enter Chainage To.");
                    return;
                }
                // Soft check: only enforce divisible-by-25 when the value is
                // purely numeric (chainage is sometimes entered as "12+500"
                // railway notation, which this doesn't try to parse).
                const chFromNum = Number(form.chainageFrom);
                const chToNum = Number(form.chainageTo);
                if (!Number.isNaN(chFromNum) && chFromNum % 25 !== 0) {
                    alert("Chainage From must be a multiple of 25.");
                    return;
                }
                if (!Number.isNaN(chToNum) && chToNum % 25 !== 0) {
                    alert("Chainage To must be a multiple of 25.");
                    return;
                }
                if (!form.layer) {
                    alert("Please select Layer.");
                    return;
                }
            }
        }
        if (activityRows.length === 0) {
            alert("Please select at least one activity.");
            return;
        }
        if (form.selectedRfiDescriptions.length === 0) {
            alert("Please select at least one RFI Description.");
            return;
        }
        const missingQtyRow = activityRows.find(
            row => row.inspectionQty === "" || row.inspectionQty === null || row.inspectionQty === undefined || Number(row.inspectionQty) <= 0
        );
        if (missingQtyRow) {
            alert(`Please enter a valid Inspection Qty for "${missingQtyRow.activity}".`);
            return;
        }
        // Backend's works_rfi_activities.activity column is an integer --
        // a row still carrying its "idx-N" placeholder id (either the scope
        // lookup hasn't resolved yet, or it genuinely returned no real id)
        // will fail to save. Catch it here with a clear message instead of
        // letting the user hit a raw 500 from the server.
        const unresolvedIdRow = activityRows.find(row => !/^\d+$/.test(String(row.id)));
        if (unresolvedIdRow) {
            alert(
                `Still loading activity details for "${unresolvedIdRow.activity}" -- please wait a moment and try again.`
            );
            return;
        }
        if (!form.rfiRequired) {
            alert("Please select whether RFI is Required.");
            return;
        }
        if (form.rfiRequired === "Yes") {
            if (!form.typeOfRfi) {
                alert("Please select Type of RFI.");
                return;
            }
            if (!form.contractorRepresentative) {
                alert("Please select Name of Contractor's Representative.");
                return;
            }
            if (!form.dateOfSubmission) {
                alert("Please select Date of Submission of RFI.");
                return;
            }
            if (!form.timeOfInspection) {
                alert("Please select Time of Inspection.");
                return;
            }
            if (!form.dateOfInspection) {
                alert("Please select Date of Inspection.");
                return;
            }
        }
        if (!form.boqItemRequired) {
            alert("Please select whether BOQ Item is required.");
            return;
        }
        if (form.boqItemRequired === "Yes" && !form.boqItem) {
            alert("Please select a BOQ Item.");
            return;
        }
        if (form.selectedEnclosures.length === 0) {
            alert("Please select at least one Enclosure.");
            return;
        }

        const payload = {
            ...form,
            activities: activityRows,
            rfiDescriptions: form.selectedRfiDescriptions,
            enclosures: form.selectedEnclosures,
            // form.project/form.structure already hold the dropdown's id
            // values (see <option value={p.project_id}>/<option
            // value={s.strip_chart_structure_id_fk}> above) -- sending them
            // again under these explicit keys lets the backend populate the
            // separate project_id/structure_id columns without conflating
            // them with the project_name/structure columns.
            projectId: form.project,
            structureId: form.structure,
            // Override the ...form spread's selectedActivities, which still
            // holds the original "idx-N" chip-matching placeholder keys --
            // activityRows[i].id has already been corrected to the real
            // numeric activity id by fetchScopeDetailsForActivity, and
            // that's what RFI.activity actually needs to be saved as.
            // (The unresolvedIdRow check above already guarantees every
            // row.id here is numeric by this point.)
            selectedActivities: activityRows.map(row => row.id),
        };

        setSaving(true);
        try {
            const response = isEditMode
                ? await api.put(`${API_BASE_URL}/rfi/api/workRfi/${editingRfiId}`, payload, { withCredentials: true })
                : await api.post(`${API_BASE_URL}/rfi/api/workRfi/create`, payload, { withCredentials: true });
            // On success the backend returns the created/updated RFI object
            // (its rfi_Id field), not a message string -- unlike
            // assign-executive, which returns plain text. So success here
            // just means "no exception was thrown", not a string match.
            const savedRfiId = response.data?.rfi_Id ?? response.data?.id;
            alert(
                savedRfiId
                    ? `Work RFI ${savedRfiId} ${isEditMode ? "updated" : "created"} successfully.`
                    : `Work RFI ${isEditMode ? "updated" : "created"} successfully.`
            );
            if (!isEditMode) {
                resetForm();
            }
            // Adjust this route to match your actual router config for the
            // Work RFI list screen (see the "RFI" sidebar section in the
            // target screenshot -- "Create Work RFI" and its list view).
            // Matches the app's real route convention (/swrpmis/rfi/work for
            // the create/edit form) -- confirm the actual list route if this
            // guess is wrong.
            navigate("/swrpmis/rfi/workrfilist");
        } catch (err) {
            console.error(`Error ${isEditMode ? "updating" : "creating"} Work RFI:`, err);
            // The backend controller catches its own exceptions and returns
            // a readable message string in the body (e.g. "Error while
            // creating Work RFI: ..."), so surface that directly instead of
            // a generic message -- same pattern as AssignExecutive.jsx.
            if (err.response) {
                const serverMessage =
                    typeof err.response.data === "string"
                        ? err.response.data
                        : err.response.data?.message || JSON.stringify(err.response.data);
                alert("Server error: " + serverMessage);
            } else {
                alert("Failed to create Work RFI. Please check your connection and try again.");
            }
        } finally {
            setSaving(false);
        }
    };

    const handleCancel = () => {
        resetForm();
    };
	
	function getActivityKey(a, idx) {
	    const candidate = a.activity_id ?? a.activityId ?? a.p6_activity_id ?? a.id;
	    if (candidate === undefined || candidate === null || candidate === "") {
	        // eslint-disable-next-line no-console
	        console.warn(
	            "Activity object has no recognizable id field (checked activity_id, activityId, p6_activity_id, id). Falling back to array index — checkbox selection will break if this list re-sorts. Raw object:",
	            a
	        );
	        return `idx-${idx}`;
	    }
	    return String(candidate);
	}

    // Layer dropdown deferred -- see note above; no options list needed for now.

    return (
        <div className={styles.rfiCard}>

            <div className={styles.formHeading}>
                <h2>{isEditMode ? "Edit Works RFI" : "Create Works RFI"}</h2>
            </div>

            <div className={styles.innerPage}>

                {hadContext.current && (
                    <div className={styles.prefillNote}>
                        Pre-filled from the 3D bridge viewer — please double-check the selections below before submitting.
                    </div>
                )}

                <section className={styles.sectionBlock}>
                    <h3 className={styles.sectionTitle}>Location</h3>

                    <div className={styles.formRow}>
                        <div className={styles.formField}>
                            <label>Project <Required /></label>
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

                        <div className={styles.formField}>
                            <label>Contract <Required /></label>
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

                        <div className={styles.formField}>
                            <label>Structure Type <Required /></label>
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

                    {!isSearchWork && (
                        <div className={styles.formRow}>
                            <div className={styles.formField}>
                                <label>Structure <Required /></label>
                                <select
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

                            <div className={styles.formField}>
                                <label>Component <Required /></label>
                                <select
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

                            <div className={styles.formField}>
                                <label>
                                    Element {!showsAdditionalChainage && <Required />}
                                </label>
                                <select
                                    value={form.element}
                                    onChange={e => handleChange("element", e.target.value)}
                                    disabled={!form.component || showsAdditionalChainage}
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
                    )}

                    {showsAdditionalChainage && (
                        <div className={`${styles.formRow} ${styles.searchWorkRow}`}>
                            <div className={styles.formField}>
                                <label>Chainage From <Required /></label>
                                <input
                                    type="text"
                                    placeholder="e.g. 12+500"
                                    value={form.chainageFrom}
                                    onChange={e => handleChange("chainageFrom", e.target.value)}
                                    onBlur={handleChainageBlur("chainageFrom")}
                                />
                            </div>

                            <div className={styles.formField}>
                                <label>Chainage To <Required /></label>
                                <input
                                    type="text"
                                    placeholder="e.g. 13+000"
                                    value={form.chainageTo}
                                    onChange={e => handleChange("chainageTo", e.target.value)}
                                    onBlur={handleChainageBlur("chainageTo")}
                                />
                            </div>

                            <div className={styles.formField}>
                                <label>Layer <Required /></label>
                                <select
                                    value={form.layer}
                                    onChange={e => handleChange("layer", e.target.value)}
                                    disabled={layerLoading}
                                >
                                    <option value="">
                                        {layerLoading
                                            ? "Loading layers..."
                                            : layerMax < layerMin
                                            ? "No layers found for this Structure Type"
                                            : "Select Layer..."}
                                    </option>
                                    {Array.from(
                                        { length: Math.max(0, layerMax - layerMin + 1) },
                                        (_, i) => layerMin + i
                                    ).map(n => (
                                        <option key={n} value={n}>{`Layer ${n}`}</option>
                                    ))}
                                </select>
                            </div>

                            <div
                                className={styles.formField}
                                style={{ gridColumn: "1 / -1", marginTop: 4 }}
                            >
                                <span style={{ color: "#e11d48", fontSize: 12.5, fontWeight: 600 }}>
                                    * Chainages From &amp; To shall be multiples of 25 (must be divisible by 25, no decimals).
                                </span>
                            </div>
                        </div>
                    )}

                    {isSearchWork && (
                        <div className={`${styles.formRow} ${styles.searchWorkRow}`}>                            <div className={styles.formField}>
                                <label>Chainage From <Required /></label>
                                <input
                                    type="text"
                                    placeholder="e.g. 12+500"
                                    value={form.chainageFrom}
                                    onChange={e => handleChange("chainageFrom", e.target.value)}
                                    disabled={!form.structureType}
                                />
                            </div>

                            <div className={styles.formField}>
                                <label>Chainage To <Required /></label>
                                <input
                                    type="text"
                                    placeholder="e.g. 13+000"
                                    value={form.chainageTo}
                                    onChange={e => handleChange("chainageTo", e.target.value)}
                                    disabled={!form.structureType}
                                />
                            </div>

                            {/* Layer dropdown deferred -- vw_execution_stripchart_overview
                                no longer has layer values in activity_name. Search Work
                                just uses Chainage From/To for now. */}
                        </div>
                    )}
                </section>

                <section className={styles.sectionBlock}>
                    <h3 className={styles.sectionTitle}>
                        Activity &amp; Description
                        {form.selectedActivities.length > 0 && (
                            <span className={styles.countBadge}>{form.selectedActivities.length} selected</span>
                        )}
                    </h3>

                    <div className={styles.formRow}>
                        <div className={styles.formField}>
                            <label>Activity <Required /></label>
                            <TagMultiSelect
                                options={activities.map((a, idx) => ({
                                    key: getActivityKey(a, idx),
                                    label: a.strip_chart_activity_name,
                                }))}
                                selectedKeys={form.selectedActivities}
                                onToggle={handleActivityCheck}
                                onClearAll={clearAllActivities}
                                placeholder="Select activities..."
                                emptyLabel={activities.length === 0 ? "No activities available for this selection." : "All activities selected"}
                            />
                        </div>

                        <div className={styles.formField}>
                            <label>RFI Description <Required /></label>
                            <TagMultiSelect
                                options={rfiDescriptions.map((d, idx) => ({
                                    key: getRfiDescriptionId(d, idx),
                                    label: d.rfiDescription ?? d.description ?? d.name,
                                }))}
                                selectedKeys={form.selectedRfiDescriptions}
                                onToggle={handleRfiDescriptionCheck}
                                onClearAll={clearAllRfiDescriptions}
                                placeholder="Select RFI description(s)..."
                                disabled={form.selectedActivities.length === 0}
                                emptyLabel="No descriptions available"
                            />
                        </div>
                    </div>
                </section>

                <section className={styles.sectionBlock}>
                    <div className={styles.toggleField}>
                        <label className={styles.toggleLabel}>RFI Required <Required /></label>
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
                            <div className={styles.formRow}>
                                <div className={styles.formField}>
                                    <label>Action <Required /></label>
                                    <select
                                        value={form.action}
                                        onChange={e => handleChange("action", e.target.value)}
                                        disabled
                                    >
                                        <option value="Create">Create</option>
                                        <option value="Reschedule">Reschedule</option>
                                        <option value="Update">Update</option>
                                        <option value="Reassign">Reassign</option>
                                    </select>
                                </div>

                                <div className={styles.formField}>
                                    <label>Type of RFI <Required /></label>
                                    <select
                                        value={form.typeOfRfi}
                                        onChange={e => handleChange("typeOfRfi", e.target.value)}
                                    >
                                        <option value="">Select...</option>
                                        <option value="Regular RFI">Regular RFI</option>
                                        <option value="Spot RFI">Spot RFI</option>
                                    </select>
                                </div>

								<div className={styles.formField}>
								    <label>Name of Contractor's Representative <Required /></label>
								    <select
								        value={form.contractorRepresentative}
								        onChange={e => handleChange("contractorRepresentative", e.target.value)}
								    >
								        <option value="">Select Representative...</option>
								        {contractorReps.map((r, idx) => (
								            <option key={getRepId(r) || `rep-${idx}`} value={getRepId(r)}>
								                {getRepName(r)}
								            </option>
								        ))}
								    </select>
								</div>
                            </div>

                            <div className={styles.formRow}>
                                <div className={styles.formField}>
                                    <label>Date of Submission of RFI <Required /></label>
                                    <input
                                        type="date"
                                        value={form.dateOfSubmission}
                                        onChange={e => handleChange("dateOfSubmission", e.target.value)}
                                    />
                                </div>

                                <div className={styles.formField}>
                                    <label>Time of Inspection <Required /></label>
                                    <input
                                        type="time"
                                        value={form.timeOfInspection}
                                        onChange={e => handleChange("timeOfInspection", e.target.value)}
                                    />
                                </div>

                                <div className={styles.formField}>
                                    <label>Date of Inspection <Required /></label>
                                    <input
                                        type="date"
                                        value={form.dateOfInspection}
                                        min={getMinInspectionDate(form.typeOfRfi)}
                                        onChange={e => handleChange("dateOfInspection", e.target.value)}
                                    />
                                </div>
                            </div>
                        </>
                    )}
                </section>

                <section className={styles.sectionBlock}>
                    <div className={styles.boqRow}>
                        <div className={styles.toggleField}>
                            <label className={styles.toggleLabel}>BOQ Item <Required /></label>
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
                            <div className={styles.formField}>
                                <label>Select BOQ Item <Required /></label>
                                <select
                                    value={form.boqItem}
                                    onChange={e => handleChange("boqItem", e.target.value)}
                                >
                                    <option value="">Select BOQ Item</option>
                                    {boqItems.map(b => (
                                        <option key={b.id} value={b.id}>
                                            {b.name ?? b.boq_item_name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}
                    </div>

                    <div className={styles.formField}>
                        <label>Enclosures <Required /></label>
                        <TagMultiSelect
                            options={enclosures.map(e => ({
                                key: getEnclosureId(e),
                                label: getEnclosureLabel(e),
                            }))}
                            selectedKeys={form.selectedEnclosures}
                            onToggle={handleEnclosureCheck}
                            onClearAll={clearAllEnclosures}
                            placeholder="Select enclosures..."
                            emptyLabel={enclosures.length === 0 ? "No enclosures available." : "All enclosures selected"}
                        />
                    </div>

                    <div className={styles.formField}>
                        <label>Description</label>
                        <textarea
                            placeholder="Add Description"
                            value={form.description}
                            onChange={e => handleChange("description", e.target.value)}
                            rows={3}
                        />
                    </div>
                </section>

                <section className={styles.sectionBlock}>
                    <div className={styles.tableWrapper}>
                        <table className={styles.activityTable}>
                            <thead>
                                <tr>
                                    <th className={styles.colSNo}>S. No.</th>
                                    <th>Activity</th>
                                    <th>Unit</th>
                                    <th>Scope</th>
                                    <th>Completed till date</th>
                                    <th>Inspection Qty <Required /></th>
                                    <th className={styles.colAction}></th>
                                </tr>
                            </thead>
                            <tbody>
                                {activityRows.length === 0 && (
                                    <tr>
                                        <td colSpan={7} className={styles.emptyRow}>
                                            Select one or more activities above — rows appear here automatically
                                        </td>
                                    </tr>
                                )}
								{activityRows.map((row, idx) => (
								    <tr key={row.key}>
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
								                onChange={e => handleInspectionQtyChange(row.key, e.target.value)}
								                placeholder="Enter qty"
								            />
								        </td>
								        <td className={styles.colAction}>
								            <button
								                type="button"
								                className={styles.removeRowBtn}
								                onClick={() => removeActivityRow(row.key)}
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
                </section>

                <div className={styles.actionsRow}>
                    <button
                        className={styles.btnCreate}
                        onClick={handleCreate}
                        disabled={saving}
                    >
                        {saving ? (isEditMode ? "Saving..." : "Creating...") : (isEditMode ? "Update" : "Create")}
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