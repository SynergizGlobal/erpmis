import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { createQualityTestMaster, updateQualityTestMaster } from '../../../api/qualityTestApi';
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

export const emptyForm = {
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


/** Maps a Quality Test Master row to the form's fields (used for Edit). */
export function rowToForm(row) {
  return {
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
  };
}

/**
 * The Quality Test Master Add / Edit form, as a popup. Shared by the Quality
 * Test Master page and the Create Test Obligation wizard so both stay identical.
 *
 * initialValues: fields to pre-fill (merged over an empty form; include `id` to edit)
 * materials:     [{ materialCode, materialName }] for the Material dropdown
 * onSaved(saved, payload): called after a successful save
 */
export default function QualityTestFormModal({ initialValues, materials = [], onClose, onSaved }) {
  const [form, setForm] = useState({ ...emptyForm, ...initialValues });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [onClose]);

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
      let saved;
      if (form.id) {
        saved = await updateQualityTestMaster(form.id, payload);
      } else {
        saved = await createQualityTestMaster(payload);
      }
      onSaved && onSaved(saved, payload);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to save. Please check the fields and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <div className={styles.modalOverlay} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <section className={`${styles.modalContent} ${styles.editModalContent}`} role="dialog" aria-modal="true">
        <header className={styles.editModalHeader}>
          <h2>{form.id ? 'Edit Test' : 'Add Test'}</h2>
          <button type="button" className={styles.modalClose} onClick={() => onClose()} aria-label="Close">×</button>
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
            <button type="button" className="btn btn-white" onClick={() => onClose()}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving…' : 'Save'}
            </button>
          </footer>
        </form>
      </section>
    </div>,
    document.body
  );
}
