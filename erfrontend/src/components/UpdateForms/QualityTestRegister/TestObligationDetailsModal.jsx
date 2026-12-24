import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, FileText, FileImage } from 'lucide-react';
import styles from './QualityTestRegister.module.css';
import { getTestObligationDetail } from '../../../api/qualityTestApi';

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

export default function TestObligationDetailsModal({ obligationId, onClose, onEdit }) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  useEffect(() => {
    let active = true;
    getTestObligationDetail(obligationId)
      .then((data) => {
        if (active) {
          setDetail(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setLoadError(err?.response?.data?.message || 'Failed to load test details.');
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [obligationId]);

  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [onClose]);

  const handleBackdropClick = (event) => {
    if (event.target === event.currentTarget) onClose();
  };

  return createPortal(
    <div className={styles.modalOverlay} onMouseDown={handleBackdropClick}>
      <section
        className={`${styles.modalContent} ${styles.editModalContent}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="test-obligation-details-title"
      >
        <header className={styles.editModalHeader}>
          <h2 id="test-obligation-details-title">Test Obligation Details</h2>
          <button type="button" className={styles.modalClose} onClick={onClose} aria-label="Close">
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        {loading && <div className={styles.editModalBody}>Loading…</div>}
        {!loading && loadError && <div className={styles.editModalBody}>{loadError}</div>}

        {!loading && !loadError && detail && (
          <div className={styles.editModalBody}>
            <section className={styles.editSection}>
              <h3>1. Test Details</h3>
              <div className={styles.testDetailsGrid}>
                {[
                  ['Material', detail.materialName || '—'],
                  ['Batch / Lot No.', detail.batchLotNo || '—'],
                  ['Test Name', detail.testName],
                  ['Test Method / Standard', detail.testMethodStandard || '—'],
                  ['Acceptance Criteria', detail.acceptanceCriteria || '—'],
                  ['Obligation Basis / Coverage', detail.obligationBasisCoverage || '—'],
                  ['Required By Date', formatDisplayDate(detail.requiredByDate)],
                ].map(([label, value]) => (
                  <div className={styles.testDetailItem} key={label}>
                    <span>{label}</span>
                    <strong>{value}</strong>
                  </div>
                ))}
              </div>
            </section>
			<section className={styles.editSection}>
			  <h3>Assigned Users</h3>
			  <div className={styles.testDetailsGrid}>
			    {[
			      ['Assigned Contractors', (detail.assignedContractors || []).join(', ') || '—'],
			      ['Assigned Engineers', (detail.assignedEngineers || []).join(', ') || '—'],
			    ].map(([label, value]) => (
			      <div className={styles.testDetailItem} key={label}>
			        <span>{label}</span>
			        <strong>{value}</strong>
			      </div>
			    ))}
			  </div>
			</section>			

            {detail.rfiId && (
              <section className={styles.editSection}>
                <h3>RFI Details</h3>
                <div className={styles.testDetailsGrid}>
                  {[
                    ['RFI No.', detail.rfiNo || '—'],
                    ['RFI Raised On', formatDisplayDate(detail.rfiDate)],
                    ['Activity', detail.rfiActivity || '—'],
                    ['Engineer', detail.rfiEngineer || '—'],
                    ['Contractor', detail.rfiContractor || '—'],
                    ['Structure Type / Structure / Component / Element / Chainage / Layer', detail.rfiLocationDetails || '—'],
                    ['RFI Description', detail.rfiDescription || '—'],
                  ].map(([label, value]) => (
                    <div className={styles.testDetailItem} key={label}>
                      <span>{label}</span>
                      <strong>{value}</strong>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {detail.stages && detail.stages.length > 0 && (
              <section className={styles.editSection}>
                <h3>1 / 7 / 28 Day Results</h3>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ textAlign: 'left' }}>
                      <th>Stage</th><th>Due On</th><th>Test Date</th><th>Reported Result</th><th>Remarks</th><th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detail.stages.map((s) => (
                      <tr key={s.id} style={{ borderTop: '1px solid #edf0f6' }}>
                        <td><strong>{s.stageLabel}</strong></td>
                        <td>{formatDisplayDate(s.dueDate)}</td>
                        <td>{formatDisplayDate(s.testDate)}</td>
                        <td>{s.resultValue || '—'}</td>
                        <td>{s.remarks || '—'}</td>
                        <td>{s.status === 'SUBMITTED' ? 'Entered' : 'Pending'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            )}

            <section className={styles.editSection}>
              <h3>2. Contractor Submitted Details</h3>
              <div className={styles.submittedDetailsGrid}>
                {[
                  ['Contractor Status', detail.contractorStatus || '—'],
                  ['Test Date', formatDisplayDate(detail.testDate)],
                  ['Reported Result', detail.finalResult || '—'],
                  ['Submitted On', formatDisplayDate(detail.submittedOn)],
                  ['Remarks', detail.contractorRemarks || '—'],
                ].map(([label, value]) => (
                  <div className={styles.submittedDetailItem} key={label}>
                    <span>{label}</span>
                    <strong>{value}</strong>
                  </div>
                ))}
              </div>
            </section>

            <section className={styles.editSection}>
              <h3>3. Submitted Attachments</h3>
              <div className={styles.submittedAttachmentList}>
                {detail.attachments && detail.attachments.length > 0 ? (
                  detail.attachments.map((a) => {
                    const isImage = /\.(png|jpe?g|gif|webp)$/i.test(a.fileName || '');
                    return (
                      <a
                        key={a.id}
                        className={styles.submittedAttachmentCard}
                        href={`${process.env.PUBLIC_URL}${a.filePath}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {isImage ? (
                          <FileImage className={styles.imageIcon} size={20} aria-hidden="true" />
                        ) : (
                          <FileText className={styles.pdfIcon} size={20} aria-hidden="true" />
                        )}
                        <div>
                          <strong>{a.fileName}</strong>
                        </div>
                      </a>
                    );
                  })
                ) : (
                  <div>No attachments</div>
                )}
              </div>
            </section>

            <section className={styles.editSection}>
              <h3>4. Engineer Review</h3>
              <div className={styles.testDetailsGrid}>
                {[
                  ['Engineer Status', detail.engineerStatus || '—'],
                  ['Review Date', formatDisplayDate(detail.reviewDate)],
                  ['Review Comments', detail.reviewComments || '—'],
                ].map(([label, value]) => (
                  <div className={styles.testDetailItem} key={label}>
                    <span>{label}</span>
                    <strong>{value}</strong>
                  </div>
                ))}
              </div>

              {detail.engineerReviewAttachments && detail.engineerReviewAttachments.length > 0 && (
                <>
                  <h4 style={{ marginTop: 16, marginBottom: 8 }}>Engineer's Supporting Document</h4>
                  <div className={styles.submittedAttachmentList}>
                    {detail.engineerReviewAttachments.map((a) => {
                      const isImage = /\.(png|jpe?g|gif|webp)$/i.test(a.fileName || '');
                      return (
                        <a
                          key={a.id}
                          className={styles.submittedAttachmentCard}
                          href={`${process.env.PUBLIC_URL}${a.filePath}`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {isImage ? (
                            <FileImage className={styles.imageIcon} size={20} aria-hidden="true" />
                          ) : (
                            <FileText className={styles.pdfIcon} size={20} aria-hidden="true" />
                          )}
                          <div>
                            <strong>{a.fileName}</strong>
                          </div>
                        </a>
                      );
                    })}
                  </div>
                </>
              )}
            </section>
          </div>
        )}

        <footer className={styles.editModalFooter}>
          <button type="button" className="btn btn-white" onClick={onClose}>
            Close
          </button>
          {!loading && !loadError && detail
            && (detail.engineerStatus === "PENDING" || detail.engineerStatus === "RETURNED")
            && onEdit && detail.canEdit !== false && (
            <button type="button" className="btn btn-primary" onClick={() => onEdit(obligationId)}>
              Edit
            </button>
          )}
        </footer>
      </section>
    </div>,
    document.body
  );
}