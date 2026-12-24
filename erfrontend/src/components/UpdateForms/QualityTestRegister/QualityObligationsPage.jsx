import React, { useEffect, useState, useCallback } from 'react';
import { getMyPendingObligations } from '../../../api/qualityTestApi';
import ContractorTestResultModal from './ContractorTestResultModal';
import EngineerTestReviewModal from './EngineerTestReviewModal';
import api from '../../../api/axiosInstance';
import { API_BASE_URL } from '../../../config';
import styles from './QualityObligationsPage.module.css';

/**
 * "Quality Obligations" — the contractor's own list of pending tests.
 * Self-contained: picks Project/Contract itself rather than relying on an
 * external prop, since nothing in the app was passing one in.
 */
export default function QualityObligationsPage() {
  const [projectOptions, setProjectOptions] = useState([]);
  const [contractOptions, setContractOptions] = useState([]);
  const [projectId, setProjectId] = useState('');
  const [contractId, setContractId] = useState('');

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [activeObligationId, setActiveObligationId] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const isContractor = localStorage.getItem('userRoleNameFk') === 'Contractor';
  const editModalView = isContractor ? 'contractor' : 'engineer';

  useEffect(() => {
    api.get(`${API_BASE_URL}/material-receipt/dropdown-projects`).then((res) => {
      if (res.data.success) setProjectOptions(res.data.data ?? []);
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
    <>
      <div className="pageHeading">
        <h2>Quality Obligations</h2>
        <div className="rightBtns" />
      </div>

      <div className="innerPage">
        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <h3 className={styles.cardTitle}>Find Quality Obligations</h3>
            <p className={styles.cardDescription}>
              Tests and inspections currently pending your action. Complete and submit the results.
            </p>
          </div>

          <div className={styles.filterBody}>
            <div className={styles.filterGrid}>
              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="quality-project">
                  Project
                </label>
                <select
                  id="quality-project"
                  value={projectId}
                  onChange={(e) => {
                    setProjectId(e.target.value);
                    setContractId('');
                  }}
                >
                  <option value="">Select Project</option>
                  {projectOptions.filter(el => el.projectIdFk && el.projectName).map((p) => (
                    <option key={p.projectIdFk ?? p.id} value={p.projectIdFk ?? p.id}>
                      {p.projectName ?? p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="quality-contract">
                  Contract
                </label>
                <select
                  id="quality-contract"
                  value={contractId}
                  onChange={(e) => setContractId(e.target.value)}
                  disabled={!projectId}
                >
                  <option value="">Select Contract</option>
                  {contractOptions.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </section>

        <section className={styles.card}>
          <div className={styles.tableCardHeader}>
            <h3 id="pending-obligations-title" className={styles.cardTitle}>
              Pending Quality Obligations
            </h3>
          </div>

          <div
            className={styles.tableWrapper}
            role="region"
            tabIndex={0}
            aria-labelledby="pending-obligations-title"
            aria-busy={loading}
          >
            <table className={styles.table}>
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
                {!contractId && (
                  <tr>
                    <td colSpan={7} className={styles.tableState}>
                      <span role="status" aria-live="polite">
                        Select a Project and Contract above to see your pending obligations.
                      </span>
                    </td>
                  </tr>
                )}

                {contractId && loading && (
                  <tr>
                    <td colSpan={7} className={styles.tableState}>
                      <span role="status" aria-live="polite">
                        Loading…
                      </span>
                    </td>
                  </tr>
                )}

                {contractId && !loading && loadError && (
                  <tr>
                    <td colSpan={7} className={`${styles.tableState} ${styles.errorState}`}>
                      <span role="alert">{loadError}</span>
                    </td>
                  </tr>
                )}

                {contractId && !loading && !loadError && rows.length === 0 && (
                  <tr>
                    <td colSpan={7} className={styles.tableState}>
                      <span role="status" aria-live="polite">
                        No pending quality obligations. You're all caught up.
                      </span>
                    </td>
                  </tr>
                )}

                {contractId &&
                  !loading &&
                  !loadError &&
                  rows.map((row) => (
                    <tr key={row.id}>
                      <td>{row.testName}</td>
                      <td>{row.materialName || '—'}</td>
                      <td>{row.batchLotNo || '—'}</td>
                      <td>{row.obligationBasisCoverage || '—'}</td>
                      <td className={styles.dateCell}>{row.requiredByDate || '—'}</td>
                      <td>
                        <span className={styles.statusBadge}>
                          {row.contractorStatus?.replace(/_/g, ' ') || '—'}
                        </span>
                      </td>
                      <td className={styles.actionCell}>
                        <button
                          type="button"
                          className={styles.actionButton}
                          onClick={() => handleOpen(row.id)}
                        >
                          View / Update
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </section>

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
    </>
  );
}
