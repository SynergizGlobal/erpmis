import React, { useEffect, useMemo, useState } from "react";
import Select from "react-select";
import { FiSearch, FiMoreVertical, FiEye, FiEdit2, FiRotateCcw, FiTrash2, FiRefreshCw, FiInfo, FiX, FiAlertTriangle, FiCalendar } from "react-icons/fi";
import api from "../../../api/axiosInstance";
import { API_BASE_URL } from "../../../config";
import styles from "./ActivityRegister.module.css";

// Update Forms > Execution & Monitoring > Activity Register

// ======================= Backend URLs and helpers =======================

const AR_API = `${API_BASE_URL}/api/activity-register`;
const opts = { withCredentials: true };

// Readable error text from an axios error
const errorText = (err, fallback = "Something went wrong") =>
    err?.response?.data?.message || (typeof err?.response?.data === "string" ? err.response.data : "") || fallback;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "2026-12-01" -> "01-Dec-2026"
const fmtDate = (v) => {
    if (!v) return "-";
    const [y, m, d] = String(v).slice(0, 10).split("-");
    return y && m && d ? `${d}-${MONTHS[Number(m) - 1]}-${y}` : v;
};

// "2026-11-25T14:30:00" -> "25-Nov-2026 14:30"
const fmtDateTime = (v) => (v ? `${fmtDate(v)} ${String(v).slice(11, 16)}`.trim() : "-");

const fmtNum = (v) => (v === null || v === undefined || v === "" ? "-" : Number(v).toLocaleString("en-IN"));

// Delete is allowed only when actual start is blank, completed is zero and no quantity is recorded
const canBeDeleted = (a) => !a.actualStart && Number(a.completed || 0) === 0 && !Number(a.progressCount || 0);

// Clear Actuals needs something to clear
const hasActuals = (a) => Number(a.completed || 0) > 0 || !!a.actualStart;

// =============== Popups ===============

// ---------- common popup shell + View popup ----------

// Completed as % of scope, 2 decimals
const percent = (completed, scope) =>
    Number(scope) > 0 ? ((Number(completed) / Number(scope)) * 100).toFixed(2) : "0.00";

// Common popup shell used by every popup (header, close button, Esc key, footer)
function ArModal({ title, icon, large = false, onClose, footer, children }) {
    // Close on Escape key
    useEffect(() => {
        const onKey = (e) => e.key === "Escape" && onClose();
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [onClose]);

    return (
        <div className={`modal-overlay ${styles.overlay}`} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
            <div className={`${styles.modal} ${large ? styles.modalLg : ""}`} role="dialog" aria-modal="true">
                <div className={styles.modalHeader}>
                    <h5>{icon}{title}</h5>
                    <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close">
                        <FiX />
                    </button>
                </div>
                <div className={styles.modalBody}>{children}</div>
                {footer && <div className={styles.modalFooter}>{footer}</div>}
            </div>
        </div>
    );
}

// RFI status shown in the Linked RFIs tab
const RFI_STATUS = {
    INSPECTION_DONE: { text: "Closed", cls: "badgeGreen" },
    VALIDATION_PENDING: { text: "Validation Pending", cls: "badgeGrey" },
    REJECTED: { text: "Rejected", cls: "badgeRed" } // set by Clear Actuals
};

// View - Activity Details: 3 tabs (Activity Details, Progress & Actuals, Linked RFIs)
function ViewActivityModal({ activityId, onClose }) {
    const [data, setData] = useState(null);
    const [error, setError] = useState("");
    const [tab, setTab] = useState("details");

    // Activity + its linked RFIs (two calls, merged into one object)
    useEffect(() => {
        Promise.all([
            api.get(`${AR_API}/activities/${activityId}`, opts),
            api.get(`${AR_API}/activities/${activityId}/rfis`, opts)
        ])
            .then(([a, r]) => setData({ ...a.data, rfis: r.data || [] }))
            .catch((err) => setError(errorText(err, "Unable to load activity")));
    }, [activityId]);

    const rfis = data?.rfis || [];
    const balance = data ? Math.max(Number(data.scope || 0) - Number(data.completed || 0), 0) : 0;

    const tabs = [
        { key: "details", label: "Activity Details" },
        { key: "progress", label: "Progress & Actuals" },
        { key: "rfis", label: `Linked RFIs (${rfis.length})` }
    ];

    return (
        <ArModal
            large
            icon={<FiEye />}
            title="View - Activity Details"
            onClose={onClose}
            footer={<button className="btn btn-secondary" onClick={onClose}>Close</button>}
        >
            {error && <div className={styles.errorBox}>{error}</div>}
            {!data && !error && <p>Loading...</p>}

            {data && (
                <>
                    <div className={styles.tabs}>
                        {tabs.map((t) => (
                            <button
                                key={t.key}
                                type="button"
                                className={`${styles.tab} ${tab === t.key ? styles.tabActive : ""}`}
                                onClick={() => setTab(t.key)}
                            >
                                {t.label}
                            </button>
                        ))}
                    </div>

                    {tab === "details" && (
                        <div className={styles.detailGrid}>
                            <div className={styles.card}>
                                <h6>Activity Information</h6>
                                <div className={styles.kv}>
                                    <span>Task Code</span><span>{data.taskCode}</span>
                                    <span>Structure</span><span>{data.structure || "-"}</span>
                                    <span>Component</span><span>{data.component}</span>
                                    <span>Component Id</span><span>{data.componentId}</span>
                                    <span>Activity Name</span><span>{data.activityName}</span>
                                    <span>Unit</span><span>{data.unit}</span>
                                    <span>Weightage</span><span>{data.weightage ?? "-"}</span>
                                    <span>Current Scope</span><span>{fmtNum(data.scope)}</span>
                                </div>
                            </div>
                            <ScheduleCard data={data} />
                        </div>
                    )}

                    {tab === "progress" && (
                        <div className={styles.detailGrid}>
                            <div className={styles.card}>
                                <h6>Progress & Actuals</h6>
                                <div className={styles.kv}>
                                    <span>Actual Start</span><span>{fmtDate(data.actualStart)}</span>
                                    <span>Actual Finish</span><span>{fmtDate(data.actualFinish)}</span>
                                    <span>Actual Quantity</span><span>{fmtNum(data.completed)} {data.unit}</span>
                                    <span>Completion %</span><span>{percent(data.completed, data.scope)} %</span>
                                    <span>Balance Quantity</span><span>{fmtNum(balance)} {data.unit}</span>
                                    <span>Progress Entries</span><span>{data.progressCount}</span>
                                </div>
                            </div>
                            <ScheduleCard data={data} />
                        </div>
                    )}

                    {tab === "rfis" && (
                        <div className={`dataTable ${styles.tableScroll}`}>
                            <table className="table" style={{ minWidth: 900 }}>
                                <thead>
                                    <tr>
                                        <th>S. No.</th><th>RFI ID</th><th>Inspection Date</th><th>Closed Date</th>
                                        <th>Inspected By</th><th>Closed By</th><th>Qty ({data.unit})</th><th>Remarks</th><th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rfis.length === 0 ? (
                                        <tr><td colSpan="9">No RFIs linked to this activity</td></tr>
                                    ) : rfis.map((r, i) => {
                                        const st = RFI_STATUS[r.status] || { text: r.status, cls: "badgeGrey" };
                                        return (
                                            <tr key={r.rfiId}>
                                                <td>{i + 1}</td>
                                                <td className={styles.nowrap}>{r.rfiNumber}</td>
                                                <td className={styles.nowrap}>{fmtDate(r.inspectionDate)}</td>
                                                <td className={styles.nowrap}>{fmtDate(r.closedDate)}</td>
                                                <td>{r.inspectedBy || "-"}</td>
                                                <td>{r.closedBy || "-"}</td>
                                                <td>{fmtNum(r.quantity)}</td>
                                                <td className={styles.textLeft}>{r.remarks || "-"}</td>
                                                <td><span className={`${styles.badge} ${styles[st.cls]}`}>{st.text}</span></td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </>
            )}
        </ArModal>
    );
}

// Baseline / Expected / Actual side by side (shown on the first two tabs)
function ScheduleCard({ data }) {
    return (
        <div className={styles.card}>
            <h6>Scope & Schedule</h6>
            <div className="dataTable">
                <table className="table">
                    <thead>
                        <tr><th>Parameter</th><th>Baseline</th><th>Expected (Current)</th><th>Actual</th></tr>
                    </thead>
                    <tbody>
                        <tr><td>Scope (Qty)</td><td>-</td><td>{fmtNum(data.scope)}</td><td>{fmtNum(data.completed)}</td></tr>
                        <tr><td>Start Date</td><td>{fmtDate(data.baselineStart)}</td><td>{fmtDate(data.expectedStart)}</td><td>{fmtDate(data.actualStart)}</td></tr>
                        <tr><td>Finish Date</td><td>{fmtDate(data.baselineFinish)}</td><td>{fmtDate(data.expectedFinish)}</td><td>{fmtDate(data.actualFinish)}</td></tr>
                    </tbody>
                </table>
            </div>
        </div>
    );
}

// ---------- See Revisions popup ----------

// Show yyyy-mm-dd values as dd-Mmm-yyyy
const showValue = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v)) ? fmtDate(v) : v ?? "-");

// See Revisions - Activity Audit History (R1, R2, R3 ... newest first)
function RevisionsModal({ activity, onClose }) {
    const [rows, setRows] = useState(null);
    const [error, setError] = useState("");

    // [{ revisionNo, changedAt, changedBy, action, reason, changes: [{ field, oldValue, newValue }] }]
    useEffect(() => {
        api.get(`${AR_API}/activities/${activity.activityId}/revisions`, opts)
            .then((res) => setRows(res.data || []))
            .catch((err) => setError(errorText(err, "Unable to load revisions")));
    }, [activity.activityId]);

    const latest = rows?.length ? Math.max(...rows.map((r) => r.revisionNo)) : null;

    return (
        <ArModal
            large
            icon={<FiRotateCcw />}
            title="See Revisions - Activity Audit History"
            onClose={onClose}
            footer={<button className="btn btn-secondary" onClick={onClose}>Close</button>}
        >
            <div className={styles.infoBar}>
                <span><b>{activity.taskCode} - {activity.activityName}</b></span>
                <span><b>Component:</b> {activity.component} ({activity.componentId})</span>
                <span><b>Unit:</b> {activity.unit}</span>
            </div>

            {error && <div className={styles.errorBox}>{error}</div>}
            {!rows && !error && <p>Loading...</p>}

            {rows && (
                <div className={`dataTable ${styles.tableScroll}`}>
                    <table className="table" style={{ minWidth: 950 }}>
                        <thead>
                            <tr>
                                <th>Rev.</th><th>Change Date & Time</th><th>Changed By</th>
                                <th>Fields Changed</th><th>Previous Value</th><th>Revised Value</th><th>Reason</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.length === 0 ? (
                                <tr><td colSpan="7">No revisions recorded</td></tr>
                            ) : rows.map((r) => (
                                <tr key={r.revisionNo}>
                                    <td>
                                        <span className={`${styles.revBadge} ${r.revisionNo === latest ? "" : styles.revOld}`}>
                                            R{r.revisionNo}
                                        </span>
                                    </td>
                                    <td className={styles.nowrap}>{fmtDateTime(r.changedAt)}</td>
                                    <td>{r.changedBy}</td>
                                    <td className={styles.textLeft}>
                                        <ul className={styles.changeList}>{(r.changes || []).map((c, i) => <li key={i}>{c.field}</li>)}</ul>
                                    </td>
                                    <td className={styles.textLeft}>
                                        <ul className={styles.changeList}>{(r.changes || []).map((c, i) => <li key={i}>{showValue(c.oldValue)}</li>)}</ul>
                                    </td>
                                    <td className={styles.textLeft}>
                                        <ul className={styles.changeList}>{(r.changes || []).map((c, i) => <li key={i}>{showValue(c.newValue)}</li>)}</ul>
                                    </td>
                                    <td className={styles.textLeft}>{r.reason || "-"}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </ArModal>
    );
}

// ---------- Edit popup ----------

// Edit Activity - Modify Scope & Schedule
// Validations:
//  1. Unit change needs confirmation if actual quantity already exists (no auto conversion)
//  2. Scope cannot be less than completed quantity
//  3. Expected Finish cannot be earlier than Expected Start
//  4. Baseline dates cannot be changed here (not in the form)
//  5. Every change creates a revision (done by backend) - reason is mandatory
// The backend checks rules 1-3 again.
function EditActivityModal({ activity, onClose, onSaved }) {
    const [units, setUnits] = useState([]);
    const [form, setForm] = useState({
        unit: activity.unit || "",
        scope: activity.scope ?? "",
        expectedStart: activity.expectedStart || "",
        expectedFinish: activity.expectedFinish || "",
        reason: ""
    });
    const [unitConfirmed, setUnitConfirmed] = useState(false);
    const [errors, setErrors] = useState({});
    const [serverError, setServerError] = useState("");
    const [saving, setSaving] = useState(false);

    // Unit names already used by activities; keep the activity's own unit in the list
    useEffect(() => {
        api.get(`${AR_API}/units`, opts)
            .then((res) => {
                const list = res.data || [];
                setUnits(list.includes(activity.unit) || !activity.unit ? list : [activity.unit, ...list]);
            })
            .catch(() => setUnits(activity.unit ? [activity.unit] : []));
    }, [activity.unit]);

    const completed = Number(activity.completed || 0);
    const unitChanged = form.unit !== (activity.unit || "");
    const needsUnitConfirm = unitChanged && completed > 0;

    const set = (key) => (e) => {
        setForm((f) => ({ ...f, [key]: e.target.value }));
        setErrors((er) => ({ ...er, [key]: "" }));
        if (key === "unit") setUnitConfirmed(false);
    };

    const validate = () => {
        const e = {};
        if (!form.unit) e.unit = "Unit is required";
        if (form.scope === "" || isNaN(Number(form.scope))) e.scope = "Enter a valid scope";
        else if (Number(form.scope) <= 0) e.scope = "Scope must be greater than zero";
        // Checked only when Scope is edited, so old data with completed > scope can still have its dates/unit changed
        else if (Number(form.scope) !== Number(activity.scope) && Number(form.scope) < completed)
            e.scope = `Scope cannot be less than completed quantity (${fmtNum(completed)})`;
        if (!form.expectedStart) e.expectedStart = "Expected Start is required";
        if (!form.expectedFinish) e.expectedFinish = "Expected Finish is required";
        if (form.expectedStart && form.expectedFinish && form.expectedFinish < form.expectedStart)
            e.expectedFinish = "Expected Finish cannot be earlier than Expected Start";
        if (!form.reason.trim()) e.reason = "Change reason is required";
        if (needsUnitConfirm && !unitConfirmed) e.unit = "Please confirm the unit change";

        const nothingChanged =
            !unitChanged &&
            Number(form.scope) === Number(activity.scope) &&
            form.expectedStart === (activity.expectedStart || "") &&
            form.expectedFinish === (activity.expectedFinish || "");
        if (nothingChanged) e.general = "No changes made";

        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const handleSave = async () => {
        setServerError("");
        if (!validate()) return;
        setSaving(true);
        try {
            await api.put(`${AR_API}/activities/${activity.activityId}`, {
                unit: form.unit,
                scope: Number(form.scope),
                expectedStart: form.expectedStart,
                expectedFinish: form.expectedFinish,
                reason: form.reason.trim(),
                confirmUnitChange: unitConfirmed
            }, opts);
            onSaved("Activity updated successfully");
        } catch (err) {
            setServerError(errorText(err, "Unable to update activity"));
        } finally {
            setSaving(false);
        }
    };

    return (
        <ArModal
            icon={<FiEdit2 />}
            title="Edit Activity - Modify Scope & Schedule"
            onClose={onClose}
            footer={
                <>
                    <button className="btn btn-white" onClick={onClose} disabled={saving}>Cancel</button>
                    <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                        {saving ? "Saving..." : "Save Changes"}
                    </button>
                </>
            }
        >
            <div className={styles.infoBar}>
                <span><b>Task Code:</b> {activity.taskCode}</span>
                <span><b>Activity:</b> {activity.activityName}</span>
                <span><b>Component:</b> {activity.component} ({activity.componentId})</span>
            </div>

            {serverError && <div className={styles.errorBox}>{serverError}</div>}
            {errors.general && <div className={styles.errorBox}>{errors.general}</div>}

            <div className="form-row flex-4">
                <div className="form-field">
                    <label>Unit <span className="red">*</span></label>
                    <select value={form.unit} onChange={set("unit")}>
                        <option value="">Select</option>
                        {units.map((u) => <option key={u} value={u}>{u}</option>)}
                    </select>
                    {errors.unit && <span className={styles.fieldError}>{errors.unit}</span>}
                </div>
                <div className="form-field">
                    <label>Current Scope <span className="red">*</span></label>
                    <input type="number" min="0" step="any" value={form.scope} onChange={set("scope")} />
                    {errors.scope && <span className={styles.fieldError}>{errors.scope}</span>}
                </div>

                <div className="form-field">
                    <label>Exp. Start <span className="red">*</span></label>
                    <input type="date" value={form.expectedStart} onChange={set("expectedStart")} />
                    {errors.expectedStart && <span className={styles.fieldError}>{errors.expectedStart}</span>}
                </div>
                <div className="form-field">
                    <label>Exp. Finish <span className="red">*</span></label>
                    <input type="date" value={form.expectedFinish} min={form.expectedStart || undefined} onChange={set("expectedFinish")} />
                    {errors.expectedFinish && <span className={styles.fieldError}>{errors.expectedFinish}</span>}
                </div>
            </div>

            {needsUnitConfirm && (
                <div className={styles.warnBox}>
                    <FiAlertTriangle size={20} />
                    <div>
                        This activity already has {fmtNum(completed)} {activity.unit} recorded. Changing the unit to{" "}
                        <b>{form.unit}</b> will <b>not</b> convert existing quantities.
                        <div className="checkboxRow">
                            <input type="checkbox" id="unitConfirm" checked={unitConfirmed}
                                onChange={(e) => { setUnitConfirmed(e.target.checked); setErrors((er) => ({ ...er, unit: "" })); }} />
                            <label htmlFor="unitConfirm" className="fw-600">I confirm the unit change</label>
                        </div>
                    </div>
                </div>
            )}

            <div className="form-field">
                <label>Change Reason <span className="red">*</span></label>
                <textarea
                    className={styles.textarea}
                    maxLength={500}
                    placeholder="Enter reason for modification (e.g., design change / site constraint / scope revision)..."
                    value={form.reason}
                    onChange={set("reason")}
                />
                {errors.reason && <span className={styles.fieldError}>{errors.reason}</span>}
            </div>
        </ArModal>
    );
}

// ---------- Delete popup ----------

// Delete Activity (soft delete - record stays in DB with reason, user and timestamp).
// Allowed only when actual start is blank, completed is zero and no quantity is recorded.
// The backend checks the same rules again, and also refuses when an RFI has picked the activity.
function DeleteActivityModal({ activity, onClose, onSaved }) {
    const [reason, setReason] = useState("");
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(false);

    const allowed = canBeDeleted(activity);

    const handleDelete = async () => {
        if (!reason.trim()) {
            setError("Reason for deletion is required");
            return;
        }
        setSaving(true);
        setError("");
        try {
            await api.post(`${AR_API}/activities/${activity.activityId}/delete`, { reason: reason.trim() }, opts);
            onSaved("Activity deleted successfully");
        } catch (err) {
            setError(errorText(err, "Unable to delete activity"));
        } finally {
            setSaving(false);
        }
    };

    return (
        <ArModal
            icon={<FiTrash2 />}
            title="Delete Activity"
            onClose={onClose}
            footer={
                <>
                    <button className="btn btn-white" onClick={onClose} disabled={saving}>Cancel</button>
                    <button className="btn btn-red" onClick={handleDelete} disabled={!allowed || saving}>
                        {saving ? "Deleting..." : "Delete Activity"}
                    </button>
                </>
            }
        >
            <div className={styles.warnBox}>
                <FiAlertTriangle size={22} />
                <div>
                    <b>Are you sure you want to delete this activity?</b>
                    <div>This will remove the activity from active Execution &amp; Monitoring. The record is kept for audit.</div>
                </div>
            </div>

            <div className={styles.infoBar}>
                <span><b>Task Code:</b> {activity.taskCode}</span>
                <span><b>Activity:</b> {activity.activityName}</span>
                <span><b>Component:</b> {activity.component} ({activity.componentId})</span>
            </div>

            {!allowed && (
                <div className={styles.errorBox}>
                    <b>This activity cannot be deleted.</b> Clear the actuals first.
                    <div>Actual Start: {fmtDate(activity.actualStart)} | Completed: {fmtNum(activity.completed)} {activity.unit}</div>
                </div>
            )}

            {error && <div className={styles.errorBox}>{error}</div>}

            <div className="form-field">
                <label>Reason for Deletion <span className="red">*</span></label>
                <textarea
                    className={styles.textarea}
                    maxLength={500}
                    placeholder="Enter reason for deletion..."
                    value={reason}
                    disabled={!allowed || saving}
                    onChange={(e) => { setReason(e.target.value); setError(""); }}
                />
            </div>
        </ArModal>
    );
}

// ---------- Clear Actuals popup ----------

// Name shown for one row of the Clear Actuals table
const clearLabel = (r) =>
    r.source === "MANUAL" ? "Manual entries" : r.source === "RFI_NOT_FOUND" ? `RFI ${r.rfiId} (not found)` : r.rfiNumber;

// Clear Actuals - Reset Activity Progress (PPT slide 3 mockup, rules on slide 5)
//  - Partial: only the ticked RFIs are cleared; the others stay valid and keep counting
//  - Full: all RFIs are cleared, the activity goes back to 0
//  - reason is mandatory
//  - a cleared RFI becomes Rejected, unless other activities still use it (then only this
//    activity's quantity is removed and the RFI stays closed)
// The backend checks everything again and records a revision.
function ClearActualsModal({ activity, onClose, onSaved }) {
    const [rows, setRows] = useState(null);
    const [type, setType] = useState("PARTIAL");
    const [picked, setPicked] = useState([]); // keys of the ticked rows (Partial)
    const [reason, setReason] = useState("");
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        api.get(`${AR_API}/activities/${activity.activityId}/clearable-rfis`, opts)
            .then((res) => setRows(res.data || []))
            .catch((err) => { setRows([]); setError(errorText(err, "Unable to load linked RFIs")); });
    }, [activity.activityId]);

    const list = rows || [];
    const isSelected = (r) => type === "FULL" || picked.includes(r.key);
    const toggle = (key) => {
        setPicked((p) => (p.includes(key) ? p.filter((k) => k !== key) : [...p, key]));
        setError("");
    };

    const current = Number(activity.completed || 0);
    const toClear = type === "FULL" ? current : list.filter(isSelected).reduce((s, r) => s + Number(r.quantity || 0), 0);
    const after = Math.max(current - toClear, 0);
    const unit = activity.unit || "";

    const handleClear = async () => {
        if (!reason.trim()) { setError("Reason for clearing actuals is required"); return; }
        if (type === "PARTIAL" && picked.length === 0) { setError("Please select at least one RFI to clear"); return; }
        if (!window.confirm(type === "FULL"
            ? "Clear ALL actuals of this activity and reject the linked RFIs?"
            : `Clear the actuals of ${picked.length} selected RFI record(s)?`)) return;
        setSaving(true);
        setError("");
        try {
            const res = await api.post(`${AR_API}/activities/${activity.activityId}/clear-actuals`,
                { clearType: type, keys: type === "FULL" ? [] : picked, reason: reason.trim() }, opts);
            onSaved(res.data?.message || "Actuals cleared successfully");
        } catch (err) {
            setError(errorText(err, "Unable to clear actuals"));
        } finally {
            setSaving(false);
        }
    };

    return (
        <ArModal
            large
            icon={<FiRefreshCw />}
            title="Clear Actuals - Reset Activity Progress"
            onClose={onClose}
            footer={
                <>
                    <button className="btn btn-white" onClick={onClose} disabled={saving}>Cancel</button>
                    <button className="btn btn-red" onClick={handleClear} disabled={saving || !rows || (list.length === 0 && current === 0)}>
                        {saving ? "Clearing..." : type === "FULL" ? "Clear All Actuals & Reject RFIs" : "Clear Selected Actuals & Reject RFIs"}
                    </button>
                </>
            }
        >
            <div className={styles.warnBox}>
                <FiInfo size={20} />
                <div>
                    You can clear actuals for specific RFIs (partial) or for all RFIs (full) linked to this activity.
                    The selected RFI actuals will be rejected and their quantities will be removed from the activity progress.
                </div>
            </div>

            <div className={styles.infoBar}>
                <span><b>Task Code:</b> {activity.taskCode}</span>
                <span><b>Activity:</b> {activity.activityName}</span>
                <span><b>Component:</b> {activity.component} ({activity.componentId})</span>
            </div>

            {error && <div className={styles.errorBox}>{error}</div>}

            <div className={styles.radioRow}>
                <b>Clear Actuals Type <span className="red">*</span></b>
                <label>
                    <input type="radio" name="clearType" checked={type === "PARTIAL"} disabled={saving}
                        onChange={() => { setType("PARTIAL"); setError(""); }} /> Partial (Selected RFIs)
                </label>
                <label>
                    <input type="radio" name="clearType" checked={type === "FULL"} disabled={saving}
                        onChange={() => { setType("FULL"); setError(""); }} /> Full (All RFIs)
                </label>
            </div>

            <div className="form-field">
                <label>Reason for Clearing Actuals <span className="red">*</span></label>
                <textarea
                    className={styles.textarea}
                    maxLength={500}
                    placeholder="Enter reason for clearing actuals (e.g., measurement error in the selected RFIs)..."
                    value={reason}
                    disabled={saving}
                    onChange={(e) => { setReason(e.target.value); setError(""); }}
                />
            </div>

            <h6 className={styles.sectionTitle}>Linked RFI Records ({list.length})</h6>
            {!rows && <p>Loading...</p>}
            {rows && (
                <div className={`dataTable ${styles.tableScroll}`}>
                    <table className="table" style={{ minWidth: 1000 }}>
                        <thead>
                            <tr>
                                <th></th><th>S. No.</th><th>Task Code</th><th>RFI ID</th><th>Inspection Date</th>
                                <th>Closed Date</th><th>Inspected By</th><th>Closed By</th><th>Qty ({unit})</th>
                                <th>Remarks</th><th>Action After Clearing</th>
                            </tr>
                        </thead>
                        <tbody>
                            {list.length === 0 ? (
                                <tr><td colSpan="11">No RFI quantity is recorded for this activity</td></tr>
                            ) : list.map((r, i) => {
                                const sel = isSelected(r);
                                const shared = r.source === "RFI" && r.otherActivities > 0;
                                return (
                                    <tr key={r.key}>
                                        <td>
                                            <input type="checkbox" checked={sel} disabled={type === "FULL" || saving}
                                                onChange={() => toggle(r.key)} aria-label={`Select ${clearLabel(r)}`} />
                                        </td>
                                        <td>{i + 1}</td>
                                        <td className={styles.nowrap}>{activity.taskCode}</td>
                                        <td className={styles.nowrap}>{clearLabel(r)}</td>
                                        <td className={styles.nowrap}>{fmtDate(r.inspectionDate)}</td>
                                        <td className={styles.nowrap}>{fmtDate(r.closedDate)}</td>
                                        <td>{r.inspectedBy || "-"}</td>
                                        <td>{r.closedBy || "-"}</td>
                                        <td>{fmtNum(r.quantity)}</td>
                                        <td className={styles.textLeft}>{r.remarks || "-"}</td>
                                        <td>
                                            {!sel ? (
                                                <span className={`${styles.badge} ${styles.badgeGreen}`}>Keep Valid</span>
                                            ) : r.source !== "RFI" ? (
                                                <span className={`${styles.badge} ${styles.badgeRed}`}>Clear</span>
                                            ) : shared ? (
                                                <span className={`${styles.badge} ${styles.badgeRed}`}
                                                    title={`Used by ${r.otherActivities} other activit${r.otherActivities === 1 ? "y" : "ies"}: only this activity's quantity is removed, the RFI stays closed`}>
                                                    Clear (RFI kept)
                                                </span>
                                            ) : (
                                                <span className={`${styles.badge} ${styles.badgeRed}`}>Reject (Clear)</span>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            <div className={styles.summaryBar}>
                <span><b>Current Actuals:</b> {fmtNum(current)} {unit} ({percent(current, activity.scope)} %)</span>
                <span><b>Actuals to be Cleared:</b> {fmtNum(toClear)} {unit}</span>
                <span><b>Actuals After Clearing:</b> {fmtNum(after)} {unit} ({percent(after, activity.scope)} %)</span>
            </div>
        </ArModal>
    );
}

// ============================== Main page ==============================

export default function ActivityRegister() {
    // ---------- permissions (role based, from backend) ----------
    // Decided by the backend from the user's organisation and contracts; null until loaded
    const [perm, setPerm] = useState(null);
    const [myContracts, setMyContracts] = useState([]); // contracts the user may open, with their project

    // ---------- filters ----------
    const [projects, setProjects] = useState([]);
    const [contracts, setContracts] = useState([]);
    const [structureTypes, setStructureTypes] = useState([]);
    const [structures, setStructures] = useState([]);
    const [project, setProject] = useState(null);
    const [contract, setContract] = useState(null);
    const [structureType, setStructureType] = useState(null);
    const [structure, setStructure] = useState(null);
    const [filterError, setFilterError] = useState("");

    // ---------- table ----------
    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searched, setSearched] = useState(false);
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [message, setMessage] = useState("");
    const [loadError, setLoadError] = useState("");

    // ---------- row action menu ----------
    const [menuFor, setMenuFor] = useState(null); // activityId whose menu is open
    const [menuPos, setMenuPos] = useState({ top: 0, left: 0 });
    const [modal, setModal] = useState(null); // { type, activity } of the open popup

    // Permissions, then the user's own contracts (Projects are built from them)
    useEffect(() => {
        api.get(`${AR_API}/permissions`, opts)
            .then((res) => {
                setPerm(res.data);
                if (!res.data?.canView) return;
                return api.get(`${AR_API}/contracts`, opts).then((r) => {
                    const list = Array.isArray(r.data) ? r.data : [];
                    setMyContracts(list);
                    const seen = new Map();
                    list.forEach((c) => { if (!seen.has(c.projectId)) seen.set(c.projectId, c.projectName); });
                    setProjects([...seen].map(([value, label]) => ({ value, label })));
                });
            })
            .catch(() => setPerm((p) => p || { canView: false, canEdit: false, canDelete: false, canClearActuals: false }));
    }, []);

    useEffect(() => {
        setContract(null);
        setContracts([]);
        if (!project) return;
        setContracts(myContracts.filter((c) => c.projectId === project.value).map((c) => ({
            value: c.contractId,
            label: `${c.contractId}${c.contractShortName ? " - " + c.contractShortName : ""}`
        })));
    }, [project, myContracts]);

    useEffect(() => {
        setStructureType(null);
        setStructureTypes([]);
        if (!contract) return;
        api.post(`${API_BASE_URL}/ajax/getStructureTypesInActivitiesUpdate`, { contract_id_fk: contract.value }, opts)
            .then((res) => setStructureTypes((Array.isArray(res.data) ? res.data : [])
                .map((st) => ({ value: st.structure_type, label: st.structure_type }))))
            .catch(() => setStructureTypes([]));
    }, [contract]);

    useEffect(() => {
        setStructure(null);
        setStructures([]);
        if (!contract || !structureType) return;
        api.post(`${API_BASE_URL}/ajax/getNewActivitiesUpdateStructures`,
            { contract_id_fk: contract.value, structure_type_fk: structureType.value }, opts)
            .then((res) => setStructures((Array.isArray(res.data) ? res.data : [])
                .map((st) => ({ value: st.strip_chart_structure_id_fk, label: st.strip_chart_structure_id_fk }))))
            .catch(() => setStructures([]));
    }, [contract, structureType]);

    // Close the action menu when clicking / scrolling anywhere else
    useEffect(() => {
        if (menuFor === null) return;
        const close = () => setMenuFor(null);
        document.addEventListener("click", close);
        window.addEventListener("scroll", close, true);
        window.addEventListener("resize", close);
        return () => {
            document.removeEventListener("click", close);
            window.removeEventListener("scroll", close, true);
            window.removeEventListener("resize", close);
        };
    }, [menuFor]);

    const loadActivities = () => {
        if (!project || !contract) {
            setFilterError("Please select Project and Contract");
            return;
        }
        setFilterError("");
        setLoadError("");
        setMessage("");
        setLoading(true);
        setSearched(true);
        const params = { contractId: contract.value, structureType: structureType?.value || "", structure: structure?.value || "" };
        api.get(`${AR_API}/activities`, { ...opts, params })
            .then((res) => { setRows(Array.isArray(res.data) ? res.data : []); setPage(1); })
            .catch((err) => { setRows([]); setLoadError(errorText(err, "Unable to load activities")); })
            .finally(() => setLoading(false));
    };

    const handleReset = () => {
        setProject(null);
        setRows([]);
        setSearched(false);
        setSearch("");
        setFilterError("");
        setLoadError("");
        setMessage("");
    };

    // Open a popup from the row menu
    const open = (type, activity) => {
        setMenuFor(null);
        setMessage("");
        setModal({ type, activity });
    };

    // After a successful save: close the popup, reload the table, show the message
    const handleSaved = (text) => {
        setModal(null);
        loadActivities();
        setMessage(text);
    };

    // ---------- search + pagination (client side) ----------
    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return rows;
        return rows.filter((r) =>
            [r.taskCode, r.component, r.componentId, r.activityName, r.unit]
                .some((v) => String(v ?? "").toLowerCase().includes(q))
        );
    }, [rows, search]);

    const totalPages = Math.ceil(filtered.length / perPage);
    const start = (page - 1) * perPage;
    const pageRows = filtered.slice(start, start + perPage);

    const renderPageButtons = () => {
        if (totalPages <= 1) return null;
        const pages = Array.from({ length: totalPages }, (_, i) => i + 1)
            .filter((p) => p <= 2 || p > totalPages - 2 || (p >= page - 1 && p <= page + 1))
            .reduce((acc, p, i, arr) => {
                if (i > 0 && p - arr[i - 1] > 1) acc.push("...");
                acc.push(p);
                return acc;
            }, []);
        return (
            <>
                <button className="pageBtn" disabled={page === 1} onClick={() => setPage(page - 1)}>‹</button>
                {pages.map((p, i) =>
                    p === "..." ? <span key={`e${i}`} className="ellipsis">...</span> : (
                        <button key={p} className={`pageBtn ${p === page ? "activePage" : ""}`} onClick={() => setPage(p)}>{p}</button>
                    )
                )}
                <button className="pageBtn" disabled={page === totalPages} onClick={() => setPage(page + 1)}>›</button>
            </>
        );
    };

    const COLS = 14;

    // Until permissions are known, and for users without access, show only the heading and a message
    if (!perm || !perm.canView) {
        return (
            <div className="innerPage">
                <div className={`pageHeading ${styles.headingNoBtns}`}>
                    <h2>Activity Register</h2>
                </div>
                {perm && <div className={styles.errorBox}>You do not have access to Activity Register.</div>}
            </div>
        );
    }

    return (
        <div className="innerPage">
            <div className={`pageHeading ${styles.headingNoBtns}`}>
                <h2>Activity Register</h2>
            </div>

            {/* ---------- Filters ---------- */}
            <div className="form-row flex-4">
                <div className="form-field">
                    <label>Project <span className="red">*</span></label>
                    <Select placeholder="Select" isClearable options={projects} value={project} onChange={setProject} />
                </div>
                <div className="form-field">
                    <label>Contract <span className="red">*</span></label>
                    <Select placeholder="Select" isClearable options={contracts} value={contract} onChange={setContract}
                        isDisabled={!project} />
                </div>
                <div className="form-field">
                    <label>Structure Type</label>
                    <Select placeholder="All" isClearable options={structureTypes} value={structureType} onChange={setStructureType}
                        isDisabled={!contract} />
                </div>
                <div className="form-field">
                    <label>Structure</label>
                    <Select placeholder="All" isClearable options={structures} value={structure} onChange={setStructure}
                        isDisabled={!structureType} />
                </div>
            </div>

            {filterError && <div className={styles.fieldError}>{filterError}</div>}

            <div className="form-post-buttons">
                <button className="btn btn-primary" onClick={loadActivities} disabled={loading}>
                    <FiSearch /> Search
                </button>
                <button className="btn btn-secondary" onClick={handleReset}>Reset</button>
            </div>

            {message && <div className={styles.noteBox}><FiInfo size={18} /> {message}</div>}
            {loadError && <div className={styles.errorBox}>{loadError}</div>}

            {/* ---------- Table ---------- */}
            {searched && (
                <div className="dataTable">
                    <div className="searchBar">
                        <div className="showEntriesCount gap-10">
                            <label>Show</label>
                            <select value={perPage} onChange={(e) => { setPerPage(Number(e.target.value)); setPage(1); }}>
                                {[5, 10, 20, 50, 100].map((n) => <option key={n} value={n}>{n}</option>)}
                            </select>
                            <span>entries</span>
                        </div>
                        <div className="searchRow">
                            <input type="text" placeholder="Search.." value={search}
                                onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
                        </div>
                    </div>

                    <div className={styles.tableScroll}>
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>S. No.</th><th>Task Code</th><th>Component</th><th>Component Id</th><th>Activity Name</th>
                                    <th>Unit</th><th>Current Scope</th><th>BL Start</th><th>BL Finish</th>
                                    <th>Exp. Start</th><th>Exp. Finish</th><th>Last Updated On</th>
                                    <th>Status</th><th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr><td colSpan={COLS}>Loading...</td></tr>
                                ) : pageRows.length === 0 ? (
                                    <tr><td colSpan={COLS}>No records found</td></tr>
                                ) : pageRows.map((a, i) => (
                                    <tr key={a.activityId}>
                                        <td>{start + i + 1}</td>
                                        <td className={styles.nowrap}>{a.taskCode}</td>
                                        <td>{a.component}</td>
                                        <td className={styles.nowrap}>{a.componentId}</td>
                                        <td className={styles.textLeft}>{a.activityName}</td>
                                        <td className={styles.nowrap}>{a.unit} {perm.canEdit && <button type="button" className={styles.cellEdit} title="Edit Unit" onClick={() => open("edit", a)}><FiEdit2 /></button>}</td>
                                        <td className={styles.nowrap}>{fmtNum(a.scope)} {perm.canEdit && <button type="button" className={styles.cellEdit} title="Edit Current Scope" onClick={() => open("edit", a)}><FiEdit2 /></button>}</td>
                                        <td className={styles.nowrap}>{fmtDate(a.baselineStart)}</td>
                                        <td className={styles.nowrap}>{fmtDate(a.baselineFinish)}</td>
                                        <td className={styles.nowrap}>{fmtDate(a.expectedStart)} {perm.canEdit && <button type="button" className={styles.cellEdit} title="Edit Exp. Start" onClick={() => open("edit", a)}><FiCalendar /></button>}</td>
                                        <td className={styles.nowrap}>{fmtDate(a.expectedFinish)} {perm.canEdit && <button type="button" className={styles.cellEdit} title="Edit Exp. Finish" onClick={() => open("edit", a)}><FiCalendar /></button>}</td>
                                        <td className={styles.nowrap}>{fmtDateTime(a.lastUpdatedOn)}</td>
                                        <td>
                                            <span className={`${styles.badge} ${a.status === "Active" ? styles.badgeGreen : styles.badgeGrey}`}>
                                                {a.status}
                                            </span>
                                        </td>
                                        <td>
                                            <button
                                                type="button"
                                                className={styles.kebabBtn}
                                                aria-label="Actions"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    // Fixed position so the menu is not clipped by the scrolling table
                                                    const r = e.currentTarget.getBoundingClientRect();
                                                    const menuH = 200, menuW = 170;
                                                    setMenuPos({
                                                        top: r.bottom + menuH > window.innerHeight ? r.top - menuH : r.bottom + 4,
                                                        left: Math.max(8, r.right - menuW)
                                                    });
                                                    setMenuFor(menuFor === a.activityId ? null : a.activityId);
                                                }}
                                            >
                                                <FiMoreVertical />
                                            </button>

                                            {menuFor === a.activityId && (
                                                <div className={styles.actionMenu} style={menuPos} onClick={(e) => e.stopPropagation()}>
                                                    {perm.canView && (
                                                        <button onClick={() => open("view", a)}><FiEye /> View</button>
                                                    )}
                                                    {perm.canEdit && (
                                                        <button onClick={() => open("edit", a)}><FiEdit2 /> Edit</button>
                                                    )}
                                                    {perm.canView && (
                                                        <button onClick={() => open("revisions", a)}><FiRotateCcw /> See Revisions</button>
                                                    )}
                                                    {perm.canDelete && (
                                                        <button
                                                            onClick={() => open("delete", a)}
                                                            disabled={!canBeDeleted(a)}
                                                            title={canBeDeleted(a) ? "" : "Not allowed: actuals already recorded"}
                                                        >
                                                            <FiTrash2 /> Delete
                                                        </button>
                                                    )}
                                                    {perm.canClearActuals && (
                                                        <button
                                                            onClick={() => open("clear", a)}
                                                            disabled={!hasActuals(a)}
                                                            title={hasActuals(a) ? "" : "No actuals to clear"}
                                                        >
                                                            <FiRefreshCw /> Clear Actuals
                                                        </button>
                                                    )}
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div className="paginationRow">
                        <div>
                            Showing {filtered.length === 0 ? 0 : start + 1} – {Math.min(start + perPage, filtered.length)} of {filtered.length} entries
                        </div>
                        <div className="pagination">{renderPageButtons()}</div>
                    </div>
                </div>
            )}
            {/* ---------- Popups ---------- */}
            {modal?.type === "view" && (
                <ViewActivityModal activityId={modal.activity.activityId} onClose={() => setModal(null)} />
            )}
            {modal?.type === "revisions" && (
                <RevisionsModal activity={modal.activity} onClose={() => setModal(null)} />
            )}
            {modal?.type === "edit" && (
                <EditActivityModal activity={modal.activity} onClose={() => setModal(null)} onSaved={handleSaved} />
            )}
            {modal?.type === "delete" && (
                <DeleteActivityModal activity={modal.activity} onClose={() => setModal(null)} onSaved={handleSaved} />
            )}
            {modal?.type === "clear" && (
                <ClearActualsModal activity={modal.activity} onClose={() => setModal(null)} onSaved={handleSaved} />
            )}
        </div>
    );
}
