import React, { useEffect, useState, useCallback } from 'react';
import { searchNcrObservations, createManualNcr } from '../api/qualityTestApi';
import StatusChip from './StatusChip';
import CorrectiveActionModal from './CorrectiveActionModal';
import NcrVerificationModal from './NcrVerificationModal';

const TYPE_OPTIONS = ['ALL', 'NCR', 'OBSERVATION'];
const SEVERITY_OPTIONS = ['ALL', 'CRITICAL', 'MAJOR', 'MODERATE', 'MINOR'];
const STATUS_OPTIONS = ['ALL', 'OPEN', 'ACTION_SUBMITTED', 'RETURNED', 'CLOSED'];

/**
 * NCR / Observation register — one register for all quality non-conformances
 * and observations (raised from Quality Test Review, Inspection, or Manual).
 * Filter bar (Type / Severity / Status), grid with an Overdue flag, and
 * per-row actions: Contractor's "Submit Corrective Action" / Engineer's "Verify".
 */
export default function NcrObservationsPage({ projectId, contractId, currentUserId, currentUserRole }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({ ncrType: 'ALL', severity: 'ALL', status: 'ALL' });
  const [showManualModal, setShowManualModal] = useState(false);
  const [correctiveActionNcr, setCorrectiveActionNcr] = useState(null);
  const [verifyNcr, setVerifyNcr] = useState(null);

  const loadRows = useCallback(async () => {
    setLoading(true);
    try {
      const data = await searchNcrObservations({
        projectId,
        contractId,
        ncrType: filters.ncrType === 'ALL' ? undefined : filters.ncrType,
        severity: filters.severity === 'ALL' ? undefined : filters.severity,
        status: filters.status === 'ALL' ? undefined : filters.status,
      });
      setRows(data);
    } finally {
      setLoading(false);
    }
  }, [projectId, contractId, filters]);

  useEffect(() => {
    loadRows();
  }, [loadRows]);

  return (
    <div className="ncr-observations-page">
      <div className="register-header">
        <div>
          <h2>NCR / Observations</h2>
          <p className="subtitle">Non-conformances and quality observations raised from test review, inspection, or manually.</p>
        </div>
        {(currentUserRole === 'ENGINEER' || currentUserRole === 'PMC') && (
          <button className="btn-primary" onClick={() => setShowManualModal(true)}>
            + Raise NCR / Observation
          </button>
        )}
      </div>

      <div className="filter-bar">
        <div className="filter-field">
          <label>Type</label>
          <select value={filters.ncrType} onChange={(e) => setFilters((f) => ({ ...f, ncrType: e.target.value }))}>
            {TYPE_OPTIONS.map((t) => (
              <option key={t} value={t}>
                {t === 'ALL' ? 'All' : t}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-field">
          <label>Severity</label>
          <select value={filters.severity} onChange={(e) => setFilters((f) => ({ ...f, severity: e.target.value }))}>
            {SEVERITY_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s === 'ALL' ? 'All' : s.charAt(0) + s.slice(1).toLowerCase()}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-field">
          <label>Status</label>
          <select value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}>
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s === 'ALL' ? 'All' : s.replace(/_/g, ' ')}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-actions">
          <button className="btn-primary" onClick={loadRows}>
            Search
          </button>
        </div>
      </div>

      <table className="register-table">
        <thead>
          <tr>
            <th>NCR / Obs. ID</th>
            <th>Type</th>
            <th>Severity</th>
            <th>Description</th>
            <th>Location</th>
            <th>Raised Date</th>
            <th>Target Closure</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {loading && (
            <tr>
              <td colSpan={9}>Loading…</td>
            </tr>
          )}
          {!loading && rows.length === 0 && (
            <tr>
              <td colSpan={9}>No NCRs / Observations found for the selected filters.</td>
            </tr>
          )}
          {!loading &&
            rows.map((row) => (
              <tr key={row.id}>
                <td>{row.ncrCode}</td>
                <td>{row.ncrType}</td>
                <td>{row.severity}</td>
                <td>{row.description}</td>
                <td>{row.location || '—'}</td>
                <td>{row.raisedDate}</td>
                <td>
                  {row.targetClosureDate || '—'}
                  {row.overdue && <span className="overdue-flag">Overdue</span>}
                </td>
                <td>
                  <StatusChip status={row.status} />
                </td>
                <td>
                  {currentUserRole === 'CONTRACTOR' && (row.status === 'OPEN' || row.status === 'RETURNED') && (
                    <button className="btn-link" onClick={() => setCorrectiveActionNcr(row)}>
                      Submit Action
                    </button>
                  )}
                  {currentUserRole === 'ENGINEER' && row.status === 'ACTION_SUBMITTED' && (
                    <button className="btn-link" onClick={() => setVerifyNcr(row)}>
                      Verify
                    </button>
                  )}
                </td>
              </tr>
            ))}
        </tbody>
      </table>

      {correctiveActionNcr && (
        <CorrectiveActionModal
          ncr={correctiveActionNcr}
          currentUserId={currentUserId}
          onClose={() => setCorrectiveActionNcr(null)}
          onSubmitted={() => {
            setCorrectiveActionNcr(null);
            loadRows();
          }}
        />
      )}

      {verifyNcr && (
        <NcrVerificationModal
          ncr={verifyNcr}
          currentUserId={currentUserId}
          onClose={() => setVerifyNcr(null)}
          onVerified={() => {
            setVerifyNcr(null);
            loadRows();
          }}
        />
      )}

      {showManualModal && (
        <ManualNcrModal
          projectId={projectId}
          contractId={contractId}
          currentUserId={currentUserId}
          onClose={() => setShowManualModal(false)}
          onCreated={() => {
            setShowManualModal(false);
            loadRows();
          }}
        />
      )}
    </div>
  );
}

/** Inline "Raise NCR / Observation" form for manual creation (Inspection / Site Observation / fully manual). */
function ManualNcrModal({ projectId, contractId, currentUserId, onClose, onCreated }) {
  const [ncrType, setNcrType] = useState('NCR');
  const [severity, setSeverity] = useState('MODERATE');
  const [description, setDescription] = useState('');
  const [applicableRequirement, setApplicableRequirement] = useState('');
  const [location, setLocation] = useState('');
  const [correctiveActionRequired, setCorrectiveActionRequired] = useState('');
  const [targetClosureDate, setTargetClosureDate] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if (!description.trim() || !location.trim()) {
      setError('Description and Location are required.');
      return;
    }
    if (ncrType === 'NCR' && !applicableRequirement.trim()) {
      setError('Applicable Requirement is mandatory for an NCR.');
      return;
    }
    setSubmitting(true);
    try {
      await createManualNcr({
        projectId,
        contractId,
        ncrType,
        severity,
        description,
        applicableRequirement,
        location,
        correctiveActionRequired,
        targetClosureDate: targetClosureDate || null,
        raisedBy: currentUserId,
        raisedDate: new Date().toISOString().slice(0, 10),
      });
      onCreated && onCreated();
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to raise NCR/Observation.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-panel modal-panel--sm">
        <div className="modal-header">
          <h3>Raise NCR / Observation</h3>
          <button className="modal-close" onClick={onClose}>
            ×
          </button>
        </div>
        <form className="modal-body" onSubmit={handleSubmit}>
          {error && <div className="form-error">{error}</div>}

          <label>Type *</label>
          <div className="decision-options">
            <label>
              <input type="radio" checked={ncrType === 'NCR'} onChange={() => setNcrType('NCR')} />
              NCR
            </label>
            <label>
              <input type="radio" checked={ncrType === 'OBSERVATION'} onChange={() => setNcrType('OBSERVATION')} />
              Observation
            </label>
          </div>

          <label>Severity *</label>
          <select value={severity} onChange={(e) => setSeverity(e.target.value)}>
            {['CRITICAL', 'MAJOR', 'MODERATE', 'MINOR'].map((s) => (
              <option key={s} value={s}>
                {s.charAt(0) + s.slice(1).toLowerCase()}
              </option>
            ))}
          </select>

          <label>Description *</label>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} required />

          <label>Applicable Requirement {ncrType === 'NCR' && '*'}</label>
          <input value={applicableRequirement} onChange={(e) => setApplicableRequirement(e.target.value)} />

          <label>Location *</label>
          <input value={location} onChange={(e) => setLocation(e.target.value)} required />

          <label>Corrective Action Required</label>
          <textarea value={correctiveActionRequired} onChange={(e) => setCorrectiveActionRequired(e.target.value)} rows={2} />

          <label>Target Closure Date</label>
          <input type="date" value={targetClosureDate} onChange={(e) => setTargetClosureDate(e.target.value)} />

          <div className="modal-footer">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? 'Raising…' : 'Raise'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
