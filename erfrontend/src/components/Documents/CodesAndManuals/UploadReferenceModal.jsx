import { useEffect, useRef, useState } from "react";
import AppModal from "../../Common/AppModal/AppModal";
import api from "../../../api/axiosInstance";
import { API_BASE_URL } from "../../../config";
import styles from "./UploadReferenceModal.module.css";

const MODAL_TITLE_ID = "upload-reference-modal-title";
const FORM_ID = "upload-reference-form";

const DISCIPLINES = [
  "Civil",
  "Track",
  "Electrical",
  "OHE",
  "Signalling",
  "Telecom",
];

const DOCUMENT_TYPES = [
  "RDSO Specification",
  "IS Code",
  "BIS Code",
  "Method Statement",
  "User Manual",
  "Standard Drawing",
  "Technical Specification",
  "Technical Guidelines",
  "Railway Board Circular",
  "Other",
];

const UPLOAD_URL = `${API_BASE_URL}/api/codes-manuals/upload`;
const ALLOWED_EXTENSIONS = [
  "pdf",
  "png",
  "jpg",
  "jpeg",
  "gif",
  "webp",
  "xls",
  "xlsx",
  "mp4",
  "webm",
  "mov",
  "avi",
];
const MAX_FILE_SIZE_MB = 200;

const UploadReferenceModal = ({ timerRef, isOpen, onClose, onSuccess }) => {
  const [title, setTitle] = useState("");
  const [referenceNumber, setReferenceNumber] =
    useState("");
  const [discipline, setDiscipline] = useState("");
  const [documentType, setDocumentType] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  const titleInputRef = useRef(null);
  const fileInputRef = useRef(null);


  useEffect(() => {
    if (successMessage.length) {
      timerRef.current = setTimeout(() => {
        setSuccessMessage("");
        onClose();
      }, 3000);
    }
  }, [successMessage, onClose, timerRef]);

  useEffect(() => {
    if (!isOpen) {
      setTitle("");
      setReferenceNumber("");
      setDiscipline("");
      setDocumentType("");
      setSelectedFile(null);
    }
  }, [isOpen]);

  const handleAfterOpen = () => {
    titleInputRef.current?.focus();
  };

  const clearFieldError = (fieldName) => {
    setErrors((currentErrors) => {
      if (!currentErrors[fieldName]) {
        return currentErrors;
      }

      const nextErrors = { ...currentErrors };
      delete nextErrors[fieldName];

      return nextErrors;
    });
  };

  const handleClose = () => {
    if (isSubmitting) return;

    setErrors({});
    setServerError("");
    setSuccessMessage("");
    onClose();
  };

  const handleFileClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    clearFieldError("file");

    const extension = file.name.split(".").pop().toLowerCase();

    if (!ALLOWED_EXTENSIONS.includes(extension)) {
      setSelectedFile(null);
      setServerError(
        `File type not allowed. Allowed: ${ALLOWED_EXTENSIONS.join(", ")}.`
      );
      event.target.value = "";
      return;
    }

    if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
      setSelectedFile(null);
      setServerError(`File is too large (max ${MAX_FILE_SIZE_MB} MB).`);
      event.target.value = "";
      return;
    }

    setServerError("");
    setSelectedFile(file);
  };

  const resetForm = () => {
    setTitle("");
    setReferenceNumber("");
    setDiscipline("");
    setDocumentType("");
    setSelectedFile(null);
    setErrors({});
    setServerError("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (isSubmitting) return;

    const newErrors = {};

    if (!title.trim()) newErrors.title = true;
    if (!referenceNumber.trim()) {
      newErrors.referenceNumber = true;
    }
    if (!discipline) newErrors.discipline = true;
    if (!documentType) newErrors.documentType = true;
    if (!selectedFile) newErrors.file = true;

    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      return;
    }

    const formData = new FormData();
    formData.append("title", title.trim());
    formData.append("referenceNumber", referenceNumber.trim());
    formData.append("discipline", discipline);
    formData.append("documentType", documentType);
    formData.append("file", selectedFile);

    setIsSubmitting(true);
    setServerError("");
    setSuccessMessage("");
    try {
      const response = await api.post(UPLOAD_URL, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      if (!response.data?.success) {
        throw new Error(response.data?.message || "Upload failed.");
      }

      const message = response.data.message || "Uploaded successfully.";
      resetForm();
      setSuccessMessage(message);
      onSuccess?.();

    } catch (error) {
      console.error("Error uploading reference:", error);
      setServerError(
        error.response?.data?.message ||
        (error.response?.status === 413
          ? "File is too large."
          : error.message || "Upload failed. Please try again.")
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const footer = (
    <>
      <button
        type="button"
        className={styles.cancelButton}
        onClick={handleClose}
        disabled={isSubmitting}
      >
        CANCEL
      </button>

      <button
        type="submit"
        form={FORM_ID}
        className={styles.submitButton}
        disabled={isSubmitting}
      >
        {isSubmitting ? "UPLOADING..." : "UPLOAD"}
      </button>
    </>
  );

  return (
    <AppModal
      isOpen={isOpen}
      onRequestClose={handleClose}
      onAfterOpen={handleAfterOpen}
      title="Codes & Specifications File Upload"
      titleId={MODAL_TITLE_ID}
      size="medium"
      footer={footer}
    >
      <form
        id={FORM_ID}
        className={styles.form}
        onSubmit={handleSubmit}
        noValidate
      >
        <div className={styles.formRow}>
          <div className={styles.formGroup}>
            <label htmlFor="reference-title">
              Title
            </label>

            <input
              ref={titleInputRef}
              id="reference-title"
              type="text"
              value={title}
              onChange={(event) => {
                const value = event.target.value;
                setTitle(value);
                if (value.trim()) {
                  clearFieldError("title");
                }
              }
              }
              aria-invalid={Boolean(errors.title)}
              aria-describedby={
                errors.title
                  ? "reference-title-error"
                  : undefined
              }
            />

            {errors.title ? (
              <div
                id="reference-title-error"
                className={styles.requiredText}
                role="alert"
              >
                Field is required
              </div>
            ) : null}
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="reference-number">
              Reference Number
            </label>

            <input
              id="reference-number"
              type="text"
              value={referenceNumber}
              onChange={(event) => {
                const value = event.target.value;

                setReferenceNumber(value);

                if (value.trim()) {
                  clearFieldError("referenceNumber");
                }
              }
              }
              aria-invalid={Boolean(
                errors.referenceNumber
              )}
              aria-describedby={
                errors.referenceNumber
                  ? "reference-number-error"
                  : undefined
              }
            />

            {errors.referenceNumber ? (
              <div
                id="reference-number-error"
                className={styles.requiredText}
                role="alert"
              >
                Field is required
              </div>
            ) : null}
          </div>
        </div>

        <div className={styles.formRow}>
          <div className={styles.formGroup}>
            <label htmlFor="reference-discipline">
              Discipline
            </label>

            <div className={styles.selectWrapper}>
              <select
                id="reference-discipline"
                value={discipline}
                onChange={(event) => {
                  const value = event.target.value;

                  setDiscipline(value);

                  if (value) {
                    clearFieldError("discipline");
                  }
                }
                }
                aria-invalid={Boolean(errors.discipline)}
                aria-describedby={
                  errors.discipline
                    ? "reference-discipline-error"
                    : undefined
                }
              >
                <option value="">Select</option>

                {DISCIPLINES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            {errors.discipline ? (
              <div
                id="reference-discipline-error"
                className={styles.requiredText}
                role="alert"
              >
                Field is required
              </div>
            ) : null}
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="reference-document-type">
              Document Type
            </label>

            <div className={styles.selectWrapper}>
              <select
                id="reference-document-type"
                value={documentType}
                onChange={(event) => {
                  const value = event.target.value;

                  setDocumentType(value);

                  if (value) {
                    clearFieldError("documentType");
                  }
                }}
                aria-invalid={Boolean(
                  errors.documentType
                )}
                aria-describedby={
                  errors.documentType
                    ? "reference-document-type-error"
                    : undefined
                }
              >
                <option value="">Select</option>

                {DOCUMENT_TYPES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            {errors.documentType ? (
              <div
                id="reference-document-type-error"
                className={styles.requiredText}
                role="alert"
              >
                Field is required
              </div>
            ) : null}
          </div>
        </div>

        <div className={styles.fileSection}>
          <button
            type="button"
            className={styles.uploadFileButton}
            onClick={handleFileClick}
            aria-invalid={Boolean(errors.file)}
            aria-describedby={
              errors.file
                ? "reference-file-error"
                : undefined
            }
          >
            Upload File
          </button>

          {selectedFile && (
            <div className={styles.fileName} title={selectedFile.name}>
              Selected file:{" "}
              <strong>{selectedFile.name}</strong>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            className={styles.hiddenFileInput}
            onChange={handleFileChange}
            accept={ALLOWED_EXTENSIONS.map((ext) => `.${ext}`).join(",")}
            aria-label="Select reference file"
          />
        </div>


        {errors.file ? (
          <div
            id="reference-file-error"
            className={styles.requiredText}
            role="alert"
          >
            Field is required
          </div>
        ) : null}

        <div
          className={`${styles.feedbackMessage} ${serverError
            ? styles.feedbackError
            : successMessage
              ? styles.feedbackSuccess
              : ""
            }`}
          role={serverError ? "alert" : "status"}
          aria-live={serverError ? "assertive" : "polite"}
          aria-atomic="true"
        >
          {serverError || successMessage}
        </div>

      </form>
    </AppModal>
  );
};

export default UploadReferenceModal;