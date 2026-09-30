import React, { useEffect, useId, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  FaCloudUploadAlt,
  FaDownload,
  FaFileImage,
  FaFilePdf
} from "react-icons/fa";
import { Trash2 } from "lucide-react";
import NcrStatusBadge from "./NcrStatusBadge";
import { getNcr, getTestObligationDetail, submitCorrectiveAction, verifyCorrectiveAction, uploadNcrAttachment, listNcrAttachments } from "../../../api/qualityTestApi";
import {
  ATTACHMENT_INPUT_ACCEPT,
  validateAttachmentFile,
} from "../../../utils/attachmentValidation";
import styles from "./NcrObservationDetails.module.css";

const resolveViewRole = (roleName) => {
  const role = String(roleName || "").trim().toLowerCase();

  if (role.includes("contractor")) return "contractor";
  if (role.includes("engineer") || role.includes("admin")) return "engineer";

  return null;
};


function getCurrentUserId() {
  const direct = localStorage.getItem("userId");
  if (direct) return direct;

  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    const raw = localStorage.getItem(key);
    if (!raw) continue;
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && parsed.userId) {
        return parsed.userId;
      }
    } catch {
      // not JSON, skip
    }
  }
  return null;
}

function formatDisplayDate(value) {
  if (!value) return "—";
  if (Array.isArray(value)) {
    const [y, m, d] = value;
    return `${String(d).padStart(2, "0")}-${String(m).padStart(2, "0")}-${y}`;
  }
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) {
    const [y, m, d] = value.slice(0, 10).split("-");
    return `${d}-${m}-${y}`;
  }
  return value;
}


function displayType(ncrType) {
  return ncrType === "OBSERVATION" ? "Observation" : "NCR";
}

function displayStatus(status) {
  const map = {
    OPEN: "Open",
    ACTION_SUBMITTED: "Action Submitted",
    RETURNED: "Returned",
    CLOSED: "Closed",
  };
  return map[status] || status;
}

function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getAttachmentUrl(filePath) {
  if (!filePath) return null;
  return `${process.env.PUBLIC_URL}${filePath}`;
}

function DetailsPageShell({ title, children }) {
  return (
    <div className={`${styles.container} container-padding`}>
      <div className="card">
        <div className="formHeading">
          <h2 className="center-align ps-relative">{title}</h2>
        </div>
        <div className={`innerPage ${styles.detailsInner}`}>{children}</div>
      </div>
    </div>
  );
}

function ReferenceField({ label, value, children }) {
  return (
    <div className={styles.referenceItem}>
      <dt>{label}</dt>
      <span className={styles.referenceColon} aria-hidden="true">:</span>
      <dd>{children || value || "—"}</dd>
    </div>
  );
}

function Section({ id, title, children }) {
  return (
    <section className={styles.detailsSection} aria-labelledby={id}>
      <h3 id={id}>{title}</h3>
      {children}
    </section>
  );
}

function DocumentCard({ document, onDownload }) {
  const isImage = /\.(png|jpe?g|gif|webp)$/i.test(document.name || "");
  const FileIcon = isImage ? FaFileImage : FaFilePdf;

  return (
    <div className={styles.documentCard}>
      <FileIcon className={styles.documentTypeIcon} aria-hidden="true" />
      <div className={styles.documentMeta}>
        <strong title={document.name}>{document.name}</strong>
      </div>
      <button
        type="button"
        className={styles.documentAction}
        onClick={() => onDownload(document)}
        disabled={!document.filePath}
        title={document.filePath ? "Download" : "No file available"}
        aria-label={`Download ${document.name}`}
      >
        <FaDownload aria-hidden="true" />
      </button>
    </div>
  );
}

function DocumentList({ documents, emptyText, onDownload }) {
  return documents.length > 0 ? (
    <div className={styles.documentList}>
      {documents.map((document) => (
        <DocumentCard key={document.id ?? document.name} document={document} onDownload={onDownload} />
      ))}
    </div>
  ) : (
    <p className={styles.emptyDocuments}>{emptyText}</p>
  );
}

function SingleFileUpload({ file, uploaded, error, disabled, onCandidateFiles, onRemove }) {
  const inputRef = useRef(null);
  const dragDepthRef = useRef(0);
  const [isDragActive, setIsDragActive] = useState(false);
  const inputId = useId();
  const helpId = `${inputId}-help`;
  const errorId = `${inputId}-error`;

  const openFilePicker = () => {
    if (!disabled) inputRef.current?.click();
  };

  const handleKeyDown = (event) => {
    if (disabled) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openFilePicker();
    }
  };

  const handleInputChange = (event) => {
    if (!disabled && event.target.files?.length) onCandidateFiles(event.target.files);
    event.target.value = "";
  };

  const handleDragEnter = (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (disabled) return;
    dragDepthRef.current += 1;
    setIsDragActive(true);
  };

  const handleDragLeave = (event) => {
    event.preventDefault();
    event.stopPropagation();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) setIsDragActive(false);
  };

  const handleDragOver = (event) => {
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = disabled ? "none" : "copy";
  };

  const handleDrop = (event) => {
    event.preventDefault();
    event.stopPropagation();
    dragDepthRef.current = 0;
    setIsDragActive(false);
    if (!disabled && event.dataTransfer.files?.length) onCandidateFiles(event.dataTransfer.files);
  };

  const handleRemove = () => {
    if (disabled || uploaded) return;
    if (inputRef.current) inputRef.current.value = "";
    onRemove();
  };

  const isImage = file && /\.(png|jpe?g)$/i.test(file.name);
  const FileIcon = isImage ? FaFileImage : FaFilePdf;

  return (
    <>
      <div
        className={`${styles.uploadPlaceholder} ${isDragActive ? styles.dragActive : ""} ${disabled ? styles.uploadDisabled : ""}`}
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled}
        aria-describedby={`${helpId}${error ? ` ${errorId}` : ""}`}
        onClick={openFilePicker}
        onKeyDown={handleKeyDown}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        <FaCloudUploadAlt aria-hidden="true" />
        <strong>Click to upload or drag and drop</strong>
        <span id={helpId}>PDF, JPG, JPEG, PNG (Max. 10 MB)</span>
      </div>
      <input
        id={inputId}
        ref={inputRef}
        className={styles.fileInput}
        type="file"
        accept={ATTACHMENT_INPUT_ACCEPT}
        disabled={disabled}
        onChange={handleInputChange}
      />

      {error && <p id={errorId} className={styles.fileError} role="alert">{error}</p>}

      {file && (
        <div className={styles.selectedFileCard}>
          <FileIcon className={isImage ? styles.selectedImageIcon : styles.selectedPdfIcon} aria-hidden="true" />
          <div className={styles.selectedFileMeta}>
            <strong title={file.name}>{file.name}</strong>
            <span>{formatFileSize(file.size)}{uploaded ? " · Uploaded" : ""}</span>
          </div>
          <button
            type="button"
            className={styles.attachmentRemoveButton}
            onClick={handleRemove}
            disabled={disabled || uploaded}
            aria-label={`Remove ${file.name}`}
            title={uploaded ? "The uploaded file cannot be removed here" : `Remove ${file.name}`}
          >
            <Trash2 size={16} aria-hidden="true" />
          </button>
        </div>
      )}
    </>
  );
}

function PersistedAttachmentList({ attachments = [], loading, error, onRetry, showEmpty = true }) {
  if (loading) return <p className={styles.attachmentsState} role="status">Loading attachments...</p>;

  if (error) {
    return (
      <div className={styles.attachmentsError} role="alert">
        <span>{error}</span>
        {onRetry && (
          <button
            type="button"
            className={styles.attachmentsRetryButton}
            onClick={onRetry}
          >
            Retry
          </button>
        )}
      </div>
    );
  }


  return (
    <div className={styles.submittedAttachmentList}>
      {attachments.map((attachment) => {
        const isImage = /\.(png|jpe?g|gif|webp)$/i.test(attachment.fileName || "");
        const FileIcon = isImage ? FaFileImage : FaFilePdf;
        const attachmentUrl = getAttachmentUrl(attachment.filePath);
        const content = (
          <>
            <FileIcon className={isImage ? styles.submittedImageIcon : styles.submittedPdfIcon} aria-hidden="true" />
            <div className={styles.submittedAttachmentMeta}>
              <strong title={attachment.fileName}>{attachment.fileName || "Unnamed attachment"}</strong>
              {Number.isFinite(attachment.fileSizeKb) && <span>{attachment.fileSizeKb} KB</span>}
            </div>
          </>
        );

        return attachmentUrl ? (
          <a
            key={attachment.id ?? `${attachment.fileName}-${attachment.filePath}`}
            className={styles.submittedAttachmentCard}
            href={attachmentUrl}
            target="_blank"
            rel="noreferrer"
          >
            {content}
          </a>
        ) : (
          <div
            key={attachment.id ?? attachment.fileName}
            className={`${styles.submittedAttachmentCard} ${styles.unavailableAttachmentCard}`}
            title="Attachment file is unavailable"
          >
            {content}
          </div>
        );
      })}
    </div>
  );
}

function ReferenceDetailsSection({ record, testDetail }) {
  const dateRaised = formatDisplayDate(record.raisedDate);

  return (
    <Section id="reference-details-heading" title="1. Reference Details">
      <dl className={styles.referenceGrid}>
        <ReferenceField label="Source" value={record.sourceType?.replace(/_/g, " ")} />
        <ReferenceField label="Test Name" value={testDetail?.testName} />
        <ReferenceField label="Material / Work" value={testDetail?.materialName} />
        <ReferenceField label="Material Receipt ID" value={record.materialReceiptId} />
        <ReferenceField label="Batch / Lot No." value={testDetail?.batchLotNo} />
        <ReferenceField label="Project" value={record.projectId} />
        <ReferenceField label="Section" value={record.sectionId} />
        <ReferenceField label="Contract" value={record.contractId} />
        <ReferenceField label="Date Raised" value={dateRaised} />
        <ReferenceField label="Status">
          <NcrStatusBadge status={displayStatus(record.status)} />
        </ReferenceField>
      </dl>
    </Section>
  );
}

function IssueDetailsSection({ record }) {
  const type = displayType(record.ncrType);
  const descriptionLabel =
    type === "NCR"
      ? "Description of Non-Conformance"
      : "Description of Observation";

  return (
    <Section
      id="issue-details-heading"
      title={`2. ${type} Details`}
    >
      <div className={styles.fieldsGrid}>
        <div className={`${styles.formGroup} ${styles.fullWidth}`}>
          <label htmlFor="issue-description">{descriptionLabel}</label>
          <textarea id="issue-description" value={record.description || ""} disabled />
        </div>

        <div className={styles.formGroup}>
          <label htmlFor="issue-severity">Severity</label>
          <input id="issue-severity" type="text" value={record.severity ? record.severity.charAt(0) + record.severity.slice(1).toLowerCase() : ""} disabled />
        </div>


        <div className={`${styles.formGroup} ${styles.fullWidth}`}>
          <span className={styles.fieldLabel}>Supporting Documents</span>
          <DocumentList documents={[]} emptyText="No supporting documents" onDownload={() => { }} />
        </div>
      </div>
    </Section>
  );
}

function CorrectiveActionSection({
  record,
  attachments,
  attachmentsLoading,
  attachmentsError,
  onRetryAttachments,
  onSubmitted,
}) {
  const [actionTaken, setActionTaken] = useState(record.correctiveActionTaken || "");
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileError, setFileError] = useState("");
  const [uploadedEvidence, setUploadedEvidence] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  const isEditable = record.status === "OPEN" || record.status === "RETURNED";

  const handleCandidateFiles = (fileList) => {
    const files = Array.from(fileList || []);
    if (files.length > 1) {
      setFileError("Only one file can be uploaded at a time.");
      return;
    }
    if (files.length === 0) return;

    const result = validateAttachmentFile(files[0]);
    if (!result.success) {
      setFileError(result.error);
      return;
    }

    setSelectedFile(result.file);
    setUploadedEvidence(null);
    setFileError("");
  };

  const handleRemoveFile = () => {
    if (submitting || uploadedEvidence) return;
    setSelectedFile(null);
    setUploadedEvidence(null);
    setFileError("");
  };

  const handleSubmit = async () => {
    setSubmitError(null);
    const correctiveAction = actionTaken.trim();
    if (!correctiveAction) {
      setSubmitError("Action Taken is required.");
      return;
    }

    setSubmitting(true);
    try {
      let evidence = uploadedEvidence;
      if (selectedFile && !evidence) {
        const uploaded = await uploadNcrAttachment(
          record.id,
          selectedFile,
          getCurrentUserId(),
          "CORRECTIVE_ACTION"
        );
        if (!uploaded?.filePath) throw new Error("The attachment was uploaded without a file path.");
        evidence = uploaded;
        setUploadedEvidence(uploaded);
      }

      await submitCorrectiveAction(record.id, {
        correctiveAction,
        evidencePath: evidence?.filePath || null,
        submittedBy: getCurrentUserId(),
      });

      onSubmitted?.();
    } catch (err) {
      setSubmitError(
        err?.response?.data?.message || err?.message || "Failed to submit corrective action."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Section
      id="corrective-action-heading"
      title="3. Corrective Action (Contractor)"
    >
      <div className={styles.fieldsGrid}>
        {submitError && (
          <div className={`${styles.formGroup} ${styles.fullWidth}`}>
            <span className={styles.requiredMark} role="alert">{submitError}</span>
          </div>
        )}

        <div className={`${styles.formGroup} ${styles.fullWidth}`}>
          <label htmlFor="corrective-action-taken">
            Action Taken <span className={styles.requiredMark}>*</span>
          </label>
          <textarea
            id="corrective-action-taken"
            value={actionTaken}
            onChange={(event) => setActionTaken(event.target.value)}
            placeholder="Describe the corrective action taken"
            disabled={!isEditable}
          />
        </div>

        <div className={`${styles.formGroup} ${styles.fullWidth}`}>
          <span className={styles.fieldLabel}>Attachments</span>
          {isEditable && (
            <SingleFileUpload
              file={selectedFile}
              uploaded={Boolean(uploadedEvidence)}
              error={fileError}
              disabled={submitting || Boolean(uploadedEvidence)}
              onCandidateFiles={handleCandidateFiles}
              onRemove={handleRemoveFile}
            />
          )}
          <PersistedAttachmentList
            attachments={attachments}
            loading={attachmentsLoading}
            error={attachmentsError}
            onRetry={onRetryAttachments}
          />
        </div>

        {isEditable && (
          <div className={`${styles.actionRow} ${styles.fullWidth}`}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleSubmit}
              disabled={submitting}
            >
              {submitting ? "Submitting…" : "Submit for Review"}
            </button>
          </div>
        )}
      </div>
    </Section>
  );
}

function VerificationSection({ record, onVerified }) {
  const [remarks, setRemarks] = useState("");
  const [decision, setDecision] = useState("close");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const type = displayType(record.ncrType);
  const closeLabel = `Close ${type}`;

  const isEditable = record.status === "ACTION_SUBMITTED";

  const handleSubmit = async () => {
    setError(null);
    if (decision === "return" && !remarks.trim()) {
      setError("Verification remarks are mandatory when returning for further action.");
      return;
    }
    setSubmitting(true);
    try {
      await verifyCorrectiveAction(record.id, {
        approved: decision === "close",
        verificationRemarks: remarks,
        verifiedBy: getCurrentUserId(),
      });
      onVerified && onVerified();
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to submit verification.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Section
      id="verification-heading"
      title="4. Verification (Engineer)"
    >
      <div className={styles.fieldsGrid}>
        {!isEditable && (
          <div className={`${styles.formGroup} ${styles.fullWidth}`}>
            <span className={styles.fieldLabel}>
              {record.status === "OPEN" || record.status === "RETURNED"
                ? "Waiting on the contractor to submit corrective action before this can be verified."
                : "This item has already been verified and closed."}
            </span>
          </div>
        )}

        {error && (
          <div className={`${styles.formGroup} ${styles.fullWidth}`}>
            <span className={styles.requiredMark}>{error}</span>
          </div>
        )}

        <div className={`${styles.formGroup} ${styles.fullWidth}`}>
          <label htmlFor="verification-remarks">
            Verification Remarks {decision === "return" && <span className={styles.requiredMark}>*</span>}
          </label>
          <textarea
            id="verification-remarks"
            value={remarks}
            onChange={(event) => setRemarks(event.target.value)}
            placeholder="Enter verification remarks"
            disabled={!isEditable}
          />
        </div>

        <fieldset className={`${styles.decisionFieldset} ${styles.fullWidth}`}>
          <legend>
            Status <span className={styles.requiredMark}>*</span>
          </legend>
          <div className={styles.decisionOptions}>
            <label className={styles.closeDecision}>
              <input
                type="radio"
                name="verification-decision"
                value="close"
                checked={decision === "close"}
                onChange={(event) => setDecision(event.target.value)}
                disabled={!isEditable}
              />
              <span>{closeLabel}</span>
            </label>
            <label className={styles.returnDecision}>
              <input
                type="radio"
                name="verification-decision"
                value="return"
                checked={decision === "return"}
                onChange={(event) => setDecision(event.target.value)}
                disabled={!isEditable}
              />
              <span>Return for Further Action</span>
            </label>
          </div>
        </fieldset>

        {isEditable && (
          <div className={`${styles.actionRow} ${styles.fullWidth}`}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleSubmit}
              disabled={submitting}
            >
              {submitting ? "Submitting…" : "Submit"}
            </button>
          </div>
        )}
      </div>
    </Section>
  );
}

function CorrectiveActionReadOnlySection({
  record,
  attachments,
  attachmentsLoading,
  attachmentsError,
  onRetryAttachments,
}) {
  if (!record.correctiveActionTaken) {
    return null;
  }

  return (
    <Section id="corrective-action-heading" title="3. Corrective Action (Contractor)">
      <div className={styles.fieldsGrid}>
        <div className={`${styles.formGroup} ${styles.fullWidth}`}>
          <label htmlFor="corrective-action-readonly">Action Taken</label>
          <textarea id="corrective-action-readonly" value={record.correctiveActionTaken} disabled />
        </div>

        <div className={`${styles.formGroup} ${styles.fullWidth}`}>
          <span className={styles.fieldLabel}>Attachments</span>
          <PersistedAttachmentList
            attachments={attachments}
            loading={attachmentsLoading}
            error={attachmentsError}
            onRetry={onRetryAttachments}
          />
        </div>
      </div>
    </Section>
  );
}

function UnavailableActionNotice() {
  return (
    <div className={styles.unavailableAction} role="status">
      No action section is available for your current role.
    </div>
  );
}

function NcrObservationNotFound() {
  return (
    <DetailsPageShell title="NCR / Observation Details">
      <div className={styles.notFound}>
        <h3>Record unavailable</h3>
        <p>The requested NCR or Observation could not be found.</p>
        <Link className="btn btn-primary" to="/updateforms/ncr-observations">
          Return to NCR / Observations
        </Link>
      </div>
    </DetailsPageShell>
  );
}

export default function NcrObservationDetails() {
  const { id = "" } = useParams();
  const [record, setRecord] = useState(null);
  const [testDetail, setTestDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [viewRole] = useState(() =>
    resolveViewRole(localStorage.getItem("userRoleNameFk"))
  );
  const [attachments, setAttachments] = useState([]);
  const [attachmentsLoading, setAttachmentsLoading] = useState(false);
  const [attachmentsError, setAttachmentsError] = useState(null);
  const [refreshVersion, setRefreshVersion] = useState(0);

  const canViewAttachments =
    viewRole === "contractor" || viewRole === "engineer";

  useEffect(() => {
    let cancelled = false;

    const loadPage = async () => {
      setLoading(true);
      setLoadError(null);
      setTestDetail(null);
      setAttachmentsError(null);

      if (canViewAttachments) {
        setAttachmentsLoading(true);
      } else {
        setAttachments([]);
        setAttachmentsLoading(false);
      }

      const recordPromise = getNcr(id);
      const attachmentsPromise = canViewAttachments
        ? listNcrAttachments(id, "CORRECTIVE_ACTION")
        : Promise.resolve([]);

      const [recordResult, attachmentsResult] =
        await Promise.allSettled([
          recordPromise,
          attachmentsPromise,
        ]);

      if (cancelled) return;

      if (recordResult.status === "rejected") {
        setRecord(null);
        setLoadError(
          recordResult.reason?.response?.data?.message ||
          "Failed to load this record."
        );
        setLoading(false);
        setAttachmentsLoading(false);
        return;
      }

      const loadedRecord = recordResult.value;
      setRecord(loadedRecord);

      if (attachmentsResult.status === "fulfilled") {
        setAttachments(
          Array.isArray(attachmentsResult.value)
            ? attachmentsResult.value
            : []
        );
      } else {
        setAttachments([]);
        setAttachmentsError(
          attachmentsResult.reason?.response?.data?.message ||
          "Failed to load corrective-action attachments."
        );
      }

      setAttachmentsLoading(false);

      if (loadedRecord?.testObligationId) {
        try {
          const detail = await getTestObligationDetail(
            loadedRecord.testObligationId
          );

          if (!cancelled) {
            setTestDetail(detail);
          }
        } catch {
          if (!cancelled) {
            setTestDetail(null);
          }
        }
      }

      if (!cancelled) {
        setLoading(false);
      }
    };

    loadPage();

    return () => {
      cancelled = true;
    };
  }, [id, refreshVersion, canViewAttachments]);

  const refreshPage = () => {
    setRefreshVersion((current) => current + 1);
  };

  const retryAttachments = async () => {
    if (!canViewAttachments) return;

    setAttachmentsLoading(true);
    setAttachmentsError(null);

    try {
      const result = await listNcrAttachments(
        id,
        "CORRECTIVE_ACTION"
      );

      setAttachments(Array.isArray(result) ? result : []);
    } catch (error) {
      setAttachmentsError(
        error?.response?.data?.message ||
        "Failed to load corrective-action attachments."
      );
    } finally {
      setAttachmentsLoading(false);
    }
  };


  if (loading) {
    return <DetailsPageShell title="Loading…">Loading…</DetailsPageShell>;
  }

  if (loadError || !record) return <NcrObservationNotFound />;

  return (
    <DetailsPageShell title={`${displayType(record.ncrType)} Details – ${record.ncrCode}`}>
      <ReferenceDetailsSection record={record} testDetail={testDetail} />
      <IssueDetailsSection record={record} />

      {viewRole === "contractor" && (
        <CorrectiveActionSection
          key={`${record.id}-${record.status}`}
          record={record}
          attachments={attachments}
          attachmentsLoading={attachmentsLoading}
          attachmentsError={attachmentsError}
          onRetryAttachments={retryAttachments}
          onSubmitted={refreshPage}
        />
      )}

      {viewRole === "engineer" && (
        <>
          <CorrectiveActionReadOnlySection
            record={record}
            attachments={attachments}
            attachmentsLoading={attachmentsLoading}
            attachmentsError={attachmentsError}
            onRetryAttachments={retryAttachments}
          />

          <VerificationSection
            key={`${record.id}-${record.status}`}
            record={record}
            onVerified={refreshPage}
          />
        </>
      )}

      {viewRole !== "contractor" && viewRole !== "engineer" && <UnavailableActionNotice />}
    </DetailsPageShell>
  );
}
