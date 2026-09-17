import React, { useEffect, useRef, useState } from 'react';
import { FaTimes } from 'react-icons/fa';
import QualityTestMasterFields from './QualityTestMasterFields';
import { createEmptyTest } from './qualityTestMasterConfig';
import styles from './AddQualityTestMasterModal.module.css';

export default function AddQualityTestMasterModal({ onClose, returnFocusRef }) {
  const [newTest, setNewTest] = useState(createEmptyTest);
  const [materialMenuOpen, setMaterialMenuOpen] = useState(false);
  const materialSelectRef = useRef(null);
  const modalRef = useRef(null);

  useEffect(() => {
    materialSelectRef.current?.focus();
    const addButton = returnFocusRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
      addButton?.focus();
    };
  }, [returnFocusRef]);

  const handleCloseAdd = () => {
    setMaterialMenuOpen(false);
    onClose();
  };
  const handleFieldChange = (event) => {
    const { name, value, type, checked } = event.target;
    setNewTest((previous) => ({
      ...previous,
      [name]: type === 'checkbox' ? checked : value
    }));
  };
  const handleAddTest = (event) => {
    event.preventDefault();
    // UI preview only: no persistence or success claim.
    handleCloseAdd();
  };
  const handleModalKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      if (materialMenuOpen) setMaterialMenuOpen(false);
      else handleCloseAdd();
      return;
    }
    if (event.key !== 'Tab') return;
    const controls = Array.from(
      modalRef.current.querySelectorAll(
        'button:not(:disabled), input:not(:disabled), select:not(:disabled), [tabindex="0"]'
      )
    ).filter((control) => control.getClientRects().length > 0);
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  };

  return (
    <div className={styles.modalOverlay} onClick={handleCloseAdd}>
      <div
        ref={modalRef}
        className={styles.addModal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-quality-test-title"
        onClick={(event) => event.stopPropagation()}
        onKeyDownCapture={handleModalKeyDown}
      >
        <div className={styles.modalHeader}>
          <h3 id="add-quality-test-title">Add Quality Test Master</h3>
          <button
            type="button"
            className={styles.closeBtn}
            aria-label="Close Add Quality Test Master"
            onClick={handleCloseAdd}
          >
            <FaTimes aria-hidden="true" />
          </button>
        </div>
        <form className={styles.modalForm} onSubmit={handleAddTest} noValidate>
          <div className={styles.modalBody}>
            <QualityTestMasterFields
              newTest={newTest}
              setNewTest={setNewTest}
              handleFieldChange={handleFieldChange}
              materialSelectRef={materialSelectRef}
              materialMenuOpen={materialMenuOpen}
              setMaterialMenuOpen={setMaterialMenuOpen}
            />
          </div>
          <div className={styles.modalActions}>
            <button
              type="button"
              className={styles.modalCancelBtn}
              onClick={handleCloseAdd}
            >
              Cancel
            </button>
            <button type="submit" className={styles.modalSaveBtn}>
              Add
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
