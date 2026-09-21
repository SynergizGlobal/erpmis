import React from 'react';
import Swal from 'sweetalert2';
import {
  FaChevronLeft,
  FaChevronRight,
  FaEdit,
  FaTrash
} from 'react-icons/fa';
import {
  QUALITY_TEST_MASTER_PAGE_SIZE,
  QUALITY_TEST_MASTER_RECORDS
} from './qualityTestMasterListData';
import styles from './QualityTestMasterList.module.css';

const VISIBLE_RECORDS = QUALITY_TEST_MASTER_RECORDS.slice(
  0,
  QUALITY_TEST_MASTER_PAGE_SIZE
);

export default function QualityTestMasterList({ onEdit }) {
  const handleDelete = (record) => {
    Swal.fire({
      icon: 'warning',
      title: 'Are you sure?',
      text: `Do you want to delete ${record.testName}?`,
      showCancelButton: true,
      confirmButtonText: 'Yes, delete it',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#d33',
      returnFocus: true
    });
  };

  return (
    <section className={styles.listSection} aria-label="Quality Test Master list">
      <div className={styles.searchBox}>
        <label className={styles.visuallyHidden} htmlFor="quality-test-search">
          Search quality tests
        </label>
        <input
          id="quality-test-search"
          type="text"
          placeholder="Search quality tests..."
          readOnly
          aria-disabled="true"
          tabIndex={-1}
        />
      </div>

      <div
        className={styles.tableWrapper}
        role="region"
        aria-label="Quality Test Master records table"
        tabIndex={0}
      >
        <table className={styles.qualityTestTable}>
          <caption className={styles.visuallyHidden}>
            Quality Test Master records
          </caption>
          <thead>
            <tr>
              <th scope="col">Test Code</th>
              <th scope="col">Test Name</th>
              <th scope="col">Test Method / Standard</th>
              <th scope="col">Material</th>
              <th scope="col">Frequency</th>
              <th scope="col">Status</th>
              <th scope="col">Actions</th>
            </tr>
          </thead>
          <tbody>
            {VISIBLE_RECORDS.map((record) => (
              <tr key={record.testCode}>
                <td>{record.testCode}</td>
                <td>{record.testName}</td>
                <td>{record.testMethodStandard}</td>
                <td>{record.material}</td>
                <td>{record.frequency}</td>
                <td>
                  <span
                    className={`${styles.statusBadge} ${
                      record.active ? styles.activeBadge : styles.inactiveBadge
                    }`}
                  >
                    {record.active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td>
                  <div className={styles.actionButtons}>
                    <button
                      type="button"
                      className={styles.editButton}
                      aria-label={`Edit ${record.testName}`}
                      title={`Edit ${record.testName}`}
                      onClick={(event) => onEdit(event.currentTarget)}
                    >
                      <FaEdit aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className={styles.deleteButton}
                      aria-label={`Delete ${record.testName}`}
                      title={`Delete ${record.testName}`}
                      onClick={() => handleDelete(record)}
                    >
                      <FaTrash aria-hidden="true" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className={styles.tableFooter}>
        <p className={styles.recordCount}>
          Showing 1 to {VISIBLE_RECORDS.length} of{' '}
          {QUALITY_TEST_MASTER_RECORDS.length} records
        </p>
        <nav className={styles.pagination} aria-label="Quality Test Master pages">
          <span className={styles.disabledPage} aria-disabled="true">
            <FaChevronLeft aria-hidden="true" />
          </span>
          <span className={styles.activePage} aria-current="page">1</span>
          <span>2</span>
          <span className={styles.disabledPage} aria-disabled="true">
            <FaChevronRight aria-hidden="true" />
          </span>
        </nav>
      </div>
    </section>
  );
}
