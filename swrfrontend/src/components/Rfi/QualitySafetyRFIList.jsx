import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { API_BASE_URL } from "../../config";
import api from "../../api/axiosInstance";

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
    UPDATED: { background: "#e0f2fe", color: "#0369a1" },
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
                padding: "3px 10px",
                borderRadius: 4,
                fontSize: 12,
                fontWeight: 600,
                letterSpacing: 0.3,
                ...style,
            }}
        >
            {status || "-"}
        </span>
    );
}

// NOTE: RFICategoryController currently only has a "qualityRfi" endpoint
// group (RfiCategory.QUALITY) -- there is no separate "safetyRfi" group.
// This list currently only shows Quality RFIs. If Safety RFIs need to
// appear here too (since this is a combined "Quality/Safety RFI" page),
// either the backend needs a safetyRfi list endpoint to merge in, or the
// create form needs a way to pick QUALITY vs SAFETY so they're properly
// separated. See the note in QualitySafetyRFI.jsx / this response.
export default function QualitySafetyRFIList() {
    const navigate = useNavigate();

    const [rfis, setRfis] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [entriesPerPage, setEntriesPerPage] = useState(5);
    const [currentPage, setCurrentPage] = useState(1);
    const [searchTerm, setSearchTerm] = useState("");

    const fetchRfis = () => {
        setLoading(true);
        setError("");
        api
            .get(`${API_BASE_URL}/rfi/api/qualityRfi/list`, { withCredentials: true })
            .then(res => setRfis(Array.isArray(res.data) ? res.data : []))
            .catch(err => {
                console.error("Error fetching Quality/Safety RFI list:", err);
                setError("Could not load Quality/Safety RFIs. Please try again.");
                setRfis([]);
            })
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        fetchRfis();
    }, []);

    const filtered = rfis.filter(item => {
        const term = searchTerm.toLowerCase();
        if (!term) return true;
        return (
            item.rfi_Id?.toLowerCase().includes(term) ||
            item.project?.toLowerCase().includes(term) ||
            item.structureType?.toLowerCase().includes(term) ||
            item.rfiDescription?.toLowerCase().includes(term) ||
            item.nameOfRepresentative?.toLowerCase().includes(term) ||
            item.status?.toLowerCase().includes(term)
        );
    });

    const totalPages = Math.max(1, Math.ceil(filtered.length / entriesPerPage));
    const startIndex = (currentPage - 1) * entriesPerPage;
    const endIndex = startIndex + entriesPerPage;
    const paginatedData = filtered.slice(startIndex, endIndex);

    const handleEdit = (id) => {
        navigate(`/rfi/quality-safety-rfi/edit/${id}`);
    };

    const handleDelete = (id) => {
        if (!window.confirm("Are you sure you want to delete this RFI?")) return;
        // NOTE: no DELETE endpoint exists on RFICategoryController for
        // qualityRfi yet -- add a @DeleteMapping("/qualityRfi/{id}")
        // (soft-delete via isDeleted) before this button will work.
        api
            .delete(`${API_BASE_URL}/rfi/api/qualityRfi/${id}`, { withCredentials: true })
            .then(() => fetchRfis())
            .catch(err => {
                console.error("Error deleting Quality/Safety RFI:", err);
                alert("Failed to delete RFI.");
            });
    };

    return (
        <div style={{ padding: 20 }}>
            <div
                style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 16,
                }}
            >
                <h2 style={{ margin: 0 }}>Quality/Safety RFI</h2>
                <button
                    onClick={() => navigate("/rfi/create-quality")}
                    style={{
                        background: "#1e3a8a",
                        color: "#fff",
                        border: "none",
                        borderRadius: 6,
                        padding: "8px 16px",
                        fontWeight: 600,
                        cursor: "pointer",
                    }}
                >
                    + Add
                </button>
            </div>

            <div
                style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 12,
                }}
            >
                <div>
                    Show{" "}
                    <select
                        value={entriesPerPage}
                        onChange={e => {
                            setEntriesPerPage(Number(e.target.value));
                            setCurrentPage(1);
                        }}
                    >
                        <option value={5}>5</option>
                        <option value={10}>10</option>
                        <option value={25}>25</option>
                        <option value={50}>50</option>
                    </select>{" "}
                    entries
                </div>
                <input
                    type="text"
                    placeholder="Search RFI..."
                    value={searchTerm}
                    onChange={e => {
                        setSearchTerm(e.target.value);
                        setCurrentPage(1);
                    }}
                    style={{ padding: "6px 10px", borderRadius: 4, border: "1px solid #cbd5e1", minWidth: 220 }}
                />
            </div>

            {error && (
                <div style={{ color: "#b91c1c", marginBottom: 12 }}>
                    {error} <button onClick={fetchRfis}>Retry</button>
                </div>
            )}

            <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                    <thead>
                        <tr style={{ background: "#0f2f5c", color: "#fff", textAlign: "left" }}>
                            <th style={{ padding: "10px 12px" }}>RFI ID</th>
                            <th style={{ padding: "10px 12px" }}>Project</th>
                            <th style={{ padding: "10px 12px" }}>Structure Type</th>
                            <th style={{ padding: "10px 12px" }}>RFI Description</th>
                            <th style={{ padding: "10px 12px" }}>Assigned Contractor</th>
                            <th style={{ padding: "10px 12px" }}>Raised Date</th>
                            <th style={{ padding: "10px 12px" }}>Scheduled On</th>
                            <th style={{ padding: "10px 12px" }}>Contractor Submitted On</th>
                            <th style={{ padding: "10px 12px" }}>Status</th>
                            <th style={{ padding: "10px 12px" }}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading && (
                            <tr>
                                <td colSpan={10} style={{ textAlign: "center", padding: 24 }}>
                                    Loading...
                                </td>
                            </tr>
                        )}
                        {!loading && paginatedData.length === 0 && (
                            <tr>
                                <td colSpan={10} style={{ textAlign: "center", padding: 24 }}>
                                    No Quality/Safety RFIs found.
                                </td>
                            </tr>
                        )}
                        {!loading &&
                            paginatedData.map((item, idx) => (
                                <tr key={item.id ?? item.rfi_Id ?? idx} style={{ borderBottom: "1px solid #e2e8f0" }}>
                                    <td style={{ padding: "10px 12px", color: "#1d4ed8", fontWeight: 600 }}>
                                        {item.rfi_Id ?? "-"}
                                    </td>
                                    <td style={{ padding: "10px 12px" }}>{item.project ?? "-"}</td>
                                    <td style={{ padding: "10px 12px" }}>{item.structureType ?? "-"}</td>
                                    <td style={{ padding: "10px 12px" }}>{item.rfiDescription ?? "-"}</td>
                                    <td style={{ padding: "10px 12px" }}>{item.nameOfRepresentative ?? "-"}</td>
                                    <td style={{ padding: "10px 12px" }}>{formatDate(item.createdAt)}</td>
                                    <td style={{ padding: "10px 12px" }}>{formatDateTime(item.dateOfInspection)}</td>
                                    <td style={{ padding: "10px 12px" }}>
                                        {formatDate(item.contractor_submitted_date)}
                                    </td>
                                    <td style={{ padding: "10px 12px" }}>
                                        <StatusBadge status={item.status} />
                                    </td>
                                    <td style={{ padding: "10px 12px", whiteSpace: "nowrap" }}>
                                        <button
                                            onClick={() => handleEdit(item.id)}
                                            style={{
                                                background: "#16a34a",
                                                color: "#fff",
                                                border: "none",
                                                borderRadius: 4,
                                                padding: "5px 12px",
                                                marginRight: 6,
                                                cursor: "pointer",
                                            }}
                                        >
                                            Edit
                                        </button>
                                        <button
                                            onClick={() => handleDelete(item.id)}
                                            style={{
                                                background: "#dc2626",
                                                color: "#fff",
                                                border: "none",
                                                borderRadius: 4,
                                                padding: "5px 12px",
                                                cursor: "pointer",
                                            }}
                                        >
                                            Delete
                                        </button>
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
                    marginTop: 12,
                }}
            >
                <div>
                    Showing {filtered.length === 0 ? 0 : startIndex + 1} to {Math.min(endIndex, filtered.length)} of{" "}
                    {filtered.length} entries
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <button disabled={currentPage === 1} onClick={() => setCurrentPage(p => p - 1)}>
                        Prev
                    </button>
                    <span>
                        Page {currentPage} of {totalPages}
                    </span>
                    <button disabled={currentPage === totalPages} onClick={() => setCurrentPage(p => p + 1)}>
                        Next
                    </button>
                </div>
            </div>
        </div>
    );
}
