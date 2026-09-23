import React, { useEffect, useState, useCallback } from 'react';
import { getMyPendingObligations } from '../../../api/qualityTestApi';
import ContractorTestResultModal from './ContractorTestResultModal';
import EngineerTestReviewModal from './EngineerTestReviewModal';

/**
 * "Quality Obligations" — the contractor's own list of pending tests (image
 * mockup: sidebar item separate from "Quality Test Register"), scoped to
 * one contract at a time. Uses the same real endpoint the full register's
 * "myPending" API already exposes.
 *
 * NOTE: contractId is currently expected as a prop from wherever this page
 * gets routed to — this app's real Project/Section/Contract selection
 * pattern (seen elsewhere as app-level selectors or page-level dropdowns)
 * should feed it in; not wired to a specific source here since that wasn't
 * shown in what's been shared so far.
 */
export default function QualityObligationsPage({ contractId }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [activeObligationId, setActiveObligationId] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const isContractor = localStorage.getItem('userRoleNameFk') === 'Contractor';
  const editModalView = isContractor ? 'contractor' : 'engineer';

  const loadRows = useCallback(async () => {
    if (!contractId) {
      setRows([]);
      return;
    }
    setLoading(true);
    setLoadError(null);
    try {
      const data = await getMyPendingObligations(contractId);
      setRows(data ?? []);
    } catch (err) {
      console.error('Failed to load quality obligations:', err);
      setLoadError(err?.response?.data?.message || 'Failed to load quality obligations.');
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [contractId]);

  useEffect(() => {
    loadRows();
  }, [loadRows]);

  const handleOpen = (obligationId) => {
    setActiveObligationId(obligationId);
    setIsModalOpen(true);
  };

  return (
    <div className="quality-obligations-page">
      <div className="register-header">
        <div>
          <h2>Quality Obligations</h2>
          <p className="subtitle">
            Tests and inspections currently pending your action. Complete and submit the results.
          </p>
        </div>
      </div>

      <table className="register-table">
        <thead>
          <tr>
            <th>Test Name</th>
            <th>Material / Work</th>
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
          {!loading && loadError && (
            <tr>
              <td colSpan={7}>{loadError}</td>
            </tr>
          )}
          {!loading && !loadError && rows.length === 0 && (
            <tr>
              <td colSpan={7}>No pending quality obligations. You're all caught up.</td>
            </tr>
          )}
          {!loading &&
            !loadError &&
            rows.map((row) => (
              <tr key={row.id}>
                <td>{row.testName}</td>
                <td>{row.materialName || '—'}</td>
                <td>{row.batchLotNo || '—'}</td>
                <td>{row.obligationBasisCoverage || '—'}</td>
                <td>{row.requiredByDate || '—'}</td>
                <td>{row.contractorStatus?.replace(/_/g, ' ') || '—'}</td>
                <td>
                  <button type="button" className="btn-link" onClick={() => handleOpen(row.id)}>
                    View / Update
                  </button>
                </td>
              </tr>
            ))}
        </tbody>
      </table>

      {isModalOpen && editModalView === 'contractor' && (
        <ContractorTestResultModal
          obligationId={activeObligationId}
          onClose={() => {
            setIsModalOpen(false);
            setActiveObligationId(null);
          }}
          onSubmitted={() => {
            setIsModalOpen(false);
            setActiveObligationId(null);
            loadRows();
          }}
        />
      )}

      {isModalOpen && editModalView === 'engineer' && (
        <EngineerTestReviewModal
          obligationId={activeObligationId}
          onClose={() => {
            setIsModalOpen(false);
            setActiveObligationId(null);
          }}
          onReviewed={() => {
            setIsModalOpen(false);
            setActiveObligationId(null);
            loadRows();
          }}
        />
      )}
    </div>
  );
}
