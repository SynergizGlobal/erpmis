import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { getTraceability } from '../../../api/qualityTestApi';
import styles from './QualityTestRegister.module.css';

function formatDate(value) {
  if (!value) return null;
  if (Array.isArray(value)) {
    const [y, m, d] = value;
    return `${String(d).padStart(2, '0')}-${String(m).padStart(2, '0')}-${y}`;
  }
  if (typeof value === 'string') return value.slice(0, 10).split('-').reverse().join('-');
  return value;
}

function Step({ label, value, detail, done }) {
  return (
    <div style={{ display: 'flex', gap: 12 }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div
          style={{
            width: 14,
            height: 14,
            borderRadius: '50%',
            background: done ? '#28a745' : '#dde3ee',
            flexShrink: 0,
          }}
        />
        <div style={{ width: 2, flex: 1, background: '#dde3ee', minHeight: 24 }} />
      </div>
      <div style={{ paddingBottom: 20 }}>
        <div style={{ fontWeight: 600, fontSize: 13, color: done ? '#1c3f6e' : '#9aa3b2' }}>{label}</div>
        {value && <div style={{ fontSize: 13, marginTop: 2 }}>{value}</div>}
        {detail && <div style={{ fontSize: 12, color: '#6b7789', marginTop: 2 }}>{detail}</div>}
      </div>
    </div>
  );
}

/**
 * Visualizes: Material Receipt (partial — see note) → Batch/Lot → Test
 * Obligation → Test Result → NCR/Observation → Corrective Action → Closure.
 * "Material Receipt" only shows the raw internal reference id, not a
 * resolved receipt code — this service has no visibility into the real
 * Material Receipt table.
 */
export default function TraceabilityViewer({ obligationId, onClose }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    getTraceability(obligationId)
      .then(setData)
      .catch((err) => setError(err?.response?.data?.message || 'Failed to load traceability.'))
      .finally(() => setLoading(false));
  }, [obligationId]);

  return createPortal(
    <div className={styles.modalOverlay} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <section className={`${styles.modalContent} ${styles.editModalContent}`} role="dialog" aria-modal="true">
        <header className={styles.editModalHeader}>
          <h2>Traceability</h2>
          <button type="button" className={styles.modalClose} onClick={onClose} aria-label="Close">
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        <div className={styles.editModalBody}>
          {loading && <p>Loading…</p>}
          {error && <p className={styles.fieldError}>{error}</p>}

          {data && (
            <div>
              <Step
                label="Source Event"
                value={data.generatedFrom?.replace(/_/g, ' ') || '—'}
                detail={
                  [
                    data.sourceReferenceId && `Reference ID: ${data.sourceReferenceId}`,
                    data.sourceKey && `Key: ${data.sourceKey}`,
                    data.generationReason && `Reason: ${data.generationReason}`,
                  ]
                    .filter(Boolean)
                    .join(' · ') || 'No source event details (manual creation)'
                }
                done
              />

              <Step
                label="Batch / Lot"
                value={data.batchLotNo || '—'}
                detail={data.materialName ? `${data.materialName} (${data.materialCode || '—'})` : null}
                done={!!data.batchLotNo}
              />

              <Step
                label="Quality Test Obligation"
                value={`${data.obligationCode} — ${data.testName}`}
                detail={`Contractor: ${data.contractorStatus} · Engineer: ${data.engineerStatus}`}
                done
              />

              <Step
                label="Test Result"
                value={data.finalResult || 'Not yet submitted'}
                detail={
                  [formatDate(data.testDate) && `Test Date: ${formatDate(data.testDate)}`, data.submittedOn && 'Submitted']
                    .filter(Boolean)
                    .join(' · ') || null
                }
                done={!!data.finalResult}
              />

              {data.ncrCode ? (
                <>
                  <Step
                    label="NCR / Observation"
                    value={`${data.ncrCode} (${data.ncrType}, ${data.ncrSeverity})`}
                    detail={`Status: ${data.ncrStatus} · Raised: ${formatDate(data.ncrRaisedDate) || '—'}`}
                    done
                  />

                  <Step
                    label="Corrective Action"
                    value={data.correctiveActionTaken || 'Not yet submitted'}
                    detail={data.correctiveActionSubmittedOn ? 'Submitted' : null}
                    done={!!data.correctiveActionTaken}
                  />

                  <Step
                    label="Verification / Closure"
                    value={data.ncrStatus === 'CLOSED' ? 'Closed' : data.ncrStatus === 'RETURNED' ? 'Returned for Further Action' : 'Pending'}
                    detail={data.verificationRemarks || null}
                    done={data.ncrStatus === 'CLOSED' || data.ncrStatus === 'RETURNED'}
                  />

                  {data.retestObligationCode && (
                    <Step
                      label="Retest"
                      value={`${data.retestObligationCode} (Engineer: ${data.retestEngineerStatus})`}
                      done
                    />
                  )}
                </>
              ) : (
                <Step label="NCR / Observation" value="None raised" done={false} />
              )}
            </div>
          )}
        </div>

        <footer className={styles.editModalFooter}>
          <button type="button" className="btn btn-white" onClick={onClose}>
            Close
          </button>
        </footer>
      </section>
    </div>,
    document.body
  );
}
