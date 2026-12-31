import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { API_BASE_URL } from "../../../config";
import api from "../../../api/axiosInstance";

function getMaterialsText(item, materialNameMap) {
    const rows = item.materialsRfiList;
    if (!Array.isArray(rows) || rows.length === 0) return "-";
    return rows
        .map(r => {
            const id = r.materialName ?? r.material_name;
            if (id === undefined || id === null) return null;
            return materialNameMap[id] ?? String(id);
        })
        .filter(Boolean)
        .join(", ");
}

function formatDate(value) {
    if (!value) return "-";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "-";
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const yyyy = d.getFullYear();
    return `${dd}-${mm}-${yyyy}`;
}

function formatDateTime(value) {
    if (!value) return "-";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "-";
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const yyyy = d.getFullYear();
    const hh = String(d.getHours()).padStart(2, "0");
    const min = String(d.getMinutes()).padStart(2, "0");
    return `${dd}-${mm}-${yyyy} ${hh}:${min}`;
}

const statusStyles = {
    CREATED: { background: "#e0f2fe", color: "#0369a1" },
    UPDATED: { background: "#e0e7ff", color: "#3730a3" },
    RESCHEDULED: { background: "#fef3c7", color: "#92400e" },
    REASSIGNED: { background: "#fef3c7", color: "#92400e" },
    CON_INSP_ONGOING: { background: "#fef9c3", color: "#854d0e" },
    INSPECTED_BY_CON: { background: "#dcfce7", color: "#166534" },
    UNDER_CON_RECTIFICATION: { background: "#fee2e2", color: "#991b1b" },
    AE_INSP_ONGOING: { background: "#fef9c3", color: "#854d0e" },
    INSPECTED_BY_AE: { background: "#dcfce7", color: "#166534" },
    VALIDATION_PENDING: { background: "#fef3c7", color: "#92400e" },
    UNDER_ENGG_RECTIFICATION: { background: "#fee2e2", color: "#991b1b" },
    INSPECTION_DONE: { background: "#dcfce7", color: "#166534" },
    CANCELLED: { background: "#f1f5f9", color: "#64748b" },
    DELETED: { background: "#f1f5f9", color: "#64748b" },
};

function StatusBadge({ status }) {
    const style = statusStyles[status] || { background: "#f1f5f9", color: "#334155" };
    return (
        <span
            style={{
                display: "inline-block",
                padding: "4px 12px",
                borderRadius: 999,
                fontSize: 11.5,
                fontWeight: 700,
                letterSpacing: 0.4,
                ...style,
            }}
        >
            {status || "-"}
        </span>
    );
}

function formatTextCell(value) {
    if (value == null || value === "") return "";

    return `="${String(value).replace(/"/g, '""')}"`;
}

function exportToCsv(rows, materialNameMap, itemNameMap) {
    const headers = [
        "RFI ID",
        "Project",
        "Item",
        "Material",
        "Batch/Lot No.",
        "Location",
        "Assigned Contractor",
        "Raised Date",
        "Scheduled On",
        "Contractor Submitted On",
        "Status",
    ];

    const csvRows = rows.map((item) => [
        formatTextCell(item.rfiId ?? item.rfi_Id),
        formatTextCell(item.projectName ?? item.project),
        formatTextCell(
            item.item != null
                ? itemNameMap?.[item.item] ?? item.item
                : ""
        ),
        formatTextCell(
            item.materialName ??
            item.material ??
            getMaterialsText(item, materialNameMap)
        ),
        formatTextCell(item.batchLotNo),
        formatTextCell(item.location),
        formatTextCell(item.nameOfRepresentative),

        // Date columns: no text conversion
        item.dateOfSubmission ?? item.createdAt ?? "",
        [
            item.dateOfInspection ?? "",
            item.timeOfInspection ?? "",
        ].filter(Boolean).join(" "),
        item.contractorSubmittedOn ??
        item.contractor_submitted_date ??
        "",

        formatTextCell(item.rfiStatus ?? item.status),
    ]);

    const escapeCell = (value) => {
        const str = String(value ?? "");
        return /[",\r\n]/.test(str)
            ? `"${str.replace(/"/g, '""')}"`
            : str;
    };

    const csvContent =
        "\uFEFF" +
        [headers, ...csvRows]
            .map((row) => row.map(escapeCell).join(","))
            .join("\r\n");

    const blob = new Blob([csvContent], {
        type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `material-rfi-list-${formatDate(new Date())}.csv`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function MaterialRFIList() {
    const navigate = useNavigate();

    const [rfis, setRfis] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [entriesPerPage, setEntriesPerPage] = useState(5);
    const [currentPage, setCurrentPage] = useState(1);
    const [searchTerm, setSearchTerm] = useState("");
    const [materialNameMap, setMaterialNameMap] = useState({});
    const [itemNameMap, setItemNameMap] = useState({});

    const [canCreateMaterial, setCanCreateMaterial] = useState(false);
    const [viewOnlyByPermission, setViewOnlyByPermission] = useState(null);

    const checkCategoryViewOnlyPermission = async () => {
        try {
            const response = await api.get(
                `${API_BASE_URL}/rfi/api/category-view-only`,
                { params: { rfiCategory: "MATERIAL" }, withCredentials: true }
            );
            setViewOnlyByPermission(response.data?.viewOnly === true);
        } catch (error) {
            // Keep the UI read-only if permission verification fails.
            console.error("MATERIAL view-only permission check failed:", error);
        }
    };



    const checkCreatePermission = async (category, setPermission) => {
        try {
            const response = await api.get(
                `${API_BASE_URL}/rfi/api/can-create`,
                {
                    params: {
                        rfiCategory: category
                    },
                    withCredentials: true
                }
            );

            setPermission(response.data?.canCreate === true);
        } catch (error) {
            setPermission(false);
            console.error(
                `${category} create permission check failed:`,
                error
            );
        }
    };

    const checkMaterialCreatePermission = () =>
        checkCreatePermission("MATERIAL", setCanCreateMaterial);


    const addButtonStyle = {
        display: "flex",
        alignItems: "center",
        gap: 7,
        background: "linear-gradient(135deg, #4338ca, #4f46e5)",
        color: "#fff",
        border: "none",
        borderRadius: 8,
        padding: "9px 18px",
        fontWeight: 700,
        fontSize: 13.5,
        cursor: "pointer",
        boxShadow: "0 2px 6px rgba(67,56,202,0.3)"
    };


    useEffect(() => {
        checkMaterialCreatePermission();
        checkCategoryViewOnlyPermission();
    }, []);

    useEffect(() => {
        api.get(`${API_BASE_URL}/rfi/api/inspectionItems`, { withCredentials: true })
            .then(res => {
                const map = {};
                (Array.isArray(res.data) ? res.data : []).forEach(it => {
                    const id = it.itemId ?? it.item_id;
                    const name = it.itemName ?? it.item_name;
                    if (id !== undefined && id !== null) map[id] = name;
                });
                setItemNameMap(map);
            })
            .catch(err => console.error("Error loading item names:", err));
    }, []);

    const fetchRfis = () => {
        setLoading(true);
        setError("");
        api
            .get(`${API_BASE_URL}/rfi/api/materialRfi/list`, { withCredentials: true })
            .then(res => {

                console.log("Material RFI list response:", res.data);
                const list = Array.isArray(res.data) ? res.data : [];
                setRfis(list);
                fetchMaterialNames(list);
            })
            .catch(err => {
                console.error("Error fetching Material RFI list:", err);
                setError("Could not load Material RFIs. Please try again.");
                setRfis([]);
            })
            .finally(() => setLoading(false));
    };

    // Collect every unique material id referenced across the whole list,
    // then resolve them all to real names in one batch call.
    const fetchMaterialNames = (list) => {
        const ids = new Set();
        list.forEach(item => {
            const rows = item.materialsRfiList;
            if (Array.isArray(rows)) {
                rows.forEach(r => {
                    const id = r.materialName ?? r.material_name;
                    if (id !== undefined && id !== null) ids.add(id);
                });
            }
        });
        if (ids.size === 0) return;

        api
            .get(`${API_BASE_URL}/rfi/api/materialsByIds`, {
                params: { ids: Array.from(ids).join(",") },
                withCredentials: true,
            })
            .then(res => {
                const map = {};
                (Array.isArray(res.data) ? res.data : []).forEach(m => {
                    const id = m.subCategoryId ?? m.sub_category_id;
                    const name = m.subCategoryName ?? m.sub_category_name;
                    if (id !== undefined && id !== null) map[id] = name;
                });
                setMaterialNameMap(map);
            })
            .catch(err => {
                console.error("Error resolving material names:", err);
            });
    };

    useEffect(() => {
        fetchRfis();
    }, []);

    const filtered = rfis.filter((item) => {
        const term = searchTerm.trim().toLowerCase();

        if (!term) return true;

        // Search every field in the API response
        return Object.entries(item).some(([key, value]) => {
            if (value === null || value === undefined) return false;

            // Convert arrays and objects into searchable text
            const searchableValue =
                typeof value === "object"
                    ? JSON.stringify(value)
                    : String(value);

            if (searchableValue.toLowerCase().includes(term)) {
                return true;
            }

            // Also search resolved names for item and material IDs
            if (
                key === "item" &&
                String(itemNameMap[value] ?? "").toLowerCase().includes(term)
            ) {
                return true;
            }

            if (
                key === "material" &&
                getMaterialsText(item, materialNameMap)
                    ?.toLowerCase()
                    .includes(term)
            ) {
                return true;
            }

            return false;
        });
    });

    const totalPages = Math.max(1, Math.ceil(filtered.length / entriesPerPage));
    const startIndex = (currentPage - 1) * entriesPerPage;
    const endIndex = startIndex + entriesPerPage;
    const paginatedData = filtered.slice(startIndex, endIndex);

    const EDITABLE_RFI_STATUSES = new Set([
        "CREATED",
        "UPDATED",
        "RESCHEDULED",
        "REASSIGNED",
        "CANCELLED",
    ]);

    const handleEdit = (id) => {
        if (viewOnlyByPermission !== false) {
            handleView(id);
            return;
        }
        navigate(`/rfi/create-material?materialrfiid=${id}`);
    };

    const handleView = (id) => {
        navigate(`/rfi/create-material?materialrfiviewid=${id}`);
    };

    const [showDeletePopup, setShowDeletePopup] = useState(false);
    const [deleteReason, setDeleteReason] = useState("");
    const [selectedDeleteRow, setSelectedDeleteRow] = useState(null);
    const [deleteLoading, setDeleteLoading] = useState(false);


    const handleDelete = (rowObj) => {
        setSelectedDeleteRow(rowObj);
        setDeleteReason("");
        setShowDeletePopup(true);
    };

    const closeDeletePopup = () => {
        setShowDeletePopup(false);
        setDeleteReason("");
        setSelectedDeleteRow(null);
    };


    const confirmDelete = async () => {
        if (!deleteReason.trim()) {
            alert("Please enter reason for delete");
            return;
        }

        try {
            setDeleteLoading(true);

            const deleteId = selectedDeleteRow?.id ?? selectedDeleteRow?.rfiId;

            if (deleteId === undefined || deleteId === null) {
                alert("Unable to identify the selected RFI.");
                return;
            }

            const url = `${API_BASE_URL}/rfi/delete`;

            const res = await fetch(url, {
                method: "DELETE",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    id: deleteId,
                    description: deleteReason,
                }),
            });

            const msg = await res.text();

            if (!res.ok) {
                alert(msg || "Delete failed");
                return;
            }

            alert(msg);
            fetchRfis();

            closeDeletePopup();
        } catch (err) {
            console.error(err);
            alert("Something went wrong! Please try after some time.");
        } finally {
            setDeleteLoading(false);
        }
    };



    const deleteModalContent = (
        <div
            onClick={closeDeletePopup}
            style={{
                position: "fixed",
                inset: 0,
                backgroundColor: "rgba(15, 23, 42, 0.60)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "20px",
                zIndex: 9999,
                backdropFilter: "blur(3px)",
            }}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                style={{
                    width: "100%",
                    maxWidth: "440px",
                    backgroundColor: "#ffffff",
                    borderRadius: "14px",
                    padding: "26px",
                    boxSizing: "border-box",
                    boxShadow: "0 20px 60px rgba(0, 0, 0, 0.25)",
                    border: "1px solid #e5e7eb",
                }}
            >
                {/* Popup heading */}
                <div
                    style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "12px",
                        marginBottom: "20px",
                    }}
                >
                    <div
                        style={{
                            width: "42px",
                            height: "42px",
                            borderRadius: "50%",
                            backgroundColor: "#fee2e2",
                            color: "#b91c1c",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: "22px",
                            fontWeight: 700,
                            flexShrink: 0,
                        }}
                    >
                        !
                    </div>

                    <div>
                        <h2
                            style={{
                                margin: 0,
                                fontSize: "20px",
                                fontWeight: 700,
                                color: "#111827",
                            }}
                        >
                            Delete RFI
                        </h2>

                        <p
                            style={{
                                margin: "5px 0 0",
                                fontSize: "13px",
                                color: "#6b7280",
                                lineHeight: 1.5,
                            }}
                        >
                            Please provide a reason before deleting this RFI.
                        </p>
                    </div>
                </div>

                {/* Reason textarea */}
                <label
                    htmlFor="deleteReason"
                    style={{
                        display: "block",
                        marginBottom: "8px",
                        fontSize: "13px",
                        fontWeight: 600,
                        color: "#374151",
                    }}
                >
                    Reason for deletion <span style={{ color: "#dc2626" }}>*</span>
                </label>

                <textarea
                    id="deleteReason"
                    value={deleteReason}
                    onChange={(e) => setDeleteReason(e.target.value)}
                    rows={4}
                    maxLength={500}
                    placeholder="Enter the reason for deleting this RFI..."
                    disabled={deleteLoading}
                    style={{
                        display: "block",
                        width: "100%",
                        minHeight: "110px",
                        padding: "12px 14px",
                        boxSizing: "border-box",
                        border: "1px solid #d1d5db",
                        borderRadius: "8px",
                        backgroundColor: deleteLoading ? "#f3f4f6" : "#ffffff",
                        color: "#111827",
                        fontSize: "14px",
                        lineHeight: 1.6,
                        outline: "none",
                        resize: "vertical",
                        fontFamily: "inherit",
                        transition: "border-color 0.2s, box-shadow 0.2s",
                        cursor: deleteLoading ? "not-allowed" : "text",
                    }}
                    onFocus={(e) => {
                        e.target.style.borderColor = "#4f46e5";
                        e.target.style.boxShadow = "0 0 0 3px rgba(79, 70, 229, 0.12)";
                    }}
                    onBlur={(e) => {
                        e.target.style.borderColor = "#d1d5db";
                        e.target.style.boxShadow = "none";
                    }}
                />

                <div
                    style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "12px",
                        marginTop: "8px",
                        fontSize: "12px",
                        color: "#9ca3af",
                    }}
                >
                    <span>Required field</span>
                    <span>{deleteReason.length}/500</span>
                </div>

                {/* Action buttons */}
                <div
                    style={{
                        display: "flex",
                        justifyContent: "flex-end",
                        alignItems: "center",
                        gap: "10px",
                        marginTop: "24px",
                        paddingTop: "18px",
                        borderTop: "1px solid #f3f4f6",
                    }}
                >
                    {/* Close button */}
                    <button
                        type="button"
                        onClick={closeDeletePopup}
                        disabled={deleteLoading}
                        style={{
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            minWidth: "95px",
                            padding: "10px 18px",
                            border: "1px solid #d1d5db",
                            borderRadius: "8px",
                            backgroundColor: "#ffffff",
                            color: "#374151",
                            fontSize: "13px",
                            fontWeight: 600,
                            cursor: deleteLoading ? "not-allowed" : "pointer",
                            opacity: deleteLoading ? 0.6 : 1,
                            transition: "background-color 0.2s, border-color 0.2s",
                        }}
                        onMouseEnter={(e) => {
                            if (!deleteLoading) {
                                e.currentTarget.style.backgroundColor = "#f3f4f6";
                                e.currentTarget.style.borderColor = "#9ca3af";
                            }
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = "#ffffff";
                            e.currentTarget.style.borderColor = "#d1d5db";
                        }}
                    >
                        Close
                    </button>

                    {/* Confirm Delete button */}
                    <button
                        type="button"
                        onClick={confirmDelete}
                        disabled={deleteLoading || !deleteReason.trim()}
                        style={{
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "8px",
                            minWidth: "135px",
                            padding: "10px 18px",
                            border: "1px solid transparent",
                            borderRadius: "8px",
                            backgroundColor:
                                deleteLoading || !deleteReason.trim()
                                    ? "#fca5a5"
                                    : "#dc2626",
                            color: "#ffffff",
                            fontSize: "13px",
                            fontWeight: 700,
                            cursor:
                                deleteLoading || !deleteReason.trim()
                                    ? "not-allowed"
                                    : "pointer",
                            boxShadow:
                                deleteLoading || !deleteReason.trim()
                                    ? "none"
                                    : "0 2px 5px rgba(220, 38, 38, 0.2)",
                            transition: "background-color 0.2s, box-shadow 0.2s",
                        }}
                        onMouseEnter={(e) => {
                            if (!deleteLoading && deleteReason.trim()) {
                                e.currentTarget.style.backgroundColor = "#b91c1c";
                                e.currentTarget.style.boxShadow =
                                    "0 4px 10px rgba(220, 38, 38, 0.25)";
                            }
                        }}
                        onMouseLeave={(e) => {
                            if (!deleteLoading && deleteReason.trim()) {
                                e.currentTarget.style.backgroundColor = "#dc2626";
                                e.currentTarget.style.boxShadow =
                                    "0 2px 5px rgba(220, 38, 38, 0.2)";
                            }
                        }}
                    >
                        {deleteLoading ? (
                            <>
                                <span
                                    style={{
                                        width: "13px",
                                        height: "13px",
                                        border: "2px solid rgba(255,255,255,0.4)",
                                        borderTopColor: "#ffffff",
                                        borderRadius: "50%",
                                        display: "inline-block",
                                        animation: "deleteSpin 0.7s linear infinite",
                                    }}
                                />
                                Deleting...
                            </>
                        ) : (
                            "Confirm Delete"
                        )}
                    </button>
                </div>
            </div>

            {/* Inline spinner animation */}
            <style>
                {`
                @keyframes deleteSpin {
                    to {
                        transform: rotate(360deg);
                    }
                }
            `}
            </style>
        </div>
    );








    const columns = [
        "RFI ID", "Project", "Material", "Batch/Lot No.", "Location",
        "Assigned Contractor", "Raised Date", "Scheduled On",
        "Contractor Submitted On", "Status", "Actions",
    ];

    return (
        <div style={{ padding: "28px 32px", background: "#f6f7fb", minHeight: "100%" }}>
            <div
                style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 22,
                }}
            >
                <div
                    style={{
                        width: "100%",
                        display: "flex",
                        justifyContent: "center",
                        alignItems: "center",
                        marginBottom: 22,
                    }}
                >
                    <h2
                        style={{
                            margin: 0,
                            width: "100%",
                            fontSize: 22,
                            fontWeight: 800,
                            color: "#111827",
                            letterSpacing: -0.3,
                            textAlign: "center",
                            textTransform: "uppercase",
                        }}
                    >
                        Material RFI
                    </h2>
                    <p style={{ margin: "4px 0 0", fontSize: 13, color: "#6b7280" }}>
                        {filtered.length} {filtered.length === 1 ? "record" : "records"} total
                    </p>
                </div>
                <div style={{ display: "flex", gap: 10 }}>
                    <button
                        onClick={() => exportToCsv(filtered, materialNameMap, itemNameMap)}
                        disabled={filtered.length === 0}
                        style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 7,
                            background: "#fff",
                            color: "#374151",
                            border: "1.5px solid #d6dae3",
                            borderRadius: 8,
                            padding: "9px 16px",
                            fontWeight: 600,
                            fontSize: 13.5,
                            cursor: filtered.length === 0 ? "not-allowed" : "pointer",
                            opacity: filtered.length === 0 ? 0.5 : 1,
                        }}
                    >
                        <span style={{ fontSize: 15 }}>⬇</span> Export
                    </button>
                    {canCreateMaterial && (
                        <button
                            type="button"
                            onClick={() => navigate("/rfi/create-material")}
                            style={addButtonStyle}
                        >
                            <span style={{ fontSize: 16, lineHeight: 1 }}>+</span>
                            Add
                        </button>
                    )}
                </div>
            </div>

            <div
                style={{
                    background: "#fff",
                    border: "1px solid #e5e7eb",
                    borderRadius: 14,
                    boxShadow: "0 1px 3px rgba(15,23,42,0.05)",
                    overflow: "hidden",
                }}
            >
                <div
                    style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "18px 20px",
                        borderBottom: "1px solid #eef0f3",
                        flexWrap: "wrap",
                        gap: 12,
                    }}
                >
                    <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13.5, color: "#4b5563" }}>
                        Show
                        <select
                            value={entriesPerPage}
                            onChange={e => {
                                setEntriesPerPage(Number(e.target.value));
                                setCurrentPage(1);
                            }}
                            style={{
                                padding: "6px 10px",
                                borderRadius: 7,
                                border: "1.5px solid #d6dae3",
                                fontSize: 13.5,
                                color: "#111827",
                                background: "#fff",
                                cursor: "pointer",
                            }}
                        >
                            <option value={5}>5</option>
                            <option value={10}>10</option>
                            <option value={25}>25</option>
                            <option value={50}>50</option>
                        </select>
                        entries
                    </div>

                    <div style={{ position: "relative" }}>
                        <span
                            style={{
                                position: "absolute",
                                left: 12,
                                top: "50%",
                                transform: "translateY(-50%)",
                                color: "#9ca3af",
                                fontSize: 14,
                                pointerEvents: "none",
                            }}
                        >
                            🔍
                        </span>
                        <input
                            type="text"
                            placeholder="Search RFI..."
                            value={searchTerm}
                            onChange={e => {
                                setSearchTerm(e.target.value);
                                setCurrentPage(1);
                            }}
                            style={{
                                padding: "9px 14px 9px 34px",
                                borderRadius: 8,
                                border: "1.5px solid #d6dae3",
                                minWidth: 260,
                                fontSize: 13.5,
                                outline: "none",
                                transition: "border-color 0.15s ease, box-shadow 0.15s ease",
                            }}
                            onFocus={e => {
                                e.target.style.borderColor = "#4f46e5";
                                e.target.style.boxShadow = "0 0 0 3px rgba(79,70,229,0.12)";
                            }}
                            onBlur={e => {
                                e.target.style.borderColor = "#d6dae3";
                                e.target.style.boxShadow = "none";
                            }}
                        />
                    </div>
                </div>

                {error && (
                    <div style={{ color: "#b91c1c", padding: "14px 20px", fontSize: 13.5, background: "#fef2f2" }}>
                        {error}{" "}
                        <button
                            onClick={fetchRfis}
                            style={{
                                marginLeft: 8,
                                color: "#b91c1c",
                                fontWeight: 700,
                                background: "none",
                                border: "none",
                                textDecoration: "underline",
                                cursor: "pointer",
                            }}
                        >
                            Retry
                        </button>
                    </div>
                )}

                <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
                        <thead>
                            <tr style={{ background: "#0f2f5c" }}>
                                {columns.map(col => (
                                    <th
                                        key={col}
                                        style={{
                                            padding: "13px 16px",
                                            color: "#e0e7ff",
                                            fontWeight: 700,
                                            fontSize: 11.5,
                                            letterSpacing: 0.5,
                                            textTransform: "uppercase",
                                            textAlign: "left",
                                            whiteSpace: "nowrap",
                                        }}
                                    >
                                        {col}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {loading && (
                                <tr>
                                    <td
                                        colSpan={columns.length}
                                        style={{
                                            textAlign: "center",
                                            padding: 40,
                                            color: "#9ca3af",
                                        }}
                                    >
                                        Loading...
                                    </td>
                                </tr>
                            )}

                            {!loading && paginatedData.length === 0 && (
                                <tr>
                                    <td
                                        colSpan={columns.length}
                                        style={{
                                            textAlign: "center",
                                            padding: 40,
                                            color: "#9ca3af",
                                        }}
                                    >
                                        No Material RFIs found.
                                    </td>
                                </tr>
                            )}

                            {!loading &&
                                paginatedData.map((item, idx) => (
                                    <tr
                                        key={item.id ?? item.rfiId ?? idx}
                                        style={{
                                            background:
                                                idx % 2 === 0 ? "#ffffff" : "#f9fafc",
                                            borderBottom: "1px solid #f0f1f4",
                                            transition: "background 0.1s ease",
                                        }}
                                        onMouseEnter={(e) =>
                                            (e.currentTarget.style.background = "#eef2ff")
                                        }
                                        onMouseLeave={(e) =>
                                        (e.currentTarget.style.background =
                                            idx % 2 === 0
                                                ? "#ffffff"
                                                : "#f9fafc")
                                        }
                                    >
                                        {/* RFI ID */}
                                        <td
                                            style={{
                                                padding: "12px 16px",
                                                color: "#4338ca",
                                                fontWeight: 700,
                                            }}
                                        >
                                            {item.rfiId ?? "-"}
                                        </td>

                                        {/* PROJECT */}
                                        <td
                                            style={{
                                                padding: "12px 16px",
                                                color: "#1f2937",
                                            }}
                                        >
                                            {item.projectName ?? "-"}
                                        </td>



                                        {/* MATERIAL */}
                                        <td
                                            style={{
                                                padding: "12px 16px",
                                                color: "#1f2937",
                                            }}
                                        >
                                            {item.material ?? "-"}
                                        </td>

                                        {/* BATCH / LOT NO */}
                                        <td
                                            style={{
                                                padding: "12px 16px",
                                                color: "#1f2937",
                                            }}
                                        >
                                            {item.batchLotNo ?? "-"}
                                        </td>

                                        {/* LOCATION */}
                                        <td
                                            style={{
                                                padding: "12px 16px",
                                                color: "#1f2937",
                                            }}
                                        >
                                            {item.location ?? "-"}
                                        </td>

                                        {/* ASSIGNED CONTRACTOR */}
                                        <td
                                            style={{
                                                padding: "12px 16px",
                                                color: "#1f2937",
                                            }}
                                        >
                                            {item.nameOfRepresentative ?? "-"}
                                        </td>

                                        {/* RAISED DATE */}
                                        <td
                                            style={{
                                                padding: "12px 16px",
                                                color: "#6b7280",
                                            }}
                                        >
                                            {item.dateOfSubmission ?? "-"}
                                        </td>

                                        {/* SCHEDULED ON */}
                                        <td
                                            style={{
                                                padding: "12px 16px",
                                                color: "#6b7280",
                                            }}
                                        >
                                            {item.dateOfInspection
                                                ? `${item.dateOfInspection}${item.timeOfInspection
                                                    ? ` ${item.timeOfInspection}`
                                                    : ""
                                                }`
                                                : "-"}
                                        </td>

                                        {/* CONTRACTOR SUBMITTED ON */}
                                        <td
                                            style={{
                                                padding: "12px 16px",
                                                color: "#6b7280",
                                            }}
                                        >
                                            {item.contractorSubmittedOn ?? "-"}
                                        </td>

                                        {/* STATUS */}
                                        <td style={{ padding: "12px 16px" }}>
                                            <StatusBadge status={item.rfiStatus} />
                                        </td>

                                        {/* ACTIONS */}
                                        <td
                                            style={{
                                                padding: "12px 16px",
                                                whiteSpace: "nowrap",
                                            }}
                                        >
                                            {viewOnlyByPermission === false && EDITABLE_RFI_STATUSES.has(String(item.rfiStatus ?? item.status ?? "").trim().toUpperCase()) ? (
                                                <button
                                                    onClick={() => handleEdit(item.id)}
                                                    style={{ background: "#ecfdf5", color: "#047857", border: "1px solid #a7f3d0", borderRadius: 6, padding: "5px 13px", marginRight: 6, fontWeight: 600, fontSize: 12.5, cursor: "pointer" }}
                                                >Edit</button>
                                            ) : (
                                                <button
                                                    onClick={() => handleView(item.id)}
                                                    style={{ background: "#eff6ff", color: "#1d4ed8", border: "1px solid #bfdbfe", borderRadius: 6, padding: "5px 13px", marginRight: 6, fontWeight: 600, fontSize: 12.5, cursor: "pointer" }}
                                                >View</button>
                                            )}

                                            {viewOnlyByPermission === false && (<button
                                                onClick={() => handleDelete(item)}
                                                style={{
                                                    background: "#fef2f2",
                                                    color: "#b91c1c",
                                                    border: "1px solid #fecaca",
                                                    borderRadius: 6,
                                                    padding: "5px 13px",
                                                    fontWeight: 600,
                                                    fontSize: 12.5,
                                                    cursor: "pointer",
                                                }}
                                            >
                                                Delete
                                            </button>)}
                                        </td>
                                    </tr>
                                ))}
                        </tbody>
                    </table>
                </div>

                <div
                    style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "16px 20px",
                        borderTop: "1px solid #eef0f3",
                        flexWrap: "wrap",
                        gap: 10,
                    }}
                >
                    <div style={{ fontSize: 13, color: "#6b7280" }}>
                        Showing {filtered.length === 0 ? 0 : startIndex + 1} to {Math.min(endIndex, filtered.length)} of{" "}
                        {filtered.length} entries
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <button
                            disabled={currentPage === 1}
                            onClick={() => setCurrentPage(p => p - 1)}
                            style={{
                                padding: "6px 14px",
                                borderRadius: 7,
                                border: "1.5px solid #d6dae3",
                                background: "#fff",
                                color: currentPage === 1 ? "#c1c5cd" : "#374151",
                                fontWeight: 600,
                                fontSize: 13,
                                cursor: currentPage === 1 ? "not-allowed" : "pointer",
                            }}
                        >
                            ‹ Prev
                        </button>
                        <span
                            style={{
                                padding: "6px 14px",
                                borderRadius: 7,
                                background: "#eef2ff",
                                color: "#4338ca",
                                fontWeight: 700,
                                fontSize: 13,
                            }}
                        >
                            Page {currentPage} of {totalPages}
                        </span>
                        <button
                            disabled={currentPage === totalPages}
                            onClick={() => setCurrentPage(p => p + 1)}
                            style={{
                                padding: "6px 14px",
                                borderRadius: 7,
                                border: "1.5px solid #d6dae3",
                                background: "#fff",
                                color: currentPage === totalPages ? "#c1c5cd" : "#374151",
                                fontWeight: 600,
                                fontSize: 13,
                                cursor: currentPage === totalPages ? "not-allowed" : "pointer",
                            }}
                        >
                            Next ›
                        </button>
                    </div>
                </div>
                {showDeletePopup && deleteModalContent}
            </div>
        </div>
    );
}