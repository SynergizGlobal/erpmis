import React, { useEffect, useState } from 'react';
import { createStructureReference, listStructureReferences } from '../../../api/qualityTestApi';
import api from '../../../api/axiosInstance';
import { API_BASE_URL } from '../../../config';
import styles from './QualityTestRegister.module.css';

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
    <div className="innerPage">
      <div className="pageHeading">
        <h2>Structure Reference Master</h2>
      </div>

      <div
        style={{
          background: '#fff',
          border: '1px solid #dde3ee',
          borderRadius: 8,
          padding: 20,
          maxWidth: 720,
          marginBottom: 24,
        }}
      >
        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div className={styles.formGroup}>
              <label>
                Project <span className={styles.requiredMark}>*</span>
              </label>
              <select value={projectId} onChange={(e) => { setProjectId(e.target.value); setContractId(''); }}>
                <option value="">Select Project</option>
                {projectOptions.map((p) => (
                  <option key={p.projectIdFk ?? p.id} value={p.projectIdFk ?? p.id}>
                    {p.projectName ?? p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.formGroup}>
              <label>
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

            <div className={styles.formGroup} style={{ gridColumn: 'span 2' }}>
              <label>
                Component / Structure Name <span className={styles.requiredMark}>*</span>
              </label>
              <input
                value={component}
                onChange={(e) => setComponent(e.target.value)}
                placeholder=""
              />
            </div>

            <div className={styles.formGroup}>
              <label>Quantity</label>
              <input type="number" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
            </div>

            <div className={styles.formGroup}>
              <label>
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
            <div style={{ marginTop: 12 }}>
              <span className={styles.fieldError} role="alert">
                {error}
              </span>
            </div>
          )}

          <div style={{ marginTop: 16 }}>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Registering…' : '+ Register Component'}
            </button>
          </div>
        </form>
      </div>

      {lastResult && (
        <div
          style={{
            padding: '12px 16px',
            background: lastResult.generatedObligations?.length ? '#dcf3e3' : '#fdf1d6',
            border: `1px solid ${lastResult.generatedObligations?.length ? '#9ed9b3' : '#f0d999'}`,
            borderRadius: 6,
            marginBottom: 20,
            maxWidth: 720,
          }}
        >
          {lastResult.generatedObligations?.length ? (
            <>
              <strong>
                ✅ Component registered. {lastResult.generatedObligations.length} quality test
                {lastResult.generatedObligations.length > 1 ? 's were' : ' was'} created automatically:
              </strong>
              <ul style={{ margin: '8px 0 0', paddingLeft: 20 }}>
                {lastResult.generatedObligations.map((o) => (
                  <li key={o.id}>
                    {o.obligationCode} — {o.testName}
                  </li>
                ))}
              </ul>
              <p style={{ margin: '8px 0 0', fontSize: 13 }}>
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

      <h3 style={{ fontSize: 15, marginBottom: 8 }}>Components Registered for This Contract</h3>
      <table className="register-table">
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
              <td colSpan={4}>Select a Project and Contract above to see registered components.</td>
            </tr>
          )}
          {contractId && rows.length === 0 && (
            <tr>
              <td colSpan={4}>No components registered for this contract yet.</td>
            </tr>
          )}
          {rows.map((r) => (
            <tr key={r.id}>
              <td>{r.component}</td>
              <td>{r.materialName || r.materialCode}</td>
              <td>{r.quantity ?? '—'}</td>
              <td>{formatDisplayDate(r.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}