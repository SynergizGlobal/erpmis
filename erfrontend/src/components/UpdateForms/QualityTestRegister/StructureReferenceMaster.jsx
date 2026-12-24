import React, { useEffect, useState } from 'react';
import { createStructureReference, listStructureReferences } from '../../../api/qualityTestApi';
import api from '../../../api/axiosInstance';
import { API_BASE_URL } from '../../../config';
import styles from './StructureReferenceMaster.module.css';

function formatDisplayDate(value) {
  if (!value) return '—';
  if (Array.isArray(value)) {
    const [y, m, d] = value;
    return `${String(d).padStart(2, '0')}-${String(m).padStart(2, '0')}-${y}`;
  }
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value)) {
    const [y, m, d] = value.slice(0, 10).split('-');
    return `${d}-${m}-${y}`;
  }
  return value;
}

/**
 * Structure Reference master — registering a structure/component here
 * automatically creates any matching Per-Structure quality tests, with no
 * separate manual step.
 */
export default function StructureReferenceMaster() {
  const [projectOptions, setProjectOptions] = useState([]);
  const [contractOptions, setContractOptions] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [rows, setRows] = useState([]);

  const [projectId, setProjectId] = useState('');
  const [contractId, setContractId] = useState('');
  const [component, setComponent] = useState('');
  const [quantity, setQuantity] = useState('');
  const [materialCode, setMaterialCode] = useState('');
  const [materialName, setMaterialName] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [lastResult, setLastResult] = useState(null);

  useEffect(() => {
    api.get(`${API_BASE_URL}/material-receipt/dropdown-projects`).then((res) => {
      if (res.data.success) setProjectOptions(res.data.data ?? []);
    });
    api.get(`${API_BASE_URL}/material-receipt/dropdown-materials`).then((res) => {
      if (res.data.success) setMaterials(res.data.data ?? []);
    });
  }, []);

  useEffect(() => {
    if (!projectId) {
      setContractOptions([]);
      return;
    }
    api
      .get(`${API_BASE_URL}/material-receipt/dropdown-contracts`, { params: { projectIdFk: projectId } })
      .then((res) => {
        if (res.data.success) setContractOptions(res.data.data ?? []);
      });
  }, [projectId]);

  useEffect(() => {
    if (!contractId) {
      setRows([]);
      return;
    }
    listStructureReferences(contractId).then(setRows).catch(() => setRows([]));
  }, [contractId]);

  const handleMaterialChange = (e) => {
    const code = e.target.value;
    setMaterialCode(code);
    const picked = materials.find((m) => m.materialCode === code);
    setMaterialName(picked ? picked.materialName : '');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if (!projectId || !contractId || !component.trim() || !materialCode) {
      setError('Project, Contract, Component and Material are required.');
      return;
    }
    setSubmitting(true);
    setLastResult(null);
    try {
      const result = await createStructureReference({
        projectId,
        contractId,
        component,
        quantity: quantity || null,
        materialCode,
        materialName,
      });
      setLastResult(result);
      setComponent('');
      setQuantity('');
      const updated = await listStructureReferences(contractId);
      setRows(updated);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to register this component. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="pageHeading">
        <h2>Structure Reference Master</h2>
        <div className="rightBtns" />
      </div>
      <div className="innerPage">
        <section className={styles.card}>
          <form onSubmit={handleSubmit}>
            <div className={styles.formBody}>
              <div className={styles.formGrid}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>
                    Project <span className={styles.requiredMark}>*</span>
                  </label>
                  <select value={projectId} onChange={(e) => { setProjectId(e.target.value); setContractId(''); }}>
                    <option value="">Select Project</option>
                    {projectOptions.filter(el => el.projectIdFk && el.projectName).map((p) => (
                      <option key={p.projectIdFk ?? p.id} value={p.projectIdFk ?? p.id}>
                        {p.projectName ?? p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.label}>
                    Contract <span className={styles.requiredMark}>*</span>
                  </label>
                  <select value={contractId} onChange={(e) => setContractId(e.target.value)} disabled={!projectId}>
                    <option value="">Select Contract</option>
                    {contractOptions.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className={`${styles.formGroup} ${styles.fullWidthField}`}>
                  <label className={styles.label}>
                    Component / Structure Name <span className={styles.requiredMark}>*</span>
                  </label>
                  <input
                    value={component}
                    onChange={(e) => setComponent(e.target.value)}
                    placeholder=""
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.label}>Quantity</label>
                  <input type="number" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.label}>
                    Material <span className={styles.requiredMark}>*</span>
                  </label>
                  <select value={materialCode} onChange={handleMaterialChange}>
                    <option value="">Select Material</option>
                    {materials.map((m) => (
                      <option key={m.materialCode} value={m.materialCode}>
                        {m.materialName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {error && (
                <div className={styles.formError}>
                  <span className={styles.fieldError} role="alert">
                    {error}
                  </span>
                </div>
              )}
            </div>

            <div className={styles.formActions}>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Registering…' : '+ Register Component'}
              </button>
            </div>
          </form>
        </section>

        {lastResult && (
          <div
            className={`${styles.feedback} ${lastResult.generatedObligations?.length
              ? styles.feedbackSuccess
              : styles.feedbackNotice
              }`}
          >
            {lastResult.generatedObligations?.length ? (
              <>
                <strong>
                  ✅ Component registered. {lastResult.generatedObligations.length} quality test
                  {lastResult.generatedObligations.length > 1 ? 's were' : ' was'} created automatically:
                </strong>
                <ul>
                  {lastResult.generatedObligations.map((o) => (
                    <li key={o.id}>
                      {o.obligationCode} — {o.testName}
                    </li>
                  ))}
                </ul>
                <p>
                  You'll find these in the Quality Test Register, ready for the contractor to complete.
                </p>
              </>
            ) : (
              <span>
                Component registered successfully. No quality test is currently configured for this
                material, so nothing further was created — this is expected if none is needed yet.
              </span>
            )}
          </div>
        )}
        <section className={styles.card}>
          <div className={styles.tableCardHeader}>
            <h3 className={styles.cardTitle}>
              Components Registered for This Contract
            </h3>
          </div>

          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Component</th>
                  <th>Material</th>
                  <th>Quantity</th>
                  <th>Registered On</th>
                </tr>
              </thead>
              <tbody>
                {!contractId && (
                  <tr>
                    <td colSpan={4} className={styles.tableState}>Select a Project and Contract above to see registered components.</td>
                  </tr>
                )}
                {contractId && rows.length === 0 && (
                  <tr>
                    <td colSpan={4} className={styles.tableState}>No components registered for this contract yet.</td>
                  </tr>
                )}
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td>{r.component}</td>
                    <td>{r.materialName || r.materialCode}</td>
                    <td className={styles.numericCell}>{r.quantity ?? '—'}</td>
                    <td className={styles.dateCell}>{formatDisplayDate(r.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}