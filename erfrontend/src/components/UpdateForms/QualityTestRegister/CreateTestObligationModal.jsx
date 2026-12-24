import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Plus, Trash2, X } from 'lucide-react';
import styles from './QualityTestRegister.module.css';
import {
  getTestMastersByMaterial,
  getTestMastersByGroup,
  createManualTestObligation,
} from '../../../api/qualityTestApi';
import QualityTestFormModal from './QualityTestFormModal';
import api from '../../../api/axiosInstance';
import { API_BASE_URL } from '../../../config';
import {
  ATTACHMENT_INPUT_ACCEPT,
  validateAttachmentBatch,
} from './CreateTestObligationModal.schema';

const TEST_SCOPE_OPTIONS = [
  { value: 'MATERIAL', label: 'Material' },
  { value: 'WORK_ACTIVITY', label: 'Work Activity' },
  { value: 'STRUCTURE', label: 'Structure' },
  { value: 'LOCATION', label: 'Location' },
  { value: 'OTHER', label: 'Other' },
];

// Label shown for the free-text "scope reference" field, per scope chosen.
// Only used for non-Material scopes — Material gets its own real dropdown.
const SCOPE_REFERENCE_LABEL = {
  WORK_ACTIVITY: 'Work Activity',
  STRUCTURE: 'Structure Reference',
  LOCATION: 'Location',
  OTHER: 'Description',
};

// No master data/table exists for this yet — placeholder list, easy to
// replace with a real dropdown source once one exists.
const REASON_OPTIONS = [
  'Engineer Instruction',
  'Additional Verification',
  'Site Observation',
  'Re-test Required',
  'Other',
];

// Scopes that have an equivalent Applicable Level in Quality Test Master,
// used to pre-fill the "Add Test" popup.
const ADD_TEST_LEVEL = { MATERIAL: 'Material', WORK_ACTIVITY: 'Activity', STRUCTURE: 'Structure' };

const STEP_LABELS = ['Test Scope & Location', 'Test Details', 'Remarks & Attachments', 'Review & Submit'];

function StepIndicator({ step }) {
  return (
    <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 4, flexWrap: 'wrap' }}>
      {STEP_LABELS.map((label, i) => {
        const n = i + 1;
        const active = n === step;
        const done = n < step;
        return (
          <React.Fragment key={label}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 12,
                fontWeight: active ? 700 : 500,
                color: active ? '#1c3f6e' : done ? '#0f7a3d' : '#6b7789',
              }}
            >
              <span
                style={{
                  display: 'inline-flex',
                  width: 20,
                  height: 20,
                  borderRadius: '50%',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: active ? '#1c3f6e' : done ? '#0f7a3d' : '#e7ecf5',
                  color: active || done ? '#fff' : '#6b7789',
                  fontSize: 11,
                }}
              >
                {n}
              </span>
              {label}
            </span>
            {n < STEP_LABELS.length && <span style={{ color: '#c7d1e0' }}>—</span>}
          </React.Fragment>
        );
      })}
    </div>
  );
}

export default function CreateTestObligationModal({ createdBy, onClose, onCreated }) {
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [showAddTest, setShowAddTest] = useState(false);

  // ---- Dropdown data ----
  const [projectOptions, setProjectOptions] = useState([]);
  const [sectionOptions, setSectionOptions] = useState([]);
  const [contractOptions, setContractOptions] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [testMasters, setTestMasters] = useState([]);

  // ---- Step 1 ----
  const [projectId, setProjectId] = useState('');
  const [sectionId, setSectionId] = useState('');
  const [contractId, setContractId] = useState('');
  const [testScope, setTestScope] = useState('MATERIAL');
  const [materialCode, setMaterialCode] = useState('');
  const [materialName, setMaterialName] = useState('');
  const [batchLotNo, setBatchLotNo] = useState('');
  const [scopeReference, setScopeReference] = useState('');
  const [locationChainage, setLocationChainage] = useState('');

  // ---- Step 2 ----
  const [qualityTestMasterId, setQualityTestMasterId] = useState('');
  const [reason, setReason] = useState('');
  const [instructionReference, setInstructionReference] = useState('');

  // ---- Step 3 ----
  const [remarks, setRemarks] = useState('');
  const [pendingFiles, setPendingFiles] = useState([]);
  const [fileErrors, setFileErrors] = useState([]);
  const [isDragActive, setIsDragActive] = useState(false);
  const fileInputRef = useRef(null);
  const dragDepthRef = useRef(0);

  // ---- Step 4 ----
  const [requiredByDate, setRequiredByDate] = useState('');

  useEffect(() => {
    const handleEscape = (event) => {
      // The Add Test popup handles its own Escape.
      if (event.key === 'Escape' && !showAddTest) onClose();
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [onClose, showAddTest]);

  const handleBackdropClick = (event) => {
    if (event.target === event.currentTarget) onClose();
  };

  useEffect(() => {
    api
      .get(`${API_BASE_URL}/material-receipt/dropdown-projects`)
      .then((res) => {
        if (res.data.success) setProjectOptions(res.data.data ?? []);
      })
      .catch((err) => console.error('Error loading projects:', err));

    api
      .get(`${API_BASE_URL}/material-receipt/dropdown-materials`)
      .then((res) => {
        if (res.data.success) setMaterials(res.data.data ?? []);
      })
      .catch((err) => console.error('Error loading materials:', err));
  }, []);

  useEffect(() => {
    if (!projectId) {
      setSectionOptions([]);
      setContractOptions([]);
      return;
    }
    api
      .get(`${API_BASE_URL}/material-receipt/dropdown-sections`, { params: { projectIdFk: projectId } })
      .then((res) => {
        if (res.data.success) setSectionOptions(res.data.data ?? []);
      })
      .catch((err) => console.error('Error loading sections:', err));

    api
      .get(`${API_BASE_URL}/material-receipt/dropdown-contracts`, { params: { projectIdFk: projectId } })
      .then((res) => {
        if (res.data.success) setContractOptions(res.data.data ?? []);
      })
      .catch((err) => console.error('Error loading contracts:', err));
  }, [projectId]);

  // Test dropdown source depends on scope: Material uses the real Material
  // Master lookup; other scopes fall back to Quality Test Master's
  // materialGroup field, reused here as a general grouping key since no
  // dedicated Work Activity / Structure master exists yet.
  const loadTestMasters = useCallback(async () => {
    try {
      let list = [];
      if (testScope === 'MATERIAL') {
        if (materialCode) list = (await getTestMastersByMaterial(materialCode)) ?? [];
      } else {
        list = (await getTestMastersByGroup(testScope)) ?? [];
      }
      setTestMasters(list);
      return list;
    } catch (err) {
      console.error('Error loading tests:', err);
      return [];
    }
  }, [testScope, materialCode]);

  useEffect(() => {
    setQualityTestMasterId('');
    loadTestMasters();
  }, [loadTestMasters]);

  // Pre-fill for the "Add Test" popup, from the scope chosen in Step 1.
  const addTestInitialValues = {
    applicableLevel: ADD_TEST_LEVEL[testScope] || 'Material',
    materialCode: testScope === 'MATERIAL' ? materialCode : '',
    // Same key the Test dropdown looks up for non-Material scopes, so the new
    // test shows up in it straight after saving.
    materialGroup: testScope === 'MATERIAL' ? '' : testScope,
  };

  const handleTestAdded = async (saved, payload) => {
    setShowAddTest(false);
    const list = await loadTestMasters();
    const created = list.find(
      (m) =>
        (saved?.id != null && String(m.id) === String(saved.id)) ||
        (payload?.testCode && m.testCode === payload.testCode)
    );
    if (created) setQualityTestMasterId(String(created.id));
  };

  const canAddTest = testScope in ADD_TEST_LEVEL && (testScope !== 'MATERIAL' || Boolean(materialCode));

  const handleProjectChange = (e) => {
    setProjectId(e.target.value);
    setSectionId('');
    setContractId('');
  };

  const handleMaterialChange = (e) => {
    const code = e.target.value;
    setMaterialCode(code);
    const picked = materials.find((m) => m.materialCode === code);
    setMaterialName(picked ? picked.materialName : '');
  };

  const queueFiles = (files) => {
    const { acceptedFiles, errors } = validateAttachmentBatch(files, pendingFiles);

    setFileErrors(errors);
    if (acceptedFiles.length) {
      setPendingFiles((previousFiles) => [...previousFiles, ...acceptedFiles]);
    }
  };

  const handleFileInputChange = (event) => {
    if (event.target.files?.length) queueFiles(event.target.files);
    event.target.value = '';
  };

  const handleDragEnter = (event) => {
    event.preventDefault();
    dragDepthRef.current += 1;
    setIsDragActive(true);
  };

  const handleDragLeave = (event) => {
    event.preventDefault();
    dragDepthRef.current -= 1;
    if (dragDepthRef.current <= 0) {
      dragDepthRef.current = 0;
      setIsDragActive(false);
    }
  };

  const handleDragOver = (event) => {
    event.preventDefault();
  };

  const handleDrop = (event) => {
    event.preventDefault();
    dragDepthRef.current = 0;
    setIsDragActive(false);
    if (event.dataTransfer.files?.length) queueFiles(event.dataTransfer.files);
  };

  const handleDropZoneKeyDown = (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      fileInputRef.current?.click();
    }
  };

  const removePendingFile = (index) => {
    setPendingFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const validateStep = (n) => {
    setError(null);
    if (n === 1) {
      if (!projectId || !contractId) {
        setError('Project and Contract are required.');
        return false;
      }
      if (testScope === 'MATERIAL' && !materialCode) {
        setError('Select a material.');
        return false;
      }
      if (testScope !== 'MATERIAL' && !scopeReference.trim()) {
        setError(`${SCOPE_REFERENCE_LABEL[testScope]} is required.`);
        return false;
      }
    }
    if (n === 2) {
      if (!qualityTestMasterId) {
        setError('Select a test.');
        return false;
      }
      if (!reason) {
        setError('Select a Reason / Engineer Instruction.');
        return false;
      }
    }
    if (n === 3) {
      if (!remarks.trim()) {
        setError('Remarks are required.');
        return false;
      }
    }
    return true;
  };

  const goNext = () => {
    if (!validateStep(step)) return;
    setStep((s) => Math.min(4, s + 1));
  };

  const goBack = () => {
    setError(null);
    setStep((s) => Math.max(1, s - 1));
  };

  const handleSubmit = async () => {
    if (!validateStep(3)) {
      setStep(3);
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const created = await createManualTestObligation(
        {
          projectId,
          sectionId: sectionId || null,
          contractId,
          testScope,
          materialCode: testScope === 'MATERIAL' ? materialCode : null,
          materialName: testScope === 'MATERIAL' ? materialName : null,
          scopeReference: testScope !== 'MATERIAL' ? scopeReference : null,
          locationChainage: locationChainage || null,
          qualityTestMasterId: Number(qualityTestMasterId),
          reason,
          instructionReference: instructionReference || null,
          batchLotNo: batchLotNo || null,
          remarks,
          requiredByDate: requiredByDate || null,
          createdBy,
        },
        pendingFiles
      );
      onCreated && onCreated(created);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to create test obligation.');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedTestMaster = testMasters.find((m) => String(m.id) === String(qualityTestMasterId));
  const selectedProjectName = projectOptions.find((p) => (p.projectIdFk ?? p.id) === projectId)?.projectName;
  const selectedSectionName = sectionOptions.find((s) => (s.section_id ?? s.id) === sectionId)?.section_name;
  const selectedContractName = contractOptions.find((c) => c.id === contractId)?.name;

  return (
    <>
    {createPortal(
    <div className={styles.modalOverlay} onMouseDown={handleBackdropClick}>
      <section
        className={`${styles.modalContent} ${styles.editModalContent}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-test-obligation-title"
      >
        <header className={styles.editModalHeader}>
          <h2 id="create-test-obligation-title">Create Test Obligation (Manual Test)</h2>
          <button type="button" className={styles.modalClose} onClick={onClose} aria-label="Close">
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        <div className={styles.editModalBody}>
          <StepIndicator step={step} />

          {error && (
            <span className={styles.fieldError} role="alert">
              {error}
            </span>
          )}

          {/* ---------------- STEP 1 ---------------- */}
          {step === 1 && (
            <>
              <h3 style={{ fontSize: 14, margin: '8px 0' }}>1. Test Scope &amp; Location</h3>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                <div className={styles.formGroup}>
                  <label>
                    Project <span className={styles.requiredMark}>*</span>
                  </label>
                  <select value={projectId} onChange={handleProjectChange}>
                    <option value="">Select Project</option>
                    {projectOptions.filter(el => el.projectIdFk && el.projectName).map((p) => (
                      <option key={p.projectIdFk ?? p.id} value={p.projectIdFk ?? p.id}>
                        {p.projectName ?? p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className={styles.formGroup}>
                  <label>
                    Section <span className={styles.requiredMark}>*</span>
                  </label>
                  <select value={sectionId} onChange={(e) => setSectionId(e.target.value)} disabled={!projectId}>
                    <option value="">Select Section</option>
                    {sectionOptions.map((s) => (
                      <option key={s.section_id ?? s.id} value={s.section_id ?? s.id}>
                        {s.section_name ?? s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className={styles.formGroup}>
                  <label>
                    Contract <span className={styles.requiredMark}>*</span>
                  </label>
                  <select value={contractId} onChange={(e) => setContractId(e.target.value)} disabled={!projectId}>
                    <option value="">Select Contract</option>
                    {contractOptions.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className={styles.formGroup} style={{ marginTop: 12 }}>
                <label>
                  Test Scope <span className={styles.requiredMark}>*</span>
                </label>
                <div className={styles.statusRadioGroup}>
                  {TEST_SCOPE_OPTIONS.map((opt) => (
                    <label key={opt.value} className={styles.statusRadioOption}>
                      <input
                        type="radio"
                        name="test-scope"
                        checked={testScope === opt.value}
                        onChange={() => {
                          setTestScope(opt.value);
                          setScopeReference('');
                        }}
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginTop: 12 }}>
                {testScope === 'MATERIAL' ? (
                  <>
                    <div className={styles.formGroup}>
                      <label>Material</label>
                      <select value={materialCode} onChange={handleMaterialChange}>
                        <option value="">Select Material</option>
                        {materials.map((m) => (
                          <option key={m.materialCode} value={m.materialCode}>
                            {m.materialName}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className={styles.formGroup}>
                      <label>Batch / Lot No.</label>
                      {/* NOTE: no real batch/lot lookup source confirmed to
                          exist (e.g. tied to actual Material Receipts) —
                          free-text for now. */}
                      <input value={batchLotNo} onChange={(e) => setBatchLotNo(e.target.value)} placeholder="Enter batch / lot" />
                    </div>
                  </>
                ) : (
                  <div className={styles.formGroup} style={{ gridColumn: 'span 2' }}>
                    <label>
                      {SCOPE_REFERENCE_LABEL[testScope]} <span className={styles.requiredMark}>*</span>
                    </label>
                    <input
                      value={scopeReference}
                      onChange={(e) => setScopeReference(e.target.value)}
                      placeholder={`Enter ${SCOPE_REFERENCE_LABEL[testScope].toLowerCase()}`}
                    />
                  </div>
                )}

                <div className={styles.formGroup}>
                  <label>Location / Chainage (Optional)</label>
                  <input
                    value={locationChainage}
                    onChange={(e) => setLocationChainage(e.target.value)}
                    placeholder="e.g. Pile P-104"
                  />
                </div>
              </div>
            </>
          )}

          {/* ---------------- STEP 2 ---------------- */}
          {step === 2 && (
            <>
              <h3 style={{ fontSize: 14, margin: '8px 0' }}>2. Test Details</h3>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className={styles.formGroup}>
                  <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span>
                      Test Name <span className={styles.requiredMark}>*</span>
                    </span>
                    {testScope in ADD_TEST_LEVEL && (
                      <button
                        type="button"
                        className="btn btn-white"
                        style={{ padding: '2px 8px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                        onClick={() => setShowAddTest(true)}
                        disabled={!canAddTest}
                        title={canAddTest ? 'Add a new test to the Quality Test Master' : 'Select a material in Step 1 first'}
                      >
                        <Plus size={12} aria-hidden="true" /> Add Test
                      </button>
                    )}
                  </label>
                  <select value={qualityTestMasterId} onChange={(e) => setQualityTestMasterId(e.target.value)}>
                    <option value="">Select Test</option>
                    {testMasters.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.testName}
                      </option>
                    ))}
                  </select>
                  {testMasters.length === 0 && (
                    <span className={styles.fieldHint}>No active tests configured for this scope.</span>
                  )}
                </div>

                <div className={styles.formGroup}>
                  <label>Frequency Basis</label>
                  <input value="Manual" disabled />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 12 }}>
                <div className={styles.formGroup}>
                  <label>
                    Reason / Engineer Instruction <span className={styles.requiredMark}>*</span>
                  </label>
                  <select value={reason} onChange={(e) => setReason(e.target.value)}>
                    <option value="">Select Reason</option>
                    {REASON_OPTIONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div className={styles.formGroup}>
                  <label>Instruction / Reference (Optional)</label>
                  <textarea
                    value={instructionReference}
                    onChange={(e) => setInstructionReference(e.target.value)}
                    placeholder="Enter instruction or reference"
                    maxLength={250}
                  />
                  <span className={styles.characterCounter}>{instructionReference.length}/250</span>
                </div>
              </div>

              <div className={styles.formGroup} style={{ marginTop: 12 }}>
                <label>Required By Date (Optional)</label>
                <input type="date" value={requiredByDate} onChange={(e) => setRequiredByDate(e.target.value)} />
              </div>
            </>
          )}

          {/* ---------------- STEP 3 ---------------- */}
          {step === 3 && (
            <>
              <h3 style={{ fontSize: 14, margin: '8px 0' }}>3. Remarks &amp; Attachments</h3>

              <div className={styles.formGroup}>
                <label>
                  Remarks <span className={styles.requiredMark}>*</span>
                </label>
                <textarea
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Enter remarks"
                  maxLength={500}
                />
                <span className={styles.characterCounter}>{remarks.length}/500</span>
              </div>

              <div className={styles.formGroup} style={{ marginTop: 12 }}>
                <label>Attachments (Optional)</label>
                <div
                  className={`${styles.staticDropZone} ${isDragActive ? styles.dragActive : ''}`}
                  role="button"
                  tabIndex={0}
                  aria-describedby={`create-obligation-attachment-help${fileErrors.length ? ' create-obligation-attachment-errors' : ''}`}
                  onClick={(event) => {
                    if (event.target !== fileInputRef.current) fileInputRef.current?.click();
                  }}
                  onKeyDown={handleDropZoneKeyDown}
                  onDragEnter={handleDragEnter}
                  onDragLeave={handleDragLeave}
                  onDragOver={handleDragOver}
                  onDrop={handleDrop}
                >
                  <strong>Click to upload or drag and drop</strong>
                  <span id="create-obligation-attachment-help">PDF, JPG, JPEG, PNG (Max. 10 MB each; 50 MB total)</span>
                  <input
                    ref={fileInputRef}
                    className={styles.fileInput}
                    type="file"
                    multiple
                    accept={ATTACHMENT_INPUT_ACCEPT}
                    onChange={handleFileInputChange}
                  />
                </div>

                {fileErrors.length > 0 && (
                  <ul id="create-obligation-attachment-errors" className={styles.fileErrors} aria-live="polite">
                    {fileErrors.map((fileError, index) => (
                      <li key={`${fileError}-${index}`}>{fileError}</li>
                    ))}
                  </ul>
                )}

                {pendingFiles.length > 0 && (
                  <div className={styles.submittedAttachmentList} style={{ marginTop: 8 }}>
                    {pendingFiles.map((file, i) => (
                      <div className={styles.submittedAttachmentCard} key={i}>
                        <div>
                          <strong>{file.name}</strong>
                        </div>
                        <button
                          type="button"
                          className={styles.attachmentRemoveButton}
                          onClick={() => removePendingFile(i)}
                          aria-label={`Remove ${file.name}`}
                          title={`Remove ${file.name}`}
                        >
                          <Trash2 size={16} aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {/* ---------------- STEP 4 ---------------- */}
          {step === 4 && (
            <>
              <h3 style={{ fontSize: 14, margin: '8px 0' }}>4. Review &amp; Submit</h3>

              <div className={styles.testDetailsGrid}>
                {[
                  ['Project', selectedProjectName || projectId],
                  ['Section', selectedSectionName || sectionId || '—'],
                  ['Contract', selectedContractName || contractId],
                  ['Test Scope', TEST_SCOPE_OPTIONS.find((o) => o.value === testScope)?.label],
                  [
                    testScope === 'MATERIAL' ? 'Material' : SCOPE_REFERENCE_LABEL[testScope],
                    testScope === 'MATERIAL' ? materialName || materialCode : scopeReference,
                  ],
                  ['Batch / Lot No.', batchLotNo || '—'],
                  ['Location / Chainage', locationChainage || '—'],
                  ['Test Name', selectedTestMaster?.testName || '—'],
                  ['Reason / Instruction', reason],
                  ['Instruction / Reference', instructionReference || '—'],
                  ['Required By Date', requiredByDate || '—'],
                  ['Remarks', remarks],
                  ['Attachments', pendingFiles.length > 0 ? `${pendingFiles.length} file(s)` : 'None'],
                ].map(([label, value]) => (
                  <div className={styles.testDetailItem} key={label}>
                    <span>{label}</span>
                    <strong>{value}</strong>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        <footer className={styles.editModalFooter}>
          {step > 1 && (
            <button type="button" className="btn btn-white" onClick={goBack} disabled={submitting}>
              Back
            </button>
          )}
          <button type="button" className="btn btn-white" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          {step < 4 ? (
            <button type="button" className="btn btn-primary" onClick={goNext}>
              Next
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>
              {submitting ? 'Creating…' : 'Submit'}
            </button>
          )}
        </footer>
      </section>
    </div>,
    document.body
    )}
    {showAddTest && (
      <QualityTestFormModal
        initialValues={addTestInitialValues}
        materials={materials}
        onClose={() => setShowAddTest(false)}
        onSaved={handleTestAdded}
      />
    )}
    </>
  );
}