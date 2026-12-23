import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import styles from "./QualityTestRegister.module.css";
import {
  getAssignableUsers,
  getAssignments,
  saveAssignments,
} from "../../../api/qualityTestApi";

export default function AssignUsersModal({ obligationId, type, onClose, onSaved }) {
  const [users, setUsers] = useState([]);
  const [selected, setSelected] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const title = type === "CONTRACTOR" ? "Assign Contractor" : "Assign Engineer";

  useEffect(() => {
    let active = true;
    Promise.all([
      getAssignableUsers(obligationId, type),
      getAssignments(obligationId),
    ])
      .then(([userList, assignments]) => {
        if (!active) return;
        setUsers(Array.isArray(userList) ? userList : []);
        const ids =
          type === "CONTRACTOR" ? assignments?.contractorIds : assignments?.engineerIds;
        setSelected((ids ?? []).map(String));
        setLoading(false);
      })
      .catch((e) => {
        if (!active) return;
        setError(e?.response?.data?.message || "Failed to load users.");
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [obligationId, type]);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const toggle = (id) =>
    setSelected((prev) => {
      const key = String(id);
      return prev.includes(key) ? prev.filter((x) => x !== key) : [...prev, key];
    });

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      await saveAssignments(obligationId, type, selected);
      onSaved && onSaved();
    } catch (e) {
      setError(e?.response?.data?.message || "Failed to save assignment.");
    } finally {
      setSaving(false);
    }
  };

  return createPortal(
    <div
      className={styles.modalOverlay}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <section
        className={`${styles.modalContent} ${styles.editModalContent}`}
        role="dialog"
        aria-modal="true"
        style={{ maxWidth: 480 }}
      >
        <header className={styles.editModalHeader}>
          <h2>{title}</h2>
          <button type="button" className={styles.modalClose} onClick={onClose} aria-label="Close">
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        <div className={styles.editModalBody}>
          {loading && <div>Loading…</div>}
          {error && <span className={styles.fieldError} role="alert">{error}</span>}

          {!loading && users.length === 0 && !error && (
            <div>No eligible users found for this contract.</div>
          )}

          {!loading &&
            users.map((u) => (
              <label
                key={u.id}
                style={{ display: "flex", gap: 8, alignItems: "center", padding: "6px 0" }}
              >
                <input
                  type="checkbox"
                  checked={selected.includes(String(u.id))}
                  onChange={() => toggle(u.id)}
                />
                {u.name}
              </label>
            ))}

          <span className={styles.fieldHint}>
            Only users mapped to this contract are listed. You can select more than one.
          </span>
        </div>

        <footer className={styles.editModalFooter}>
          <button type="button" className="btn btn-white" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={saving || loading}
            onClick={handleSave}
          >
            {saving ? "Saving…" : "Save"}
          </button>
        </footer>
      </section>
    </div>,
    document.body
  );
}