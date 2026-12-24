import React, { useEffect, useState } from 'react';
import { getTestObligationDetail, reviewTestResult } from '../../../api/qualityTestApi';

const SEVERITY_OPTIONS = ['CRITICAL', 'MAJOR', 'MODERATE', 'MINOR'];

/**
 * "Engineer Review & Approval – Test Result" modal, matching the SWR PMIS
 * screen: Test Details, Contractor Submitted Details, Submitted Attachments,
 * and the Engineer Review decision block (Approve / Return for Correction /
 * Raise NCR or Observation). Per spec: review comments are mandatory for
 * Return and Raise NCR, optional for Approve.
 */
export default function EngineerReviewModal({ obligationId, currentUserId, onClose, onReviewed }) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [decision, setDecision] = useState('APPROVE');
  const [reviewComments, setReviewComments] = useState('');

  // Raise NCR / Observation fields — carried into the new register record
  const [ncrType, setNcrType] = useState('NCR');
  const [severity, setSeverity] = useState('MODERATE');
  const [ncrDescription, setNcrDescription] = useState('');
  const [applicableRequirement, setApplicableRequirement] = useState('');
  const [location, setLocation] = useState('');
  const [correctiveActionRequired, setCorrectiveActionRequired] = useState('');
  const [targetClosureDate, setTargetClosureDate] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getTestObligationDetail(obligationId).then((data) => {
      if (active) {
        setDetail(data);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [obligationId]);

  const handleSubmit = async () => {
    setError(null);

    if (decision !== 'APPROVE' && !reviewComments.trim()) {
      setError('Review comments are mandatory for this decision.');
      return;
    }
    if (decision === 'RAISE_NCR') {
      if (!ncrDescription.trim()) {
        setError('Please describe the non-conformance / observation.');
        return;
      }
      if (!location.trim()) {
        setError('Location is required.');
        return;
      }
      if (ncrType === 'NCR' && !applicableRequirement.trim()) {
        setError('Applicable Requirement is mandatory for an NCR.');
        return;
      }
    }

    setSubmitting(true);
    try {
      await reviewTestResult(obligationId, {
        reviewDate: new Date().toISOString().slice(0, 10),
        reviewedBy: currentUserId,
        reviewComments,
        decision,
        ...(decision === 'RAISE_NCR' && {
          ncrDescription,
          ncrType,
          severity,
          applicableRequirement,
          location,
          correctiveActionRequired,
          targetClosureDate: targetClosureDate || null,
        }),
      });
      onReviewed && onReviewed();
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to submit review.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-panel">
        <div className="modal-header">
          <h3>Engineer Review &amp; Approval – Test Result</h3>
          <button className="modal-close" onClick={onClose}>
            ×
          </button>
        </div>

        {loading && <div className="modal-body">Loading…</div>}

        {!loading && detail && (
          <div className="modal-body">
            <section>
              <h4>1. Test Details</h4>
              <div className="detail-grid">
                <div>
                  <label>Material</label>
                  <div>{detail.materialName || '—'}</div>
                </div>
                <div>
                  <label>Batch / Lot No.</label>
                  <div>{detail.batchLotNo || '—'}</div>
                </div>
                <div>
                  <label>Test Name</label>
                  <div>{detail.testName}</div>
                </div>
                <div>
                  <label>Test Method / Standard</label>
                  <div>{detail.testMethodStandard || '—'}</div>
                </div>
                <div>
                  <label>Acceptance Criteria</label>
                  <div>{detail.acceptanceCriteria || '—'}</div>
                </div>
              </div>
            </section>

            <section>
              <h4>2. Contractor Submitted Details</h4>
              <div className="detail-grid">
                <div>
                  <label>Test Date</label>
                  <div>{detail.testDate || '—'}</div>
                </div>
                <div>
                  <label>Final Result</label>
                  <div>{detail.finalResult || '—'}</div>
                </div>
                <div>
                  <label>Submitted On</label>
                  <div>{detail.submittedOn || '—'}</div>
                </div>
                <div className="full-width">
                  <label>Remarks</label>
                  <div>{detail.contractorRemarks || '—'}</div>
                </div>
              </div>
            </section>

            <section>
              <h4>3. Submitted Attachments</h4>
              {detail.attachments && detail.attachments.length > 0 ? (
                <ul className="attachment-list">
                  {detail.attachments.map((a) => (
                    <li key={a.id}>
                      <a href={a.filePath} target="_blank" rel="noreferrer">
                        {a.fileName}
                      </a>
                    </li>
                  ))}
                </ul>
              ) : (
                <div>No attachments</div>
              )}
            </section>

            <section>
              <h4>4. Engineer Review</h4>
              {error && <div className="form-error">{error}</div>}

              <label>Review Comments {decision !== 'APPROVE' && '*'}</label>
              <textarea
                value={reviewComments}
                onChange={(e) => setReviewComments(e.target.value)}
                maxLength={250}
                rows={3}
                placeholder="Test result and report verified. Material conforms to specification requirements."
              />

              <label>Engineer Decision *</label>
              <div className="decision-options">
                <label>
                  <input
                    type="radio"
                    name="decision"
                    value="APPROVE"
                    checked={decision === 'APPROVE'}
                    onChange={() => setDecision('APPROVE')}
                  />
                  Approve
                </label>
                <label>
                  <input
                    type="radio"
                    name="decision"
                    value="RETURN_FOR_CORRECTION"
                    checked={decision === 'RETURN_FOR_CORRECTION'}
                    onChange={() => setDecision('RETURN_FOR_CORRECTION')}
                  />
                  Return for Correction
                </label>
                <label>
                  <input
                    type="radio"
                    name="decision"
                    value="RAISE_NCR"
                    checked={decision === 'RAISE_NCR'}
                    onChange={() => setDecision('RAISE_NCR')}
                  />
                  Raise NCR / Observation
                </label>
              </div>

              {decision === 'RAISE_NCR' && (
                <div className="ncr-fields">
                  <label>Type *</label>
                  <div className="decision-options">
                    <label>
                      <input type="radio" name="ncrType" checked={ncrType === 'NCR'} onChange={() => setNcrType('NCR')} />
                      NCR
                    </label>
                    <label>
                      <input
                        type="radio"
                        name="ncrType"
                        checked={ncrType === 'OBSERVATION'}
                        onChange={() => setNcrType('OBSERVATION')}
                      />
                      Observation
                    </label>
                  </div>

                  <label>Severity *</label>
                  <select value={severity} onChange={(e) => setSeverity(e.target.value)}>
                    {SEVERITY_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s.charAt(0) + s.slice(1).toLowerCase()}
                      </option>
                    ))}
                  </select>

                  <label>Description *</label>
                  <textarea
                    value={ncrDescription}
                    onChange={(e) => setNcrDescription(e.target.value)}
                    rows={2}
                    placeholder="Describe the non-conformance…"
                  />

                  <label>Applicable Requirement {ncrType === 'NCR' && '*'}</label>
                  <input
                    value={applicableRequirement}
                    onChange={(e) => setApplicableRequirement(e.target.value)}
                    placeholder="Specification / drawing / method statement / contract clause"
                  />

                  <label>Location *</label>
                  <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Chainage / structure / work area" />

                  <label>Corrective Action Required</label>
                  <textarea
                    value={correctiveActionRequired}
                    onChange={(e) => setCorrectiveActionRequired(e.target.value)}
                    rows={2}
                  />

                  <label>Target Closure Date</label>
                  <input type="date" value={targetClosureDate} onChange={(e) => setTargetClosureDate(e.target.value)} />
                </div>
              )}
            </section>

            <div className="modal-footer">
              <button className="btn-secondary" onClick={onClose}>
                Cancel
              </button>
              <button className="btn-primary" onClick={handleSubmit} disabled={submitting}>
                {submitting ? 'Submitting…' : 'Submit'}
              </button>
            </div>
            <p className="modal-note">
              Approved test will be marked as "Completed" and move available for records.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
