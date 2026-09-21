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
  const [modalMode, setModalMode] = useState(null);
  const addButtonRef = useRef(null);
  const modalTriggerRef = useRef(null);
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

  const openAddModal = () => {
    modalTriggerRef.current = addButtonRef.current;
    setModalMode('add');
  };

  const openEditModal = (trigger) => {
    modalTriggerRef.current = trigger;
    setModalMode('edit');
  };

  const handleAddSuccess = (result) => {
    setModalMode(null);
    setSuccess(result);
  };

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
            onClick={openAddModal}
          >
            <FaPlusCircle aria-hidden="true" />
            <span>Add Quality Test Master</span>
          </button>
        </div>
        <QualityTestMasterList onEdit={openEditModal} />
        {modalMode ? (
          <Suspense
            fallback={
              <p role="status">
                Loading {modalMode === 'edit' ? 'Edit' : 'Add'} Quality Test Master...
              </p>
            }
          >
            <AddQualityTestMasterModal
              mode={modalMode}
              onClose={() => setModalMode(null)}
              onSuccess={modalMode === 'add' ? handleAddSuccess : undefined}
              returnFocusRef={modalTriggerRef}
            />
          </Suspense>
        ) : null}
      </div>
      <Outlet />
    </div>
  );
}
