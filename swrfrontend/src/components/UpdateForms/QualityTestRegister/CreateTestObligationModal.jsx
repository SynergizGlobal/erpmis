import React, { useEffect, useState } from "react";
import { UploadCloud, X } from "lucide-react";
import styles from "./QualityTestRegister.module.css";

const STEPS = [
  "Test Scope & Location",
  "Test Details",
  "Remarks & Attachments",
  "Review & Submit"
];

const INITIAL_FORM_DATA = {
  project: "",
  section: "",
  contract: "",
  testScope: "Material",
  material: "",
  batchLotNo: "",
  locationChainage: "",
  testName: "",
  frequencyBasis: "Manual",
  reasonInstruction: "",
  instructionReference: "",
  remarks: ""
};

const PROJECT_OPTIONS = {
  "Doubling Hospet–Hubballi": {
    sections: ["Hospet–Hubballi"],
    contracts: ["SWR/HPL/HL/CI/01", "SWR/HPL/HL/CI/02"]
  },
  "Ballari–Chikjajur": {
    sections: ["Ballari–Chikjajur"],
    contracts: ["SWR/BLR/CKJ/01", "SWR/BLR/CKJ/02"]
  },
  "Devangere–Harhar": {
    sections: ["Dvg–Harhar"],
    contracts: ["SWR/DVG/HRG/01"]
  }
};

const MATERIAL_OPTIONS = [
  "Borrow Soil",
  "M-Sand",
  "Cement",
  "Steel",
  "ACC",
  "Sand",
  "Bitumen",
  "GSB",
  "Concrete",
  "Fly Ash"
];

const TEST_SCOPE_OPTIONS = [
  "Material",
  "Work Activity",
  "Structure",
  "Location",
  "Other"
];

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_FILE_EXTENSIONS = ["pdf", "jpg", "jpeg", "png"];
const ALLOWED_FILE_TYPES = ["application/pdf", "image/jpeg", "image/png"];

function RequiredMark() {
  return <span className={styles.requiredMark}>*</span>;
}

function FieldError({ id, message }) {
  return message ? (
    <span id={id} className={styles.fieldError} role="alert">
      {message}
    </span>
  ) : null;
}

function Stepper({ currentStep }) {
  return (
    <div className={styles.stepper} aria-label={`Step ${currentStep} of 4`}>
      {STEPS.map((step, index) => {
        const stepNumber = index + 1;
        const status =
          stepNumber === currentStep
            ? styles.stepActive
            : stepNumber < currentStep
              ? styles.stepCompleted
              : styles.stepUpcoming;

        return (
          <React.Fragment key={step}>
            <div className={`${styles.stepItem} ${status}`}>
              <span className={styles.stepIndicator}>{stepNumber}</span>
              <span className={styles.stepLabel}>{step}</span>
            </div>
            {stepNumber < STEPS.length && (
              <span className={styles.stepConnector} aria-hidden="true" />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

export default function CreateTestObligationModal({ onClose }) {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [errors, setErrors] = useState({});
  const [attachments, setAttachments] = useState([]);
  const [fileErrors, setFileErrors] = useState([]);
  const [isDragging, setIsDragging] = useState(false);

  const selectedProject = PROJECT_OPTIONS[formData.project];

  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [onClose]);

  const clearFieldError = (name) => {
    setErrors((previous) => {
      if (!previous[name]) return previous;
      const nextErrors = { ...previous };
      delete nextErrors[name];
      return nextErrors;
    });
  };

  const handleFieldChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
      ...(name === "project" ? { section: "", contract: "" } : {})
    }));

    clearFieldError(name);
    if (name === "project") {
      clearFieldError("section");
      clearFieldError("contract");
    }
  };

  const validateCurrentStep = () => {
    const nextErrors = {};
    const isBlank = (value) => !value || !value.trim();

    if (currentStep === 1) {
      if (isBlank(formData.project)) nextErrors.project = "Project is required.";
      if (isBlank(formData.section)) nextErrors.section = "Section is required.";
      if (isBlank(formData.contract)) nextErrors.contract = "Contract is required.";
      if (isBlank(formData.testScope)) nextErrors.testScope = "Test Scope is required.";
      if (isBlank(formData.material)) nextErrors.material = "Material is required.";
      if (isBlank(formData.batchLotNo)) {
        nextErrors.batchLotNo = "Batch/Lot No. is required.";
      }
    }

    if (currentStep === 2) {
      if (isBlank(formData.testName)) nextErrors.testName = "Test Name is required.";
      if (isBlank(formData.reasonInstruction)) {
        nextErrors.reasonInstruction = "Reason / Engineer Instruction is required.";
      }
      if (formData.instructionReference.length > 250) {
        nextErrors.instructionReference = "Maximum 250 characters allowed.";
      }
    }

    if (currentStep === 3) {
      if (isBlank(formData.remarks)) nextErrors.remarks = "Remarks are required.";
      if (formData.remarks.length > 500) {
        nextErrors.remarks = "Maximum 500 characters allowed.";
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleNext = () => {
    if (validateCurrentStep()) {
      setCurrentStep((step) => Math.min(step + 1, STEPS.length));
    }
  };

  const handleBack = () => {
    setErrors({});
    setCurrentStep((step) => Math.max(step - 1, 1));
  };

  const handleBackdropClick = (event) => {
    if (event.target === event.currentTarget) {
      onClose();
    }
  };

  const validateFile = (file) => {
    const extension = file.name.split(".").pop()?.toLowerCase();
    const isAllowedType =
      ALLOWED_FILE_TYPES.includes(file.type) ||
      ALLOWED_FILE_EXTENSIONS.includes(extension);

    if (!isAllowedType) {
      return `${file.name}: only PDF, JPG, JPEG, and PNG files are supported.`;
    }
    if (file.size > MAX_FILE_SIZE) {
      return `${file.name}: file size must not exceed 10 MB.`;
    }
    return null;
  };

  const addFiles = (fileList) => {
    const incomingFiles = Array.from(fileList || []);
    const nextFileErrors = [];
    const validFiles = [];

    incomingFiles.forEach((file) => {
      const error = validateFile(file);
      if (error) nextFileErrors.push(error);
      else validFiles.push(file);
    });

    setFileErrors(nextFileErrors);
    if (validFiles.length) {
      setAttachments((previous) => [...previous, ...validFiles]);
    }
  };

  const handleFileInput = (event) => {
    addFiles(event.target.files);
    event.target.value = "";
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    addFiles(event.dataTransfer.files);
  };

  const handleRemoveFile = (fileIndex) => {
    setAttachments((previous) =>
      previous.filter((_, index) => index !== fileIndex)
    );
  };

  const handleFormSubmit = (event) => {
    event.preventDefault();
    if (currentStep < STEPS.length) handleNext();
    else onClose();
  };

  const renderStepOne = () => (
    <>
      <h3 className={styles.stepTitle}>1. Test Scope &amp; Location</h3>
      <div className={styles.formGridThree}>
        <div className={styles.formGroup}>
          <label htmlFor="test-project">Project <RequiredMark /></label>
          <select
            id="test-project"
            name="project"
            value={formData.project}
            onChange={handleFieldChange}
            aria-describedby={errors.project ? "test-project-error" : undefined}
          >
            <option value="">Select Project</option>
            {Object.keys(PROJECT_OPTIONS).map((project) => (
              <option key={project} value={project}>{project}</option>
            ))}
          </select>
          <FieldError id="test-project-error" message={errors.project} />
        </div>

        <div className={styles.formGroup}>
          <label htmlFor="test-section">Section <RequiredMark /></label>
          <select
            id="test-section"
            name="section"
            value={formData.section}
            onChange={handleFieldChange}
            disabled={!selectedProject}
            aria-describedby={errors.section ? "test-section-error" : undefined}
          >
            <option value="">Select Section</option>
            {(selectedProject?.sections || []).map((section) => (
              <option key={section} value={section}>{section}</option>
            ))}
          </select>
          <FieldError id="test-section-error" message={errors.section} />
        </div>

        <div className={styles.formGroup}>
          <label htmlFor="test-contract">Contract <RequiredMark /></label>
          <select
            id="test-contract"
            name="contract"
            value={formData.contract}
            onChange={handleFieldChange}
            disabled={!selectedProject}
            aria-describedby={errors.contract ? "test-contract-error" : undefined}
          >
            <option value="">Select Contract</option>
            {(selectedProject?.contracts || []).map((contract) => (
              <option key={contract} value={contract}>{contract}</option>
            ))}
          </select>
          <FieldError id="test-contract-error" message={errors.contract} />
        </div>
      </div>

      <fieldset className={styles.scopeFieldset}>
        <legend>Test Scope <RequiredMark /></legend>
        <div className={styles.radioGroup}>
          {TEST_SCOPE_OPTIONS.map((scope) => (
            <label key={scope} className={styles.radioOption}>
              <input
                type="radio"
                name="testScope"
                value={scope}
                checked={formData.testScope === scope}
                onChange={handleFieldChange}
              />
              <span>{scope}</span>
            </label>
          ))}
        </div>
        <FieldError id="test-scope-error" message={errors.testScope} />
      </fieldset>

      <div className={styles.formGridThree}>
        <div className={styles.formGroup}>
          <label htmlFor="test-material">Material <RequiredMark /></label>
          <select
            id="test-material"
            name="material"
            value={formData.material}
            onChange={handleFieldChange}
            aria-describedby={errors.material ? "test-material-error" : undefined}
          >
            <option value="">Select Material</option>
            {MATERIAL_OPTIONS.map((material) => (
              <option key={material} value={material}>{material}</option>
            ))}
          </select>
          <FieldError id="test-material-error" message={errors.material} />
        </div>

        <div className={styles.formGroup}>
          <label htmlFor="test-batch">Batch/Lot No. <RequiredMark /></label>
          <input
            id="test-batch"
            name="batchLotNo"
            type="text"
            value={formData.batchLotNo}
            onChange={handleFieldChange}
            placeholder="Enter Batch/Lot No."
            aria-describedby={errors.batchLotNo ? "test-batch-error" : undefined}
          />
          <FieldError id="test-batch-error" message={errors.batchLotNo} />
        </div>

        <div className={styles.formGroup}>
          <label htmlFor="test-location">Location/Chainage <span className={styles.optionalText}>(Optional)</span></label>
          <input
            id="test-location"
            name="locationChainage"
            type="text"
            value={formData.locationChainage}
            onChange={handleFieldChange}
            placeholder="Enter Chainage or Location"
          />
        </div>
      </div>
    </>
  );

  const renderStepTwo = () => (
    <>
      <h3 className={styles.stepTitle}>2. Test Details</h3>
      <div className={styles.formGridTwo}>
        <div className={styles.formGroup}>
          <label htmlFor="test-name">Test Name <RequiredMark /></label>
          <input
            id="test-name"
            name="testName"
            type="text"
            value={formData.testName}
            onChange={handleFieldChange}
            placeholder="Enter Test Name"
            aria-describedby={errors.testName ? "test-name-error" : undefined}
          />
          <FieldError id="test-name-error" message={errors.testName} />
        </div>

        <div className={styles.formGroup}>
          <label htmlFor="frequency-basis">Frequency Basis</label>
          <input
            id="frequency-basis"
            type="text"
            value={formData.frequencyBasis}
            readOnly
            disabled
          />
        </div>

        <div className={styles.formGroup}>
          <label htmlFor="reason-instruction">Reason / Engineer Instruction <RequiredMark /></label>
          <input
            id="reason-instruction"
            name="reasonInstruction"
            type="text"
            value={formData.reasonInstruction}
            onChange={handleFieldChange}
            placeholder="Enter Reason or Engineer Instruction"
            aria-describedby={errors.reasonInstruction ? "reason-instruction-error" : undefined}
          />
          <FieldError id="reason-instruction-error" message={errors.reasonInstruction} />
        </div>

        <div className={styles.formGroup}>
          <label htmlFor="instruction-reference">Instruction / Reference <span className={styles.optionalText}>(Optional)</span></label>
          <div className={styles.textareaWrapper}>
            <textarea
              id="instruction-reference"
              name="instructionReference"
              value={formData.instructionReference}
              onChange={handleFieldChange}
              maxLength={250}
              rows={4}
              placeholder="Enter instruction or reference"
            />
            <span className={styles.characterCounter}>{formData.instructionReference.length}/250</span>
          </div>
          <FieldError id="instruction-reference-error" message={errors.instructionReference} />
        </div>
      </div>
    </>
  );

  const renderStepThree = () => (
    <>
      <h3 className={styles.stepTitle}>3. Remarks &amp; Attachments</h3>
      <div className={styles.formGroup}>
        <label htmlFor="test-remarks">Remarks <RequiredMark /></label>
        <div className={styles.textareaWrapper}>
          <textarea
            id="test-remarks"
            name="remarks"
            value={formData.remarks}
            onChange={handleFieldChange}
            maxLength={500}
            rows={4}
            placeholder="Enter remarks"
            aria-describedby={errors.remarks ? "test-remarks-error" : undefined}
          />
          <span className={styles.characterCounter}>{formData.remarks.length}/500</span>
        </div>
        <FieldError id="test-remarks-error" message={errors.remarks} />
      </div>

      <div className={styles.attachmentsSection}>
        <h4>Attachments</h4>
        <p>Upload any supporting documents (Optional)</p>
        <label
          htmlFor="test-attachments"
          className={`${styles.dropZone} ${isDragging ? styles.dragActive : ""}`}
          data-testid="attachment-drop-zone"
          onDragEnter={(event) => {
            event.preventDefault();
            setIsDragging(true);
          }}
          onDragOver={(event) => event.preventDefault()}
          onDragLeave={(event) => {
            event.preventDefault();
            setIsDragging(false);
          }}
          onDrop={handleDrop}
        >
          <UploadCloud size={28} aria-hidden="true" />
          <strong>Click to upload or drag and drop</strong>
          <span>PDF, JPG, JPEG, PNG (Max. 10 MB per file)</span>
        </label>
        <input
          id="test-attachments"
          className={styles.fileInput}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
          multiple
          onChange={handleFileInput}
        />

        {fileErrors.length > 0 && (
          <div className={styles.fileErrors} role="alert">
            {fileErrors.map((error) => <span key={error}>{error}</span>)}
          </div>
        )}

        {attachments.length > 0 && (
          <ul className={styles.fileList} aria-label="Selected attachments">
            {attachments.map((file, index) => (
              <li className={styles.fileItem} key={`${file.name}-${file.size}-${file.lastModified}-${index}`}>
                <div>
                  <strong>{file.name}</strong>
                  <span>{(file.size / (1024 * 1024)).toFixed(2)} MB</span>
                </div>
                <button
                  type="button"
                  className={styles.removeFileButton}
                  onClick={() => handleRemoveFile(index)}
                  aria-label={`Remove ${file.name}`}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );

  const reviewFields = [
    ["Project", formData.project],
    ["Section", formData.section],
    ["Contract", formData.contract],
    ["Test Scope", formData.testScope],
    ["Material", formData.material],
    ["Batch/Lot No.", formData.batchLotNo],
    ["Location/Chainage", formData.locationChainage || "—"],
    ["Test Name", formData.testName],
    ["Frequency Basis", formData.frequencyBasis],
    ["Reason / Engineer Instruction", formData.reasonInstruction],
    ["Instruction / Reference", formData.instructionReference || "—"],
    ["Remarks", formData.remarks],
    [
      "Attachments",
      `${attachments.length} ${attachments.length === 1 ? "File" : "Files"} Attached`
    ]
  ];

  const renderStepFour = () => (
    <>
      <h3 className={styles.stepTitle}>4. Review &amp; Submit</h3>
      <div className={styles.reviewGrid}>
        <div className={styles.reviewColumn}>
          {reviewFields.slice(0, 7).map(([label, value]) => (
            <div className={styles.reviewItem} key={label}>
              <span>{label}</span>
              <strong>{value}</strong>
            </div>
          ))}
        </div>
        <div className={styles.reviewColumn}>
          {reviewFields.slice(7).map(([label, value]) => (
            <div className={styles.reviewItem} key={label}>
              <span>{label}</span>
              <strong>{value}</strong>
            </div>
          ))}
        </div>
      </div>
    </>
  );

  return (
    <div
      className={styles.modalOverlay}
      onMouseDown={handleBackdropClick}
      data-testid="create-test-obligation-backdrop"
    >
      <section
        className={styles.modalContent}
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-test-obligation-title"
      >
        <header className={styles.modalHeader}>
          <h2 id="create-test-obligation-title">Create Test Obligation (Manual Test)</h2>
          <button
            type="button"
            className={styles.modalClose}
            onClick={onClose}
            aria-label="Close Create Test Obligation"
          >
            <X size={20} />
          </button>
        </header>

        <Stepper currentStep={currentStep} />

        <form onSubmit={handleFormSubmit} noValidate>
          <div className={styles.modalBody}>
            {currentStep === 1 && renderStepOne()}
            {currentStep === 2 && renderStepTwo()}
            {currentStep === 3 && renderStepThree()}
            {currentStep === 4 && renderStepFour()}
          </div>

          <footer className={styles.modalFooter}>
            {currentStep === 1 ? (
              <button type="button" className="btn btn-white" onClick={onClose}>Cancel</button>
            ) : (
              <button type="button" className="btn btn-white" onClick={handleBack}>Back</button>
            )}
            <button type="submit" className="btn btn-primary">
              {currentStep === STEPS.length ? "Submit" : "Next"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}
