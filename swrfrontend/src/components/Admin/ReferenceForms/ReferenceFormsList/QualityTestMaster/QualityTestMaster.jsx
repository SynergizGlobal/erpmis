import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import Swal from 'sweetalert2';
import { Outlet } from 'react-router-dom';
import { FaPlusCircle } from 'react-icons/fa';
import QualityTestMasterList from './QualityTestMasterList';
import styles from './QualityTestMaster.module.css';

const AddQualityTestMasterModal = lazy(
  () => import('./AddQualityTestMasterModal')
);

export default function QualityTestMaster() {
  const [showAddPopup, setShowAddPopup] = useState(false);
  const addButtonRef = useRef(null);
  const [success, setSuccess] = useState(null);
  useEffect(() => {
    if (!success) return;
    Swal.fire({
      icon: 'success', title: 'Quality Test Master', text: success.message,
      returnFocus: false
    }).then(() => {
      setSuccess(null);
      addButtonRef.current?.focus();
    });
  }, [success]);

  return (
    <div className={styles.container}>
      <div className="formHeading">
        <h2 className="center-align">Quality Test Master</h2>
      </div>
      <div className="innerPage">
        <div className={styles.topActions}>
          <button
            ref={addButtonRef}
            type="button"
            className="btn btn-primary"
            onClick={() => setShowAddPopup(true)}
          >
            <FaPlusCircle aria-hidden="true" />
            <span>Add Quality Test Master</span>
          </button>
        </div>
        <QualityTestMasterList />
        {showAddPopup ? (
          <Suspense
            fallback={<p role="status">Loading Add Quality Test Master...</p>}
          >
            <AddQualityTestMasterModal
              onClose={() => setShowAddPopup(false)}
              onSuccess={(result) => { setShowAddPopup(false); setSuccess(result); }}
              returnFocusRef={addButtonRef}
            />
          </Suspense>
        ) : null}
      </div>
      <Outlet />
    </div>
  );
}
