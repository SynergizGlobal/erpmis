import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import styles from './CreateMaterialRfi.module.css';
import { API_BASE_URL } from "../../../config";
import api from "../../../api/axiosInstance";


// rfi_enclosure_master columns: id, action, encloser_name, check_list_title,
// rfi_category. Chip label prefers check_list_title, falls back to
// encloser_name (check_list_title is NULL for every current row in that
// table, per the master data sample).
// Contractor-rep API responses have been observed with several different
// key names depending on backend/version -- same tolerant lookup used on
// the Work RFI page.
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

// inspection_sub_category rows -- ASSUMPTION: subCategoryId/subCategoryName
// are the real column names (only item_id_fk/category_id_fk were confirmed).
// Tolerant fallbacks included in case the real names differ slightly.
function getMaterialId(m) {
    const id = m.subCategoryId ?? m.sub_category_id ?? m.id;
    return id === undefined || id === null ? "" : String(id);
}

function getMaterialLabel(m) {
    return m.subCategoryName ?? m.sub_category_name ?? m.name ?? getMaterialId(m);
}

// Chip-style multi-select, styled via this file's own CSS module classes.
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

export default function CreateMaterialRfi() {

    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    // Following the same convention confirmed for Work RFI
    // (/swrpmis/rfi/work?workrfiid=X) -- adjust if this page's real route
    // uses a different param name.
    const editingRfiId = searchParams.get("materialrfiid");
    const [isEditMode] = useState(!!editingRfiId);

    const [projects, setProjects] = useState([]);
    const [contracts, setContracts] = useState([]);
    const [items, setItems] = useState([]);
    const [inspectionTypes, setInspectionTypes] = useState([]);
    const [contractorReps, setContractorReps] = useState([]);

    // Materials for the selected Item (inspection_sub_category, filtered to
    // the "Materials check" category) -- a multi-select, driving the table
    // below (one row per selected material).
    const [materialOptions, setMaterialOptions] = useState([]);
    const [selectedMaterials, setSelectedMaterials] = useState([]);
    const [materialRows, setMaterialRows] = useState([]);

    const [loadingOptions, setLoadingOptions] = useState(true);
    const [optionsError, setOptionsError] = useState("");

    const [rfiDescriptions, setRfiDescriptions] = useState([]);
    const [selectedRfiDescriptions, setSelectedRfiDescriptions] = useState([]);

    const [enclosures, setEnclosures] = useState([]);
    const [selectedEnclosures, setSelectedEnclosures] = useState([]);

    const [locatingUser, setLocatingUser] = useState(false);

    // NOTE: dateOfSubmission added to initial state (defaults to today) --
    // previously missing here, so the disabled input's value was never
    // actually part of `form`, and it silently dropped out of the payload
    // on save.
    const [form, setForm] = useState({
        project: "",
        contract: "",
        item: "",
        batchNo: "",
        location: "",
		action: "Create",
        typeOfRfi: "",
        inspectionDate: "",
        inspectionTime: "",
        contractorRepresentative: "",
        description: "",
        dateOfSubmission: new Date().toISOString().split("T")[0],
    });

    const [saving, setSaving] = useState(false);

    const isUpdateAction = isEditMode && form.action === "Update";
    const isReassignAction = isEditMode && form.action === "Reassign";
    const isRescheduleAction = isEditMode && form.action === "Reschedule";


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
        setLoadingOptions(true);
        setOptionsError("");
        loadInitialData();
        Promise.all([
            api.get(`${API_BASE_URL}/rfi/api/inspectionItems`, { withCredentials: true }).then(r => r.data).catch(() => []),
            api.get(`${API_BASE_URL}/rfi/api/inspectionTypes`, { withCredentials: true }).then(r => r.data).catch(() => []),
        ])
            .then(([itms, insTypes]) => {
                setItems(Array.isArray(itms) ? itms : []);
                setInspectionTypes(Array.isArray(insTypes) ? insTypes : []);
            })
            .catch(err => {
                console.error("Error loading Material RFI dropdown data:", err);
                setOptionsError("Could not load form options. Please refresh and try again.");
            })
            .finally(() => setLoadingOptions(false));
    }, []);

    // Contract list is scoped to the selected Project, same cascading
    // pattern as Work RFI.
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

    // Materials depend on the selected Item -- inspection_sub_category
    // filtered by item_id_fk + the "Materials check" category.
    useEffect(() => {
        if (!form.item) {
            setMaterialOptions([]);
            setSelectedMaterials([]);
            setMaterialRows([]);
            return;
        }
        api.get(`${API_BASE_URL}/rfi/api/materialsByItem`, {
            params: { itemId: form.item },
            withCredentials: true,
        })
            .then(res => setMaterialOptions(Array.isArray(res.data) ? res.data : []))
            .catch(err => {
                console.error("Error loading materials for item:", err);
                setMaterialOptions([]);
            });
    }, [form.item]);

    // Enclosures are filtered by BOTH category and selected RFI descriptions.
    // The backend query expects rfiDescription values (description text), not IDs.
    useEffect(() => {
        const selectedDescriptionTexts = selectedRfiDescriptions
            .map(id => {
                const idx = rfiDescriptions.findIndex((d, i) => getRfiDescriptionId(d, i) === String(id));
                if (idx < 0) return "";
                const d = rfiDescriptions[idx];
                return String(d.rfiDescription ?? d.rfi_description ?? d.description ?? d.name ?? "").trim();
            })
            .filter(Boolean);

        if (selectedDescriptionTexts.length === 0) {
            setEnclosures([]);
            setSelectedEnclosures([]);
            return;
        }

        const params = new URLSearchParams();
        params.set("rfiCategory", "MATERIAL");
        selectedDescriptionTexts.forEach(description => params.append("rfiDescription", description));

        fetch(`${API_BASE_URL}/rfi/api/enclosures?${params.toString()}`, { credentials: "include" })
            .then(async response => {
                if (!response.ok) {
                    const message = await response.text().catch(() => "");
                    throw new Error(`HTTP ${response.status}: ${message}`);
                }
                return response.json();
            })
            .then(data => {
                const list = Array.isArray(data) ? data : [];
                setEnclosures(list);
                setSelectedEnclosures(prev => prev.filter(id =>
                    list.some(e => getEnclosureId(e) === String(id))
                ));
            })
            .catch(err => {
                console.error("Error loading Material RFI enclosures:", err);
                setEnclosures([]);
                setSelectedEnclosures([]);
            });
    }, [selectedRfiDescriptions, rfiDescriptions]);

    // Contractor representatives, same endpoint/pattern as Work RFI.
    useEffect(() => {
        api.get(`${API_BASE_URL}/api/work-representatives`, { withCredentials: true })
            .then(res => {
                const list = Array.isArray(res.data) ? res.data : (res.data?.data || []);
                setContractorReps(list);
            })
            .catch(() => setContractorReps([]));
    }, []);

    // RFI Description is scoped purely by category (all Material RFI
    // descriptions), independent of which material is selected -- fetched
    // once on mount, not tied to selectedMaterials.
    useEffect(() => {
        fetch(`${API_BASE_URL}/rfi/api/rfi-descriptions-by-category?rfiCategory=MATERIAL`, { credentials: "include" })
            .then(r => {
                if (!r.ok) {
                    return r.text().then(text => {
                        throw new Error(`HTTP ${r.status}: ${text}`);
                    });
                }
                return r.json();
            })
            .then(data => {
                // Temporary diagnostic log -- check the browser console:
                // does this print real description objects, an empty array,
                // or nothing at all (meaning the fetch itself failed)?
                console.log("Material RFI descriptions response:", data);
                setRfiDescriptions(Array.isArray(data) ? data : []);
            })
            .catch(err => {
                console.error("Error loading Material RFI descriptions:", err);
                setRfiDescriptions([]);
            });
    }, []);

    // Edit mode: fetch the existing RFI and pre-fill the form.
    useEffect(() => {
        if (!editingRfiId) return;

        api.get(`${API_BASE_URL}/rfi/api/materialRfi/${editingRfiId}`, { withCredentials: true })
            .then(res => {
                const rfi = res.data;
                if (!rfi) return;

                const rfiDescriptionIds = (rfi.rfiDescriptionList
                    ?? (rfi.rfiDescription ? rfi.rfiDescription.split(",") : [])).map(String);
                const enclosureIds = (rfi.enclosuresList
                    ?? (rfi.enclosures ? rfi.enclosures.split(",") : [])).map(String);

                // materials_rfi child rows only carry a numeric material id
                // + inspectionQuantity (no unit column exists on that table,
                // and no item association -- so unit can't be restored, and
                // the material's real name can't be resolved until
                // form.item is set below and the materialsByItem fetch
                // populates materialOptions). Set a placeholder name now;
                // the "keep table rows in sync" effect upgrades it to the
                // real name once materialOptions loads, while preserving
                // the quantity set here.
                const savedMaterials = Array.isArray(rfi.materialsRfiList) ? rfi.materialsRfiList : [];
                const materialIds = savedMaterials.map(m => String(m.materialName));
                setSelectedMaterials(materialIds);
                setMaterialRows(
                    savedMaterials.map(m => ({
                        id: String(m.materialName),
                        materialName: `Material #${m.materialName}`,
                        quantity: m.inspectionQuantity !== null && m.inspectionQuantity !== undefined
                            ? String(m.inspectionQuantity) : "",
                        unit: "",
                    }))
                );

                setForm(prev => ({
                    ...prev,
                    project: rfi.project ?? "",
                    contract: rfi.contractId ?? "",
                    item: rfi.item ?? "",
                    batchNo: rfi.batchLotNo ?? "",
                    location: rfi.location ?? "",
					action: "", 
                    typeOfRfi: rfi.typeOfRfi ?? "",
                    inspectionDate: rfi.dateOfInspection ?? "",
                    inspectionTime: rfi.timeOfInspection ?? "",
                    contractorRepresentative: rfi.userIdOfRepresentative ?? "",
                    description: rfi.description ?? "",
                    dateOfSubmission: rfi.dateOfSubmission ?? prev.dateOfSubmission,
                }));
                setSelectedRfiDescriptions(rfiDescriptionIds);
                setSelectedEnclosures(enclosureIds);
            })
            .catch(err => {
                console.error("Error loading Material RFI for edit:", err);
                alert("Could not load this RFI for editing.");
            });
    }, [editingRfiId]);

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

    const handleMaterialToggle = (idStr) => {
        setSelectedMaterials(prev => {
            const already = prev.includes(idStr);
            const next = already ? prev.filter(id => id !== idStr) : [...prev, idStr];
            return next;
        });
    };
    const clearAllMaterials = () => {
        setSelectedMaterials([]);
        setMaterialRows([]);
    };

    // Keep the table rows in sync with the material multi-select above it.
    // Always refresh materialName from materialOptions when a real match is
    // found (so a saved edit's "Material #<id>" placeholder upgrades to the
    // real name once options load), while preserving any existing
    // quantity/unit the user (or the edit-mode prefill) already set.
    useEffect(() => {
        setMaterialRows(prev => {
            const existingById = Object.fromEntries(prev.map(r => [r.id, r]));
            return selectedMaterials.map(id => {
                const material = materialOptions.find(m => getMaterialId(m) === id);
                const existing = existingById[id];
                return {
                    id,
                    materialName: material ? getMaterialLabel(material) : (existing?.materialName ?? id),
                    quantity: existing?.quantity ?? "",
                    unit: existing?.unit ?? "",
                };
            });
        });
    }, [selectedMaterials, materialOptions]);

	const handleChange = (e, value) => {
	    // Supports both handleChange(event) and handleChange(name, value)
	    if (typeof e === "string") {
	        setForm(prev => ({
	            ...prev,
	            [e]: value
	        }));
	    } else {
	        const { name, value } = e.target;

	        setForm(prev => ({
	            ...prev,
	            [name]: value
	        }));
	    }
	};
    const handleQtyChange = (rowId, value) => {
        setMaterialRows(prev =>
            prev.map(row => (row.id === rowId ? { ...row, quantity: value } : row))
        );
    };

    const handleUnitChange = (rowId, value) => {
        setMaterialRows(prev =>
            prev.map(row => (row.id === rowId ? { ...row, unit: value } : row))
        );
    };


    const handleLocationClick = () => {
        if (form.location) return;
        if (!navigator.geolocation) {
            alert("Geolocation is not supported by this browser.");
            return;
        }
        setLocatingUser(true);
        navigator.geolocation.getCurrentPosition(
            async position => {
                const { latitude, longitude } = position.coords;
                try {
                    const res = await fetch(
                        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`
                    );
                    const data = await res.json();
                    const address = data?.display_name;
                    setForm(prev => ({
                        ...prev,
                        location: address || `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`,
                    }));
                } catch (err) {
                    console.error("Reverse geocoding failed, falling back to raw coordinates:", err);
                    setForm(prev => ({
                        ...prev,
                        location: `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`,
                    }));
                } finally {
                    setLocatingUser(false);
                }
            },
            err => {
                console.error("Error getting current location:", err);
                alert("Could not capture live location. Please enter it manually.");
                setLocatingUser(false);
            },
            { enableHighAccuracy: true, timeout: 10000 }
        );
    };

    const handleLocationBlur = () => {
        // Standard blur -- the value is already committed via onChange.
        // Placeholder for future validation if a specific format is required.
    };

    const resetForm = () => {
        setForm({
            project: "",
            contract: "",
            item: "",
            batchNo: "",
            location: "",
			action: "Create",
            typeOfRfi: "",
            inspectionDate: "",
            inspectionTime: "",
            contractorRepresentative: "",
            description: "",
            dateOfSubmission: new Date().toISOString().split("T")[0],
        });
        setSelectedMaterials([]);
        setMaterialRows([]);
        setSelectedRfiDescriptions([]);
        setSelectedEnclosures([]);
    };

    const handleCreate = async () => {
        // On an existing RFI, validate only the fields permitted by the selected Action.
        if (isEditMode) {
            if (!form.action || form.action === "Create") {
                alert("Please select Action.");
                return;
            }
            if (form.action === "Update" &&
                (selectedRfiDescriptions.length === 0 || selectedEnclosures.length === 0 || !form.description.trim())) {
                alert("For Update, select RFI Description and Enclosures and enter Description.");
                return;
            }
            if (form.action === "Reassign" && !form.contractorRepresentative) {
                alert("Please select Contractor Representative.");
                return;
            }
            if (form.action === "Reschedule" && (!form.inspectionDate || !form.inspectionTime)) {
                alert("Please select Date of Inspection and Time of Inspection.");
                return;
            }
        } else {
        if (!form.project || !form.contract) {
            alert("Please select Project and Contract.");
            return;
        }
        if (!form.item) {
            alert("Please select an Item.");
            return;
        }
        if (materialRows.length === 0) {
            alert("Please select at least one Material.");
            return;
        }
        // NEW: validation for the remaining required (*) fields that had
        // no check before.
        if (!form.batchNo) {
            alert("Please enter Batch/Lot No.");
            return;
        }
        if (!form.typeOfRfi) {
            alert("Please select RFI Type.");
            return;
        }
        if (!form.inspectionDate) {
            alert("Please select Date of Inspection.");
            return;
        }
        if (!form.dateOfSubmission) {
            alert("Date of Submission of RFI is required.");
            return;
        }
        if (!form.inspectionTime) {
            alert("Please select Time of Inspection.");
            return;
        }
        if (!form.contractorRepresentative) {
            alert("Please select a Contractor Representative.");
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
        if (!form.description || !form.description.trim()) {
            alert("Please enter a Description.");
            return;
        }
        const missingQty = materialRows.find(row => !row.quantity || String(row.quantity).trim() === "");
        if (missingQty) {
            alert(`Please enter Inspection Quantity for "${missingQty.materialName}".`);
            return;
        }

        }

        const payload = {
            ...form,
            // RFI_DTO's fields are named dateOfInspection/timeOfInspection
            // (matching Work RFI's form field names), but this form's own
            // state uses inspectionDate/inspectionTime -- add the correctly
            // named keys explicitly so Jackson actually binds them, instead
            // of silently dropping the mismatched ones via
            // @JsonIgnoreProperties(ignoreUnknown = true).
            dateOfInspection: form.inspectionDate,
            timeOfInspection: form.inspectionTime,
            materials: materialRows,
            rfiDescriptions: selectedRfiDescriptions,
            enclosures: selectedEnclosures,
        };

        setSaving(true);
        try {
            const res = isEditMode
                ? await api.put(`${API_BASE_URL}/rfi/api/materialRfi/${editingRfiId}`, payload, { withCredentials: true })
                : await api.post(`${API_BASE_URL}/rfi/api/materialRfi/create`, payload, { withCredentials: true });

            const savedRfiId = res.data?.rfi_Id ?? res.data?.id;
            alert(
                savedRfiId
                    ? `Material RFI ${savedRfiId} ${isEditMode ? "updated" : "created"} successfully.`
                    : `Material RFI ${isEditMode ? "updated" : "created"} successfully.`
            );
            if (!isEditMode) {
                resetForm();
            }
            // Using browser "back" instead of a guessed route -- this
            // reliably returns the user to whichever page they actually
            // came from (almost certainly the Material RFI list), without
            // depending on a hardcoded URL that's never been confirmed
            // against the app's real router config.
            navigate(-1);
        } catch (err) {
            console.error(`Error ${isEditMode ? "updating" : "creating"} Material RFI:`, err);
            if (err.response) {
                const serverMessage =
                    typeof err.response.data === "string"
                        ? err.response.data
                        : err.response.data?.message || JSON.stringify(err.response.data);
                alert("Server error: " + serverMessage);
            } else {
                alert("Failed to save Material RFI. Please check your connection and try again.");
            }
        } finally {
            setSaving(false);
        }
    };

    const handleCancel = () => {
        //resetForm();
		navigate(-1);
    };

    return (
        <div className="card">

            <div className="formHeading">
                <h2 className="center-align">
                    {isEditMode ? "Edit Material RFI" : "Material RFI"}
                </h2>
            </div>

            <div className="innerPage">

                {optionsError && (
                    <div className="center-align" style={{ color: "#b91c1c", marginBottom: 12 }}>
                        {optionsError}
                    </div>
                )}

                <div className="form-row">

                    <div className="form-field">
                        <label>Project<span className={styles.required}>*</span></label>
                        <select
                            name="project"
                            value={form.project}
                            onChange={handleChange}
                            disabled={loadingOptions || isEditMode}
                        >
                            <option value="">Select</option>
                            {projects.map(p => (
                                <option key={p.project_id ?? p.id} value={p.project_id ?? p.id}>
                                    {p.project_name ?? p.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="form-field">
                        <label>Contract<span className={styles.required}>*</span></label>
                        <select
                            name="contract"
                            value={form.contract}
                            onChange={handleChange}
                            disabled={loadingOptions || isEditMode}
                        >
                            <option value="">Select</option>
                            {contracts.map(c => (
                                <option key={c.contract_id ?? c.id} value={c.contract_id ?? c.id}>
                                    {c.contract_short_name ?? c.contract_name ?? c.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="form-field">
                        <label>Item<span className={styles.required}>*</span></label>
                        <select
                            name="item"
                            value={form.item}
                            onChange={handleChange}
                            disabled={loadingOptions || isEditMode}
                        >
                            <option value="">Select</option>
                            {items.map(it => (
                                <option key={it.itemId ?? it.item_id} value={it.itemId ?? it.item_id}>
                                    {it.itemName ?? it.item_name} {it.itemCode ? `(${it.itemCode})` : ""}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="form-field">
                        <label>Material<span className={styles.required}>*</span></label>
                        <TagMultiSelect
                            options={materialOptions.map(m => ({
                                key: getMaterialId(m),
                                label: getMaterialLabel(m),
                            }))}
                            selectedKeys={selectedMaterials}
                            onToggle={handleMaterialToggle}
                            onClearAll={clearAllMaterials}
                            placeholder="Select material(s)..."
                            disabled={!form.item || isEditMode}
                            emptyLabel={!form.item ? "Select an Item first" : "No materials available"}
                        />
                    </div>

                    <div className="form-field">
                        <label>Batch/Lot No.<span className={styles.required}>*</span></label>
                        <input
                            name="batchNo"
                            value={form.batchNo}
                            onChange={handleChange}
                            disabled={isEditMode}
                        />
                    </div>

					<div className="form-field">
					    <label>
					        Location {locatingUser && <span style={{ fontSize: 11, color: "#6b7280" }}>(locating...)</span>}
					    </label>
					    <input
					        name="location"
					        value={form.location}
					        onChange={handleChange}
					        placeholder="Location"
					        disabled={isEditMode}
					    />
					</div>


					
					<div className="form-field">
					                        <label>Action <span className={styles.required}>*</span></label>
											<select
                                                className="form-control"
                                                value={form.action}
                                                onChange={e => setForm(prev => ({ ...prev, action: e.target.value }))}
                                                disabled={!isEditMode}
                                            >
                                                {!isEditMode && <option value="Create">Create</option>}
                                                {isEditMode && <option value="">Select...</option>}
                                                <option value="Reschedule">Reschedule</option>
                                                <option value="Update">Update</option>
                                                <option value="Reassign">Reassign</option>
                                            </select>
					                    </div>

										<div className="form-field">
										    <label>Type of RFI</label>
										    <select
										        className="form-control"
										        value={form.typeOfRfi}
										        onChange={e => handleChange("typeOfRfi", e.target.value)}
										        disabled={isEditMode}
										    >
										        <option value="">Select...</option>
										        <option value="Regular RFI">Regular RFI</option>
										        <option value="Spot RFI">Spot RFI</option>
										    </select>
										</div>
										
										<div className="form-field">
										    <label>Name of Contractor's Representative <span className={styles.required}>*</span></label>
										    <select
										        name="contractorRepresentative"
										        value={form.contractorRepresentative}
										        onChange={handleChange}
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
										
										
										<div className="form-field">
										    <label>Date of Submission of RFI <span className={styles.required}>*</span></label>
										    <input
										        className="form-control"
										        type="date"
										        name="dateOfSubmission"
										        value={form.dateOfSubmission}
										        onChange={handleChange}
										        disabled
										    />
										</div>	
					
					
				
										<div className="form-field">
										    <label>
										        Date of Inspection
										        <span className={styles.required}>*</span>
										    </label>

										    <input
										        type="date"
										        name="inspectionDate"
										        value={form.inspectionDate}
										        min={getMinInspectionDate(form.typeOfRfi)}
										        onChange={handleChange}
										        disabled={isEditMode && !isRescheduleAction}
										    />
										</div>

								
				
				                    <div className="form-field">
				                        <label>Time of Inspection<span className={styles.required}>*</span></label>
				                        <input
				                            type="time"
				                            name="inspectionTime"
				                            value={form.inspectionTime}
				                            onChange={handleChange}
				                            disabled={isEditMode && !isRescheduleAction}
				                        />
				                    </div>



                    <div className="form-field">
                        <label>RFI Description<span className={styles.required}>*</span></label>
                        <TagMultiSelect
                            options={rfiDescriptions.map((d, idx) => ({
                                key: getRfiDescriptionId(d, idx),
                                label: d.rfiDescription ?? d.rfi_description ?? d.description ?? d.name,
                            }))}
                            selectedKeys={selectedRfiDescriptions}
                            onToggle={handleRfiDescriptionToggle}
                            onClearAll={clearAllRfiDescriptions}
                            disabled={isEditMode && !isUpdateAction}
                            placeholder="Select RFI description(s)..."
                            emptyLabel="No descriptions available"
                        />
                    </div>

                    <div className="form-field">
                        <label>Enclosures<span className={styles.required}>*</span></label>
                        <TagMultiSelect
                            options={enclosures.map(e => ({
                                key: getEnclosureId(e),
                                label: getEnclosureLabel(e),
                            }))}
                            selectedKeys={selectedEnclosures}
                            onToggle={handleEnclosureToggle}
                            onClearAll={clearAllEnclosures}
                            disabled={isEditMode && !isUpdateAction}
                            placeholder="Select enclosures..."
                            emptyLabel={enclosures.length === 0 ? "No enclosures available." : "All enclosures selected"}
                        />
                    </div>

                </div>
                <div className="form-row">
                    <div className="form-field">
                        <label>Description<span className={styles.required}>*</span></label>
                        <textarea
                            rows={3}
                            name="description"
                            value={form.description}
                            onChange={handleChange}
                            disabled={isEditMode && !isUpdateAction}
                        />
                    </div>
                </div>

                <br />

                <div className={`dataTable table-responsive ${styles.tableWrapper}`}>
                    <table className="table table-bordered align-middle">
                        <thead>
                            <tr>
                                <th style={{ width: "80px" }}>S.No.</th>
                                <th style={{ width: "600px" }}>Material</th>
                                <th style={{ minWidth: "100px" }}>Inspection Quantity<span className={styles.required}>*</span></th>
                                <th style={{ minWidth: "100px" }}>Unit</th>
                            </tr>
                        </thead>
                        <tbody>	
                            {materialRows.length === 0 && (
                                <tr>
                                    <td colSpan={4} className="center-align">
                                        Select Material
                                    </td>
                                </tr>
                            )}
                            {materialRows.map((row, index) => (
                                <tr key={row.id}>
                                    <td>{index + 1}</td>
                                    <td>{row.materialName}</td>
                                    <td>
                                        <input
                                            type="number"
                                            className={styles.qtyInput}
                                            value={row.quantity}
                                            onChange={e => handleQtyChange(row.id, e.target.value)}
                                            disabled={isEditMode}
                                        />
                                    </td>
                                    <td>
                                        <input
                                            type="text"
                                            className={styles.unitInput}
                                            value={row.unit}
                                            onChange={e => handleUnitChange(row.id, e.target.value)}
                                            disabled={isEditMode}
                                        />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="form-post-buttons">
                    <button className="btn btn-primary" onClick={handleCreate} disabled={saving}>
                        {saving ? (isEditMode ? "Saving..." : "Creating...") : (isEditMode ? "Save Changes" : "Create")}
                    </button>
                    <button className="btn btn-white" onClick={handleCancel} disabled={saving}>
                        Cancel
                    </button>
                </div>

            </div>

        </div>
    );
}