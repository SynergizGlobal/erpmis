import React, { useEffect, useState, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import styles from "./QualitySafetyRFI.module.css";
import { API_BASE_URL } from "../../config";
import api from "../../api/axiosInstance";

// rfi_enclosure_master columns: id, action, encloser_name, check_list_title,
// rfi_category. Chip label prefers check_list_title, falls back to
// encloser_name (check_list_title is NULL for every current row).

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

function resolveStructureId(structures, selectedLabel) {
    if (!selectedLabel) return null;
    const match = structures.find(s => s.strip_chart_structure_id_fk === selectedLabel);
    const realId = match?.structure_id ?? match?.structureId ?? match?.real_structure_id;
    return realId !== undefined && realId !== null && realId !== "" ? String(realId) : null;
}

function getRepId(r) {
    return r?.userId == null ? "" : String(r.userId);
}

function getRepName(r) {
    return r?.userName ?? getRepId(r);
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


// Chip-style multi-select, styled inline.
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
                    gap: 6,
                    minHeight: 36,
                    padding: "4px 8px",
                    border: `1px solid ${open ? "#3b82f6" : "#cbd5e1"}`,
                    borderRadius: 6,
                    background: disabled ? "#f1f5f9" : "#fff",
                    cursor: disabled ? "not-allowed" : "text",
                    boxShadow: open ? "0 0 0 3px rgba(59,130,246,0.15)" : "none",
                }}
            >
                {selectedOptions.length === 0 && (
                    <span style={{ color: "#94a3b8", fontSize: 14, padding: "0 4px" }}>
                        {placeholder}
                    </span>
                )}
                {selectedOptions.map(opt => (
                    <span
                        key={opt.key}
                        style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                            background: "#e2e8f0",
                            color: "#1e293b",
                            borderRadius: 4,
                            padding: "3px 6px",
                            fontSize: 13,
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
                            style={{ cursor: disabled ? "not-allowed" : "pointer", fontWeight: "bold", lineHeight: 1 }}
                        >
                            ✕
                        </span>
                    </span>
                ))}

                <span style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8 }}>
                    {selectedOptions.length > 0 && !disabled && (
                        <span
                            role="button"
                            aria-label="Clear all"
                            onClick={e => {
                                e.stopPropagation();
                                onClearAll();
                            }}
                            style={{ cursor: "pointer", color: "#64748b", fontWeight: "bold" }}
                        >
                            ✕
                        </span>
                    )}
                    <span style={{ color: "#94a3b8", fontSize: 11 }}>▾</span>
                </span>
            </div>

            {open && !disabled && (
                <div
                    style={{
                        position: "absolute",
                        zIndex: 20,
                        top: "calc(100% + 4px)",
                        left: 0,
                        right: 0,
                        maxHeight: 220,
                        overflowY: "auto",
                        background: "#fff",
                        border: "1px solid #cbd5e1",
                        borderRadius: 6,
                        boxShadow: "0 6px 16px rgba(15,23,42,0.12)",
                    }}
                >
                    {remainingOptions.length === 0 && (
                        <div style={{ padding: "8px 10px", fontSize: 13, color: "#94a3b8" }}>
                            {emptyLabel || "No more options"}
                        </div>
                    )}
                    {remainingOptions.map(opt => (
                        <div
                            key={opt.key}
                            onClick={() => onToggle(opt.key)}
                            style={{ padding: "8px 10px", fontSize: 14, cursor: "pointer" }}
                            onMouseEnter={e => (e.currentTarget.style.background = "#f1f5f9")}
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

export default function QualitySafetyRFI() {

    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    // Only one combined endpoint (qualitySafetyRfi) exists now -- no
    // category needs to travel in the URL.
    const editingRfiId = searchParams.get("qualitysafetyrfiid");
    const isViewMode = searchParams.get("viewOnly") === "true" || searchParams.get("mode") === "view";
    const [isEditMode] = useState(!!editingRfiId);

    const [projects, setProjects] = useState([]);
    const [contracts, setContracts] = useState([]);
    const [structureTypes, setStructureTypes] = useState([]);
    const [structures, setStructures] = useState([]);
	const [qualitySafetyReps, setQualitySafetyReps] = useState([]);
	const [selectedContractId, setSelectedContractId] = useState("");
    const [selectedRfiDescriptions, setSelectedRfiDescriptions] = useState([]);
	
	const [rfiDescriptions, setRfiDescriptions] = useState([]);

    const [enclosures, setEnclosures] = useState([]);
    const [selectedEnclosures, setSelectedEnclosures] = useState([]);
	
	const [rfiIdentifier, setRfiIdentifier] = useState("");


    const [form, setForm] = useState({
        project: "",
        contract: "",
        structureType: "",
        structure: "",
        action: "Create",
        typeOfRfi: "",
        contractorRepresentative: "",
        dateOfSubmission: "",
        timeOfInspection: "",
        dateOfInspection: "",
        description: "",
    });

    const [saving, setSaving] = useState(false);

    const isUpdateAction = isEditMode && form.action === "Update";
    const isReassignAction = isEditMode && form.action === "Reassign";
    const isRescheduleAction = isEditMode && form.action === "Reschedule";
	
	
	
	
	useEffect(() => {
	    setSelectedContractId(form.contract || "");
	}, [form.contract]);

    const loadInitialData = () => {
        const params = { category: "QUALITY_OR_SAFETY" };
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
	    if (!selectedContractId) {
	        setQualitySafetyReps([]);
	        return;
	    }

	    api.get(`${API_BASE_URL}/rfi/api/quality-safety-representatives`, {
	        params: { contractId: selectedContractId },
	        withCredentials: true
	    })
	        .then(res => {
	            const list = Array.isArray(res.data)
	                ? res.data
	                : (res.data?.data || []);

	            setQualitySafetyReps(list);
	        })
	        .catch(error => {
	            console.error("Failed to load quality/safety representatives:", error);
	            setQualitySafetyReps([]);
	        });
	}, [selectedContractId]);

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
            params: { category: "QUALITY_OR_SAFETY", projectId },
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

    // Projects and contracts are loaded independently from the category-filtered
    // RFI APIs. The legacy project-specific contract endpoint is not used here.

    // Structure Types, scoped to the selected Contract.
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

    // Structures, scoped to Contract + Structure Type.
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

	// Enclosures are filtered by category and selected RFI descriptions.
	useEffect(() => {
	    const selectedDescriptionTexts = selectedRfiDescriptions
	        .map(id => {
	            const idx = rfiDescriptions.findIndex(
	                (d, i) => getRfiDescriptionId(d, i) === String(id)
	            );

	            if (idx < 0) return "";

	            const d = rfiDescriptions[idx];

	            return String(
	                d.rfiDescription ??
	                d.rfi_description ??
	                d.description ??
	                d.name ??
	                ""
	            ).trim();
	        })
	        .filter(Boolean);

	    if (selectedDescriptionTexts.length === 0) {
	        setEnclosures([]);
	        setSelectedEnclosures([]);
	        return;
	    }

	    const params = new URLSearchParams();
	    params.set("rfiCategory", "QUALITY_OR_SAFETY");

	    selectedDescriptionTexts.forEach(description => {
	        params.append("rfiDescription", description);
	    });

	    fetch(`${API_BASE_URL}/rfi/api/enclosures?${params.toString()}`, {
	        credentials: "include"
	    })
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

	            // Retain only selected enclosures returned by the filtered API.
	            setSelectedEnclosures(prev =>
	                prev.filter(id =>
	                    list.some(e => getEnclosureId(e) === String(id))
	                )
	            );
	        })
	        .catch(err => {
	            console.error(
	                "Error loading Quality/Safety enclosures:",
	                err
	            );
	            setEnclosures([]);
	            setSelectedEnclosures([]);
	        });
	}, [selectedRfiDescriptions, rfiDescriptions]);


	useEffect(() => {
	    fetch(`${API_BASE_URL}/rfi/api/rfi-descriptions-by-category?rfiCategory=QUALITY_OR_SAFETY`, { credentials: "include" })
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
	
	

	const [rfiStatus, setRfiStatus] = useState("");

	const [canCreateWork, setCanCreateWork] = useState(false);

	const [reopeningRfi, setReopeningRfi] = useState(false);
	
	
	
    useEffect(() => {
        if (!editingRfiId) return;

        api.get(`${API_BASE_URL}/rfi/api/qualityRfi/${editingRfiId}`, { withCredentials: true })
            .then(res => {
                const rfi = res.data;
                if (!rfi) return;

				setRfiIdentifier(rfi.rfi_Id ?? rfi.rfi_id ?? rfi.rfiId ?? "");
				
				// Get RFI status
				setRfiStatus(rfi.status || "");

                const enclosureIds = rfi.enclosuresList
                    ?? (rfi.enclosures ? rfi.enclosures.split(",") : []);

                setForm(prev => ({
                    ...prev,
                    project: rfi.project ?? "",
                    contract: rfi.contractId ?? "",
                    structureType: rfi.structureType ?? "",
                    structure: rfi.structure ?? "",
                    action: rfi.action ?? "Create",
                    typeOfRfi: rfi.typeOfRFI ?? "",
                    contractorRepresentative: rfi.userIdOfRepresentative ?? "",
                    dateOfSubmission: rfi.dateOfSubmission ?? "",
                    timeOfInspection: rfi.timeOfInspection ?? "",
                    dateOfInspection: rfi.dateOfInspection ?? "",
                    description: rfi.description ?? "",
                }));

                const rfiDescriptionIds = rfi.rfiDescriptionList
                    ?? (rfi.rfiDescription ? rfi.rfiDescription.split(",") : []);
                setSelectedRfiDescriptions(rfiDescriptionIds);
                setSelectedEnclosures(enclosureIds);
            })
            .catch(err => {
                console.error("Error loading Quality/Safety RFI for edit:", err);
                alert("Could not load this RFI for editing.");
            });
    }, [editingRfiId]);
	
	
	
	
	const checkWorkCreatePermission = async () => {
	    try {
	        const response = await api.get(
	            `${API_BASE_URL}/rfi/api/can-create`,
	            {
	                params: {
	                    rfiCategory: "QUALITY_OR_SAFETY"
	                },
	                withCredentials: true
	            }
	        );

	        setCanCreateWork(response.data?.canCreate === true);

	    } catch (error) {
	        setCanCreateWork(false);
	        console.error("QUALITY OR SAFETY RFI create permission check failed:", error);
	    }
	};

	useEffect(() => {
		if (!isViewMode) return;
	    checkWorkCreatePermission();
	}, [API_BASE_URL]);

	
	const handleReopenRfi = async (rfiId) => {
	    if (!rfiId) {
	        alert("RFI ID is missing.");
	        return;
	    }

	    if (!window.confirm(
	        "Are you sure you want to reopen this QUALITY OR SAFETY RFI and send it for DY_CE validation?"
	    )) {
	        return;
	    }

	    try {
	        setReopeningRfi(true);

	        const response = await api.post(
	            `${API_BASE_URL}/rfi/reopen/${rfiId}`,
	            {},
	            {
	                withCredentials: true
	            }
	        );

	        alert(response.data || "QUALITY OR SAFETY RFI reopened successfully.");

	        navigate("/rfi/quality-safety-list");

	    } catch (error) {
	        console.error("QUALITY OR SAFETY RFI reopen failed:", error);

	        alert(
	            error.response?.data ||
	            "Failed to reopen QUALITY OR SAFETY RFI."
	        );
	    } finally {
	        setReopeningRfi(false);
	    }
	};
	
	
    const handleRfiDescriptionToggle = (idStr) => {
        // Quality/Safety are mutually exclusive -- selecting one replaces
        // any previous selection instead of adding to it.
        setSelectedRfiDescriptions		(prev =>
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

    const handleChange = (field, value) => {
        setForm(prev => {
            const next = { ...prev, [field]: value };
            if (field === "project") {
                next.contract = "";
                next.contractorRepresentative = "";
                next.structureType = "";
                next.structure = "";
            }
            if (field === "structureType") {
                next.structure = "";
            }
            if (field === "contract") {
                next.structureType = "";
                next.structure = "";
            }
            return next;
        });
    };

    const resetForm = () => {
        setForm({
            project: "",
            contract: "",
            structureType: "",
            structure: "",
            action: "Create",
            typeOfRfi: "",
            contractorRepresentative: "",
            dateOfSubmission: "",
            timeOfInspection: "",
            dateOfInspection: "",
            description: "",
        });
        setSelectedRfiDescriptions([]);
        setSelectedEnclosures([]);
    };

    const handleCreate = async () => {
        if (isViewMode) return;

        // In edit mode, validate only fields relevant to the selected action.
        if (isEditMode) {
            if (!form.action || form.action === "Create") {
                alert("Please select Action.");
                return;
            }
            if (isUpdateAction &&
                (selectedRfiDescriptions.length === 0 ||
                 selectedEnclosures.length === 0 ||
                 !form.description.trim())) {
                alert("For Update, select RFI Description and Enclosures and enter Description.");
                return;
            }
            if (isReassignAction && !form.contractorRepresentative) {
                alert("Please select Contractor's Representative.");
                return;
            }
			if (isRescheduleAction) {

			    if (!form.typeOfRfi || !form.dateOfInspection || !form.timeOfInspection) {
			        alert("For Reschedule, select Type of RFI, Date of Inspection and Time of Inspection.");
			        return;
			    }

			    const today = new Date();
			    today.setHours(0, 0, 0, 0);

			    const selectedDate = new Date(form.dateOfInspection);
			    selectedDate.setHours(0, 0, 0, 0);

			    if (selectedDate < today) {
			        alert("Date of Inspection cannot be earlier than today.");
			        return;
			    }

			    const noticeError = getInspectionNoticeError(form.typeOfRfi, form.dateOfInspection, form.timeOfInspection);
			    if (noticeError) {
			        alert(noticeError);
			        return;
			    }
			}
        } else {
            if (!form.project || !form.contract) {
            alert("Please select Project and Contract");
            return;
        }
        if (!form.structureType) {
            alert("Please select Structure Type.");
            return;
        }
        if (!form.structure) {
            alert("Please select Structure.");
            return;
        }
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
        if (selectedRfiDescriptions.length === 0) {
            alert("Please select RFI Description (Quality or Safety).");
            return;
        }
        if (selectedEnclosures.length === 0) {
            alert("Please select at least one Enclosure.");
            return;
        }
        }

        const selectedId   = selectedRfiDescriptions[0];
        const selectedDesc = rfiDescriptions.find(
            d => getRfiDescriptionId(d, rfiDescriptions.indexOf(d)) === selectedId
        );
        const pickedLabel = (selectedDesc?.rfiDescription ?? selectedDesc?.description ?? selectedDesc?.name ?? "")
            .trim()
            .toLowerCase();

        const payload = {
            ...form,
            rfiDescriptions: selectedRfiDescriptions,
            enclosures: selectedEnclosures,
			structureId: resolveStructureId(structures, form.structure),
        };

        setSaving(true);
		try {
		    const response = isEditMode
		        ? await api.put(
		            `${API_BASE_URL}/rfi/api/qualityRfi/${editingRfiId}`,
		            payload,
		            { withCredentials: true }
		        )
		        : await api.post(
		            `${API_BASE_URL}/rfi/api/qualityRfi/create`,
		            payload,
		            { withCredentials: true }
		        );

		    const savedRfiId = response.data?.rfi_Id ?? response.data?.id;

		    alert(
		        savedRfiId
		            ? `${pickedLabel === "safety" ? "Safety" : "Quality"} RFI ${savedRfiId} ${isEditMode ? "updated" : "created"} successfully.`
		            : `${pickedLabel === "safety" ? "Safety" : "Quality"} RFI ${isEditMode ? "updated" : "created"} successfully.`
		    );

		    if (!isEditMode) {
		        resetForm();
		    }

		    navigate(-1);

		} catch (error) {
		    console.error("Quality/Safety RFI save error:", error);

		    alert(
		        error.response?.data?.message ||
		        error.response?.data ||
		        error.message ||
		        "Failed to save RFI. Please try again."
		    );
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
		        {isViewMode
		            ? `View Quality/Safety RFI${rfiIdentifier ? ` (${rfiIdentifier})` : ""}`
		            : isEditMode
		                ? `Edit Quality/Safety RFI (${rfiIdentifier})`
		                : "Quality/Safety RFI"}
		    </h2>
		</div>

            <div className="innerPage">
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

                {/* ── Row 1: Project / Contract / Structure Type ── */}
                <div className="form-row">

                    <div className="form-field">
                        <label>Project <span className={styles.required}>*</span></label>
                        <select
                            className="form-control"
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

                    <div className="form-field">
                        <label>Contract <span className={styles.required}>*</span></label>
                        <select
                            className="form-control"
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

                    <div className="form-field">
                        <label>Structure Type <span className={styles.required}>*</span></label>
                        <select
                            className="form-control"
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

                {/* ── Structure ── */}
                    <div className="form-field">
                        <label>Structure <span className={styles.required}>*</span></label>
                        <select
                            className="form-control"
                            value={form.structure}
                            onChange={e => handleChange("structure", e.target.value)}
                            disabled={isEditMode || !form.structureType}
                        >
                            <option value="">Select Structure...</option>
							{structures.map(s => (
							    <option key={s.strip_chart_structure_id_fk} value={s.structure_id ?? s.strip_chart_structure_id_fk}>
							        {s.strip_chart_structure_id_fk}
							    </option>
							))}
                        </select>
                    </div>

                {/* ── RFI Description (Quality / Safety) ── */}
				<div className="form-field">
				    <label>RFI Description</label>
				    <TagMultiSelect
				        options={rfiDescriptions.map((d, idx) => ({
				            key: getRfiDescriptionId(d, idx),
				            label: d.rfiDescription ?? d.description ?? d.name,
				        }))}
				        selectedKeys={selectedRfiDescriptions}
				        onToggle={handleRfiDescriptionToggle}
                        disabled={isEditMode && !isUpdateAction}
				        onClearAll={clearAllRfiDescriptions}
				        placeholder="Select RFI description(s)..."
				        emptyLabel="No descriptions available"
				    />
				</div>

				<div className="form-field">
				    <label>Enclosures</label>
				    <TagMultiSelect
				        options={enclosures.map(e => ({
				            key: getEnclosureId(e),
				            label: getEnclosureLabel(e),
				        }))}
				        selectedKeys={selectedEnclosures}
				        onToggle={handleEnclosureToggle}
                        disabled={isEditMode && !isUpdateAction}
				        onClearAll={clearAllEnclosures}
				        placeholder="Select enclosures..."
				        emptyLabel={enclosures.length === 0 ? "No enclosures available." : "All enclosures selected"}
				    />
				</div>

                {/* ── Action / Type of RFI / Contractor Representative -- matching Work RFI exactly ── */}

				<div className="form-field">
				    <label>Action <span className={styles.required}>*</span></label>

				    <select
				        className="form-control"
				        value={form.action}
				        onChange={e => handleChange("action", e.target.value)}
				        disabled={!isEditMode}
				    >
				        {!isEditMode && (
				            <option value="Create">Create</option>
				        )}

						{isEditMode && rfiStatus === "CANCELLED" && (
							<>
							<option value="">Select...</option>
						    <option value="Reschedule">Reschedule</option>
							</>
						)}

				        {isEditMode && rfiStatus !== "CANCELLED" && (
				            <>
							    <option value="">Select...</option>
				                <option value="Update">Update</option>
				                <option value="Reassign">Reassign</option>
								<option value="Reschedule">Reschedule</option>
				            </>
				        )}
				    </select>
				</div>

                    <div className="form-field">
                        <label>Type of RFI <span className={styles.required}>*</span></label>
                        <select
                            className="form-control"
                            value={form.typeOfRfi}
                            onChange={e => handleChange("typeOfRfi", e.target.value)}
                            disabled={isEditMode && !isRescheduleAction}
                        >
                            <option value="">Select...</option>
                            <option value="Regular RFI">Regular RFI</option>
                            <option value="Spot RFI">Spot RFI</option>
                        </select>
                    </div>

                    <div className="form-field">
                        <label>Name of Contractor's Representative <span className={styles.required}>*</span></label>
                        <select
                            className="form-control"
                            value={form.contractorRepresentative}
                            onChange={e => handleChange("contractorRepresentative", e.target.value)}
                            disabled={isEditMode && !isReassignAction}
                        >
                            <option value="">Select Representative...</option>
                            {qualitySafetyReps.map((r, idx) => (
                                <option key={getRepId(r) || `rep-${idx}`} value={getRepId(r)}>
                                    {getRepName(r)}
                                </option>
                            ))}
                        </select>
                    </div>


                {/* ── Date of Submission / Time / Date of Inspection ── */}

				<div className="form-field">
				    <label>Date of Submission of RFI <span className={styles.required}>*</span></label>
				    <input
				        className="form-control"
				        type="date"
				        value={form.dateOfSubmission || new Date().toISOString().split("T")[0]}
				        onChange={e => handleChange("dateOfSubmission", e.target.value)}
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
				        name="dateOfInspection"
				        value={form.dateOfInspection}
				        min={getMinInspectionDate(form.typeOfRfi)}
				        onChange={e => handleChange("dateOfInspection", e.target.value)}
                        disabled={isEditMode && !isRescheduleAction}
				    />
				</div>
					
					
					
					<div className="form-field">
					    <label>Time of Inspection <span className={styles.required}>*</span></label>
					    <input
					        className="form-control"
					        type="time"
					        value={form.timeOfInspection}
					        min={getMinInspectionTime(form.typeOfRfi, form.dateOfInspection)}
					        onChange={e => handleChange("timeOfInspection", e.target.value)}
                        disabled={isEditMode && !isRescheduleAction}
					    />
					</div>

                    <div className="form-field"></div>

                    <div className="form-field"></div>

                </div>

                {/* ── Description ── */}
                <div className="form-field">
                    <label>Description</label>
                    <textarea
                        className="form-control"
                        placeholder="Add Description"
                        value={form.description}
                        onChange={e => handleChange("description", e.target.value)}
                        disabled={isEditMode && !isUpdateAction}
                        rows={3}
                    />
                </div>

                </fieldset>

                {/* ── Actions ── */}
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
        </div>
    );
}