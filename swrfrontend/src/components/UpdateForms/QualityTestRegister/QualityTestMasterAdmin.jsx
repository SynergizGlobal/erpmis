import React, { useEffect, useMemo, useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import {
  listQualityTestMasters,
  createQualityTestMaster,
  updateQualityTestMaster,
  setQualityTestMasterActive,
  deleteQualityTestMaster,
} from '../../../api/qualityTestApi';
import api from '../../../api/axiosInstance';
import { API_BASE_URL } from '../../../config';
import styles from './QualityTestRegister.module.css';

const TEST_CATEGORY_OPTIONS = ['Material', 'Workmanship', 'Lab', 'Inspection'];
const APPLICABLE_LEVEL_OPTIONS = ['Material', 'Variant', 'Activity', 'Structure', 'Source'];
const FREQUENCY_BASIS_OPTIONS = [
  'QUANTITY_BASED',
  'PER_BATCH_LOT',
  'PER_SOURCE',
  'WEEKLY_TIME',
  'LENGTH_BASED',
  'AREA_BASED',
  'PER_STRUCTURE',
  'AS_REQUIRED',
];

const emptyForm = {
  id: null,
  testCode: '',
  testName: '',
  testCategory: '',
  testMethodStandard: '',
  applicableLevel: 'Material',
  materialCode: '',
  materialGroup: '',
  frequencyBasis: 'AS_REQUIRED',
  frequencyQuantity: '',
  frequencyUnit: '',
  periodDays: '',
  acceptanceCriteria: '',
  autoGenerate: true,
  mandatoryAttachments: '',
  active: true,
};

function formatFrequency(row) {
  switch (row.frequencyBasis) {
    case 'PER_BATCH_LOT':
      return 'Per Batch/Lot';
    case 'PER_SOURCE':
      return 'Per Source';
    case 'PER_STRUCTURE':
      return 'Per Structure';
    case 'AS_REQUIRED':
      return 'As Required';
    case 'WEEKLY_TIME':
      return row.periodDays ? `${row.periodDays} Days` : 'Weekly / Time';
    case 'QUANTITY_BASED':
    case 'LENGTH_BASED':
    case 'AREA_BASED':
      return row.frequencyQuantity ? `${row.frequencyQuantity} ${row.frequencyUnit || ''}`.trim() : row.frequencyBasis;
    default:
      return row.frequencyBasis || '—';
  }
}

const PAGE_SIZE = 5;

export default function QualityTestMasterAdmin() {
  const [rows, setRows] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [form, setForm] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const loadRows = () => {
    setLoading(true);
    listQualityTestMasters()
      .then(setRows)
      .catch((err) => setError(err?.response?.data?.message || 'Failed to load Quality Test Master.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadRows();
    api.get(`${API_BASE_URL}/material-receipt/dropdown-materials`).then((res) => {
      if (res.data.success) setMaterials(res.data.data ?? []);
    });
  }, []);

  const openCreate = () => {
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEdit = (row) => {
    setForm({
      id: row.id,
      testCode: row.testCode || '',
      testName: row.testName || '',
      testCategory: row.testCategory || '',
      testMethodStandard: row.testMethodStandard || '',
      applicableLevel: row.applicableLevel || 'Material',
      materialCode: row.materialCode || '',
      materialGroup: row.materialGroup || '',
      frequencyBasis: row.frequencyBasis || 'AS_REQUIRED',
      frequencyQuantity: row.frequencyQuantity ?? '',
      frequencyUnit: row.frequencyUnit || '',
      periodDays: row.periodDays ?? '',
      acceptanceCriteria: row.acceptanceCriteria || '',
      autoGenerate: row.autoGenerate !== false,
      mandatoryAttachments: row.mandatoryAttachments || '',
      active: row.active !== false,
    });
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if (!form.testCode.trim() || !form.testName.trim() || !form.frequencyBasis) {
      setError('Test Code, Test Name and Frequency Type are required.');
      return;
    }
    setSubmitting(true);
    try {
      const { id, ...formWithoutId } = form;
      const payload = {
        ...formWithoutId,
        frequencyQuantity: form.frequencyQuantity || null,
        periodDays: form.periodDays || null,
      };
      if (form.id) {
        await updateQualityTestMaster(form.id, payload);
      } else {
        await createQualityTestMaster(payload);
      }
      setShowForm(false);
      loadRows();
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to save. Please check the fields and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleActive = async (row) => {
    try {
      await setQualityTestMasterActive(row.id, !row.active);
      loadRows();
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to update status.');
    }
  };

  const handleDelete = async (row) => {
    if (!window.confirm(`Delete "${row.testName}"? This can't be undone.`)) return;
    try {
      await deleteQualityTestMaster(row.id);
      loadRows();
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to delete this test.');
    }
  };

  const materialNameByCode = useMemo(() => {
    const map = new Map();
    materials.forEach((m) => map.set(m.materialCode, m.materialName));
    return map;
  }, [materials]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      [r.testCode, r.testName, r.testMethodStandard, r.materialCode, materialNameByCode.get(r.materialCode)]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [rows, search, materialNameByCode]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pageRows = filteredRows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="innerPage">
      <div className="pageHeading" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2>Quality Test Master</h2>
      </div>

      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          + Add Test
        </button>
        <input
          type="text"
          placeholder="Search quality tests..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
          style={{ padding: '8px 12px', border: '1px solid #dde3ee', borderRadius: 4, width: 260 }}
        />
      </div>

      {error && (
        <div style={{ marginBottom: 12 }}>
          <span className={styles.fieldError} role="alert">{error}</span>
        </div>
      )}

      <table className="qtm-table">
        <thead>
          <tr>
            <th>Test Code</th>
            <th>Test Name</th>
            <th>Test Method / Standard</th>
            <th>Material</th>
            <th>Frequency</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {loading && (
            <tr><td colSpan={7} className="qtm-empty">Loading…</td></tr>
          )}
          {!loading && pageRows.length === 0 && (
            <tr><td colSpan={7} className="qtm-empty">No tests found.</td></tr>
          )}
          {!loading && pageRows.map((row) => (
            <tr key={row.id}>
              <td><span className="qtm-code">{row.testCode || '—'}</span></td>
              <td className="qtm-name">{row.testName}</td>
              <td>{row.testMethodStandard || '—'}</td>
              <td>{materialNameByCode.get(row.materialCode) || row.materialGroup || '—'}</td>
              <td>{formatFrequency(row)}</td>
              <td>
                <span className={`qtm-status-pill ${row.active === false ? 'qtm-inactive' : 'qtm-active'}`}>
                  {row.active === false ? 'Inactive' : 'Active'}
                </span>
              </td>
              <td>
                <div className="qtm-actions">
                  <button type="button" onClick={() => openEdit(row)} title="Edit" className="qtm-icon-btn qtm-edit-btn">
                    <Pencil size={14} color="#fff" aria-hidden="true" />
                  </button>
                  <button type="button" onClick={() => handleDelete(row)} title="Delete" className="qtm-icon-btn qtm-delete-btn">
                    <Trash2 size={14} color="#fff" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className={`qtm-toggle-btn ${row.active === false ? 'qtm-activate-btn' : 'qtm-deactivate-btn'}`}
                    onClick={() => toggleActive(row)}
                  >
                    {row.active === false ? 'Activate' : 'Deactivate'}
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <style>{`
        .qtm-table {
          width: 100%;
          border-collapse: separate;
          border-spacing: 0;
          background: #fff;
          border: 1px solid #dde3ee;
          border-radius: 8px;
          overflow: hidden;
          font-size: 13.5px;
        }
        .qtm-table thead tr {
          background: #1c3f6e;
        }
        .qtm-table thead th {
          color: #fff;
          font-weight: 600;
          text-align: left;
          padding: 12px 16px;
          white-space: nowrap;
        }
        .qtm-table tbody td {
          padding: 12px 16px;
          border-bottom: 1px solid #eef1f6;
          color: #2c3444;
          vertical-align: middle;
        }
        .qtm-table tbody tr:nth-child(even) {
          background: #f8f9fc;
        }
        .qtm-table tbody tr:hover {
          background: #eef3fb;
        }
        .qtm-table tbody tr:last-child td {
          border-bottom: none;
        }
        .qtm-empty {
          text-align: center;
          color: #8b93a5;
          padding: 24px 16px !important;
        }
        .qtm-code {
          font-weight: 600;
          color: #1c3f6e;
        }
        .qtm-name {
          font-weight: 500;
        }
        .qtm-status-pill {
          display: inline-block;
          padding: 3px 12px;
          border-radius: 12px;
          font-size: 12px;
          font-weight: 600;
        }
        .qtm-active {
          background: #dcf3e3;
          color: #1a7a3c;
        }
        .qtm-inactive {
          background: #e9ecf2;
          color: #6b7789;
        }
        .qtm-actions {
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .qtm-icon-btn {
          border: none;
          border-radius: 5px;
          padding: 6px;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }
        .qtm-edit-btn {
          background: #1c3f6e;
        }
        .qtm-edit-btn:hover {
          background: #16305a;
        }
        .qtm-delete-btn {
          background: #c0392b;
        }
        .qtm-delete-btn:hover {
          background: #a53023;
        }
        .qtm-toggle-link {
          background: none;
          border: none;
          color: #1c3f6e;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          text-decoration: underline;
          padding: 0;
          margin-left: 4px;
        }
        .qtm-toggle-btn {
          border: none;
          border-radius: 5px;
          padding: 6px 12px;
          font-size: 12px;
          font-weight: 600;
          color: #fff;
          cursor: pointer;
        }
        .qtm-activate-btn {
          background: #28a745;
        }
        .qtm-activate-btn:hover {
          background: #21883a;
        }
        .qtm-deactivate-btn {
          background: #e67e22;
        }
        .qtm-deactivate-btn:hover {
          background: #ca6c1a;
        }
      `}</style>

      {!loading && filteredRows.length > 0 && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}>
          <span style={{ fontSize: 13, color: '#6b7789' }}>
            Showing {(safePage - 1) * PAGE_SIZE + 1} to {Math.min(safePage * PAGE_SIZE, filteredRows.length)} of {filteredRows.length} records
          </span>
          <div>
            <button
              type="button"
              className="btn btn-white"
              disabled={safePage === 1}
              onClick={() => setCurrentPage((p) => p - 1)}
              style={{ marginRight: 6 }}
            >
              ‹
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
              <button
                type="button"
                key={n}
                onClick={() => setCurrentPage(n)}
                className={n === safePage ? 'btn btn-primary' : 'btn btn-white'}
                style={{ marginRight: 6, minWidth: 32 }}
              >
                {n}
              </button>
            ))}
            <button
              type="button"
              className="btn btn-white"
              disabled={safePage === totalPages}
              onClick={() => setCurrentPage((p) => p + 1)}
            >
              ›
            </button>
          </div>
        </div>
      )}

      {showForm && (
        <div className={styles.modalOverlay} onMouseDown={(e) => e.target === e.currentTarget && setShowForm(false)}>
          <section className={`${styles.modalContent} ${styles.editModalContent}`} role="dialog" aria-modal="true">
            <header className={styles.editModalHeader}>
              <h2>{form.id ? 'Edit Test' : 'Add Test'}</h2>
              <button type="button" className={styles.modalClose} onClick={() => setShowForm(false)} aria-label="Close">×</button>
            </header>

            <form onSubmit={handleSubmit}>
              <div className={styles.editModalBody}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  <div className={styles.formGroup}>
                    <label>Test Code <span className={styles.requiredMark}>*</span></label>
                    <input value={form.testCode} onChange={(e) => setForm({ ...form, testCode: e.target.value })} />
                  </div>

                  <div className={styles.formGroup}>
                    <label>Test Name <span className={styles.requiredMark}>*</span></label>
                    <input value={form.testName} onChange={(e) => setForm({ ...form, testName: e.target.value })} />
                  </div>

                  <div className={styles.formGroup}>
                    <label>Test Category</label>
                    <select value={form.testCategory} onChange={(e) => setForm({ ...form, testCategory: e.target.value })}>
                      <option value="">Select Category</option>
                      {TEST_CATEGORY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>

                  <div className={styles.formGroup}>
                    <label>Standard</label>
                    <input value={form.testMethodStandard} onChange={(e) => setForm({ ...form, testMethodStandard: e.target.value })} placeholder="e.g. IS 456" />
                  </div>

                  <div className={styles.formGroup}>
                    <label>Applicable Level <span className={styles.requiredMark}>*</span></label>
                    <select value={form.applicableLevel} onChange={(e) => setForm({ ...form, applicableLevel: e.target.value })}>
                      {APPLICABLE_LEVEL_OPTIONS.map((l) => <option key={l} value={l}>{l}</option>)}
                    </select>
                  </div>

                  {form.applicableLevel === 'Material' ? (
                    <div className={styles.formGroup}>
                      <label>Material</label>
                      <select value={form.materialCode} onChange={(e) => setForm({ ...form, materialCode: e.target.value })}>
                        <option value="">Select Material</option>
                        {materials.map((m) => (
                          <option key={m.materialCode} value={m.materialCode}>{m.materialName}</option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <div className={styles.formGroup}>
                      <label>{form.applicableLevel} Key</label>
                      <input
                        value={form.materialGroup}
                        onChange={(e) => setForm({ ...form, materialGroup: e.target.value })}
                        placeholder={`Matching key used by the ${form.applicableLevel} trigger`}
                      />
                    </div>
                  )}

                  <div className={styles.formGroup}>
                    <label>Frequency Type <span className={styles.requiredMark}>*</span></label>
                    <select value={form.frequencyBasis} onChange={(e) => setForm({ ...form, frequencyBasis: e.target.value })}>
                      {FREQUENCY_BASIS_OPTIONS.map((f) => <option key={f} value={f}>{f.replace(/_/g, ' ')}</option>)}
                    </select>
                  </div>

                  <div className={styles.formGroup}>
                    <label>Frequency Value</label>
                    <input type="number" value={form.frequencyQuantity} onChange={(e) => setForm({ ...form, frequencyQuantity: e.target.value })} placeholder="e.g. 5000" />
                  </div>

                  <div className={styles.formGroup}>
                    <label>Frequency Unit</label>
                    <input value={form.frequencyUnit} onChange={(e) => setForm({ ...form, frequencyUnit: e.target.value })} placeholder="Cum / m / Sqm / Nos." />
                  </div>

                  {form.frequencyBasis === 'WEEKLY_TIME' && (
                    <div className={styles.formGroup}>
                      <label>Period (days)</label>
                      <input type="number" value={form.periodDays} onChange={(e) => setForm({ ...form, periodDays: e.target.value })} placeholder="7 = week, 28 = month" />
                    </div>
                  )}

                  <div className={styles.formGroup} style={{ gridColumn: 'span 2' }}>
                    <label>Acceptance Criteria</label>
                    <textarea value={form.acceptanceCriteria} onChange={(e) => setForm({ ...form, acceptanceCriteria: e.target.value })} />
                  </div>

                  <div className={styles.formGroup} style={{ gridColumn: 'span 2' }}>
                    <label>Attachment Profile (required evidence checklist)</label>
                    <input value={form.mandatoryAttachments} onChange={(e) => setForm({ ...form, mandatoryAttachments: e.target.value })} placeholder="e.g. Lab Certificate, Photo" />
                  </div>

                  <div className={styles.formGroup}>
                    <label>
                      <input
                        type="checkbox"
                        checked={form.autoGenerate}
                        onChange={(e) => setForm({ ...form, autoGenerate: e.target.checked })}
                        style={{ marginRight: 8 }}
                      />
                      Auto Generate
                    </label>
                  </div>

                  <div className={styles.formGroup}>
                    <label>
                      <input
                        type="checkbox"
                        checked={form.active}
                        onChange={(e) => setForm({ ...form, active: e.target.checked })}
                        style={{ marginRight: 8 }}
                      />
                      Active
                    </label>
                  </div>
                </div>

                {error && (
                  <div style={{ marginTop: 12 }}>
                    <span className={styles.fieldError} role="alert">{error}</span>
                  </div>
                )}
              </div>

              <footer className={styles.editModalFooter}>
                <button type="button" className="btn btn-white" onClick={() => setShowForm(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving…' : 'Save'}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}