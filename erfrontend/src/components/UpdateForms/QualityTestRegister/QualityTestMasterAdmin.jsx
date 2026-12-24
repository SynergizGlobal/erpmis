import React, { useEffect, useMemo, useState } from 'react';
import ReactPaginate from 'react-paginate';
import { Pencil, Trash2 } from 'lucide-react';
import {
  listQualityTestMasters,
  setQualityTestMasterActive,
  deleteQualityTestMaster,
} from '../../../api/qualityTestApi';
import api from '../../../api/axiosInstance';
import { API_BASE_URL } from '../../../config';
import styles from './QualityTestRegister.module.css';
import masterStyles from './QualityTestMasterAdmin.module.css';
import QualityTestFormModal, { emptyForm, rowToForm } from './QualityTestFormModal';

function formatFrequency(row) {
  switch (row.frequencyBasis) {
    case 'PER_BATCH_LOT':
      return 'Per Batch/Lot';
    case 'PER_SOURCE':
      return 'Per Source';
    case 'PER_STRUCTURE':
      return 'Per Structure';
    case 'AS_REQUIRED':
      return 'As Required';
    case 'WEEKLY_TIME':
      return row.periodDays ? `${row.periodDays} Days` : 'Weekly / Time';
    case 'QUANTITY_BASED':
    case 'LENGTH_BASED':
    case 'AREA_BASED':
      return row.frequencyQuantity ? `${row.frequencyQuantity} ${row.frequencyUnit || ''}`.trim() : row.frequencyBasis;
    default:
      return row.frequencyBasis || '—';
  }
}


export default function QualityTestMasterAdmin() {
  const [rows, setRows] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [formInitial, setFormInitial] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const loadRows = () => {
    setLoading(true);
    listQualityTestMasters()
      .then(setRows)
      .catch((err) => setError(err?.response?.data?.message || 'Failed to load Quality Test Master.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadRows();
    api.get(`${API_BASE_URL}/material-receipt/dropdown-materials`).then((res) => {
      if (res.data.success) setMaterials(res.data.data ?? []);
    });
  }, []);

  const openCreate = () => {
    setFormInitial(emptyForm);
    setShowForm(true);
  };

  const openEdit = (row) => {
    setFormInitial(rowToForm(row));
    setShowForm(true);
  };

  const toggleActive = async (row) => {
    try {
      await setQualityTestMasterActive(row.id, !row.active);
      loadRows();
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to update status.');
    }
  };

  const handleDelete = async (row) => {
    if (!window.confirm(`Delete "${row.testName}"? This can't be undone.`)) return;
    try {
      await deleteQualityTestMaster(row.id);
      loadRows();
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to delete this test.');
    }
  };

  const materialNameByCode = useMemo(() => {
    const map = new Map();
    materials.forEach((m) => map.set(m.materialCode, m.materialName));
    return map;
  }, [materials]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      [r.testCode, r.testName, r.testMethodStandard, r.materialCode, materialNameByCode.get(r.materialCode)]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [rows, search, materialNameByCode]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / itemsPerPage));

  const safePage = Math.min(currentPage, totalPages);

  const pageRows = filteredRows.slice((safePage - 1) * itemsPerPage, safePage * itemsPerPage);

  const handlePageChange = ({ selected }) => {
    setCurrentPage(selected + 1);
  };

  const handlePageSizeChange = (event) => {
    setItemsPerPage(Number(event.target.value));
    setCurrentPage(1);
  };

  return (
    <>
      <div className="pageHeading">
        <h2>Quality Test Master</h2>
        <div className="rightBtns" />
      </div>

      <div className={`innerPage ${masterStyles.masterPage}`}>
        <div className={masterStyles.listToolbar}>
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            + Add Test
          </button>
          <div className={masterStyles.toolbarControls}>
            <div className={masterStyles.showEntriesCount}>
              <label htmlFor="quality-test-page-size">Show</label>
              <select
                id="quality-test-page-size"
                className={masterStyles.pageSizeSelect}
                value={itemsPerPage}
                onChange={handlePageSizeChange}
              >
                {[10, 20, 50].map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
              <span>entries</span>
            </div>
            <input
              className={masterStyles.searchInput}
              type="search"
              aria-label="Search quality tests"
              placeholder="Search quality tests..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
            />
          </div>
        </div>

        {error && (
          <div className={masterStyles.errorMessage}>
            <span className={styles.fieldError} role="alert">{error}</span>
          </div>
        )}

        <div className={masterStyles.tableWrapper}>
          <table className={masterStyles.table}>
            <thead>
              <tr>
                <th>Test Code</th>
                <th>Test Name</th>
                <th>Test Method / Standard</th>
                <th>Material</th>
                <th>Frequency</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan={7} className={masterStyles.tableEmpty}>Loading…</td></tr>
              )}
              {!loading && pageRows.length === 0 && (
                <tr><td colSpan={7} className={masterStyles.tableEmpty}>No tests found.</td></tr>
              )}
              {!loading && pageRows.map((row) => (
                <tr key={row.id}>
                  <td><span className={masterStyles.testCode}>{row.testCode || '—'}</span></td>
                  <td className={masterStyles.testName}>{row.testName}</td>
                  <td>{row.testMethodStandard || '—'}</td>
                  <td>{materialNameByCode.get(row.materialCode) || row.materialGroup || '—'}</td>
                  <td>{formatFrequency(row)}</td>
                  <td>
                    <span className={`${masterStyles.statusPill} ${row.active === false ? masterStyles.inactiveStatus : masterStyles.activeStatus}`}>
                      {row.active === false ? 'Inactive' : 'Active'}
                    </span>
                  </td>
                  <td>
                    <div className={masterStyles.actionGroup}>
                      <button type="button" onClick={() => openEdit(row)} title="Edit" className={`${masterStyles.iconButton} ${masterStyles.editButton}`}>
                        <Pencil size={14} aria-hidden="true" />
                      </button>
                      <button type="button" onClick={() => handleDelete(row)} title="Delete" className={`${masterStyles.iconButton} ${masterStyles.deleteButton}`}>
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className={`${masterStyles.toggleButton} ${row.active === false ? masterStyles.activateButton : masterStyles.deactivateButton}`}
                        onClick={() => toggleActive(row)}
                      >
                        {row.active === false ? 'Activate' : 'Deactivate'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!loading && filteredRows.length > 0 && (
          <nav className={masterStyles.paginationBar} aria-label="Quality Test Master pagination">
            <span className={masterStyles.paginationSummary}>
              Showing {(safePage - 1) * itemsPerPage + 1} to {Math.min(safePage * itemsPerPage, filteredRows.length)} of {filteredRows.length} records
            </span>
            <ReactPaginate
              breakLabel="..."
              previousLabel="‹"
              nextLabel="›"
              pageCount={totalPages}
              onPageChange={handlePageChange}
              forcePage={safePage - 1}
              containerClassName={masterStyles.paginationButtons}
              pageClassName={masterStyles.paginationItem}
              pageLinkClassName={masterStyles.paginationButton}
              previousClassName={masterStyles.paginationItem}
              nextClassName={masterStyles.paginationItem}
              previousLinkClassName={masterStyles.paginationButton}
              nextLinkClassName={masterStyles.paginationButton}
              breakClassName={masterStyles.paginationItem}
              breakLinkClassName={masterStyles.paginationButton}
              disabledClassName={masterStyles.paginationButtonDisabled}
              activeClassName={masterStyles.paginationButtonActive}
              pageRangeDisplayed={3}
              marginPagesDisplayed={1}
            />
          </nav>
        )}

        {showForm && (
          <QualityTestFormModal
            initialValues={formInitial}
            materials={materials}
            onClose={() => setShowForm(false)}
            onSaved={() => {
              setShowForm(false);
              loadRows();
            }}
          />
        )}
      </div>
    </>
  );
}