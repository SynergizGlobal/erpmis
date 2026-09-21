import React, { useEffect, useState, useCallback } from 'react';
import { getMyPendingObligations } from '../api/qualityTestApi';
import StatusChip from './StatusChip';
import TestResultSubmissionForm from './TestResultSubmissionForm';

/**
 * Contractor-facing "Quality Obligations (Required Tests)" list — the tests
 * currently waiting on the contractor (Pending / Not Started), each opening
 * the submission form on "View / Update".
 */
export default function QualityObligationsPage({ contractId, currentUserId }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeObligationId, setActiveObligationId] = useState(null);

  const loadRows = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getMyPendingObligations(contractId);
      setRows(data);
    } finally {
      setLoading(false);
    }
  }, [contractId]);

  useEffect(() => {
    loadRows();
  }, [loadRows]);

  return (
    <div className="quality-obligations-page">
      <h2>Quality Obligations (Required Tests)</h2>
      <p className="subtitle">List of tests/inspections generated for the received materials. Please complete and submit the results.</p>

      <table className="register-table">
        <thead>
          <tr>
            <th>Test Name</th>
            <th>Material</th>
            <th>Batch / Lot No.</th>
            <th>Obligation Basis / Coverage</th>
            <th>Required By Date</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {loading && (
            <tr>
              <td colSpan={7}>Loading…</td>
            </tr>
          )}
          {!loading && rows.length === 0 && (
            <tr>
              <td colSpan={7}>No pending test obligations. You're all caught up.</td>
            </tr>
          )}
          {!loading &&
            rows.map((row) => (
              <tr key={row.id}>
                <td>{row.testName}</td>
                <td>{row.materialName || '—'}</td>
                <td>{row.batchLotNo || '—'}</td>
                <td>{row.obligationBasisCoverage || '—'}</td>
                <td>{row.requiredByDate || '—'}</td>
                <td>
                  <StatusChip status={row.contractorStatus} />
                </td>
                <td>
                  <button className="btn-link" onClick={() => setActiveObligationId(row.id)}>
                    View / Update
                  </button>
                </td>
              </tr>
            ))}
        </tbody>
      </table>

      {activeObligationId && (
        <TestResultSubmissionForm
          obligationId={activeObligationId}
          currentUserId={currentUserId}
          onClose={() => setActiveObligationId(null)}
          onSubmitted={() => {
            setActiveObligationId(null);
            loadRows();
          }}
        />
      )}
    </div>
  );
}
