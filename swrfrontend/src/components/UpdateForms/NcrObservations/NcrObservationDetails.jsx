import React, { useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  FaCloudUploadAlt,
  FaDownload,
  FaFileImage,
  FaFilePdf
} from "react-icons/fa";
import NcrStatusBadge from "./NcrStatusBadge";
import {
  formatDisplayDate,
  getNcrObservationById
} from "./ncrObservations.data";
import styles from "./NcrObservationDetails.module.css";

const resolveViewRole = (roleName) => {
  const role = String(roleName || "").trim().toLowerCase();

  if (role.includes("contractor")) return "contractor";
  if (role.includes("engineer") || role.includes("admin")) return "engineer";

  return null;
};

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

function DocumentCard({ document }) {
  const FileIcon = document.type === "image" ? FaFileImage : FaFilePdf;

  return (
    <div className={styles.documentCard}>
      <FileIcon className={styles.documentTypeIcon} aria-hidden="true" />
      <div className={styles.documentMeta}>
        <strong title={document.name}>{document.name}</strong>
        <span>{document.size}</span>
      </div>
      <button
        type="button"
        className={styles.documentAction}
        disabled
        title="Downloads are not available yet"
        aria-label={`Download ${document.name} — not available yet`}
      >
        <FaDownload aria-hidden="true" />
      </button>
    </div>
  );
}

function DocumentList({ documents, emptyText }) {
  return documents.length > 0 ? (
    <div className={styles.documentList}>
      {documents.map((document) => (
        <DocumentCard key={document.id} document={document} />
      ))}
    </div>
  ) : (
    <p className={styles.emptyDocuments}>{emptyText}</p>
  );
}

function UploadPlaceholder() {
  return (
    <div className={styles.uploadPlaceholder} aria-disabled="true">
      <FaCloudUploadAlt aria-hidden="true" />
      <strong>Click to upload or drag and drop</strong>
      <span>PDF, JPG, PNG (Max. 10 MB)</span>
      <span className={styles.placeholderNote}>Upload unavailable in this UI phase</span>
    </div>
  );
}

function ReferenceDetailsSection({ record }) {
  const dateRaised = `${formatDisplayDate(record.dateRaised)}, ${record.timeRaised}`;

  return (
    <Section id="reference-details-heading" title="1. Reference Details">
      <dl className={styles.referenceGrid}>
        <ReferenceField label="Source" value={record.source} />
        <ReferenceField label="Test Name" value={record.testName} />
        <ReferenceField label="Material / Work" value={record.materialName} />
        <ReferenceField label="Material Receipt ID" value={record.materialReceiptId} />
        <ReferenceField label="Batch / Lot No." value={record.batchLotNumber} />
        <ReferenceField label="Project" value={record.project} />
        <ReferenceField label="Section" value={record.section} />
        <ReferenceField label="Contract" value={record.contract} />
        <ReferenceField label="Date Raised" value={dateRaised} />
        <ReferenceField label="Status">
          <NcrStatusBadge status={record.status} />
        </ReferenceField>
      </dl>
    </Section>
  );
}

function IssueDetailsSection({ record }) {
  const descriptionLabel =
    record.type === "NCR"
      ? "Description of Non-Conformance"
      : "Description of Observation";

  return (
    <Section
      id="issue-details-heading"
      title={`2. ${record.type} Details`}
    >
      <div className={styles.fieldsGrid}>
        <div className={`${styles.formGroup} ${styles.fullWidth}`}>
          <label htmlFor="issue-description">{descriptionLabel}</label>
          <textarea id="issue-description" value={record.description} disabled />
        </div>

        <div className={styles.formGroup}>
          <label htmlFor="issue-severity">Severity</label>
          <input id="issue-severity" type="text" value={record.severity} disabled />
        </div>

        <div className={`${styles.formGroup} ${styles.fullWidth}`}>
          <span className={styles.fieldLabel}>Supporting Documents</span>
          <DocumentList
            documents={record.supportingDocuments}
            emptyText="No supporting documents"
          />
        </div>
      </div>
    </Section>
  );
}

function CorrectiveActionSection({ record }) {
  const [actionTaken, setActionTaken] = useState(
    record.contractorAction.actionTaken
  );
  const [completionDate, setCompletionDate] = useState(
    record.contractorAction.completionDate
  );

  return (
    <Section
      id="corrective-action-heading"
      title="3. Corrective Action (Contractor)"
    >
      <div className={styles.fieldsGrid}>
        <div className={`${styles.formGroup} ${styles.fullWidth}`}>
          <label htmlFor="corrective-action-taken">
            Action Taken <span className={styles.requiredMark}>*</span>
          </label>
          <textarea
            id="corrective-action-taken"
            value={actionTaken}
            onChange={(event) => setActionTaken(event.target.value)}
            placeholder="Describe the corrective action taken"
          />
        </div>

        <div className={styles.formGroup}>
          <label htmlFor="corrective-completion-date">
            Completion Date <span className={styles.requiredMark}>*</span>
          </label>
          <input
            id="corrective-completion-date"
            type="date"
            value={completionDate}
            onChange={(event) => setCompletionDate(event.target.value)}
          />
        </div>

        {record.contractorAction.attachments.length > 0 ? (
          <div className={`${styles.formGroup} ${styles.fullWidth}`}>
            <span className={styles.fieldLabel}>Existing Attachments</span>
            <DocumentList
              documents={record.contractorAction.attachments}
              emptyText="No corrective-action attachments"
            />
          </div>
        ) : null}

        <div className={`${styles.formGroup} ${styles.fullWidth}`}>
          <span className={styles.fieldLabel}>Attachments</span>
          <UploadPlaceholder />
        </div>

        <div className={`${styles.actionRow} ${styles.fullWidth}`}>
          <button
            type="button"
            className="btn btn-primary"
            disabled
            title="Submission will be enabled during workflow integration"
          >
            Submit for Review
          </button>
        </div>
      </div>
    </Section>
  );
}

function VerificationSection({ record }) {
  const [remarks, setRemarks] = useState(record.verification.remarks);
  const [decision, setDecision] = useState(record.verification.decision);
  const closeLabel = `Close ${record.type}`;

  return (
    <Section
      id="verification-heading"
      title="4. Verification (Engineer)"
    >
      <div className={styles.fieldsGrid}>
        <div className={`${styles.formGroup} ${styles.fullWidth}`}>
          <label htmlFor="verification-remarks">
            Verification Remarks <span className={styles.requiredMark}>*</span>
          </label>
          <textarea
            id="verification-remarks"
            value={remarks}
            onChange={(event) => setRemarks(event.target.value)}
            placeholder="Enter verification remarks"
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
              />
              <span>Return for Further Action</span>
            </label>
          </div>
        </fieldset>

        <div className={`${styles.formGroup} ${styles.fullWidth}`}>
          <span className={styles.fieldLabel}>Attachments (Optional)</span>
          <UploadPlaceholder />
        </div>

        <div className={`${styles.actionRow} ${styles.fullWidth}`}>
          <button
            type="button"
            className="btn btn-primary"
            disabled
            title="Submission will be enabled during workflow integration"
          >
            Submit
          </button>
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
  const record = getNcrObservationById(id);
  const [viewRole] = useState(() =>
    resolveViewRole(localStorage.getItem("userRoleNameFk"))
  );

  if (!record) return <NcrObservationNotFound />;

  return (
    <DetailsPageShell title={`${record.type} Details – ${record.id}`}>
      <ReferenceDetailsSection record={record} />
      <IssueDetailsSection record={record} />

      {viewRole === "contractor" ? (
        <CorrectiveActionSection key={record.id} record={record} />
      ) : viewRole === "engineer" ? (
        <VerificationSection key={record.id} record={record} />
      ) : (
        <UnavailableActionNotice />
      )}
    </DetailsPageShell>
  );
}
