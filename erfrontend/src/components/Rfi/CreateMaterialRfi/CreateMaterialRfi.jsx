import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import styles from './CreateMaterialRfi.module.css';
import { API_BASE_URL } from "../../../config";
import api from "../../../api/axiosInstance";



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


function getMaterialId(m) {
    return m.materialCode || "";
}

function getMaterialLabel(m) {
    return m.materialName || "";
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

    const editingRfiId = searchParams.get("materialrfiid");
    const viewingRfiId = searchParams.get("materialrfiviewid");
    const rfiIdToLoad = editingRfiId || viewingRfiId;
    const isEditMode = !!editingRfiId;
    const isViewMode = !!viewingRfiId;

    const [projects, setProjects] = useState([]);
    const [contracts, setContracts] = useState([]);
    const [items, setItems] = useState([]);
    const [materialReps, setMaterialReps] = useState([]);

    const [materialOptions, setMaterialOptions] = useState([]);
    const [selectedTestIds, setSelectedTestIds] = useState([]);
    const [materialRows, setMaterialRows] = useState([]);

    const [loadingOptions, setLoadingOptions] = useState(true);
    const [optionsError, setOptionsError] = useState("");

    const [rfiDescriptions, setRfiDescriptions] = useState([]);
    const [selectedRfiDescriptions, setSelectedRfiDescriptions] = useState([]);

    const [enclosures, setEnclosures] = useState([]);
    const [selectedEnclosures, setSelectedEnclosures] = useState([]);

    const [locatingUser, setLocatingUser] = useState(false);
    const [rfiIdentifier, setRfiIdentifier] = useState("");
    const [testNameOptions, setTestNameOptions] = useState([]);

    const [selectedContractId, setSelectedContractId] = useState("");

    const [form, setForm] = useState({
        project: "",
        contract: "",
        material: "",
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

    useEffect(() => {
        setSelectedContractId(form.contract || "");
    }, [form.contract]);


    const loadInitialData = () => {
        const params = { category: "MATERIAL" };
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
        setLoadingOptions(true);
        setOptionsError("");
        loadInitialData();
        Promise.all([
            api.get(`${API_BASE_URL}/rfi/api/inspectionItems`, { withCredentials: true }).then(r => r.data).catch(() => []),
            api.get(`${API_BASE_URL}/rfi/api/inspectionTypes`, { withCredentials: true }).then(r => r.data).catch(() => []),
        ])
            .then(([itms, insTypes]) => {
                setItems(Array.isArray(itms) ? itms : []);
            })
            .catch(err => {
                console.error("Error loading Material RFI dropdown data:", err);
                setOptionsError("Could not load form options. Please refresh and try again.");
            })
            .finally(() => setLoadingOptions(false));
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
            params: { category: "MATERIAL", projectId },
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

    // Materials depend on the selected Item -- inspection_sub_category
    // filtered by item_id_fk + the "Materials check" category.
    useEffect(() => {
        // if (!form.item) {
        //     setMaterialOptions([]);
        //     setSelectedMaterials([]);
        //     setMaterialRows([]);
        //     return;
        // }
        api.get(`${API_BASE_URL}/material-receipt/dropdown-materials`).then(res => {
            setMaterialOptions(Array.isArray(res.data.data) ? res.data.data : []);
        }).catch(err => {
            console.error("Error loading materials for item:", err);
            setMaterialOptions([]);
        });
    }, []);

    useEffect(() => {
        setSelectedTestIds([]);
        if (form.material) {
            api.get(`${API_BASE_URL}/rfi/api/dropdown-test_name`, {
                params: { materialCode: form.material },
                withCredentials: true
            }).then(res => {
                console.log(res.data.data, "######testname");
                if (res?.data?.data) {
                    setTestNameOptions(Array.isArray(res.data.data) ? res.data.data : []);
                }
            }).catch(err => {
                console.error("Error loading materials for item:", err);
                setTestNameOptions([]);
            });
        } else {
            setTestNameOptions([]);
        }
    }, [form.material]);


    useEffect(() => {
        const selectedDescriptionTexts = selectedRfiDescriptions
            .map((id) => {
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

        // IMPORTANT:
        // During edit mode, descriptions may still be loading.
        // Do not clear saved enclosure selections while waiting.
        if (selectedDescriptionTexts.length === 0) {
            if (
                selectedRfiDescriptions.length > 0 &&
                rfiDescriptions.length === 0
            ) {
                return;
            }

            setEnclosures([]);
            setSelectedEnclosures([]);
            return;
        }

        const params = new URLSearchParams();
        params.set("rfiCategory", "MATERIAL");

        selectedDescriptionTexts.forEach((description) => {
            params.append("rfiDescription", description);
        });

        let cancelled = false;

        fetch(
            `${API_BASE_URL}/rfi/api/enclosures?${params.toString()}`,
            { credentials: "include" }
        )
            .then(async (response) => {
                if (!response.ok) {
                    const message = await response.text().catch(() => "");
                    throw new Error(`HTTP ${response.status}: ${message}`);
                }

                return response.json();
            })
            .then((data) => {
                if (cancelled) return;

                const list = Array.isArray(data) ? data : [];

                setEnclosures(list);

                // Preserve saved selections that exist in the loaded options.
                setSelectedEnclosures((prev) =>
                    prev.filter((id) =>
                        list.some(
                            (e) => getEnclosureId(e) === String(id)
                        )
                    )
                );
            })
            .catch((err) => {
                if (cancelled) return;

                console.error(
                    "Error loading Material RFI enclosures:",
                    err
                );

                setEnclosures([]);
            });

        return () => {
            cancelled = true;
        };
    }, [
        selectedRfiDescriptions,
        rfiDescriptions,
        API_BASE_URL
    ]);


    // Contractor representatives, same endpoint/pattern as Work RFI.

    useEffect(() => {
        if (!selectedContractId) {
            setMaterialReps([]);
            return;
        }

        api.get(`${API_BASE_URL}/rfi/api/material-representatives`, {
            params: { contractId: selectedContractId },
            withCredentials: true
        })
            .then(res => {
                const list = Array.isArray(res.data)
                    ? res.data
                    : (res.data?.data || []);

                setMaterialReps(list);
            })
            .catch(error => {
                console.error("Failed to load material representatives:", error);
                setMaterialReps([]);
            });
    }, [selectedContractId]);

    // Load RFI description options for the selected material.
    useEffect(() => {
        if (!form.material) {
            setRfiDescriptions([]);
            return;
        }

        const controller = new AbortController();
        setRfiDescriptions([]);

        const fetchDescriptions = async () => {
            try {
                const params = new URLSearchParams({
                    rfiCategory: "MATERIAL",
                    materialId: String(form.material),
                });
                const response = await fetch(
                    `${API_BASE_URL}/rfi/api/rfi-descriptions-by-category?${params.toString()}`,
                    { credentials: "include", signal: controller.signal }
                );

                if (!response.ok) {
                    const message = await response.text();
                    throw new Error(`HTTP ${response.status}: ${message}`);
                }

                const descriptions = await response.json();
                if (!controller.signal.aborted) {
                    setRfiDescriptions(Array.isArray(descriptions) ? descriptions : []);
                }
            } catch (error) {
                if (!controller.signal.aborted) {
                    console.error("Error loading Material RFI descriptions:", error);
                }
            }
        };

        fetchDescriptions();
        return () => controller.abort();
    }, [form.material]);



    const [rfiStatus, setRfiStatus] = useState("");

    const [canCreateWork, setCanCreateWork] = useState(false);

    const [reopeningRfi, setReopeningRfi] = useState(false);


    // Edit mode: fetch the existing RFI and pre-fill the form.
    useEffect(() => {
        if (!rfiIdToLoad) return;

        api.get(`${API_BASE_URL}/rfi/api/materialRfi/${rfiIdToLoad}`, { withCredentials: true })
            .then(res => {
                const rfi = res.data;
                if (!rfi) return;
                console.log({ rfi }, '***********EDIT***********');

                setRfiIdentifier(rfi.rfi_Id ?? rfi.rfi_id ?? rfi.rfiId ?? "");

                // Get RFI status
                setRfiStatus(rfi.status || "");


                const rfiDescriptionIds = (rfi.rfiDescriptionList
                    ?? (rfi.rfiDescription ? rfi.rfiDescription.split(",") : [])).map(String);

                // Prefill enclosure IDs
                const rawEnclosures =
                    rfi.enclosuresList ??
                    rfi.enclosures ??
                    [];

                const enclosureIds = (
                    Array.isArray(rawEnclosures)
                        ? rawEnclosures
                        : String(rawEnclosures).split(",")
                )
                    .map((id) => String(id).trim())
                    .filter(Boolean);

                console.log("Enclosure IDs from API:", enclosureIds);
                setSelectedEnclosures(enclosureIds);

                const materialIdsFromDto = Array.isArray(rfi.materialIds)
                    ? rfi.materialIds.map(String)
                    : typeof rfi.materialIds === "string"
                        ? rfi.materialIds.split(",").map(id => id.trim()).filter(Boolean)
                        : [];


                const savedMaterials = Array.isArray(rfi.materialsRfiList) ? rfi.materialsRfiList : [];
                const savedMaterial = savedMaterials[0];
                const materialCode = rfi.materialCode;
                setMaterialRows(materialCode ? [{
                    id: materialCode,
                    materialName: savedMaterial.materialName,
                    quantity: String(savedMaterial?.inspectionQuantity ?? ""),
                    unit: "",
                }] : []);
                setSelectedTestIds(rfi.testIds.split(',') || []);
                setForm(prev => ({
                    ...prev,
                    project: rfi.project ?? "",
                    contract: rfi.contractId ?? "",
                    material: materialCode,
                    batchNo: rfi.batchLotNo ?? "",
                    location: rfi.location ?? "",
                    action: rfi.action ?? "Create",
                    typeOfRfi: rfi.typeOfRFI ?? "",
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
                alert(isViewMode ? "Could not load this RFI for viewing." : "Could not load this RFI for editing.");
            });
    }, [rfiIdToLoad]);


    const checkWorkCreatePermission = async () => {
        try {
            const response = await api.get(
                `${API_BASE_URL}/rfi/api/can-create`,
                {
                    params: {
                        rfiCategory: "MATERIAL"
                    },
                    withCredentials: true
                }
            );

            setCanCreateWork(response.data?.canCreate === true);

        } catch (error) {
            setCanCreateWork(false);
            console.error("MATERIAL RFI create permission check failed:", error);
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
            "Are you sure you want to reopen this MATERIAL RFI and send it for DY_CE validation?"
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

            alert(response.data || "MATERIAL RFI reopened successfully.");

            navigate("/rfi/material-list");

        } catch (error) {
            console.error("MATERIAL RFI reopen failed:", error);

            alert(
                error.response?.data ||
                "Failed to reopen MATERIAL RFI."
            );
        } finally {
            setReopeningRfi(false);
        }
    };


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

    const handleTestToggle = (idStr) => {
        console.log({ idStr });
        setSelectedTestIds(prev =>
            prev.includes(idStr) ? prev.filter(id => id !== idStr) : [...prev, idStr]
        );
    };
    const clearAllTests = () => setSelectedTestIds([]);

    useEffect(() => {
        const id = form.material;
        if (!id) {
            setMaterialRows([]);
            return;
        }

        const material = materialOptions.find(option => getMaterialId(option) === id);
        setMaterialRows(prev => {
            const existing = prev.find(row => row.id === id);
            return [{
                id,
                materialName: (material && getMaterialLabel(material)) || existing?.materialName || id,
                quantity: existing?.quantity ?? "",
                unit: existing?.unit ?? "",
            }];
        });
    }, [form.material, materialOptions]);

    const handleChange = (e, value) => {
        // Supports both handleChange(event) and handleChange(name, value)
        if (typeof e === "string") {
            setForm(prev => ({
                ...prev,
                [e]: value,
                ...(e === "project" ? { contract: "", contractorRepresentative: "" } : {})
            }));
        } else {
            const { name, value } = e.target;

            setForm(prev => ({
                ...prev,
                [name]: value,
                ...(name === "project" ? { contract: "", contractorRepresentative: "" } : {})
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



    const resetForm = () => {
        setForm({
            project: "",
            contract: "",
            material: "",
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
        setSelectedTestIds([]);
        setMaterialRows([]);
        setSelectedRfiDescriptions([]);
        setSelectedEnclosures([]);
    };

    const handleCreate = async () => {
        // On an existing RFI, validate only the fields permitted by the selected Action.
        if (isViewMode) {
            return;
        }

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
            if (form.action === "Reschedule") {

                if (!form.inspectionDate || !form.inspectionTime) {
                    alert("Please select Date of Inspection and Time of Inspection.");
                    return;
                }

                const today = new Date();
                today.setHours(0, 0, 0, 0);

                const selectedDate = new Date(form.inspectionDate);
                selectedDate.setHours(0, 0, 0, 0);

                if (selectedDate < today) {
                    alert("Date of Inspection cannot be earlier than today.");
                    return;
                }

                const noticeError = getInspectionNoticeError(form.typeOfRfi, form.inspectionDate, form.inspectionTime);
                if (noticeError) {
                    alert(noticeError);
                    return;
                }
            }
        } else {
            if (!form.project || !form.contract) {
                alert("Please select Project and Contract.");
                return;
            }
            if (!form.material) {
                alert("Please select a Material.");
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
            const noticeError = getInspectionNoticeError(form.typeOfRfi, form.inspectionDate, form.inspectionTime);
            if (noticeError) {
                alert(noticeError);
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
            // if (selectedEnclosures.length === 0) {
            //     alert("Please select at least one Enclosure.");
            //     return;
            // }
            if (!form.description || !form.description.trim()) {
                alert("Please enter a Description.");
                return;
            }
        }


        const missingQty = materialRows.find(row => !row.quantity || String(row.quantity).trim() === "");
        if (missingQty) {
            alert(`Please enter Inspection Quantity for "${missingQty.materialName}".`);
            return;
        }
        console.log({ materialRows });

        const payload = {
            ...form,
            dateOfInspection: form.inspectionDate,
            timeOfInspection: form.inspectionTime,
            materials: materialRows.map(item => ({
                id: "",
                materialName: item.materialName,
                materialCode: item.id,
                quantity: item.quantity,
                unit: ""
            })),
            // materialIds: materialRows.map(row => row.id),
            rfiDescriptions: selectedRfiDescriptions,
            enclosures: selectedEnclosures,
            testIds: selectedTestIds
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

    console.log({ form }, '*************form*********');

    return (
        <div className="card">

            <div className="formHeading">
                <h2 className="center-align">
                    {isViewMode
                        ? `View Material RFI (${rfiIdentifier})`
                        : isEditMode
                            ? `Edit Material RFI (${rfiIdentifier})`
                            : "Material RFI"}
                </h2>
            </div>

            <div className="innerPage">
                <fieldset disabled={isViewMode} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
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
                                    <option key={p.projectId ?? p.project_id ?? p.id} value={p.projectId ?? p.project_id ?? p.id}>
                                        {p.projectName ?? p.project_name ?? p.name}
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
                                    <option key={c.contractId ?? c.contract_id ?? c.id} value={c.contractId ?? c.contract_id ?? c.id}>
                                        {c.contractName ?? c.contract_short_name ?? c.contract_name ?? c.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="form-field">
                            <label>
                                Material
                                <span className={styles.required}>*</span>
                            </label>
                            <select
                                name="material"
                                value={form.material}
                                onChange={handleChange}
                                disabled={loadingOptions || (isEditMode && !isUpdateAction)}
                            >
                                <option value="">Select</option>
                                {materialOptions.map(it => (
                                    <option
                                        key={it.materialCode}
                                        value={it.materialCode}
                                    >
                                        {it.materialName}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="form-field">
                            <label> Test Name</label>
                            <TagMultiSelect
                                options={testNameOptions.map((m) => ({
                                    key: m?.id?.toString(),
                                    label: m.testName,
                                }))}
                                selectedKeys={selectedTestIds}
                                onToggle={handleTestToggle}
                                onClearAll={clearAllTests}
                                placeholder="Select Test Name"
                                disabled={isViewMode || (isEditMode && !isUpdateAction)}
                            />
                        </div>



                        <div className="form-field">
                            <label>
                                Batch/Lot No.<span className={styles.required}>*</span>
                            </label>
                            <input
                                name="batchNo"
                                value={form.batchNo}
                                onChange={handleChange}
                                disabled={isViewMode || (isEditMode && !isUpdateAction)}
                            />
                        </div>

                        <div className="form-field">
                            <label>
                                Location{" "}
                                {locatingUser && (
                                    <span style={{ fontSize: 11, color: "#6b7280" }}>
                                        (locating...)
                                    </span>
                                )}
                            </label>
                            <input
                                name="location"
                                value={form.location}
                                onChange={handleChange}
                                placeholder="Location"
                                disabled={isViewMode || (isEditMode && !isUpdateAction)}
                            />
                        </div>



                        <div className="form-field">
                            <label>Action <span className={styles.required}>*</span></label>

                            <select
                                className="form-control"
                                value={form.action}
                                onChange={e => setForm(prev => ({
                                    ...prev,
                                    action: e.target.value
                                }))}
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
                                disabled={isViewMode || (isEditMode && !isRescheduleAction)}
                            >
                                <option value="">Select...</option>
                                <option value="Regular RFI">Regular RFI</option>
                                <option value="Spot RFI">Spot RFI</option>
                            </select>
                        </div>

                        <div className="form-field">
                            <label>
                                Name of Contractor's Representative
                                <span className={styles.required}>*</span>
                            </label>

                            <select
                                name="contractorRepresentative"
                                value={form.contractorRepresentative}
                                onChange={handleChange}
                                disabled={!form.contract || (isEditMode && !isReassignAction)}
                            >
                                <option value="">Select Representative...</option>

                                {materialReps.map((r, idx) => (
                                    <option
                                        key={getRepId(r) || `rep-${idx}`}
                                        value={getRepId(r)}
                                    >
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
                                disabled={isViewMode || (isEditMode && !isRescheduleAction)}
                            />
                        </div>



                        <div className="form-field">
                            <label>Time of Inspection<span className={styles.required}>*</span></label>
                            <input
                                type="time"
                                name="inspectionTime"
                                value={form.inspectionTime}
                                min={getMinInspectionTime(form.typeOfRfi, form.inspectionDate)}
                                onChange={handleChange}
                                disabled={isViewMode || (isEditMode && !isRescheduleAction)}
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
                                disabled={isViewMode || (isEditMode && !isUpdateAction)}
                                placeholder="Select RFI description(s)..."
                                emptyLabel="No descriptions available"
                            />
                        </div>

                        <div className="form-field">
                            <label>Enclosures</label>

                            <TagMultiSelect
                                options={enclosures.map((e) => ({
                                    key: String(getEnclosureId(e)),
                                    label: getEnclosureLabel(e),
                                }))}
                                selectedKeys={(selectedEnclosures || []).map(String)}
                                onToggle={handleEnclosureToggle}
                                onClearAll={clearAllEnclosures}
                                disabled={isViewMode || (isEditMode && !isUpdateAction)}
                                placeholder="Select enclosures..."
                                emptyLabel={
                                    enclosures.length === 0
                                        ? "No enclosures available."
                                        : "All enclosures selected"
                                }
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
                                disabled={isViewMode || (isEditMode && !isUpdateAction)}
                            />
                        </div>
                    </div>

                    <br />

                    <div className={`dataTable table-responsive ${styles.tableWrapper}`}>
                        <table className="table table-bordered align-middle">
                            <thead>
                                <tr>
                                    <th style={{ width: "80px" }}>S.No.</th>
                                    <th style={{ width: "60%" }}>Material</th>
                                    <th style={{ width: "30%", minWidth: "180px" }}>
                                        Inspection Quantity
                                        <span className={styles.required}>*</span>
                                    </th>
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
                                                disabled={isViewMode || (isEditMode && !isUpdateAction)}
                                            />
                                        </td>

                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                </fieldset>

                <div className="form-post-buttons">
                    {!isViewMode && (
                        <button className="btn btn-primary" onClick={handleCreate} disabled={saving}>
                            {saving ? (isEditMode ? "Saving..." : "Creating...") : (isEditMode ? "Save Changes" : "Create")}
                        </button>
                    )}
                    <button className="btn btn-white" onClick={handleCancel} disabled={saving}>
                        {isViewMode ? "Close" : "Cancel"}
                    </button>
                </div>

            </div>

        </div>
    );
}
