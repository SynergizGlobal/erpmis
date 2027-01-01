import React, { useCallback, useEffect, useState, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import styles from "./WorkRFI.module.css";
import { API_BASE_URL } from "../../config";
import api from "../../api/axiosInstance";
import { getRfiContext, clearRfiContext } from "../Formation/services/rfiContextStore";
import BillItemSelectorModal from "./BillItemSelectorModal";


function norm(s) {
    return (s || "").toString().trim().toLowerCase();
}

function componentNameOf(item) {
    return item?.component ?? item?.strip_chart_component ?? item?.componentName ?? item?.component_name ?? "";
}

function elementNameOf(item) {
    return item?.element ?? item?.strip_chart_component_id ?? item?.component_id ?? item?.componentId ?? item?.elementName ?? item?.element_name ?? "";
}

function recordIdOf(item) {
    const id = item?.id ?? item?.strip_chart_component_id ?? item?.p6_activity_id ?? item?.activityId ?? item?.activity_id;
    return id === undefined || id === null ? "" : String(id);
}

function optionIds(item) {
    const ids = Array.isArray(item?.ids) ? item.ids : [recordIdOf(item)];
    return [...new Set(ids.map(String).filter(Boolean))];
}

// True for values such as "373133" or "373135,373128": saved P6 ids, not names.
function looksLikeId(value) {
    return /^\d+(\s*,\s*\d+)*$/.test(String(value ?? "").trim());
}

// First candidate that is a real name (non-empty and not an id).
function firstName(...values) {
    return values
        .map(value => String(value ?? "").trim())
        .find(value => value && !looksLikeId(value)) || "";
}

// Selected dropdown keys -> their component/element names.
function namesOfKeys(keys, options, nameOf) {
    return (keys || [])
        .map(key => (options || []).find(option =>
            recordIdOf(option) === String(key) || optionIds(option).includes(String(key))
        ))
        .filter(Boolean)
        .map(option => String(nameOf(option) ?? "").trim())
        .filter(Boolean);
}

function getElementOwners(elementOption, componentOptions) {
    const elementIds = new Set(optionIds(elementOption));
    if (!elementIds.size) return [];
    return (componentOptions || [])
        .filter(componentOption =>
            optionIds(componentOption).some(id => elementIds.has(id))
        )
        .map(componentOption => recordIdOf(componentOption))
        .filter(Boolean);
}

function resolveSelectedOptionKeys(savedValues, options, nameGetter) {
    const saved = toMultiValue(savedValues);
    if (!saved.length || !Array.isArray(options) || !options.length) return [];
    const selected = options.filter(option => {
        const key = recordIdOf(option);
        const ids = optionIds(option);
        const label = String(nameGetter(option) ?? "");
        return saved.includes(key) ||
            ids.some(id => saved.includes(String(id))) ||
            saved.some(value => norm(value) === norm(label));
    });
    return [...new Set(selected.map(recordIdOf).filter(Boolean))];
}

function groupActivitiesForOptions(list) {
    const grouped = new Map();
    (Array.isArray(list) ? list : []).forEach(item => {
        const name = String(
            item?.strip_chart_activity_name ?? item?.activityName ??
            item?.activity_name ?? item?.activity ?? ""
        ).trim();
        const key = norm(name);
        if (!key) return;

        const itemIds = Array.isArray(item?.activityIds) && item.activityIds.length
            ? item.activityIds.map(String)
            : [activityIdOf(item)].filter(id => id !== undefined && id !== null && id !== "").map(String);
        if (!itemIds.length) return;

        if (!grouped.has(key)) {
            grouped.set(key, {
                key: itemIds[0],
                label: name,
                activityIds: [],
                records: [],
            });
        }
        const group = grouped.get(key);
        itemIds.forEach(id => {
            if (!group.activityIds.includes(id)) {
                group.activityIds.push(id);
                group.records.push({
                    ...item,
                    id,
                    activityId: id,
                    strip_chart_activity_id: id,
                    activityIds: [id],
                });
            }
        });
    });
    return Array.from(grouped.values());
}

function distinctActivitiesWithExactRelations(list) {
    return (Array.isArray(list) ? list : [])
        .map(item => {
            const id = activityIdOf(item);
            const name = String(
                item?.activityName ?? item?.activity_name ??
                item?.strip_chart_activity_name ?? item?.activity ?? ""
            ).trim();
            const component = String(item?.component ?? item?.componentName ?? item?.component_name ?? "").trim();
            const element = String(item?.element ?? item?.elementName ?? item?.element_name ?? "").trim();
            if (id === undefined || id === null || !name) return null;

            // Keep one API record per activity ID. Do not group by activity name:
            // each ID carries its own exact component/element relationship.
            return {
                ...item,
                strip_chart_activity_id: String(id),
                strip_chart_activity_name: name,
                activityIds: [String(id)],
                componentNames: component ? [component] : [],
                elementNames: element ? [element] : [],
            };
        })
        .filter(Boolean);
}

function distinctByName(list, nameGetter) {
    const grouped = new Map();
    (Array.isArray(list) ? list : []).forEach(item => {
        const name = String(nameGetter(item) ?? "").trim();
        const key = norm(name);
        if (!key) return;
        const id = recordIdOf(item);
        if (!grouped.has(key)) {
            grouped.set(key, { ...item, id, ids: id ? [id] : [], name });
        } else {
            const current = grouped.get(key);
            if (id && !current.ids.includes(id)) current.ids.push(id);
        }
    });
    return Array.from(grouped.values()).map(item => ({
        ...item,
        id: item.id || item.ids[0] || "",
    }));
}

function distinctActivitiesByName(list, fallbackPairs = []) {
    const grouped = new Map();
    (Array.isArray(list) ? list : []).forEach(item => {
        const name = String(
            item?.strip_chart_activity_name ?? item?.activityName ??
            item?.activity_name ?? item?.activity ?? ""
        ).trim();
        const key = norm(name);
        if (!key) return;

        const id = activityIdOf(item);
        const component = String(
            item?.componentName ?? item?.component_name ??
            item?.strip_chart_component ?? item?.strip_chart_component_name ?? item?.component ?? ""
        ).trim();
        const element = String(
            item?.elementName ?? item?.element_name ??
            item?.strip_chart_element ?? item?.element ??
            item?.strip_chart_component_id ?? item?.strip_chart_component_id_name ??
            item?.component_id ?? item?.componentId ?? ""
        ).trim();

        if (!grouped.has(key)) {
            grouped.set(key, {
                ...item,
                strip_chart_activity_name: name,
                strip_chart_activity_id: id == null ? "" : String(id),
                activityIds: id == null ? [] : [String(id)],
                componentNames: component ? [component] : [],
                elementNames: element ? [element] : [],
            });
        } else {
            const current = grouped.get(key);
            if (id != null && !current.activityIds.includes(String(id))) {
                current.activityIds.push(String(id));
            }
            if (component && !current.componentNames.some(v => norm(v) === norm(component))) {
                current.componentNames.push(component);
            }
            if (element && !current.elementNames.some(v => norm(v) === norm(element))) {
                current.elementNames.push(element);
            }
        }
    });

    const fallbackComponents = [...new Set(fallbackPairs.map(p => p.componentName).filter(Boolean))];
    const fallbackElements = [...new Set(fallbackPairs.map(p => p.elementName).filter(Boolean))];

    return Array.from(grouped.values()).map(item => ({
        ...item,
        strip_chart_activity_id: item.activityIds[0] || item.strip_chart_activity_id,
        // The API's component/element fields take precedence. If it does not
        // return them, retain the selected component/element context.
        componentNames: item.componentNames.length ? item.componentNames : fallbackComponents,
        elementNames: item.elementNames.length ? item.elementNames : fallbackElements,
    }));
}

function toMultiValue(value) {
    if (Array.isArray(value)) return value.map(v => String(v)).filter(Boolean);
    if (value === null || value === undefined || value === "") return [];
    return String(value).split(",").map(v => v.trim()).filter(Boolean);
}

function activityIdOf(item) {
    return item?.strip_chart_activity_id ?? item?.activity_id ?? item?.activityId ?? item?.p6_activity_id ?? item?.id;
}

function mergeByActivityId(existing, incoming, selectedIds) {
    const selected = new Set((selectedIds || []).map(String));
    const retained = (existing || []).filter(item => {
        const id = activityIdOf(item);
        return id !== undefined && id !== null && selected.has(String(id));
    });
    const merged = [...(incoming || [])];
    const ids = new Set(merged.map(activityIdOf).filter(id => id !== undefined && id !== null).map(String));
    retained.forEach(item => {
        const id = activityIdOf(item);
        if (id !== undefined && id !== null && !ids.has(String(id))) merged.push(item);
    });
    return merged;
}

// One activity can have several measurement lines (each with its own
// description). The first line keeps key = activity id, later lines get
// "<id>__<n>" so every line has a unique React / state key.
function assignLineKeys(rows) {
    const seen = new Map();
    return (rows || []).map(row => {
        const id = String(row?.id ?? "");
        const n = seen.get(id) || 0;
        seen.set(id, n + 1);
        return { ...row, key: n === 0 ? id : `${id}__${n}` };
    });
}

function dedupeMeasurementRows(rows) {
    // De-duplicate by LINE key (not by activity id), otherwise the extra
    // lines of one activity would be merged back into a single row.
    const byActivityId = new Map();

    (rows || []).forEach(row => {
        const id = String(row?.id ?? row?.activityId ?? row?.activity_id ?? "");
        if (!id || id === "undefined" || id === "null") return;
        const lineKey = String(row.key ?? id);

        if (!byActivityId.has(lineKey)) {
            byActivityId.set(lineKey, { ...row, id, key: lineKey });
            return;
        }

        const existing = byActivityId.get(lineKey);
        ["activityIds"].forEach(field => {
            if (Array.isArray(row?.[field])) {
                existing[field] = [...new Set([...(existing[field] || []), ...row[field]].map(String))];
            }
        });
        Object.keys(row || {}).forEach(field => {
            if (
                (existing[field] === "" || existing[field] === null || existing[field] === undefined) &&
                row[field] !== "" && row[field] !== null && row[field] !== undefined
            ) existing[field] = row[field];
        });
    });

    return Array.from(byActivityId.values());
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

const REGULAR_RFI_NOTICE_HOURS = 12;

function toDateValue(d) {
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
}

function toTimeValue(d) {
    const hh = String(d.getHours()).padStart(2, "0");
    const min = String(d.getMinutes()).padStart(2, "0");
    return `${hh}:${min}`;
}

// Regular RFI: inspection must be at least 12 hours from now. Spot RFI: no notice period.
function getEarliestInspection(typeOfRfi) {
    const earliest = new Date();
    if (typeOfRfi === "Regular RFI") {
        earliest.setHours(earliest.getHours() + REGULAR_RFI_NOTICE_HOURS);
        // Round up to the next full minute, as the time input has no seconds.
        if (earliest.getSeconds() > 0 || earliest.getMilliseconds() > 0) {
            earliest.setMinutes(earliest.getMinutes() + 1, 0, 0);
        }
    }
    return earliest;
}

function getMinInspectionDate(typeOfRfi) {
    return toDateValue(getEarliestInspection(typeOfRfi));
}

// A minimum time applies only on the earliest allowed date.
function getMinInspectionTime(typeOfRfi, date) {
    if (typeOfRfi !== "Regular RFI") return undefined;
    const earliest = getEarliestInspection(typeOfRfi);
    return date === toDateValue(earliest) ? toTimeValue(earliest) : undefined;
}

function getInspectionNoticeError(typeOfRfi, date, time) {
    if (typeOfRfi !== "Regular RFI" || !date || !time) return "";
    const earliest = getEarliestInspection(typeOfRfi);
    if (new Date(`${date}T${time}`) >= earliest) return "";
    return `A Regular RFI must be raised at least ${REGULAR_RFI_NOTICE_HOURS} hours before inspection. `
        + `Earliest allowed: ${earliest.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}.`;
}
const SEARCH_WORK_LABEL = "search work";
const CHAINAGE_ADDITIONAL_STRUCTURE_TYPES = ["earthwork", "blanketing"];
const SUBGRADE_TOP_LAYER = "Subgrade Top Layer";

function isSingleComponentElementType(structureType) {
    const value = norm(structureType).replace(/[^a-z]/g, "");
    return value.includes("earthwork") || value.includes("trackwork") || value.includes("blanketing");
}

// Tunnel and Track Work: ask for Chainage From / To only (there is no Layer).
function isChainageOnlyType(structureType) {
    const value = norm(structureType).replace(/[^a-z]/g, "");
    return value.includes("tunnel") || value.includes("trackwork");
}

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

// Single-select dropdown with type-to-search. Options: [{ value, label }].
// Options are shown in natural alphabetical order (so "MNB 31" comes before "MNB 112").
function SearchableSelect({ options, value, onChange, placeholder, disabled }) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    const [highlight, setHighlight] = useState(0);
    const containerRef = useRef(null);
    const listRef = useRef(null);

    useEffect(() => {
        function handleClickOutside(e) {
            if (containerRef.current && !containerRef.current.contains(e.target)) {
                setOpen(false);
                setQuery("");
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const sorted = React.useMemo(
        () => [...options].sort((a, b) =>
            String(a.label).localeCompare(String(b.label), undefined, { numeric: true, sensitivity: "base" })
        ),
        [options]
    );
    const q = query.trim().toLowerCase();
    const filtered = q ? sorted.filter(o => String(o.label).toLowerCase().includes(q)) : sorted;
    const selected = options.find(o => String(o.value) === String(value));

    useEffect(() => { setHighlight(0); }, [query, open]);

    useEffect(() => {
        if (!open || !listRef.current) return;
        const el = listRef.current.children[highlight];
        if (el && el.scrollIntoView) el.scrollIntoView({ block: "nearest" });
    }, [highlight, open]);

    function choose(opt) {
        onChange(opt ? String(opt.value) : "");
        setOpen(false);
        setQuery("");
    }

    function handleKeyDown(e) {
        if (disabled) return;
        if (e.key === "ArrowDown") {
            e.preventDefault();
            if (!open) setOpen(true);
            else setHighlight(h => Math.min(h + 1, filtered.length - 1));
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setHighlight(h => Math.max(h - 1, 0));
        } else if (e.key === "Enter") {
            if (open) {
                e.preventDefault();
                if (filtered[highlight]) choose(filtered[highlight]);
            }
        } else if (e.key === "Escape") {
            setOpen(false);
            setQuery("");
        }
    }

    return (
        <div ref={containerRef} style={{ position: "relative" }}>
            <input
                type="text"
                value={open ? query : (selected ? selected.label : "")}
                placeholder={open && selected ? selected.label : placeholder}
                onFocus={() => !disabled && setOpen(true)}
                onClick={() => !disabled && setOpen(true)}
                onChange={e => { setQuery(e.target.value); setOpen(true); }}
                onKeyDown={handleKeyDown}
                disabled={disabled}
                autoComplete="off"
                style={{ width: "100%", boxSizing: "border-box", paddingRight: 28 }}
            />
            <span style={{
                position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)",
                pointerEvents: "none", color: "#6B7280", fontSize: 11
            }}>▾</span>

            {open && !disabled && (
                <div
                    ref={listRef}
                    style={{
                        position: "absolute", zIndex: 30, top: "calc(100% + 4px)", left: 0, right: 0,
                        maxHeight: 260, overflowY: "auto", background: "#fff",
                        border: "1px solid #D1D5DB", borderRadius: 8,
                        boxShadow: "0 10px 24px rgba(15,23,42,0.14)", padding: "4px 0",
                    }}
                >
                    {filtered.length === 0 && (
                        <div style={{ padding: "10px 12px", fontSize: 13, color: "#9ca3af", fontStyle: "italic" }}>
                            No matching structures
                        </div>
                    )}
                    {filtered.map((opt, i) => (
                        <div
                            key={opt.value}
                            onMouseDown={e => { e.preventDefault(); choose(opt); }}
                            onMouseEnter={() => setHighlight(i)}
                            style={{
                                padding: "8px 12px", fontSize: 13, cursor: "pointer", color: "#1f2937",
                                background: i === highlight ? "#EFF6FF" : "transparent",
                                fontWeight: String(opt.value) === String(value) ? 700 : 400,
                            }}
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
    const isViewMode = searchParams.get("mode") === "view";
    const [isEditMode] = useState(!!editingRfiId);
    const [editLoaded, setEditLoaded] = useState(false);
    const [editLoadError, setEditLoadError] = useState(false);
    const [rfiIdentifier, setRfiIdentifier] = useState("");
    const [pendingActivityRows, setPendingActivityRows] = useState(null);
    // Maps each selected element to the component(s) it belongs to.
    const elementOwnersRef = useRef({});
    const autoSelectedComponentsRef = useRef(new Set());
    // Activities saved on the RFI being edited ({ id, name }). They are always
    // kept selectable so a saved row can never be pruned by a partial API reply.
    const savedActivitiesRef = useRef([]);
    // Becomes true once the user changes Component/Element in edit mode. From then
    // on the saved activities are no longer force-kept and new group IDs extend.
    const selectionEditedRef = useRef(false);
    // Activity IDs whose measurement row the user removed by hand, so the
    // group auto-extend below does not silently bring them back.
    const removedActivityIdsRef = useRef(new Set());
    // Counter used to build unique keys for extra measurement lines.
    const lineSeqRef = useRef(0);
    const [billRowKey, setBillRowKey] = useState(null);
	const billSectionRef = useRef(null);
	    const tableSectionRef = useRef(null);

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
	const [boqLoading, setBoqLoading] = useState(false);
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
        component: [],
        element: [],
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
        boqItemRequired: "No",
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
	
	// BOQ unit text -> [Type of Measurement, Units option]
	const billUnitToMeasurement = (rawUnit) => {
	    const u = String(rawUnit || "").toLowerCase().replace(/[\s.\-_]/g, "");
	    const map = {
	        sqm: ["Area", "m²"], m2: ["Area", "m²"], sqmtr: ["Area", "m²"],
	        cum: ["Volume", "m³"], m3: ["Volume", "m³"], cumtr: ["Volume", "m³"],
	        m: ["Length", "m"], mtr: ["Length", "m"], metre: ["Length", "m"],
	        meter: ["Length", "m"], rm: ["Length", "m"], rmt: ["Length", "m"],
	        km: ["Length", "km"],
			mtkm: ["Length", "km", true],
	        kg: ["Weight", "kg"],
	        mt: ["Weight", "ton"], ton: ["Weight", "ton"], tonne: ["Weight", "ton"],
	        nos: ["Number", "Nos"], no: ["Number", "Nos"], each: ["Number", "Nos"],
	    };
	    return map[u] || null;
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
    // Earthwork, Track Work and Blanketing use one component and one dependent element.
    const isSingleComponentElement = isSingleComponentElementType(form.structureType);
    const showsAdditionalChainage = CHAINAGE_ADDITIONAL_STRUCTURE_TYPES.includes(norm(form.structureType));
    // Tunnel / Track Work: Chainage From + To only, no Layer.
    const showsChainageOnly = isChainageOnlyType(form.structureType);
    const isUpdateAction = isEditMode && form.action === "Update";
    const isReassignAction = isEditMode && form.action === "Reassign";
    const isRescheduleAction = isEditMode && ["Reschedule", "Rescheduled"].includes(form.action);
    const isActivityEditable = !isViewMode && (!isEditMode || form.rfiRequired === "No" || isUpdateAction);
    const isRfiDescriptionEditable = !isViewMode && (!isEditMode || form.rfiRequired === "No" || isUpdateAction);
    const isEnclosureEditable = !isViewMode && (!isEditMode || isUpdateAction);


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
        let cancelled = false;

        // Enclosures depend on the selected RFI Description(s). With none
        // selected there is nothing to show, so reset the options and any
        // selection -- but only where the user can actually change the
        // description (create / Update / RFI-not-required), so saved data is
        // never wiped while an RFI is only being viewed or reassigned.
        if (!form.selectedRfiDescriptions.length) {
            if (isRfiDescriptionEditable) {
                setEnclosures([]);
                setForm(prev => prev.selectedEnclosures.length
                    ? { ...prev, selectedEnclosures: [] }
                    : prev);
            }
            return () => { cancelled = true; };
        }

        const selectedRfiDescriptionNames = form.selectedRfiDescriptions
            .map(idStr => {
                const match = rfiDescriptions.find(
                    (d, idx) => getRfiDescriptionId(d, idx) === String(idStr)
                );
                return match ? (match.rfiDescription ?? match.description ?? match.name) : null;
            })
            .filter(Boolean);

        if (!selectedRfiDescriptionNames.length) {
            return () => { cancelled = true; };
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
            .then(res => {
                if (cancelled) return;

                const available = Array.isArray(res.data)
                    ? res.data
                    : (res.data?.data || []);

                setEnclosures(available);

                const availableIds = new Set(
                    available.map(item => getEnclosureId(item))
                );

                setForm(prev => ({
                    ...prev,
                    selectedEnclosures: prev.selectedEnclosures
                        .map(String)
                        .filter(id => availableIds.has(id))
                }));
            })
            .catch(error => {
                if (cancelled) return;
                console.error("Failed to load enclosures:", error);
            });

        return () => { cancelled = true; };
    }, [form.selectedRfiDescriptions, rfiDescriptions, isRfiDescriptionEditable]);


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
                    ? dedupeMeasurementRows(assignLineKeys(rfi.measurements.map(measurement => ({

                        id: String(measurement.activityIdFk),

                        activity: measurement.activityName ?? "",
                        activityIds: measurement.activityIds ?? [String(measurement.activityIdFk ?? "")].filter(Boolean),
                        component: measurement.componentName ?? measurement.component_name ?? measurement.component ?? "",
                        element: measurement.elementName ?? measurement.element_name ?? measurement.element ?? "",

                        type: measurement.measurementType ?? "",

                        units: measurement.units ?? "",

                        L: measurement.length ?? "",

                        B: measurement.breadth ?? "",

                        H: measurement.height ?? "",

                        weight: measurement.weight ?? "",
						
						haulage: (measurement.measurementType ?? "") === "Length" &&
						         String(measurement.weight ?? "").trim() !== "",

                        No: measurement.noOfItems ?? "",

                        total: measurement.totalQty ?? "",

                        description: measurement.description ?? "",

                        billItems: (measurement.billItem || "")
                            .split(",")
                            .map(code => code.trim())
                            .filter(Boolean)
                            .map(code => ({ code })),

                    }))))
                    : [];

                const savedById = new Map();
                (Array.isArray(rfi.measurements) ? rfi.measurements : []).forEach(m => {
                    const id = String(m.activityIdFk ?? "");
                    if (id && id !== "null" && id !== "undefined") {
                        savedById.set(id, { id, name: m.activityName ?? "" });
                    }
                });
                const chainageType = CHAINAGE_ADDITIONAL_STRUCTURE_TYPES.includes(norm(rfi.structureType));
                activityIds.map(String).forEach(id => {
                    if (id && !savedById.has(id)) {
                        savedById.set(id, { id, name: chainageType ? (rfi.structureType ?? "") : "" });
                    }
                });
                savedActivitiesRef.current = Array.from(savedById.values());

                setPendingActivityRows(measurementRows);

                setForm(prev => ({

                    ...prev,

                    project: rfi.project ?? "",

                    contract: rfi.contractId ?? "",

                    structureType: rfi.structureType ?? "",

                    structure: rfi.structure ?? "",

                    component: toMultiValue(rfi.component),

                    element: toMultiValue(rfi.element),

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

                setEditLoadError(true);
                alert(
                    "Could not load this RFI for editing."
                );
            });

    }, [editingRfiId]);

    const loadInitialData = () => {
        const params = { category: "WORK" };
        api.get(`${API_BASE_URL}/rfi/api/projects`, { params, withCredentials: true })
            .then(projectsResponse => {
                setProjects(Array.isArray(projectsResponse.data) ? projectsResponse.data : []);
            })
            .catch(err => {
                console.error("Error loading category-based projects:", err);
                setProjects([]);
            });
    };

    useEffect(() => {
        loadInitialData();
        // Load category-specific project and contract options once on mount.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Load contracts for the currently selected project.
    useEffect(() => {
        const projectId = String(form.project ?? "").trim();
        if (!projectId) {
            setContracts([]);
            return;
        }

        let cancelled = false;
        api.get(`${API_BASE_URL}/rfi/api/contracts`, {
            params: { category: "WORK", projectId },
            withCredentials: true
        })
            .then(response => {
                if (!cancelled) {
                    setContracts(Array.isArray(response.data) ? response.data : []);
                }
            })
            .catch(err => {
                if (!cancelled) {
                    console.error("Error loading contracts for selected project:", err);
                    setContracts([]);
                }
            });

        return () => { cancelled = true; };
    }, [form.project]);

    // Contracts are category-filtered and loaded independently from projects.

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
            .then(res => setStructures(Array.isArray(res.data) ? res.data : []))
            .catch(error => {
                console.error("Failed to load structures for selected structure type:", error);
                setStructures([]);
            });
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
        api.get(`${API_BASE_URL}/getNewActivitiesUpdateComponentsList`, {
            params: {
                contractId: form.contract,
                structureTypeId: form.structureType,
                structureId: Number(form.structure),
            },
            withCredentials: true
        })
            .then(res => setComponents(distinctByName(res.data, componentNameOf)))
            .catch(error => {
                console.error("GET /getNewActivitiesUpdateComponentsList failed:", error);
                setComponents([]);
            });
    }, [form.contract, form.structure, form.structureType, isSearchWork]);

    useEffect(() => {
        if (isSearchWork || !form.contract || !form.structure || !form.structureType) {
            setElements([]);
            return;
        }
        api.get(`${API_BASE_URL}/getNewActivitiesUpdateComponentIds`, {
            params: {
                contractId: form.contract,
                structureTypeId: form.structureType,
                structureId: Number(form.structure),
            },
            withCredentials: true
        })
            .then(res => setElements(distinctByName(res.data, elementNameOf)))
            .catch(error => {
                console.error("GET /getNewActivitiesUpdateComponentIds failed:", error);
                setElements([]);
            });
    }, [form.contract, form.structureType, form.structure, isSearchWork]);
    // In edit mode the saved activities are merged into whatever the API returns,
    // so a saved measurement row is never dropped because the lookup (made with
    // the current P6 data) no longer lists it.
    const withSavedActivities = (list) => {
        const base = Array.isArray(list) ? list : [];
        if (!isEditMode || selectionEditedRef.current || !savedActivitiesRef.current.length) return base;
        const have = new Set(base.flatMap(a =>
            (a.activityIds?.length ? a.activityIds : [activityIdOf(a)]).map(String)
        ));
        const extra = savedActivitiesRef.current
            .filter(saved => saved.name && !have.has(String(saved.id)))
            .map(saved => ({
                id: saved.id,
                activityId: saved.id,
                p6_activity_id: saved.id,
                strip_chart_activity_id: saved.id,
                strip_chart_activity_name: saved.name,
                activityName: saved.name,
                activityIds: [saved.id],
                componentNames: [],
                elementNames: [],
            }));
        return [...base, ...extra];
    };

    useEffect(() => {
        let cancelled = false;

        // Publishes the option list and returns the set of IDs that are valid.
        const applyActivities = (list) => {
            const merged = withSavedActivities(list);
            setActivities(merged);
            const availableIds = new Set(merged.flatMap((a, idx) => [
                ...(a.activityIds || []),
                getActivityKey(a, idx)
            ]).map(String));
            return { merged, availableIds };
        };

        if (showsAdditionalChainage) {
            // Earthwork / Blanketing: resolve the real P6 activity IDs from
            // the selected contract + structure + component + element.
            const selectedComponent = components.find(
                item => recordIdOf(item) === String(form.component[0] || "")
            );
            const selectedElement = elements.find(
                item => recordIdOf(item) === String(form.element[0] || "")
            );

            const componentName = selectedComponent ? componentNameOf(selectedComponent) : "";
            const elementName = selectedElement ? elementNameOf(selectedElement) : "";

            if (!form.contract || !form.structure || !componentName || !elementName) {
                // IMPORTANT: do not wipe selectedActivities / rows here. In edit
                // mode the saved values are loaded BEFORE the component/element
                // option lists arrive, so this branch is hit on the first run.
                // When the user clears Component/Element their handlers already
                // reset the rows and selections themselves.
                if (!form.component.length || !form.element.length) setActivities([]);
                return () => { cancelled = true; };
            }

            api.get(`${API_BASE_URL}/rfi/api/get-p6-activity-id`, {
                params: {
                    contractId: form.contract,
                    structureId: Number(form.structure),
                    structureType: form.structureType,
                    component: componentName,
                    element: elementName,
                },
                withCredentials: true,
            })
                .then(res => {
                    if (cancelled) return;

                    const ids = [...new Set((Array.isArray(res.data) ? res.data : [])
                        .map(value => String(value))
                        .filter(value => /^\d+$/.test(value)))];

                    const resolvedActivities = ids.map(id => ({
                        id,
                        activityId: id,
                        p6_activity_id: id,
                        strip_chart_activity_id: id,
                        strip_chart_activity_name: form.structureType,
                        activityName: form.structureType,
                        component: componentName,
                        element: elementName,
                        componentNames: [componentName],
                        elementNames: [elementName],
                        activityIds: [id],
                    }));

                    const { availableIds } = applyActivities(resolvedActivities);

                    setForm(prev => {
                        const retained = [...new Set(prev.selectedActivities
                            .map(String)
                            .filter(id => availableIds.has(id)))];

                        return {
                            ...prev,
                            selectedActivities: retained,
                            activity: retained.includes(String(prev.activity))
                                ? prev.activity
                                : (retained[0] || ""),
                            selectedRfiDescriptions: retained.length
                                ? prev.selectedRfiDescriptions
                                : [],
                            rfiDescription: retained.length ? prev.rfiDescription : "",
                        };
                    });

                    setActivityRows(prev => dedupeMeasurementRows(
                        prev.filter(row => availableIds.has(String(row.id)))
                    ));
                })
                .catch(error => {
                    if (cancelled) return;
                    console.error("Failed to resolve Earthwork/Blanketing P6 activity IDs:", error);
                    if (isEditMode) {
                        // Keep the saved activities usable even if the lookup fails.
                        applyActivities([]);
                        return;
                    }
                    setActivities([]);
                    setActivityRows([]);
                    setForm(prev => ({
                        ...prev,
                        selectedActivities: [],
                        activity: "",
                        selectedRfiDescriptions: [],
                        rfiDescription: "",
                    }));
                });

            return () => { cancelled = true; };
        }

        if (isSearchWork) {
            if (!form.contract || !form.chainageFrom || !form.chainageTo || !form.layer) {
                return () => { cancelled = true; };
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
                .then(res => {
                    if (cancelled) return;
                    const { availableIds } = applyActivities(distinctActivitiesByName(res.data));
                    setForm(prev => {
                        const retained = [...new Set(prev.selectedActivities
                            .map(String)
                            .filter(id => availableIds.has(id)))];
                        return {
                            ...prev,
                            selectedActivities: retained,
                            activity: retained.includes(String(prev.activity)) ? prev.activity : ""
                        };
                    });
                    setActivityRows(prev => dedupeMeasurementRows(
                        prev.filter(row =>
                            availableIds.has(String(row.id)) ||
                            (row.activityIds || []).some(id => availableIds.has(String(id)))
                        )
                    ));
                })
                .catch(error => {
                    if (cancelled) return;
                    console.error("Failed to load activities:", error);
                    if (isEditMode) applyActivities([]);
                });

            return () => { cancelled = true; };
        }

        if (!form.contract || !form.structure || !form.structureType ||
            (!form.component.length && !form.element.length)) {
            return () => { cancelled = true; };
        }

        const componentElementSelections = [];
        const addedPairs = new Set();
        const selectedComponentOptions = form.component
            .map(id => components.find(item => recordIdOf(item) === String(id)))
            .filter(Boolean);
        const selectedElementOptions = form.element
            .map(id => elements.find(item => recordIdOf(item) === String(id)))
            .filter(Boolean);

        // Wait until every selected component/element key has been matched to a
        // loaded option. Querying with a partial selection (typical right after
        // the edit form loads) returns a partial activity list and used to drop
        // the saved measurement rows that were not in it.
        if (form.component.length > selectedComponentOptions.length ||
            form.element.length > selectedElementOptions.length) {
            return () => { cancelled = true; };
        }

        // Always derive element -> component ownership from the loaded options
        // right now. The elementOwnersRef map is filled by a LATER effect, so on
        // the first run after load it is still empty.
        const ownersOf = elementOption =>
            getElementOwners(elementOption, components).map(String);

        const addSelection = (componentName, elementName) => {
            const key = `${norm(componentName)}::${norm(elementName)}`;
            if (addedPairs.has(key)) return;
            addedPairs.add(key);
            componentElementSelections.push({
                componentName: componentName || null,
                elementName: elementName || null,
            });
        };

        selectedComponentOptions.forEach(componentOption => {
            const componentKey = recordIdOf(componentOption);
            const componentName = componentNameOf(componentOption);
            const relatedElements = selectedElementOptions.filter(elementOption =>
                ownersOf(elementOption).includes(componentKey)
            );
            if (relatedElements.length) {
                relatedElements.forEach(elementOption =>
                    addSelection(componentName, elementNameOf(elementOption))
                );
            } else {
                addSelection(componentName, null);
            }
        });

        // An element must only pair with components that are SELECTED. Adding
        // every owner of the element (even deselected components) made a shared
        // element such as "OWG" pull in the activities of all its components.
        // Only an element whose owners are unknown is sent on its own.
        const selectedComponentKeys = new Set(selectedComponentOptions.map(recordIdOf));
        selectedElementOptions.forEach(elementOption => {
            const owners = ownersOf(elementOption);
            if (!owners.length) {
                addSelection(null, elementNameOf(elementOption));
                return;
            }
            owners
                .filter(ownerId => selectedComponentKeys.has(String(ownerId)))
                .forEach(ownerId => {
                    const owner = components.find(item => recordIdOf(item) === String(ownerId));
                    if (owner) addSelection(componentNameOf(owner), elementNameOf(elementOption));
                });
        });

        if (!componentElementSelections.length) {
            return () => { cancelled = true; };
        }

        api.post(
            `${API_BASE_URL}/getNewActivitiesUpdateActivitiesLists`,
            {
                contractId: form.contract,
                structureId: Number(form.structure),
                structureTypeId: form.structureType,
                componentElementSelections
            },
            { withCredentials: true }
        )
            .then(res => {
                if (cancelled) return;

                // Safety net, by activity ID: an option's ids are the P6 activity ids
                // that belong to it. Drop any returned activity that belongs to a
                // known component/element which is NOT selected.
                const idsOf = options => new Set(options.flatMap(optionIds).map(String));
                const selCompIds = idsOf(selectedComponentOptions);
                const allCompIds = idsOf(components);
                const selElemIds = idsOf(selectedElementOptions);
                const allElemIds = idsOf(elements);
                const belongs = (id, selected, all) =>
                    !all.has(id) || selected.has(id);

                const scoped = distinctActivitiesWithExactRelations(res.data).filter(a => {
                    const id = String(activityIdOf(a));
                    return (!form.component.length || belongs(id, selCompIds, allCompIds)) &&
                        (!form.element.length || belongs(id, selElemIds, allElemIds));
                });

                const { merged, availableIds } = applyActivities(scoped);
                const primaryIdFor = id => {
                    const match = merged.find((a, idx) =>
                        (a.activityIds || []).map(String).includes(String(id)) ||
                        getActivityKey(a, idx) === String(id)
                    );
                    return match ? getActivityKey(match, merged.indexOf(match)) : null;
                };

                setForm(prev => {
                    const retained = [...new Set(prev.selectedActivities
                        .map(id => primaryIdFor(id))
                        .filter(Boolean))];

                    return {
                        ...prev,
                        selectedActivities: retained,
                        activity: retained.includes(String(prev.activity)) ? prev.activity : "",
                        selectedRfiDescriptions: retained.length
                            ? prev.selectedRfiDescriptions
                            : [],
                        rfiDescription: retained.length ? prev.rfiDescription : ""
                    };
                });

                setActivityRows(prev => dedupeMeasurementRows(
                    prev.filter(row =>
                        availableIds.has(String(row.id)) ||
                        (row.activityIds || []).some(id => availableIds.has(String(id)))
                    )
                ));
            })
            .catch(error => {
                if (cancelled) return;
                console.error("Failed to load activities for selected components/elements:", error);
                if (isEditMode) applyActivities([]);
            });

        return () => { cancelled = true; };
    }, [
        showsAdditionalChainage,
        isSearchWork,
        form.contract,
        form.structure,
        form.structureType,
        form.component,
        form.element,
        components,
        elements,
        form.chainageFrom,
        form.chainageTo,
        form.layer
    ]);





    useEffect(() => {
        if (!pendingActivityRows || !pendingActivityRows.length || !activities.length) {
            return;
        }

        const rows = pendingActivityRows.map(saved => {
            // Use the real P6 activity ID. Do NOT fall back to saved.activity here:
            // in edit-load rows that field holds the activity NAME ("Shuttering"),
            // which gave every row the same id and collapsed them into one.
            const rawSavedId = saved.activityIdFk ?? saved.activityId ??
                saved.activity_id ?? saved.id;
            const savedId = rawSavedId === undefined || rawSavedId === null
                ? ""
                : String(rawSavedId);

            // First match by ID.
            let activityObj = activities.find(
                (a, idx) => getActivityKey(a, idx) === savedId ||
                    (a.activityIds || []).map(String).includes(savedId)
            );

            // Name fallback only for legacy rows that carry no ID at all; matching
            // by name would borrow another activity's component/element.
            if (!activityObj && !savedId) {
                const savedName = saved.activity ?? saved.activityName ?? "";

                activityObj = activities.find(
                    a =>
                        norm(a.strip_chart_activity_name ?? a.activityName) === norm(savedName)
                );
            }

            // A grouped activity option can contain several P6 IDs with the
            // same label. Restore each saved measurement against its own ID.
            const activityKey = savedId || (
                activityObj ? getActivityKey(activityObj, activities.indexOf(activityObj)) : ""
            );
            const rowActivityObj = activityObj
                ? {
                    ...activityObj,
                    id: activityKey,
                    activityId: activityKey,
                    strip_chart_activity_id: activityKey,
                    activityIds: [activityKey],
                }
                : null;

            return createMeasurementRow(
                activityKey,
                rowActivityObj,
                {
                    ...saved,
                    id: activityKey,
                }
            );
        });

        setActivityRows(dedupeMeasurementRows(rows));
        setPendingActivityRows(null);
    }, [pendingActivityRows, activities]);



    useEffect(() => {
        let cancelled = false;

        if (!form.selectedActivities.length) {
            // No activity -> no RFI descriptions -> no enclosures. Reset the
            // whole dependency chain (options and selections).
            if (isRfiDescriptionEditable) {
                setRfiDescriptions([]);
                setEnclosures([]);
                setForm(prev => (
                    prev.selectedRfiDescriptions.length || prev.rfiDescription ||
                    prev.selectedEnclosures.length
                )
                    ? { ...prev, selectedRfiDescriptions: [], rfiDescription: "", selectedEnclosures: [] }
                    : prev);
            }
            return () => { cancelled = true; };
        }

        const selectedActivityNames = [...new Set(form.selectedActivities
            .map(idStr => {
                const match = activities.find(
                    (a, idx) => getActivityKey(a, idx) === String(idStr) ||
                        (a.activityIds || []).map(String).includes(String(idStr))
                );
                return match
                    ? (match.strip_chart_activity_name ?? match.activityName)
                    : null;
            })
            .filter(Boolean))];

        if (!selectedActivityNames.length) {
            // Wait until activity options are available (edit mode can load
            // saved selections before the activity API has completed).
            return () => { cancelled = true; };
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
                if (cancelled) return;

                const available = Array.isArray(res.data) ? res.data : [];
                setRfiDescriptions(available);

                const availableIds = new Set(
                    available.map((description, idx) =>
                        getRfiDescriptionId(description, idx)
                    )
                );

                setForm(prev => ({
                    ...prev,
                    selectedRfiDescriptions: prev.selectedRfiDescriptions
                        .map(String)
                        .filter(id => availableIds.has(id))
                }));
            })
            .catch(error => {
                if (!cancelled) {
                    console.error("Failed to load RFI descriptions:", error);
                }
            });

        return () => { cancelled = true; };
    }, [form.selectedActivities, activities, isRfiDescriptionEditable]);



    useEffect(() => {
        if (form.boqItemRequired !== "Yes" || !form.contract) {
            setBoqItems([]);
            return;
        }
		setBoqLoading(true);
        api.post(
            `${API_BASE_URL}/rfi/api/boqItems`,
            { contractId: form.contract },
            { withCredentials: true }
        )
            .then(res => setBoqItems(Array.isArray(res.data) ? res.data : []))
		    .catch(() => setBoqItems([]))
		    .finally(() => setBoqLoading(false));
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
        const hit = findByName(structures, pendingCtx.structure, ["strip_chart_structure_id_fk", "structure_id"]);
        if (hit) handleChange("structure", String(hit.structure_id ?? hit.strip_chart_structure_id_fk));
        setPendingCtx(prev => (prev ? { ...prev, structure: null } : prev));
    }, [structures]);

    useEffect(() => {
        if (!pendingCtx?.element || !components.length || !elements.length ||
            form.component.length || !form.contract || !form.structure || !form.structureType) {
            return;
        }

        // Resolve the saved element against the structure-wide element options,
        // then use shared P6 activity IDs to find its real owning component(s).
        // Do not request the same structure-wide element list once per component:
        // that would incorrectly assign the first component as the owner.
        const elementOption = elements.find(
            item => norm(elementNameOf(item)) === norm(pendingCtx.element)
        );
        if (!elementOption) return;

        const owners = getElementOwners(elementOption, components);
        if (owners.length) handleChange("component", owners);
    }, [pendingCtx, components, elements, form.component.length, form.contract, form.structure, form.structureType]);

    useEffect(() => {
        if (!pendingCtx || !pendingCtx.element || !elements.length || form.element.length) return;
        const hit = findByName(elements, pendingCtx.element, ["element", "strip_chart_component_id", "component_id"]);
        if (hit) handleChange("element", [recordIdOf(hit)]);
        setPendingCtx(prev => (prev ? { ...prev, element: null } : prev));
    }, [elements]);

    useEffect(() => {
        if (!isEditMode || !editLoaded) return;

        if (components.length) {
            setForm(prev => {
                const resolved = resolveSelectedOptionKeys(prev.component, components, componentNameOf);
                return resolved.length && JSON.stringify(resolved) !== JSON.stringify(prev.component)
                    ? { ...prev, component: resolved }
                    : prev;
            });
        }

        if (elements.length) {
            setForm(prev => {
                const resolved = resolveSelectedOptionKeys(prev.element, elements, elementNameOf);
                return resolved.length && JSON.stringify(resolved) !== JSON.stringify(prev.element)
                    ? { ...prev, element: resolved }
                    : prev;
            });
        }
    }, [isEditMode, editLoaded, components, elements]);

    // Resolve exact element -> component relationships by shared P6 activity IDs.
    // Keys are option IDs (not display names), so duplicate labels remain unambiguous.
    useEffect(() => {
        if (!components.length || !elements.length) return;

        const ownersMap = {};
        elements.forEach(elementOption => {
            const elementKey = recordIdOf(elementOption);
            if (elementKey) ownersMap[elementKey] = getElementOwners(elementOption, components);
        });
        elementOwnersRef.current = ownersMap;
    }, [components, elements]);

    const handleChange = (field, value) => {
        if (field === "project" || field === "contract" || field === "structureType" || field === "structure") {
            elementOwnersRef.current = {};
            removedActivityIdsRef.current.clear();
            autoSelectedComponentsRef.current.clear();
            setActivities([]);
            setRfiDescriptions([]);
            setActivityRows([]);
        }
        if (field === "boqItemRequired" && value === "No") {
            setBillRowKey(null);
            setActivityRows(prev => prev.map(row => ({ ...row, billItems: [] })));
        }
        setForm(prev => {
            const next = { ...prev, [field]: value };
            if (field === "project") {
                next.contract = "";
                next.contractorRepresentative = "";
                next.structureType = "";
                next.structure = "";
                next.component = [];
                next.element = [];
                next.chainageFrom = "";
                next.chainageTo = "";
                next.layer = "";
                next.activity = "";
                next.selectedActivities = [];
                next.selectedRfiDescriptions = [];
                next.selectedEnclosures = [];
            }
            if (field === "contract") {
                next.structureType = "";
                next.structure = "";
                next.component = [];
                next.element = [];
                next.chainageFrom = "";
                next.chainageTo = "";
                next.layer = "";
                next.activity = "";
                next.selectedActivities = [];
                next.selectedRfiDescriptions = [];
                next.selectedEnclosures = [];
            }
            if (field === "structureType") {
                next.structure = "";
                next.component = [];
                next.element = [];
                next.chainageFrom = "";
                next.chainageTo = "";
                next.layer = "";
                next.activity = "";
                next.selectedActivities = [];
                next.selectedRfiDescriptions = [];
                next.selectedEnclosures = [];
            }
            if (field === "structure") {
                next.component = [];
                next.element = [];
                next.activity = "";
                next.selectedActivities = [];
                next.selectedRfiDescriptions = [];
                next.selectedEnclosures = [];
            }
            if (field === "boqItemRequired") {
                next.boqItem = value;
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
                // next.boqItemRequired = "";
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



    const createMeasurementRow = (idStr, activityObj, existing = {}) => {
        const activityId = String(
            existing.id ?? existing.activityId ?? existing.activity_id ??
            activityObj?.strip_chart_activity_id ?? activityObj?.activity_id ??
            activityObj?.activityId ?? activityObj?.p6_activity_id ?? activityObj?.id ?? idStr
        );

        const savedComponent = existing.component ?? existing.componentName ??
            existing.component_name ?? "";
        const savedElement = existing.element ?? existing.elementName ??
            existing.element_name ?? "";

        // Resolve the exact component/element records through the shared P6
        // activity ID first. Name matching is only a legacy-data fallback.
        const componentOption =
            components.find(option => optionIds(option).includes(activityId)) ||
            components.find(option =>
                norm(componentNameOf(option)) === norm(savedComponent || activityObj?.component)
            );
        const elementOption =
            elements.find(option => optionIds(option).includes(activityId)) ||
            elements.find(option =>
                norm(elementNameOf(option)) === norm(savedElement || activityObj?.element)
            );

        // Always a NAME, never an id: saved values and form keys are ids, so they
        // are only used after being resolved through the loaded options.
        const componentLabel = componentOption
            ? componentNameOf(componentOption)
            : firstName(
                (activityObj?.componentNames || []).join(", "),
                activityObj?.componentName,
                activityObj?.component,
                savedComponent
            ) || (showsAdditionalChainage
                ? namesOfKeys(form.component, components, componentNameOf).join(", ")
                : "");
        const elementLabel = elementOption
            ? elementNameOf(elementOption)
            : firstName(
                (activityObj?.elementNames || []).join(", "),
                activityObj?.elementName,
                activityObj?.element,
                savedElement
            ) || (showsAdditionalChainage
                ? namesOfKeys(form.element, elements, elementNameOf).join(", ")
                : "");

        const savedComponentIsId = components.some(option =>
            recordIdOf(option) === String(savedComponent) ||
            optionIds(option).includes(String(savedComponent))
        );
        const savedElementIsId = elements.some(option =>
            recordIdOf(option) === String(savedElement) ||
            optionIds(option).includes(String(savedElement))
        );

        return {
            key: String(existing.key ?? activityId),
            id: activityId,
            activity: existing.activity ?? existing.activityName ??
                activityObj?.strip_chart_activity_name ?? activityObj?.activityName ??
                `Activity #${idStr}`,
            component: componentLabel,
            element: elementLabel,
            componentId: existing.componentId ??
                (componentOption
                    ? (optionIds(componentOption).includes(activityId) ? activityId : recordIdOf(componentOption))
                    : (savedComponentIsId ? String(savedComponent) : "")),
            elementId: existing.elementId ??
                (elementOption
                    ? (optionIds(elementOption).includes(activityId) ? activityId : recordIdOf(elementOption))
                    : (savedElementIsId ? String(savedElement) : "")),
            activityIds: existing.activityIds ?? activityObj?.activityIds ?? [activityId],
            type: existing.type ?? existing.measurementType ?? "",
            units: (existing.type ?? existing.measurementType) === "Percent"
                ? "%"
                : (existing.units ?? ""),
            L: existing.L ?? existing.length ?? "",
            B: existing.B ?? existing.breadth ?? "",
            H: existing.H ?? existing.height ?? "",
            weight: existing.weight ?? "",
			haulage: existing.haulage ?? false,
            No: existing.No ?? existing.no ?? "",
            total: existing.total ?? existing.totalQty ?? "",
            description: existing.description ?? "",
            billItems: existing.billItems ?? [],
        };
    };

    const calculateMeasurementTotal = (row) => {
        const num = parseFloat(row.No) || 0;
        const length = parseFloat(row.L) || 0;
        const breadth = parseFloat(row.B) || 0;
        const height = parseFloat(row.H) || 0;
        const weight = parseFloat(row.weight) || 0;
        switch (row.type) {
            case "Area": return length * breadth * num;
            case "Length": return row.haulage ? weight * length * num : length * num;
            case "Volume": return length * breadth * height * num;
            case "Number": return num;
            case "Weight": return weight;
            // Percent is entered manually in Total Qty; it is not calculated.
            case "Percent": return "";
            default: return "";
        }
    };

    const handleActivityCheck = (idStr) => {
        const group = groupActivitiesForOptions(activities)
            .find(option => String(option.key) === String(idStr));
        if (!group) return;

        const groupIds = group.activityIds.map(String);
        const alreadySelected = groupIds.some(id =>
            form.selectedActivities.map(String).includes(id)
        );

        if (alreadySelected) {
            setForm(prev => ({
                ...prev,
                selectedActivities: prev.selectedActivities.filter(
                    id => !groupIds.includes(String(id))
                ),
                activity: "",
            }));
            setActivityRows(prev => prev.filter(
                row => !groupIds.includes(String(row.id)) &&
                    !(row.activityIds || []).some(id => groupIds.includes(String(id)))
            ));
            return;
        }

        groupIds.forEach(id => removedActivityIdsRef.current.delete(String(id)));

        setForm(prev => ({
            ...prev,
            selectedActivities: [...new Set([
                ...prev.selectedActivities.map(String),
                ...groupIds,
            ])],
            activity: group.key,
        }));

        const records = group.records?.length
            ? group.records
            : groupIds.map(id => ({
                ...activities.find((item, idx) => getActivityKey(item, idx) === id),
                id,
            })).filter(Boolean);

        setActivityRows(prev => {
            const existingIds = new Set(prev.map(row => String(row.id)));
            const newRows = records
                .filter(record => !existingIds.has(String(activityIdOf(record))))
                .map(record => {
                    const id = String(activityIdOf(record));
                    return createMeasurementRow(id, record);
                });
            return newRows.length ? [...prev, ...newRows] : prev;
        });
    };

    // An activity option such as "Shuttering" is a GROUP of P6 activity IDs (one
    // per component/element pair). If the user adds another component/element
    // after picking the group, new IDs of the same group appear in the option
    // list. Because the group already counts as "selected" the user could not
    // pick it again, so those IDs never got a measurement row. Extend the
    // selection and add the missing rows automatically (create mode only; in
    // edit mode component/element are locked and saved rows are authoritative).
    useEffect(() => {
        if (isViewMode || !isActivityEditable) return;
        if (isEditMode && !selectionEditedRef.current) return;
        if (!activities.length || !form.selectedActivities.length) return;

        const selected = new Set(form.selectedActivities.map(String));
        const removed = removedActivityIdsRef.current;
        const missing = [];

        groupActivitiesForOptions(activities).forEach(group => {
            if (!group.activityIds.some(id => selected.has(String(id)))) return;
            group.records.forEach(record => {
                const id = String(activityIdOf(record));
                if (!selected.has(id) && !removed.has(id)) missing.push({ id, record });
            });
        });

        if (!missing.length) return;

        setForm(prev => ({
            ...prev,
            selectedActivities: [...new Set([
                ...prev.selectedActivities.map(String),
                ...missing.map(item => item.id),
            ])],
        }));
        setActivityRows(prev => {
            const existingIds = new Set(prev.map(row => String(row.id)));
            const added = missing
                .filter(item => !existingIds.has(item.id))
                .map(item => createMeasurementRow(item.id, item.record));
            return added.length ? dedupeMeasurementRows([...prev, ...added]) : prev;
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activities]);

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
        const target = activityRows.find(row => row.key === String(rowKey));
        if (!target) return;

        // The activity still has other lines: remove only this line.
        const siblings = activityRows.filter(row => String(row.id) === String(target.id));
        if (siblings.length > 1) {
            setActivityRows(prev => prev.filter(row => row.key !== String(rowKey)));
            return;
        }

        // Last line of the activity: un-select the activity as before.
        const idStr = String(target.id);
        removedActivityIdsRef.current.add(idStr);
        setActivityRows(prev => prev.filter(row => row.key !== String(rowKey)));
        setForm(prev => ({
            ...prev,
            selectedActivities: prev.selectedActivities.filter(id => String(id) !== idStr),
        }));
    };

    // "+" button: add another measurement line (with its own description)
    // for the same Component / Element / Activity.
    const addMeasurementLine = (rowKey) => {
        setActivityRows(prev => {
            const source = prev.find(row => row.key === String(rowKey));
            if (!source) return prev;

            lineSeqRef.current += 1;
            const newLine = {
                key: `${source.id}__n${lineSeqRef.current}`,
                id: source.id,
                activity: source.activity,
                component: source.component,
                element: source.element,
                componentId: source.componentId,
                elementId: source.elementId,
                activityIds: source.activityIds,
                description: "",
                billItems: [],
                type: "",
                units: "",
                L: "",
                B: "",
                H: "",
                weight: "",
                No: "",
                total: "",
            };

            // Keep all lines of one activity together: insert after the last one.
            let lastIndex = -1;
            prev.forEach((row, i) => {
                if (String(row.id) === String(source.id)) lastIndex = i;
            });
            const next = [...prev];
            next.splice(lastIndex + 1, 0, newLine);
            return next;
        });
    };

    const openBillSelector = useCallback((rowKey) => {
        setBillRowKey(rowKey);
    }, []);

    const closeBillSelector = useCallback(() => {
        setBillRowKey(null);
    }, []);

	// item = { code, description, unit, qty }
	const toggleBillItem = (item) => {
	    if (!billRowKey) return;
	    setActivityRows(prev => prev.map(row => {
	        if (row.key !== billRowKey) return row;

	        const alreadySelected = (row.billItems || []).some(b => b.code === item.code);
	        if (alreadySelected) {
	            const cleared = { ...row, billItems: [], haulage: false, weight: row.haulage ? "" : row.weight };
	            if (row.haulage) cleared.total = calculateMeasurementTotal(cleared);
	            return cleared;
	        }

	        const next = { ...row, billItems: [item], haulage: false };
	        const match = billUnitToMeasurement(item.unit);
	        if (match) {
	            const [type, units, haulage] = match;
	            if (row.type !== type) {
	                Object.assign(next, { type, L: "", B: "", H: "", weight: "", No: "", total: "" });
	            }
	            next.units = units;
	            next.haulage = !!haulage;
	        }
	        if (row.haulage && !next.haulage) {
	            next.weight = "";
	            if (next.type !== "Percent") next.total = calculateMeasurementTotal(next);
	        }
	        return next;
	    }));
	};

    const removeBillItem = (rowKey, code) => {
        setActivityRows(prev => prev.map(row =>
            row.key !== rowKey
                ? row
                : { ...row, billItems: (row.billItems || []).filter(b => b.code !== code) }
        ));
    };

    const clearAllActivities = () => {
        removedActivityIdsRef.current.clear();
        setForm(prev => ({ ...prev, selectedActivities: [], activity: "", selectedRfiDescriptions: [], rfiDescription: "" }));
        setActivityRows([]);
    };


    const clearAllRfiDescriptions = () => {
        setForm(prev => ({ ...prev, selectedRfiDescriptions: [], rfiDescription: "" }));
    };


    // "S. No. 2 (A2 / Abutment / Reinforcement)" -- identifies the table row by
    // its serial number, Component, Element and Activity.
    const rowLabel = (row, index) => {
        const parts = [row.component, row.element, row.activity]
            .map(value => String(value ?? "").trim())
            .filter(Boolean);
        return `S. No. ${index + 1}${parts.length ? ` (${parts.join(" / ")})` : ""}`;
    };

    const validateActivityMeasurements = () => {
        const isValidNumber = value =>
            value !== null && value !== undefined && String(value).trim() !== "" &&
            !Number.isNaN(Number(value));

        for (let index = 0; index < activityRows.length; index += 1) {
            const row = activityRows[index];
            const label = rowLabel(row, index);

            // When an activity has more than one line, each line must say what it is.
            const lineCount = activityRows.filter(r => String(r.id) === String(row.id)).length;
            if (lineCount > 1 && !String(row.description ?? "").trim()) {
                return `Please enter Description for ${label}.`;
            }

            if (!row.type) return `Please select Type of Measurement for ${label}.`;
            if (!row.units) return `Please select Units for ${label}.`;

            switch (row.type) {
                case "Number":
                    if (!isValidNumber(row.No)) return `Please enter No. for ${label}.`;
                    break;
				case "Length":
				    if (!isValidNumber(row.L) || !isValidNumber(row.No)) return `Please enter Length and No. for ${label}.`;
				    if (row.haulage && !isValidNumber(row.weight)) return `Please enter Weight for ${label}.`;
				    break;
                case "Area":
                    if (!isValidNumber(row.L) || !isValidNumber(row.B) || !isValidNumber(row.No)) return `Please enter Length, Breadth and No. for ${label}.`;
                    break;
                case "Volume":
                    if (!isValidNumber(row.L) || !isValidNumber(row.B) || !isValidNumber(row.H) || !isValidNumber(row.No)) return `Please enter Length, Breadth, Height and No. for ${label}.`;
                    break;
                case "Weight":
                    if (!isValidNumber(row.weight)) return `Please enter Weight for ${label}.`;
                    break;
                case "Percent":
                    if (!isValidNumber(row.total)) return `Please enter Total Qty (percentage) for ${label}.`;
                    break;
                default:
                    return `Invalid measurement type for ${label}.`;
            }
        }
        return null;
    };

    // Everything that must be true of the measurement table before saving:
    // at least one row, every row complete, and every row bound to a real ID.
    // Used for create AND for edit (Update / RFI-not-required).
    const getMeasurementTableError = () => {
        if (activityRows.length === 0) return "Please select at least one activity.";

        const measurementError = validateActivityMeasurements();
        if (measurementError) return measurementError;

        const unresolvedIndex = activityRows.findIndex(
            row => !/^\d+$/.test(String(row.id)) &&
                !(showsAdditionalChainage && String(row.id) === "0")
        );
        if (unresolvedIndex >= 0) {
            console.error("Invalid activity ID:", activityRows[unresolvedIndex]);
            return `Activity ID is not resolved for ${rowLabel(activityRows[unresolvedIndex], unresolvedIndex)}. ` +
                "Please reload the activity selection and try again.";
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
        removedActivityIdsRef.current.clear();
        elementOwnersRef.current = {};
        autoSelectedComponentsRef.current.clear();
        setForm({
            project: "",
            contract: "",
            structureType: "",
            structure: "",
            component: [],
            element: [],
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
            boqItemRequired: "No",
            boqItem: "",
            selectedEnclosures: [],
            description: "",
        });
        setActivityRows([]);
    };

    const handleCreate = async () => {
        if (isViewMode) return;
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
                const noticeError = getInspectionNoticeError(form.typeOfRfi, form.dateOfInspection, form.timeOfInspection);
                if (noticeError) {
                    alert(noticeError);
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
                if (form.component.length === 0) {
                    alert("Please select Component.");
                    return;
                }
                if (!showsAdditionalChainage && form.element.length === 0) {
                    alert("Please select Element.");
                    return;
                }
                if (showsChainageOnly) {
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
            // Order follows the form: Activity, RFI Description, RFI Required,
            // Type of RFI ... Enclosures, Description, then the measurement table.
            if (activityRows.length === 0) {
                alert("Please select at least one activity.");
                return;
            }
            if (form.selectedRfiDescriptions.length === 0) {
                alert("Please select at least one RFI Description.");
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
                if (!form.dateOfInspection) {
                    alert("Please select Date of Inspection.");
                    return;
                }
                if (!form.timeOfInspection) {
                    alert("Please select Time of Inspection.");
                    return;
                }
                const noticeError = getInspectionNoticeError(form.typeOfRfi, form.dateOfInspection, form.timeOfInspection);
                if (noticeError) {
                    alert(noticeError);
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
            if (!String(form.description ?? "").trim()) {
                alert("Please enter Description.");
                return;
            }
            const tableError = getMeasurementTableError();
            if (tableError) {
                alert(tableError);
                return;
            }
        }

        // Edit mode: when measurements/description can be changed (Update, or
        // RFI-not-required) they must be valid too. Reassign / Reschedule only
        // change the fields validated above, so they are left alone.
        if (isEditMode && !isReassignAction && !isRescheduleAction) {
            if (!String(form.description ?? "").trim()) {
                alert("Please enter Description.");
                return;
            }
            const tableError = getMeasurementTableError();
            if (tableError) {
                alert(tableError);
                return;
            }
        }

        const payload = {

            ...form,
            // form.component and form.element contain the selected dropdown keys.
            // Do not expand grouped options with optionIds(): those arrays contain
            // every related P6 activity ID, not every selected component/element.
            component: [...new Set(form.component.map(String).filter(Boolean))].join(","),
            element: [...new Set(form.element.map(String).filter(Boolean))].join(","),
            componentIds: [...new Set(form.component.map(String).filter(Boolean))],
            elementIds: [...new Set(form.element.map(String).filter(Boolean))],

            // Send only properties declared in RFI_DTO.ActivityRowDTO.
            // Keep helper fields such as activityIds/componentNames inside
            // React state; they must not be included in each activity payload.
            activities: dedupeMeasurementRows(activityRows).map(row => ({
                key: String(row.key ?? row.id ?? ""),
                id: row.id === "" || row.id == null ? null : Number(row.id),
                activityId: row.id === "" || row.id == null ? null : Number(row.id),
                activity: row.id == null ? "" : String(row.id),
                activityName: row.activity || "",
                description: row.description || "",
                billItem: (row.billItems || []).map(b => b.code).join(", "),
				boqItemId: row.billItems?.[0]?.id ? Number(row.billItems[0].id) : null,
                // Component / element NAMES (not ids) for each measurement row.
                component: row.component || "",
                element: row.element || "",
                measurementType: row.type || "",
                units: row.units || "",
                length: row.L === "" || row.L == null ? null : String(row.L),
                breadth: row.B === "" || row.B == null ? null : String(row.B),
                height: row.H === "" || row.H == null ? null : String(row.H),
                weight: row.weight === "" || row.weight == null ? null : String(row.weight),
                no: row.No === "" || row.No == null ? null : String(row.No),
                totalQty: row.total === "" || row.total == null ? null : String(row.total),
            })),

            rfiDescriptions: form.selectedRfiDescriptions,

            enclosures: form.selectedEnclosures,

            projectId: form.project,

            structureId: form.structure,

            // Display name of the selected structure (the dropdown label), sent
            // alongside structureId for the backend's structureName field.
            structureName: (() => {
                const selectedStructure = structures.find(
                    st => String(st.structure_id) === String(form.structure)
                );
                return selectedStructure
                    ? String(selectedStructure.strip_chart_structure_id_fk ?? "")
                    : "";
            })(),

            selectedActivities: [...new Set(dedupeMeasurementRows(activityRows)
                .flatMap(row => (row.activityIds || [row.id]).map(String)))],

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
                "Activity object has no recognizable ID. Raw object:",
                a
            );
            return `idx-${idx}`;
        }
        return String(candidate);
    }

    const activityOptionGroups = groupActivitiesForOptions(activities);
    const selectedActivityOptionKeys = activityOptionGroups
        .filter(group => group.activityIds.some(id =>
            form.selectedActivities.map(String).includes(String(id))
        ))
        .map(group => group.key);

    const showBillCol = form.boqItemRequired === "Yes";
    const canEditBill = !isViewMode && (!isEditMode || norm(form.action) === "update");
    const activeBillIndex = activityRows.findIndex(row => row.key === billRowKey);
    const activeBillRow = activityRows[activeBillIndex];

    if (isEditMode && !editLoaded) {
        return (
            <div className={styles.editLoadingScreen}>
                <div className={styles.editLoadingCard}>
                    {!editLoadError && <span className={styles.editSpinner} />}
                    <span>{editLoadError ? "Unable to load Work RFI details." : "Loading Work RFI details..."}</span>
                    {editLoadError && (
                        <button type="button" className={styles.btnCancel} onClick={handleCancel}>
                            Go Back
                        </button>
                    )}
                </div>
            </div>
        );
    }

    return (
        <div className={styles.rfiCard}>

            <div className={styles.formHeading} style={{ textAlign: "center" }}>
                <h2 style={{ textAlign: "center", width: "100%" }}>
                    {isViewMode
                        ? `View Works RFI${rfiIdentifier ? ` (${rfiIdentifier})` : ""}`
                        : isEditMode
                            ? `Edit Works RFI${rfiIdentifier ? ` (${rfiIdentifier})` : ""}`
                            : "Create Works RFI"}
                </h2>
            </div>

            <div className={styles.innerPage}>

                <fieldset
                    disabled={isViewMode}
                    style={{
                        border: 0,
                        padding: 0,
                        margin: 0,
                        minWidth: 0,
                        pointerEvents: isViewMode ? "none" : "auto",
                    }}
                >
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
                                        <option key={p.projectId ?? p.project_id} value={p.projectId ?? p.project_id}>
                                            {p.projectName ?? p.project_name}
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
                                        <option key={c.contractId ?? c.contract_id} value={c.contractId ?? c.contract_id}>
                                            {c.contractName ?? c.contract_short_name}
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
                                    <SearchableSelect
                                        options={structures.map(s => ({
                                            value: s.structure_id,
                                            label: String(s.strip_chart_structure_id_fk ?? "")
                                        }))}
                                        value={form.structure}
                                        onChange={val => handleChange("structure", val)}
                                        placeholder="Select / type to search Structure..."
                                        disabled={isEditMode || !form.structureType}
                                    />
                                </div>

                                <div className={styles.formField}>
                                    <label>Component <Required /></label>
                                    <TagMultiSelect
                                        options={components.map(c => ({
                                            key: recordIdOf(c),
                                            label: String(componentNameOf(c))
                                        }))}
                                        selectedKeys={form.component}
                                        onToggle={key => {
                                            selectionEditedRef.current = true;
                                            const alreadySelected = form.component.includes(String(key));
                                            const nextComponents = isSingleComponentElement
                                                ? (alreadySelected ? [] : [String(key)])
                                                : (alreadySelected
                                                    ? form.component.filter(id => String(id) !== String(key))
                                                    : [...form.component, String(key)]);

                                            let nextElements = form.element;
                                            if (isSingleComponentElement) {
                                                if (!nextComponents.length) {
                                                    nextElements = [];
                                                } else {
                                                    const selectedComponent = components.find(
                                                        c => recordIdOf(c) === String(nextComponents[0])
                                                    );
                                                    const selectedIds = new Set(optionIds(selectedComponent));
                                                    nextElements = nextElements.filter(elementId => {
                                                        const elementOption = elements.find(
                                                            el => recordIdOf(el) === String(elementId)
                                                        );
                                                        return elementOption && optionIds(elementOption)
                                                            .some(id => selectedIds.has(id));
                                                    });
                                                }
                                            } else if (alreadySelected) {
                                                // Deselecting a component also deselects its
                                                // elements unless another selected component owns them.
                                                nextElements = nextElements.filter(elementId => {
                                                    const elementOption = elements.find(
                                                        el => recordIdOf(el) === String(elementId)
                                                    );
                                                    const owners = elementOption
                                                        ? getElementOwners(elementOption, components)
                                                        : (elementOwnersRef.current[String(elementId)] || []);
                                                    return owners.some(ownerId => nextComponents.includes(String(ownerId)));
                                                });
                                            }

                                            setForm(prev => ({
                                                ...prev,
                                                component: nextComponents,
                                                element: nextElements,
                                                ...(!nextElements.length ? {
                                                    selectedActivities: [],
                                                    activity: "",
                                                    selectedRfiDescriptions: [],
                                                    rfiDescription: "",
                                                } : {}),
                                            }));
                                            // No element selection means there are no eligible
                                            // activities for the bulk activity API to return.
                                            if (!nextElements.length) setActivityRows([]);
                                        }}
                                        onClearAll={() => {
                                            selectionEditedRef.current = true;
                                            setForm(prev => ({
                                                ...prev,
                                                component: [],
                                                element: [],
                                                selectedActivities: [],
                                                activity: "",
                                                selectedRfiDescriptions: [],
                                                rfiDescription: "",
                                            }));
                                            setActivityRows([]);
                                        }}
                                        disabled={!form.structure || !isActivityEditable}
                                        placeholder={isSingleComponentElement ? "Select component..." : "Select component(s)..."}
                                        emptyLabel="No components available"
                                    />
                                </div>

                                <div className={styles.formField}>
                                    <label>Element <Required /></label>
                                    <TagMultiSelect
                                        options={elements
                                            .filter(el => {
                                                // Show only the elements that belong to the
                                                // selected component(s) -- one or many.
                                                if (!form.component.length) return false;
                                                const componentIds = new Set();
                                                form.component.forEach(compKey => {
                                                    const selectedComponent = components.find(
                                                        c => recordIdOf(c) === String(compKey)
                                                    );
                                                    optionIds(selectedComponent).forEach(id => componentIds.add(id));
                                                });
                                                return optionIds(el).some(id => componentIds.has(id));
                                            })
                                            .map(el => ({
                                                key: recordIdOf(el),
                                                label: String(elementNameOf(el))
                                            }))}
                                        selectedKeys={form.element}
                                        onToggle={key => {
                                            selectionEditedRef.current = true;
                                            const alreadySelected = form.element.includes(String(key));
                                            const nextElements = isSingleComponentElement
                                                ? (alreadySelected ? [] : [String(key)])
                                                : (alreadySelected
                                                    ? form.element.filter(id => String(id) !== String(key))
                                                    : [...form.element, String(key)]);

                                            const owners = getElementOwners(
                                                elements.find(el => recordIdOf(el) === String(key)),
                                                components
                                            );
                                            elementOwnersRef.current[String(key)] = owners;

                                            // Selecting an element no longer selects its owner
                                            // components; the user picks components explicitly.
                                            setForm(prev => ({
                                                ...prev,
                                                element: nextElements,
                                                ...(!nextElements.length ? {
                                                    selectedActivities: [],
                                                    activity: "",
                                                    selectedRfiDescriptions: [],
                                                    rfiDescription: "",
                                                } : {}),
                                            }));
                                            if (!nextElements.length) setActivityRows([]);
                                        }}
                                        onClearAll={() => {
                                            selectionEditedRef.current = true;
                                            setForm(prev => ({
                                                ...prev,
                                                element: [],
                                                selectedActivities: [],
                                                activity: "",
                                                selectedRfiDescriptions: [],
                                                rfiDescription: "",
                                            }));
                                            setActivityRows([]);
                                        }}
                                        disabled={!form.structure || !isActivityEditable || !form.component.length}
                                        placeholder="Select element(s)..."
                                        emptyLabel="No elements available for the selected component(s)"
                                    />
                                </div>
                            </div>
                        )}

                        {(showsAdditionalChainage || showsChainageOnly) && (
                            <div className={`${styles.formRow} ${styles.searchWorkRow}`}>
                                <div className={styles.formField}>
                                    <label>Chainage From <Required /></label>
                                    <input
                                        type="text"
                                        placeholder="e.g. 12+500"
                                        value={form.chainageFrom}
                                        onChange={e => handleChange("chainageFrom", e.target.value)}
                                        onBlur={handleChainageBlur("chainageFrom")}
                                        disabled={!isActivityEditable}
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
                                        disabled={!isActivityEditable}
                                    />
                                </div>

                                {showsAdditionalChainage && (
                                    <div className={styles.formField}>
                                        <label>Layer <Required /></label>
                                        <select
                                            value={form.layer}
                                            onChange={e => handleChange("layer", e.target.value)}
                                            disabled={layerLoading || !isActivityEditable}
                                        >
                                            <option value="">
                                                {layerLoading ? "Loading layers..." : "Select Layer..."}
                                            </option>
                                            {Array.from(
                                                { length: Math.max(0, layerMax - layerMin + 1) },
                                                (_, i) => layerMin + i
                                            ).map(n => (
                                                <option key={n} value={`Layer ${n}`}>{`Layer ${n}`}</option>
                                            ))}
                                            {!layerLoading && (
                                                <option key="subgrade-top" value={SUBGRADE_TOP_LAYER}>
                                                    {SUBGRADE_TOP_LAYER}
                                                </option>
                                            )}
                                        </select>
                                    </div>
                                )}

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
                                <span className={styles.countBadge}>{selectedActivityOptionKeys.length} selected</span>
                            )}
                        </h3>

                        <div className={styles.formRow}>
                            <div className={styles.formField}>
                                <label>Activity <Required /></label>
                                <TagMultiSelect
                                    options={activityOptionGroups.map(group => ({
                                        key: group.key,
                                        label: group.label,
                                    }))}
                                    selectedKeys={selectedActivityOptionKeys}
                                    onToggle={handleActivityCheck}
                                    disabled={
                                        !isActivityEditable ||
                                        form.component.length === 0 ||
                                        form.element.length === 0
                                    }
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
                                            min={getMinInspectionTime(form.typeOfRfi, form.dateOfInspection)}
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
                                    disabled={!isEnclosureEditable || form.selectedRfiDescriptions.length === 0}
                                    onClearAll={clearAllEnclosures}
                                    placeholder={form.selectedRfiDescriptions.length === 0
                                        ? "Select RFI description first..."
                                        : "Select enclosures..."}
                                    emptyLabel={enclosures.length === 0 ? "No enclosures available." : "All enclosures selected"}
                                />
                            </div>
                        )}

                        <div className={styles.formField}>
                            <label>Description <Required /></label>
                            <textarea
                                placeholder="Add Description"
                                value={form.description}
                                onChange={e => handleChange("description", e.target.value)}
                                rows={3}
                            />
                        </div>
                    </section>

                    <section className={styles.sectionBlock}>
                        <div className={styles.billItemToggle}>
                            <label className={styles.toggleLabel}>Bill Item <Required /></label>
                            <div className={styles.toggleGroup}>
                                <label className={styles.radioOption}>
                                    <input
                                        type="radio"
                                        name="boqItemRequired"
                                        checked={form.boqItemRequired === "Yes"}
                                        onChange={() => handleChange("boqItemRequired", "Yes")}
                                        disabled={isEditMode}
                                    />
                                    Yes
                                </label>
                                <label className={styles.radioOption}>
                                    <input
                                        type="radio"
                                        name="boqItemRequired"
                                        checked={form.boqItemRequired === "No"}
                                        onChange={() => handleChange("boqItemRequired", "No")}
                                        disabled={isEditMode}
                                    />
                                    No
                                </label>
                            </div>
                        </div>

                    </section>

                    <section className={styles.sectionBlock}>
                        <div className={styles.tableWrapper} style={{ overflowX: "auto", width: "100%" }}>
                            <table
                                className={styles.activityTable}
                                data-layout="fixed-v3"
                                style={{ tableLayout: "fixed", width: "100%", minWidth: showBillCol ? 1500 : 1360 }}
                            >
                                <colgroup>
                                    <col style={{ width: 56 }} />
                                    <col style={{ width: 110 }} />
                                    <col style={{ width: 110 }} />
                                    <col style={{ width: 130 }} />
                                    <col style={{ width: 230 }} />
									{showBillCol && <col style={{ width: 140 }} />}
                                    <col style={{ width: 120 }} />
                                    <col style={{ width: 120 }} />
                                    <col style={{ width: 85 }} />
                                    <col style={{ width: 85 }} />
                                    <col style={{ width: 85 }} />
                                    <col style={{ width: 85 }} />
                                    <col style={{ width: 85 }} />
                                    <col style={{ width: 95 }} />
                                    <col style={{ width: 44 }} />
                                </colgroup>
                                <thead>
                                    <tr>
                                        <th className={styles.colSNo}>S. No.</th>
                                        <th>Component</th>
                                        <th>Element</th>
                                        <th>Activity</th>
                                        <th>Description</th>
										{showBillCol && <th>Bill Item</th>}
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
                                            <td colSpan={14} className={styles.emptyRow}>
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
                                            !isViewMode && (!isEditMode || norm(form.action) === "update");

                                        // Extra lines of the same activity repeat its names in a muted style.
                                        const isContinuation =
                                            activityRows.findIndex(r => String(r.id) === String(row.id)) !== idx;
                                        const nameCellClass = isContinuation ? styles.continuationCell : undefined;

                                        return (
                                            <tr key={row.key}>
                                                <td className={styles.colSNo}>{idx + 1}</td>
                                                <td className={nameCellClass}>{row.component || "-"}</td>
                                                <td className={nameCellClass}>{row.element || "-"}</td>
                                                <td className={nameCellClass}>{row.activity}</td>

                                                <td>
                                                    <div className={styles.descWrap}>
                                                        <input
                                                            type="text"
                                                            className={styles.qtyInput}
                                                            placeholder="Description"
                                                            value={row.description ?? ""}
                                                            disabled={!measurementEditable}
                                                            onChange={e =>
                                                                handleMeasurementChange(row.key, "description", e.target.value)
                                                            }
                                                        />
                                                        <button
                                                            type="button"
                                                            className={styles.addLineBtn}
                                                            onClick={() => addMeasurementLine(row.key)}
                                                            title="Add another row for this activity"
                                                            disabled={!measurementEditable}
                                                        >
                                                            +
                                                        </button>
                                                    </div>
                                                </td>
												
												{showBillCol && (
	                                                <td style={{ background: row.key === billRowKey ? "#eef2ff" : undefined }}>
	                                                    {row.billItems?.length ? (
	                                                        <div
	                                                            className={styles.qtyInput}
	                                                            style={{ width: 125, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6, height: "auto", minHeight: 36, padding: "3px 3px 3px 10px", boxSizing: "border-box", background: "#F9FAFB" }}
	                                                        >
	                                                            <div style={{ display: "flex", flexDirection: "column", gap: 4, padding: "2px 0" }}>
	                                                                {row.billItems.map(b => (
	                                                                    <div
	                                                                        key={b.code}
	                                                                        title={b.description}
	                                                                        style={{ display: "flex", alignItems: "center", gap: 6, lineHeight: "18px", whiteSpace: "nowrap" }}
	                                                                    >
	                                                                        <span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 15, height: 15, borderRadius: "50%", background: "#16a34a", color: "#fff", fontSize: 10 }}>
	                                                                            ✓
	                                                                        </span>
	                                                                        {b.code}
	                                                                    </div>
	                                                                ))}
	                                                            </div>
	                                                            <button
	                                                                type="button"
	                                                                className={styles.addLineBtn}
	                                                                onClick={() => openBillSelector(row.key)}
	                                                                disabled={!measurementEditable}
	                                                                title="Change bill items"
	                                                                aria-label="Change bill items"
	                                                            >
	                                                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
	                                                                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
	                                                                    <path d="M15 3h6v6" />
	                                                                    <path d="M10 14L21 3" />
	                                                                </svg>
	                                                            </button>
	                                                        </div>
	                                                    ) : (
	                                                        <button
	                                                            type="button"
	                                                            className={styles.addLineBtn}
	                                                            style={{ width: "100%", height: 36, fontSize: 13 }}
	                                                            onClick={() => openBillSelector(row.key)}
	                                                            disabled={!measurementEditable}
	                                                        >
	                                                            + Select
	                                                        </button>
	                                                    )}
	                                                </td>
	                                            )}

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
                                                            (row.type !== "Weight" && !row.haulage)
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

                </fieldset>

                <div className="form-post-buttons">
                    {!isViewMode && (
                        <button
                            className="btn btn-primary"
                            onClick={handleCreate}
                            disabled={saving}
                        >
                            {saving
                                ? (isEditMode ? "Saving..." : "Creating...")
                                : (isEditMode ? "Save Changes" : "Create")}
                        </button>
                    )}

                    <button
                        className="btn btn-white"
                        onClick={handleCancel}
                        disabled={saving}
                    >
                        {isViewMode ? "Close" : "Cancel"}
                    </button>
                </div>

            </div>

            {activeBillRow ? (
                <BillItemSelectorModal
                    rowContext={`Selecting for ${rowLabel(
                        activeBillRow,
                        activeBillIndex
                    )}`}
                    disabled={!canEditBill}
					schedules={boqItems}
					loading={boqLoading}
                    selectedItems={activeBillRow.billItems || []}
                    onToggle={toggleBillItem}
                    onClose={closeBillSelector}
                />
            ) : null}
        </div>
    );
};
