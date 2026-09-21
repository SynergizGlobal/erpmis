import React, { useEffect, useState } from 'react';
import { getNcr, verifyCorrectiveAction } from '../api/qualityTestApi';

/**
 * Engineer's verification step: Close (satisfactory) or Return for Further
 * Action (spawns a linked retest Test Obligation when the NCR originated
 * from a test). Remarks are mandatory when returning.
 */
export default function NcrVerificationModal({ ncr, currentUserId, onClose, onVerified }) {
  const [full, setFull] = useState(ncr);
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    getNcr(ncr.id).then(setFull);
  }, [ncr.id]);

  const handleDecision = async (approved) => {
    setError(null);
    if (!approved && !remarks.trim()) {
      setError('Verification remarks are mandatory when returning for further action.');
      return;
    }
    setSubmitting(true);
    try {
      await verifyCorrectiveAction(ncr.id, {
        approved,
        verificationRemarks: remarks,
        verifiedBy: currentUserId,
      });
      onVerified && onVerified();
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to submit verification.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-panel modal-panel--sm">
        <div className="modal-header">
          <h3>Engineer Verification — {ncr.ncrCode}</h3>
          <button className="modal-close" onClick={onClose}>
            ×
          </button>
        </div>
        <div className="modal-body">
          {error && <div className="form-error">{error}</div>}

          <label>Issue</label>
          <div className="readonly-block">{full.description}</div>

          <label>Corrective Action Taken</label>
          <div className="readonly-block">{full.correctiveActionTaken || '—'}</div>

          <label>Verification Remarks</label>
          <textarea value={remarks} onChange={(e) => setRemarks(e.target.value)} rows={3} />

          <div className="modal-footer">
            <button className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button className="btn-danger" onClick={() => handleDecision(false)} disabled={submitting}>
              Return for Further Action
            </button>
            <button className="btn-primary" onClick={() => handleDecision(true)} disabled={submitting}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
