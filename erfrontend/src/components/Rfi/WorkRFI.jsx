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

function getRepId(r) {
    return r?.userId == null ? "" : String(r.userId);
}

function getRepName(r) {
    return r?.userName ?? getRepId(r);
}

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
const SEARCH_WORK_LABEL = "search work";
const CHAINAGE_ADDITIONAL_STRUCTURE_TYPES = ["earthwork", "blanketing"];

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

function Required() {
    return <span style={{ color: "#e11d48", marginLeft: 3, fontWeight: 700 }}>*</span>;
}

export default function WorkRFI() {

    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const editingRfiId = searchParams.get("workrfiid");
    const [isEditMode] = useState(!!editingRfiId);
    const [editLoaded, setEditLoaded] = useState(false);
    const [rfiIdentifier, setRfiIdentifier] = useState("");
    const [pendingActivityRows, setPendingActivityRows] = useState(null);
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
    const [selectedContractId, setSelectedContractId] = useState("");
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
        rfiRequired: "Yes",
        action: "Create",
        typeOfRfi: "",
        contractorRepresentative: "",
        progressDate: "",
        dateOfSubmission: "",
        timeOfInspection: "",
        dateOfInspection: "",
        boqItemRequired: "",
        boqItem: "",
        selectedEnclosures: [],
        description: "",
    });

    const [activityRows, setActivityRows] = useState([]);
    const [customUnits, setCustomUnits] = useState({
        Length: [], Area: [], Volume: [], Weight: [], Number: [],
    });
    const baseUnits = {
        Length: ["mm", "cm", "m", "km", "in", "ft"],
        Area: ["cm²", "m²", "km²", "ft²"],
        Volume: ["cm³", "m³", "km³", "ft³"],
        Weight: ["kg", "g", "ton"],
        Number: ["Nos"],
    };
    const [saving, setSaving] = useState(false);

    const hadContext = useRef(false);
    const [pendingCtx, setPendingCtx] = useState(() => {
        const ctx = getRfiContext();
        if (ctx) hadContext.current = true;
        return ctx;
    });


    useEffect(() => {
        setSelectedContractId(form.contract || "");
    }, [form.contract]);

    const isSearchWork = norm(form.structureType) === SEARCH_WORK_LABEL;
    const showsAdditionalChainage = CHAINAGE_ADDITIONAL_STRUCTURE_TYPES.includes(norm(form.structureType));
    const isUpdateAction = isEditMode && form.action === "Update";
    const isReassignAction = isEditMode && form.action === "Reassign";
    const isRescheduleAction = isEditMode && ["Reschedule", "Rescheduled"].includes(form.action);
    const isActivityEditable = !isEditMode || form.rfiRequired === "No" || isUpdateAction;
    const isRfiDescriptionEditable = !isEditMode || form.rfiRequired === "No" || isUpdateAction;
    const isEnclosureEditable = !isEditMode || isUpdateAction;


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

    // Default "Date of Submission of RFI" to today's date so the disabled
    // field's displayed value is actually persisted in form state (and thus
    // sent to the backend on save) instead of only existing as a render-time
    // fallback that was never written back into `form`.
    useEffect(() => {
        if (form.rfiRequired !== "Yes") return;
        setForm(prev =>
            prev.dateOfSubmission
                ? prev
                : { ...prev, dateOfSubmission: new Date().toISOString().split("T")[0] }
        );
    }, [form.rfiRequired]);

    useEffect(() => {
        if (!selectedContractId) {
            setContractorReps([]);
            return;
        }

        api.get(`${API_BASE_URL}/rfi/api/work-representatives`, {
            params: { contractId: selectedContractId },
            withCredentials: true
        })
            .then(res => {
                const list = Array.isArray(res.data)
                    ? res.data
                    : (res.data?.data || []);

                setContractorReps(list);
            })
            .catch(error => {
                console.error("Failed to load work representatives:", error);
                setContractorReps([]);
            });
    }, [selectedContractId]);

    useEffect(() => {

        if (!form.selectedRfiDescriptions.length) {
            setEnclosures([]);
            return;
        }

        const selectedRfiDescriptionNames = form.selectedRfiDescriptions
            .map(idStr => {
                const match = rfiDescriptions.find((d, idx) => getRfiDescriptionId(d, idx) === idStr);
                return match ? (match.rfiDescription ?? match.description ?? match.name) : null;
            })
            .filter(Boolean);

        if (!selectedRfiDescriptionNames.length) {
            setEnclosures([]);
            return;
        }

        api.get(`${API_BASE_URL}/rfi/api/enclosures`, {
            params: {
                rfiCategory: "WORK",
                rfiDescription: selectedRfiDescriptionNames,
            },
            paramsSerializer: params =>
                Object.entries(params)
                    .flatMap(([key, value]) =>
                        Array.isArray(value)
                            ? value.map(v => `${key}=${encodeURIComponent(v)}`)
                            : `${key}=${encodeURIComponent(value)}`
                    )
                    .join("&"),
            withCredentials: true,
        })
            .then(res =>
                setEnclosures(
                    Array.isArray(res.data)
                        ? res.data
                        : (res.data?.data || [])
                )
            )
            .catch(() => setEnclosures([]));

    }, [form.selectedRfiDescriptions, rfiDescriptions]);


    useEffect(() => {

        if (!editingRfiId) return;

        api.get(
            `${API_BASE_URL}/rfi/api/workRfi/${editingRfiId}`,
            { withCredentials: true }
        )
            .then(res => {

                const rfi = res.data;

                if (!rfi) return;
                setRfiIdentifier(rfi.rfi_Id ?? rfi.rfi_id ?? rfi.rfiId ?? "");

                const activityIds = rfi.activityList
                    ?? (rfi.activity
                        ? rfi.activity.split(",")
                        : []);

                const rfiDescriptionIds = rfi.rfiDescriptionList
                    ?? (rfi.rfiDescription
                        ? rfi.rfiDescription.split(",")
                        : []);

                const enclosureIds = rfi.enclosuresList
                    ?? (rfi.enclosures
                        ? rfi.enclosures.split(",")
                        : []);

                /*
                 * NEW FLOW
                 * Load activity-wise measurement rows.
                 *
                 * One measurement row = one selected activity.
                 */
                const measurementRows = Array.isArray(rfi.measurements)
                    ? rfi.measurements.map(measurement => ({

                        id: String(measurement.activityIdFk),

                        activity: measurement.activityName ?? "",

                        type: measurement.measurementType ?? "",

                        units: measurement.units ?? "",

                        L: measurement.length ?? "",

                        B: measurement.breadth ?? "",

                        H: measurement.height ?? "",

                        weight: measurement.weight ?? "",

                        No: measurement.noOfItems ?? "",

                        total: measurement.totalQty ?? "",

                    }))
                    : [];

                suppressClearRef.current = true;

                setPendingActivityRows(measurementRows);

                setForm(prev => ({

                    ...prev,

                    project: rfi.project ?? "",

                    contract: rfi.contractId ?? "",

                    structureType: rfi.structureType ?? "",

                    structure: rfi.structure ?? "",

                    component: rfi.component ?? "",

                    element: rfi.element ?? "",

                    chainageFrom: rfi.chainageFrom ?? "",

                    chainageTo: rfi.chainageTo ?? "",

                    layer: rfi.layer ?? "",

                    selectedActivities: activityIds.map(String),

                    selectedRfiDescriptions: rfiDescriptionIds.map(String),

                    selectedEnclosures: enclosureIds.map(String),

                    rfiRequired: rfi.rfiRequired ?? "",

                    action: isEditMode
                        ? (["Update", "Reassign", "Reschedule", "Rescheduled"].includes(rfi.action)
                            ? (rfi.action === "Rescheduled" ? "Reschedule" : rfi.action)
                            : "Update")
                        : (rfi.action ?? "Create"),

                    typeOfRfi: rfi.typeOfRFI ?? "",

                    contractorRepresentative:
                        rfi.userIdOfRepresentative ?? "",

                    dateOfSubmission:
                        rfi.dateOfSubmission ?? "",

                    progressDate:
                        rfi.rfiRequired?.toLowerCase() === "no"
                            ? (rfi.dateOfSubmission ?? "")
                            : "",

                    timeOfInspection:
                        rfi.timeOfInspection ?? "",

                    dateOfInspection:
                        rfi.dateOfInspection ?? "",

                    boqItemRequired:
                        rfi.boqItem ? "Yes" : "No",

                    boqItem:
                        rfi.boqItem ?? "",

                    description:
                        rfi.description ?? "",

                }));

                setEditLoaded(true);
            })

            .catch(err => {

                console.error(
                    "Error loading Work RFI for edit:",
                    err
                );

                alert(
                    "Could not load this RFI for editing."
                );
            });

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

    // On edit-load, the saved "structure" value might be the display label
    // (strip_chart_structure_id_fk) rather than the dropdown's id (structure_id).
    // Once the structures list is in, snap it to the matching id so the select
    // shows the right option -- without touching component/element/activity.
    useEffect(() => {
        if (!editLoaded || !structures.length || !form.structure) return;
        const matchesById = structures.some(s => String(s.structure_id) === String(form.structure));
        if (matchesById) return;
        const matchByLabel = structures.find(
            s => String(s.strip_chart_structure_id_fk) === String(form.structure)
        );
        if (matchByLabel) {
            setForm(prev => ({ ...prev, structure: matchByLabel.structure_id }));
        }
    }, [editLoaded, structures, form.structure]);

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
    useEffect(() => {
        if (showsAdditionalChainage) {
            setActivities(form.structureType ? [{ strip_chart_activity_name: form.structureType, id: "0" }] : []);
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

    useEffect(() => {
        if (suppressClearRef.current) {
            suppressClearRef.current = false;
            return;
        }
        setActivityRows([]);
        setForm(prev => ({ ...prev, selectedActivities: [], activity: "", selectedRfiDescriptions: [], rfiDescription: "" }));
    }, [form.contract, form.structure, form.component, form.element, form.chainageFrom, form.chainageTo, form.layer, isSearchWork]);






    useEffect(() => {
        if (!pendingActivityRows || !pendingActivityRows.length || !activities.length) {
            return;
        }

        const rows = pendingActivityRows.map(saved => {
            const savedId = String(
                saved.activityId ??
                saved.activity_id ??
                saved.activity ??
                saved.id ??
                ""
            );

            // First match by ID.
            let activityObj = activities.find(
                (a, idx) => getActivityKey(a, idx) === savedId
            );

            // Fallback to activity name if the saved ID doesn't match.
            if (!activityObj) {
                const savedName = saved.activity ?? saved.activityName ?? "";

                activityObj = activities.find(
                    a =>
                        norm(a.strip_chart_activity_name) === norm(savedName)
                );
            }

            // Use the activity API's ID as the consistent row key and ID.
            const activityKey = activityObj
                ? getActivityKey(activityObj, activities.indexOf(activityObj))
                : savedId;

            return createMeasurementRow(
                activityKey,
                activityObj,
                {
                    ...saved,
                    id: activityKey,
                }
            );
        });

        setActivityRows(rows);
        setPendingActivityRows(null);
    }, [pendingActivityRows, activities]);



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
            // The activity list may still be loading in edit mode. Keep the
            // current description options until activity IDs can be resolved.
            return;
        }

        api.get(
            `${API_BASE_URL}/rfi/rfi-type-descriptions`,
            {
                params: { activity: selectedActivityNames, rfitype: "WORK" },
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
            .then(res => {
                const fetchedDescriptions = Array.isArray(res.data) ? res.data : [];

                // Preserve selected description tags while the activity selection changes.
                setRfiDescriptions(prev => {
                    const selectedIds = new Set(form.selectedRfiDescriptions.map(String));
                    const retainedSelected = prev.filter((description, idx) =>
                        selectedIds.has(getRfiDescriptionId(description, idx))
                    );

                    const merged = [...fetchedDescriptions];
                    const fetchedIds = new Set(
                        fetchedDescriptions.map((description, idx) =>
                            getRfiDescriptionId(description, idx)
                        )
                    );

                    retainedSelected.forEach(description => {
                        const id = getRfiDescriptionId(description, 0);
                        if (!fetchedIds.has(id)) merged.push(description);
                    });

                    return merged;
                });
            })
            .catch(err => console.error("Failed to load RFI descriptions:", err));
    }, [form.selectedActivities, activities]);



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
    }, [projects]);

    useEffect(() => {
        if (!pendingCtx || !pendingCtx.contract || !contracts.length || form.contract) return;
        const hit =
            contracts.find(c => String(c.contract_id) === String(pendingCtx.contract)) ||
            findByName(contracts, pendingCtx.contract, ["contract_short_name"]);
        if (hit) handleChange("contract", String(hit.contract_id));
        setPendingCtx(prev => (prev ? { ...prev, contract: null } : prev));
    }, [contracts]);

    useEffect(() => {
        if (!pendingCtx || !pendingCtx.structureType || !structureTypes.length || form.structureType) return;
        const hit = findByName(structureTypes, pendingCtx.structureType, ["structure_type"]);
        if (hit) handleChange("structureType", hit.structure_type);
        setPendingCtx(prev => (prev ? { ...prev, structureType: null } : prev));
    }, [structureTypes]);

    useEffect(() => {
        if (!pendingCtx || !pendingCtx.structure || !structures.length || form.structure) return;
        const hit = findByName(structures, pendingCtx.structure, ["strip_chart_structure_id_fk"]);
        if (hit) handleChange("structure", hit.strip_chart_structure_id_fk);
        setPendingCtx(prev => (prev ? { ...prev, structure: null } : prev));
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
                }
            }
        })();
        return () => { cancelled = true; };
    }, [components]);

    useEffect(() => {
        if (!pendingCtx || !pendingCtx.element || !elements.length || form.element) return;
        const hit = findByName(elements, pendingCtx.element, ["strip_chart_component_id"]);
        if (hit) handleChange("element", hit.strip_chart_component_id);
        setPendingCtx(prev => (prev ? { ...prev, element: null } : prev));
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

    const handleChainageBlur = (field) => (e) => {
        const value = e.target.value.trim();
        if (value === "") return;
        const num = Number(value);
        if (!Number.isInteger(num) || num % 10 !== 0) {
            alert(
                `${field === "chainageFrom" ? "Chainage From" : "Chainage To"} must be a whole number divisible by 10. Please re-enter.`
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



    const createMeasurementRow = (idStr, activityObj, existing = {}) => ({
        key: String(idStr),
        id: String(
            existing.id ?? existing.activityId ?? existing.activity_id ??
            activityObj?.strip_chart_activity_id ?? activityObj?.activity_id ??
            activityObj?.activityId ?? activityObj?.p6_activity_id ?? activityObj?.id ?? idStr
        ),
        activity: existing.activity ?? existing.activityName ?? activityObj?.strip_chart_activity_name ?? `Activity #${idStr}`,
        type: existing.type ?? existing.measurementType ?? "",
        units: (existing.type ?? existing.measurementType) === "Percent"
            ? "%"
            : (existing.units ?? ""),
        L: existing.L ?? existing.length ?? "",
        B: existing.B ?? existing.breadth ?? "",
        H: existing.H ?? existing.height ?? "",
        weight: existing.weight ?? "",
        No: existing.No ?? existing.no ?? "",
        total: existing.total ?? existing.totalQty ?? "",
    });

    const calculateMeasurementTotal = (row) => {
        const num = parseFloat(row.No) || 0;
        const length = parseFloat(row.L) || 0;
        const breadth = parseFloat(row.B) || 0;
        const height = parseFloat(row.H) || 0;
        const weight = parseFloat(row.weight) || 0;
        switch (row.type) {
            case "Area": return length * breadth * num;
            case "Length": return length * num;
            case "Volume": return length * breadth * height * num;
            case "Number": return num;
            case "Weight": return weight;
            // Percent is entered manually in Total Qty; it is not calculated.
            case "Percent": return "";
            default: return "";
        }
    };

    const handleActivityCheck = (idStr) => {
        const activityId = String(idStr);

        const alreadySelected = form.selectedActivities.some(
            id => String(id) === activityId
        );

        if (alreadySelected) {
            // Deselect: remove the selection and its measurement row.
            setForm(prev => ({
                ...prev,
                selectedActivities: prev.selectedActivities.filter(
                    id => String(id) !== activityId
                ),
                activity: "",
            }));

            setActivityRows(prev =>
                prev.filter(
                    row =>
                        String(row.key) !== activityId &&
                        String(row.id) !== activityId
                )
            );

            return;
        }

        // Select: add the activity and create a row only if one doesn't exist.
        const activityObj = activities.find(
            (a, idx) => getActivityKey(a, idx) === activityId
        );

        if (!activityObj) {
            console.warn("Activity not found for ID:", activityId);
            return;
        }

        setForm(prev => ({
            ...prev,
            selectedActivities: [
                ...prev.selectedActivities.map(String),
                activityId,
            ],
            activity: activityId,
        }));

        setActivityRows(prev => {
            const alreadyExists = prev.some(
                row =>
                    String(row.key) === activityId ||
                    String(row.id) === activityId
            );

            if (alreadyExists) return prev;

            return [
                ...prev,
                createMeasurementRow(activityId, activityObj),
            ];
        });
    };

    const handleMeasurementChange = (rowKey, field, value) => {
        setActivityRows(prev => prev.map(row => {
            if (row.key !== String(rowKey)) return row;
            if (field === "type") {
                return {
                    ...row,
                    type: value,
                    units: value === "Percent" ? "%" : "",
                    L: "",
                    B: "",
                    H: "",
                    weight: "",
                    No: "",
                    total: ""
                };
            }

            // Total Qty is manually entered only for Percent. All other
            // measurement types continue to calculate Total Qty automatically.
            const updated = { ...row, [field]: value };
            if (field !== "total" && updated.type !== "Percent") {
                updated.total = calculateMeasurementTotal(updated);
            }
            if (updated.type === "Percent") {
                updated.units = "%";
            }
            return updated;
        }));
    };

    const removeActivityRow = (rowKey) => {
        const idStr = String(rowKey);
        setActivityRows(prev => prev.filter(row => row.key !== idStr));
        setForm(prev => ({
            ...prev,
            selectedActivities: prev.selectedActivities.filter(id => String(id) !== idStr),
        }));
    };

    const clearAllActivities = () => {
        setForm(prev => ({ ...prev, selectedActivities: [], activity: "", selectedRfiDescriptions: [], rfiDescription: "" }));
        setActivityRows([]);
    };


    const clearAllRfiDescriptions = () => {
        setForm(prev => ({ ...prev, selectedRfiDescriptions: [], rfiDescription: "" }));
    };


    const validateActivityMeasurements = () => {
        for (const row of activityRows) {
            if (!row.type) return `Please select Type of Measurement for "${row.activity}".`;
            const isValidNumber = value => value !== null && value !== "" && !Number.isNaN(Number(value));
            if (!row.units) return `Please select Units for "${row.activity}".`;
            switch (row.type) {
                case "Number":
                    if (!isValidNumber(row.No)) return `Please enter No. for "${row.activity}".`;
                    break;
                case "Length":
                    if (!isValidNumber(row.L) || !isValidNumber(row.No)) return `Please enter Length and No. for "${row.activity}".`;
                    break;
                case "Area":
                    if (!isValidNumber(row.L) || !isValidNumber(row.B) || !isValidNumber(row.No)) return `Please enter Length, Breadth and No. for "${row.activity}".`;
                    break;
                case "Volume":
                    if (!isValidNumber(row.L) || !isValidNumber(row.B) || !isValidNumber(row.H) || !isValidNumber(row.No)) return `Please enter Length, Breadth, Height and No. for "${row.activity}".`;
                    break;
                case "Weight":
                    if (!isValidNumber(row.weight)) return `Please enter Weight for "${row.activity}".`;
                    break;
                case "Percent":
                    if (!isValidNumber(row.total)) return `Please enter Total Qty (percentage) for "${row.activity}".`;
                    break;
                default:
                    return `Invalid measurement type for "${row.activity}".`;
            }
        }
        return null;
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
            progressDate: "",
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
        // In edit mode, validate only the fields allowed by the selected action.
        if (isEditMode) {
            if (form.rfiRequired === "No") {
                if (form.selectedActivities.length === 0) {
                    alert("Please select at least one activity.");
                    return;
                }
                if (form.selectedRfiDescriptions.length === 0) {
                    alert("Please select at least one RFI Description.");
                    return;
                }
                if (!form.progressDate) {
                    alert("Please select Progress Date.");
                    return;
                }
            } else if (isReassignAction) {
                if (!form.contractorRepresentative) {
                    alert("Please select Name of Contractor's Representative.");
                    return;
                }
            } else if (isRescheduleAction) {
                if (!form.typeOfRfi) {
                    alert("Please select Type of RFI.");
                    return;
                }
                if (!form.dateOfInspection) {
                    alert("Please select Date of Inspection.");
                    return;
                }
                if (!form.timeOfInspection) {
                    alert("Please select Time of Inspection.");
                    return;
                }
            } else {
                if (form.selectedActivities.length === 0) {
                    alert("Please select at least one activity.");
                    return;
                }
                if (form.selectedRfiDescriptions.length === 0) {
                    alert("Please select at least one RFI Description.");
                    return;
                }
                if (form.selectedEnclosures.length === 0) {
                    alert("Please select at least one Enclosure.");
                    return;
                }
            }
        } else {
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
                if (!form.chainageFrom || !form.chainageTo) {
                    alert("Please enter Chainage From and Chainage To.");
                    return;
                }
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
                    if (!form.chainageFrom || !form.chainageTo) {
                        alert("Please enter Chainage From and Chainage To.");
                        return;
                    }
                    const chFromNum = Number(form.chainageFrom);
                    const chToNum = Number(form.chainageTo);
                    if (!Number.isNaN(chFromNum) && chFromNum % 10 !== 0) {
                        alert("Chainage From must be a multiple of 10.");
                        return;
                    }
                    if (!Number.isNaN(chToNum) && chToNum % 10 !== 0) {
                        alert("Chainage To must be a multiple of 10.");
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
            const measurementError = validateActivityMeasurements();
            if (measurementError) {
                alert(measurementError);
                return;
            }
            const unresolvedIdRow = activityRows.find(
                row => !/^\d+$/.test(String(row.id))
            );

            if (unresolvedIdRow) {
                console.error("Invalid activity ID:", unresolvedIdRow);

                alert(
                    `Activity ID is not resolved for "${unresolvedIdRow.activity}". ` +
                    "Please reload the activity selection and try again."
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
                if (form.selectedEnclosures.length === 0) {
                    alert("Please select at least one Enclosure.");
                    return;
                }
            } else if (form.rfiRequired === "No" && !form.progressDate) {
                alert("Please select Progress Date.");
                return;
            }
        }

        const payload = {

            ...form,

            activities: activityRows.map(row => ({

                id: row.id,

                activityId: row.id,

                activity: row.id,

                activityName: row.activity,

                measurementType: row.type,

                units: row.units,

                length: row.L,

                breadth: row.B,

                height: row.H,

                weight: row.weight,

                no: row.No,

                totalQty: row.total,

            })),

            rfiDescriptions: form.selectedRfiDescriptions,

            enclosures: form.selectedEnclosures,

            projectId: form.project,

            structureId: form.structure,

            selectedActivities: activityRows.map(row => row.id),

        };

        setSaving(true);
        try {
            const response = isEditMode
                ? await api.put(`${API_BASE_URL}/rfi/api/workRfi/${editingRfiId}`, payload, { withCredentials: true })
                : await api.post(`${API_BASE_URL}/rfi/api/workRfi/create`, payload, { withCredentials: true });
            const savedRfiId = response.data?.rfi_Id ?? response.data?.id;
            alert(
                savedRfiId
                    ? `Work RFI ${savedRfiId} ${isEditMode ? "updated" : "created"} successfully.`
                    : `Work RFI ${isEditMode ? "updated" : "created"} successfully.`
            );
            if (!isEditMode) {
                resetForm();
            }
            navigate("/rfi/work-list");
        } catch (err) {
            console.error(`Error ${isEditMode ? "updating" : "creating"} Work RFI:`, err);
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
        //resetForm();
        navigate(-1);
    };

    function getActivityKey(a, idx) {
        const candidate = a.strip_chart_activity_id ?? a.activity_id ?? a.activityId ?? a.p6_activity_id ?? a.id;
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


    return (
        <div className={styles.rfiCard}>

            <div className={styles.formHeading} style={{ textAlign: "center" }}>
                <h2 style={{ textAlign: "center", width: "100%" }}>
                    {isEditMode
                        ? `Edit Works RFI${rfiIdentifier ? ` (${rfiIdentifier})` : ""}`
                        : "Create Works RFI"}
                </h2>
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
                                disabled={isEditMode}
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
                                disabled={isEditMode}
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
                                disabled={isEditMode || !form.contract}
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
                                    disabled={isEditMode || !form.structureType}
                                >
                                    <option value="">Select Structure...</option>
                                    {structures.map(s => (
                                        <option key={s.strip_chart_structure_id_fk} value={s.structure_id}>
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
                                    disabled={isEditMode || !form.structure}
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
                                <label>Element <Required /></label>
                                <select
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
                                    disabled={isEditMode}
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
                                    disabled={isEditMode}
                                />
                            </div>

                            <div className={styles.formField}>
                                <label>Layer <Required /></label>
                                <select
                                    value={form.layer}
                                    onChange={e => handleChange("layer", e.target.value)}
                                    disabled={isEditMode || layerLoading}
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
                                        <option key={n} value={`Layer ${n}`}>{`Layer ${n}`}</option>
                                    ))}
                                </select>
                            </div>

                            <div
                                className={styles.formField}
                                style={{ gridColumn: "1 / -1", marginTop: 4 }}
                            >
                                <span style={{ color: "#e11d48", fontSize: 12.5, fontWeight: 600 }}>
                                    * Chainages From &amp; To shall be multiples of 10 (must be divisible by 10, no decimals).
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
                                disabled={isEditMode || !form.structureType}
                            />
                        </div>

                            <div className={styles.formField}>
                                <label>Chainage To <Required /></label>
                                <input
                                    type="text"
                                    placeholder="e.g. 13+000"
                                    value={form.chainageTo}
                                    onChange={e => handleChange("chainageTo", e.target.value)}
                                    disabled={isEditMode || !form.structureType}
                                />
                            </div>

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
                                disabled={!isActivityEditable}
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
                                disabled={!isRfiDescriptionEditable || form.selectedActivities.length === 0}
                                emptyLabel="No descriptions available"
                            />
                        </div>

                        {form.rfiRequired?.toLowerCase() === "no" && (
                            <div className={styles.formField}>
                                <label>Progress Date <Required /></label>

                                <input
                                    type="date"
                                    value={form.progressDate || ""}
                                    max={new Date().toISOString().split("T")[0]}
                                    onChange={e =>
                                        handleChange("progressDate", e.target.value)
                                    }

                                    disabled={isEditMode && form.rfiRequired !== "No"}
                                />
                            </div>
                        )}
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
                                    disabled={isEditMode}
                                />
                                Yes
                            </label>
                            <label className={styles.radioOption}>
                                <input
                                    type="radio"
                                    name="rfiRequired"
                                    checked={form.rfiRequired === "No"}
                                    onChange={() => handleChange("rfiRequired", "No")}
                                    disabled={isEditMode}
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
                                        disabled={!isEditMode}
                                    >
                                        {!isEditMode && <option value="Create">Create</option>}
                                        {isEditMode && <option value="Update">Update</option>}
                                        {isEditMode && <option value="Reassign">Reassign</option>}
                                        {isEditMode && <option value="Reschedule">Rescheduled</option>}
                                    </select>
                                </div>

                                <div className={styles.formField}>
                                    <label>Type of RFI <Required /></label>
                                    <select
                                        value={form.typeOfRfi}
                                        onChange={e => handleChange("typeOfRfi", e.target.value)}
                                        disabled={isEditMode && !isRescheduleAction}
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
                                        disabled={isEditMode && !isReassignAction}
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
                                        disabled
                                    />
                                </div>

                                <div className={styles.formField}>
                                    <label>Date of Inspection <Required /></label>
                                    <input
                                        type="date"
                                        value={form.dateOfInspection}
                                        min={getMinInspectionDate(form.typeOfRfi)}
                                        onChange={e => handleChange("dateOfInspection", e.target.value)}
                                        disabled={isEditMode && !isRescheduleAction}
                                    />
                                </div>

                                <div className={styles.formField}>
                                    <label>Time of Inspection <Required /></label>
                                    <input
                                        type="time"
                                        value={form.timeOfInspection}
                                        onChange={e => handleChange("timeOfInspection", e.target.value)}
                                        disabled={isEditMode && !isRescheduleAction}
                                    />
                                </div>


                            </div>
                        </>
                    )}
                </section>

                <section className={styles.sectionBlock}>
                    {form.rfiRequired === "Yes" && (
                        <div className={styles.formField}>
                            <label>Enclosures <Required /></label>
                            <TagMultiSelect
                                options={enclosures.map(e => ({
                                    key: getEnclosureId(e),
                                    label: getEnclosureLabel(e),
                                }))}
                                selectedKeys={form.selectedEnclosures}
                                onToggle={handleEnclosureCheck}
                                disabled={!isEnclosureEditable}
                                onClearAll={clearAllEnclosures}
                                placeholder="Select enclosures..."
                                emptyLabel={enclosures.length === 0 ? "No enclosures available." : "All enclosures selected"}
                            />
                        </div>
                    )}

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
                                    <th>Type of Measurement</th>
                                    <th>Units</th>
                                    <th>Length</th>
                                    <th>Breadth</th>
                                    <th>Height</th>
                                    <th>Weight</th>
                                    <th>No.</th>
                                    <th>Total Qty</th>
                                    <th className={styles.colAction}></th>
                                </tr>
                            </thead>

                            <tbody>
                                {activityRows.length === 0 && (
                                    <tr>
                                        <td colSpan={11} className={styles.emptyRow}>
                                            Select one or more activities above — one measurement row will be created for each activity
                                        </td>
                                    </tr>
                                )}

                                {activityRows.map((row, idx) => {
                                    const unitsOptions = row.type === "Percent"
                                        ? ["%"]
                                        : row.type
                                            ? [...(baseUnits[row.type] || []), ...(customUnits[row.type] || [])]
                                            : [];

                                    const measurementEditable =
                                        !isEditMode || norm(form.action) === "update";

                                    return (
                                        <tr key={row.key}>
                                            <td className={styles.colSNo}>{idx + 1}</td>
                                            <td>{row.activity}</td>

                                            <td>
                                                <select
                                                    className={styles.qtyInput}
                                                    value={row.type || ""}
                                                    disabled={!measurementEditable}
                                                    onChange={e =>
                                                        handleMeasurementChange(row.key, "type", e.target.value)
                                                    }
                                                >
                                                    <option value="">Select</option>
                                                    <option value="Area">Area</option>
                                                    <option value="Length">Length</option>
                                                    <option value="Volume">Volume</option>
                                                    <option value="Number">Number</option>
                                                    <option value="Weight">Weight</option>
                                                    <option value="Percent">Percent</option>
                                                </select>
                                            </td>

                                            <td>
                                                <select
                                                    className={styles.qtyInput}
                                                    value={row.units || ""}
                                                    disabled={!measurementEditable || !row.type || row.type === "Percent"}
                                                    onChange={e => {
                                                        if (e.target.value === "custom") {
                                                            const newUnit = window.prompt("Enter your custom unit:");

                                                            if (newUnit?.trim()) {
                                                                const unit = newUnit.trim();

                                                                handleMeasurementChange(row.key, "units", unit);

                                                                setCustomUnits(prev => ({
                                                                    ...prev,
                                                                    [row.type]: [
                                                                        ...(prev[row.type] || []),
                                                                        unit
                                                                    ]
                                                                }));
                                                            }
                                                        } else {
                                                            handleMeasurementChange(
                                                                row.key,
                                                                "units",
                                                                e.target.value
                                                            );
                                                        }
                                                    }}
                                                >
                                                    <option value="">Select Unit</option>

                                                    {unitsOptions.map(unit => (
                                                        <option key={unit} value={unit}>
                                                            {unit}
                                                        </option>
                                                    ))}

                                                    {row.type !== "Percent" && (
                                                        <option value="custom">+ Add Custom Unit</option>
                                                    )}
                                                </select>
                                            </td>

                                            <td>
                                                <input
                                                    type="number"
                                                    min="0"
                                                    className={styles.qtyInput}
                                                    value={row.L ?? ""}
                                                    onChange={e =>
                                                        handleMeasurementChange(row.key, "L", e.target.value)
                                                    }
                                                    disabled={
                                                        !measurementEditable ||
                                                        !row.type ||
                                                        row.type === "Number" ||
                                                        row.type === "Weight" ||
                                                        row.type === "Percent"
                                                    }
                                                />
                                            </td>

                                            <td>
                                                <input
                                                    type="number"
                                                    min="0"
                                                    className={styles.qtyInput}
                                                    value={row.B ?? ""}
                                                    onChange={e =>
                                                        handleMeasurementChange(row.key, "B", e.target.value)
                                                    }
                                                    disabled={
                                                        !measurementEditable ||
                                                        !row.type ||
                                                        row.type === "Length" ||
                                                        row.type === "Number" ||
                                                        row.type === "Weight" ||
                                                        row.type === "Percent"
                                                    }
                                                />
                                            </td>

                                            <td>
                                                <input
                                                    type="number"
                                                    min="0"
                                                    className={styles.qtyInput}
                                                    value={row.H ?? ""}
                                                    onChange={e =>
                                                        handleMeasurementChange(row.key, "H", e.target.value)
                                                    }
                                                    disabled={
                                                        !measurementEditable ||
                                                        !row.type ||
                                                        row.type === "Area" ||
                                                        row.type === "Length" ||
                                                        row.type === "Number" ||
                                                        row.type === "Weight" ||
                                                        row.type === "Percent"
                                                    }
                                                />
                                            </td>

                                            <td>
                                                <input
                                                    type="number"
                                                    min="0"
                                                    className={styles.qtyInput}
                                                    value={row.weight ?? ""}
                                                    onChange={e =>
                                                        handleMeasurementChange(row.key, "weight", e.target.value)
                                                    }
                                                    disabled={
                                                        !measurementEditable ||
                                                        row.type !== "Weight"
                                                    }
                                                />
                                            </td>

                                            <td>
                                                <input
                                                    type="number"
                                                    min="0"
                                                    className={styles.qtyInput}
                                                    value={row.No ?? ""}
                                                    onChange={e =>
                                                        handleMeasurementChange(row.key, "No", e.target.value)
                                                    }
                                                    disabled={!measurementEditable || !row.type || row.type === "Percent"}
                                                />
                                            </td>

                                            <td>
                                                <input
                                                    type="number"
                                                    min="0"
                                                    className={styles.qtyInput}
                                                    value={row.total ?? ""}
                                                    onChange={e =>
                                                        handleMeasurementChange(row.key, "total", e.target.value)
                                                    }
                                                    readOnly={row.type !== "Percent"}
                                                    disabled={!measurementEditable || row.type !== "Percent"}
                                                />
                                            </td>

                                            <td className={styles.colAction}>
                                                <button
                                                    type="button"
                                                    className={styles.removeRowBtn}
                                                    onClick={() => removeActivityRow(row.key)}
                                                    title="Remove row"
                                                    disabled={!measurementEditable}
                                                >
                                                    ✕
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </section>

                <div className="form-post-buttons">
                    <button
                        className="btn btn-primary"
                        onClick={handleCreate}
                        disabled={saving}
                    >
                        {saving
                            ? (isEditMode ? "Saving..." : "Creating...")
                            : (isEditMode ? "Save Changes" : "Create")}
                    </button>

                    <button
                        className="btn btn-white"
                        onClick={handleCancel}
                        disabled={saving}
                    >
                        Cancel
                    </button>
                </div>

            </div>
        </div>
    );
};