import styles from "./UploadBOQ.module.css";
import {
  ChevronDown,
  ChevronUp,
  FileText,
  Pencil,
  Trash2,
} from "lucide-react";

const DocumentChip = ({ document }) => (
  <span
    className={styles.documentChip}
    title={`${document.fileType}: ${document.fileName}`}
  >
    <FileText size={16} aria-hidden="true" />
    <span>{document.fileName}</span>
  </span>
);

const ContractListItem = ({ contract, isExpanded, onToggle, onEdit }) => {
  const visibleDocuments = contract.documents.slice(0, 2);
  const remainingDocumentCount = contract.documents.length - visibleDocuments.length;
  const hasDocuments = contract.documents.length > 0;

  return (
    <tr className={isExpanded ? styles.activeRow : undefined}>
      <td>
        <span className={styles.projectName}>{contract.projectName}</span>
      </td>
      <td>
        <span className={styles.contractName}>{contract.contractName}</span>
        <span className={styles.contractCode}>{contract.id}</span>
      </td>
      <td>
        {hasDocuments ? (
          <div className={styles.documentsCell}>
            <div className={styles.documentChips}>
              {visibleDocuments.map((document) => (
                <DocumentChip document={document} key={document.id} />
              ))}
              {remainingDocumentCount > 0 ? (
                <span
                  className={styles.remainingCount}
                  title={`${remainingDocumentCount} more BOQ ${remainingDocumentCount === 1 ? "file" : "files"
                    }`}
                >
                  +{remainingDocumentCount} more
                </span>
              ) : null}
            </div>
            <button
              type="button"
              className={styles.viewFilesButton}
              onClick={() => onToggle(contract.id)}
              aria-expanded={isExpanded}
              aria-controls={`boq-files-${contract.id}`}
            >
              {isExpanded ? (
                <>
                  Hide files <ChevronUp size={16} aria-hidden="true" />
                </>
              ) : (
                <>
                  View files ({contract.documents.length})
                  <ChevronDown size={16} aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        ) : (
          <span className={styles.noDocuments}>No BOQ files uploaded</span>
        )}
      </td>
      <td className={styles.actionCell}>
        <button
          type="button"
          className={styles.editButton}
          onClick={() => onEdit(contract.id)}
          title={`Edit ${contract.contractName}`}
          aria-label={`Edit ${contract.contractName}`}
        >
          <Pencil size={16} aria-hidden="true" />
          Edit
        </button>
      </td>
    </tr>
  );
};

export default ContractListItem;