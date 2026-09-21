import React, { useState } from 'react';
import { submitCorrectiveAction, uploadTestAttachment } from '../api/qualityTestApi';

/**
 * Contractor's corrective-action submission for an NCR/Observation:
 * describe the action taken and attach evidence. Status -> Action Submitted.
 * Reuses the same attachment upload endpoint as test results (server-side
 * files are just linked by path — swap for a dedicated NCR upload route if
 * your app keeps NCR evidence in a separate bucket/folder).
 */
export default function CorrectiveActionModal({ ncr, currentUserId, onClose, onSubmitted }) {
  const [correctiveAction, setCorrectiveAction] = useState('');
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if (!correctiveAction.trim()) {
      setError('Corrective action is required.');
      return;
    }
    setSubmitting(true);
    try {
      let evidencePath = null;
      if (file) {
        const uploaded = await uploadTestAttachment(ncr.testObligationId || ncr.id, file, currentUserId);
        evidencePath = uploaded.filePath;
      }
      await submitCorrectiveAction(ncr.id, {
        correctiveAction,
        evidencePath,
        submittedBy: currentUserId,
      });
      onSubmitted && onSubmitted();
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to submit corrective action.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-panel modal-panel--sm">
        <div className="modal-header">
          <h3>Submit Corrective Action — {ncr.ncrCode}</h3>
          <button className="modal-close" onClick={onClose}>
            ×
          </button>
        </div>
        <form className="modal-body" onSubmit={handleSubmit}>
          {error && <div className="form-error">{error}</div>}

          <label>Issue</label>
          <div className="readonly-block">{ncr.description}</div>

          <label>Corrective Action Taken *</label>
          <textarea
            value={correctiveAction}
            onChange={(e) => setCorrectiveAction(e.target.value)}
            rows={4}
            placeholder="Describe the action taken to resolve this issue…"
            required
          />

          <label>Evidence</label>
          <input type="file" onChange={(e) => setFile(e.target.files[0] || null)} />

          <div className="modal-footer">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? 'Submitting…' : 'Submit'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
