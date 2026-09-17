import React, { lazy, Suspense, useRef, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { FaPlusCircle } from 'react-icons/fa';
import styles from './QualityTestMaster.module.css';

const AddQualityTestMasterModal = lazy(
  () => import('./AddQualityTestMasterModal')
);

export default function QualityTestMaster() {
  const [showAddPopup, setShowAddPopup] = useState(false);
  const addButtonRef = useRef(null);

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
        {showAddPopup ? (
          <Suspense
            fallback={<p role="status">Loading Add Quality Test Master?</p>}
          >
            <AddQualityTestMasterModal
              onClose={() => setShowAddPopup(false)}
              returnFocusRef={addButtonRef}
            />
          </Suspense>
        ) : null}
      </div>
      <Outlet />
    </div>
  );
}
