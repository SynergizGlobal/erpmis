import React, { useEffect, useRef, useState } from 'react';
import { FaTimes } from 'react-icons/fa';
import QualityTestMasterFields from './QualityTestMasterFields';
import { createEmptyTest } from './qualityTestMasterConfig';
import {
  loadMaterials,
  addQualityTest,
  validateDraft,
  buildPayload
} from './qualityTestMasterApi';
import styles from './AddQualityTestMasterModal.module.css';

export default function AddQualityTestMasterModal({
  mode = 'add',
  onClose,
  onSuccess,
  returnFocusRef
}) {
  const isEditMode = mode === 'edit';
  const modalTitle = isEditMode
    ? 'Edit Quality Test Master'
    : 'Add Quality Test Master';
  const closeLabel = `Close ${modalTitle}`;
  const [draft, setDraft] = useState(createEmptyTest);
  const [materials, setMaterials] = useState([]);
  const [materialLoading, setMaterialLoading] = useState(true);
  const [materialError, setMaterialError] = useState(null);
  const [retry, setRetry] = useState(0);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [materialMenuOpen, setMaterialMenuOpen] = useState(false);
  const badInputs = useRef({});
  const submitting = useRef(false);
  const suppressRestore = useRef(false);
  const materialSelectRef = useRef(null);
  const modalRef = useRef(null);
  const summaryRef = useRef(null);
  const needsErrorFocus = useRef(false);
  const [focusError, setFocusError] = useState(0);

  useEffect(() => {
    modalRef.current?.focus();
    const returnTarget = returnFocusRef.current;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = overflow;
      if (!suppressRestore.current) returnTarget?.focus();
    };
  }, [returnFocusRef]);
  useEffect(() => {
    const controller = new AbortController();
    setMaterialLoading(true);
    setMaterialError(null);
    loadMaterials(controller.signal)
      .then((options) => {
        if (!controller.signal.aborted) setMaterials(options);
      })
      .catch((error) => {
        if (controller.signal.aborted || error.code === 'ERR_CANCELED')
          return;
        setMaterialError({
          forbidden: error.response?.status === 403,
          message:
            error.response?.status === 403
              ? 'You do not have access to materials.'
              : 'Unable to load materials.'
        });
      })
      .finally(() => {
        if (!controller.signal.aborted) setMaterialLoading(false);
      });
    return () => controller.abort();
  }, [retry]);
  useEffect(() => {
    if (!focusError || saving || !needsErrorFocus.current) return;
    needsErrorFocus.current = false;
    const first = Object.keys(errors)[0];
    if (first === 'materialCode') materialSelectRef.current?.focus();
    else if (first === 'active')
      modalRef.current.querySelector('#quality-test-active-yes')?.focus();
    else {
      const control =
        first &&
        Array.from(modalRef.current.querySelectorAll('[id]')).find(
          (element) => element.id === `quality-test-${first}`
        );
      if (control) control.focus();
      else summaryRef.current?.focus();
    }
  }, [focusError, errors, saving]);

  const close = () => {
    if (!submitting.current) onClose();
  };
  const onValueChange = (name, value) => {
    setDraft((previous) => ({ ...previous, [name]: value }));
    setMessage('');
    const discarded =
      name === 'frequencyBasis'
        ? value === 'WEEKLY_TIME'
          ? ['frequencyQuantity', 'frequencyUnit']
          : ['periodDays']
        : [];
    discarded.forEach((field) => {
      delete badInputs.current[field];
    });
    setErrors((previous) => {
      const next = { ...previous };
      delete next[name === 'material' ? 'materialCode' : name];
      delete next._form;
      discarded.forEach((field) => {
        delete next[field];
      });
      return next;
    });
  };
  const handleFieldChange = (event) => {
    const { name, value, validity } = event.target;
    badInputs.current[name] = validity.badInput;
    onValueChange(name, value);
  };
  const isPrimaryActionDisabled =
    saving || materialLoading || !!materialError || !materials.length;
  const submit = async (event) => {
    event.preventDefault();
    if (submitting.current || isPrimaryActionDisabled) return;
    if (isEditMode) {
      onClose();
      return;
    }
    const validation = validateDraft(draft, badInputs.current);
    setErrors(validation);
    if (Object.keys(validation).length) {
      setMessage('Please correct the highlighted fields.');
      needsErrorFocus.current = true;
      setFocusError((value) => value + 1);
      return;
    }
    submitting.current = true;
    setSaving(true);
    setMessage('');
    setMaterialMenuOpen(false);
    modalRef.current.focus();
    try {
      const result = await addQualityTest(buildPayload(draft));
      suppressRestore.current = true;
      onSuccess(result);
    } catch (error) {
      setErrors(error.response?.data?.errors || {});
      setMessage(
        error.response?.status === 403
          ? 'You do not have permission to add a specification.'
          : error.response?.data?.message ||
          'Unable to add the test specification. Please try again.'
      );
      needsErrorFocus.current = true;
      setFocusError((value) => value + 1);
      submitting.current = false;
      setSaving(false);
    }
  };
  const onKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      if (materialMenuOpen) setMaterialMenuOpen(false);
      else close();
    }
    if (event.key !== 'Tab') return;
    const controls = Array.from(
      modalRef.current.querySelectorAll(
        'button:not(:disabled), input:not(:disabled), select:not(:disabled), [tabindex="0"]'
      )
    ).filter(
      (control) =>
        control.getClientRects().length &&
        !control.closest('[aria-disabled="true"]')
    );
    const first = controls[0],
      last = controls[controls.length - 1];
    const inside = controls.includes(document.activeElement);
    if (
      !controls.length ||
      !inside ||
      (event.shiftKey
        ? document.activeElement === first
        : document.activeElement === last)
    ) {
      event.preventDefault();
      (event.shiftKey ? last : first)?.focus();
      if (!controls.length) modalRef.current.focus();
    }
  };
  return (
    <div className={styles.modalOverlay} onClick={close}>
      <div
        ref={modalRef}
        className={styles.addModal}
        role="dialog"
        aria-modal="true"
        aria-busy={saving}
        aria-labelledby="quality-test-master-modal-title"
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
        onKeyDownCapture={onKeyDown}
      >
        <div className={styles.modalHeader}>
          <h3 id="quality-test-master-modal-title">{modalTitle}</h3>
          <button
            type="button"
            className={styles.closeBtn}
            aria-label={closeLabel}
            disabled={saving}
            onClick={close}
          >
            <FaTimes aria-hidden="true" />
          </button>
        </div>
        <form className={styles.modalForm} onSubmit={submit} noValidate>
          <div className={styles.modalBody}>
            {message ? (
              <div
                ref={summaryRef}
                className={styles.errorSummary}
                role="alert"
                tabIndex={-1}
              >
                {message}
              </div>
            ) : null}
            <div className={styles.materialStatus}>
              {materialLoading ? (
                <p role="status">Loading materials...</p>
              ) : materialError ? (
                <p role="alert">
                  {materialError.message}{' '}
                  {!materialError.forbidden ? (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        setRetry((value) => value + 1)
                      }
                    >
                      Retry
                    </button>
                  ) : null}
                </p>
              ) : !materials.length ? (
                <p role="status">No materials are available.</p>
              ) : null}
            </div>
            <QualityTestMasterFields
              newTest={draft}
              onValueChange={onValueChange}
              handleFieldChange={handleFieldChange}
              materialSelectRef={materialSelectRef}
              materialMenuOpen={materialMenuOpen}
              setMaterialMenuOpen={setMaterialMenuOpen}
              materials={materials}
              materialLoading={materialLoading}
              disabled={saving}
              errors={errors}
            />
          </div>
          <div className={styles.modalActions}>
            <button
              type="button"
              className={styles.modalCancelBtn}
              disabled={saving}
              onClick={close}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={styles.modalSaveBtn}
              disabled={isPrimaryActionDisabled}
            >
              {isEditMode ? 'Update' : saving ? 'Adding...' : 'Add'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
