import React, { useEffect, useState } from 'react';
import { getTestObligationDetail, submitTestResult, uploadTestAttachment } from '../../../api/qualityTestApi';


/**
 * Contractor's "View / Update" form for a Test Obligation: shows the test
 * requirement (name, method/standard, acceptance criteria, coverage), then
 * lets the contractor enter Test Date, Final Result, Remarks and upload
 * required attachments before submitting for Engineer review.
 */
export default function TestResultSubmissionForm({ obligationId, currentUserId, onClose, onSubmitted }) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [testDate, setTestDate] = useState('');
  const [finalResult, setFinalResult] = useState('');
  const [contractorRemarks, setContractorRemarks] = useState('');
  const [pendingFiles, setPendingFiles] = useState([]);
  const [uploadedPaths, setUploadedPaths] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    getTestObligationDetail(obligationId).then((data) => {
      if (!active) return;
      setDetail(data);
      setTestDate(data.testDate || '');
      setFinalResult(data.finalResult || '');
      setContractorRemarks(data.contractorRemarks || '');
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [obligationId]);

  const handleFilePick = (e) => {
    setPendingFiles(Array.from(e.target.files));
  };

  const handleUploadAll = async () => {
    if (pendingFiles.length === 0) return;
    setUploading(true);
    try {
      const paths = [];
      for (const file of pendingFiles) {
        const result = await uploadTestAttachment(obligationId, file, currentUserId);
        paths.push(result.filePath);
      }
      setUploadedPaths((prev) => [...prev, ...paths]);
      setPendingFiles([]);
    } catch (err) {
      setError('Failed to upload one or more attachments.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if (!testDate || !finalResult.trim()) {
      setError('Test Date and Final Result are required.');
      return;
    }
    setSubmitting(true);
    try {
      await submitTestResult(obligationId, {
        testDate,
        finalResult,
        contractorRemarks,
        submittedBy: currentUserId,
        attachmentPaths: uploadedPaths,
      });
      onSubmitted && onSubmitted();
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to submit test result.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-panel">
        <div className="modal-header">
          <h3>Quality Obligation — Test Result Submission</h3>
          <button className="modal-close" onClick={onClose}>
            ×
          </button>
        </div>

        {loading && <div className="modal-body">Loading…</div>}

        {!loading && detail && (
          <form className="modal-body" onSubmit={handleSubmit}>
            <section>
              <h4>1. Test Requirement</h4>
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
                <div>
                  <label>Obligation Basis / Coverage</label>
                  <div>{detail.obligationBasisCoverage || '—'}</div>
                </div>
              </div>
            </section>

            <section>
              <h4>2. Enter Result</h4>
              {error && <div className="form-error">{error}</div>}

              <label>Test Date *</label>
              <input type="date" value={testDate} onChange={(e) => setTestDate(e.target.value)} required />

              <label>Final Result *</label>
              <textarea
                value={finalResult}
                onChange={(e) => setFinalResult(e.target.value)}
                rows={2}
                placeholder="e.g. 12.5% Passing 75 Micron"
                required
              />

              <label>Remarks</label>
              <textarea
                value={contractorRemarks}
                onChange={(e) => setContractorRemarks(e.target.value)}
                rows={2}
                placeholder="Material conforms to specification"
              />
            </section>

            <section>
              <h4>3. Required Attachments</h4>
              <input type="file" multiple onChange={handleFilePick} />
              <button type="button" className="btn-secondary" onClick={handleUploadAll} disabled={uploading || pendingFiles.length === 0}>
                {uploading ? 'Uploading…' : 'Upload Selected'}
              </button>

              {uploadedPaths.length > 0 && (
                <ul className="attachment-list">
                  {uploadedPaths.map((p, i) => (
                    <li key={i}>{p.split('/').pop()}</li>
                  ))}
                </ul>
              )}
              {detail.attachments && detail.attachments.length > 0 && (
                <>
                  <p className="hint">Previously uploaded:</p>
                  <ul className="attachment-list">
                    {detail.attachments.map((a) => (
                      <li key={a.id}>{a.fileName}</li>
                    ))}
                  </ul>
                </>
              )}
            </section>

            <div className="modal-footer">
              <button type="button" className="btn-secondary" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn-primary" disabled={submitting}>
                {submitting ? 'Submitting…' : 'Submit Test Result'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
