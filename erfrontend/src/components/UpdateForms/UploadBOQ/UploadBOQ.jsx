import { Fragment, useState, useEffect } from "react";
import BOQReviewModal from "./BOQReviewModal";
import { useNavigate } from "react-router-dom";
import ReactPaginate from "react-paginate";
import {
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import styles from "./UploadBOQ.module.css";
import ContractListItem from "./ContractListItem";
import { getApi, getFileApi, deleteApi } from "../../../api/apiService";

const PAGE_SIZE_OPTIONS = [5, 10, 20];

// const BOQ_RECORDS = [
//   {
//     id: "GM-01",
//     projectName: "Godda – Mahagama",
//     contractName: "EPC of Godda Mahagama (GM-01)",
//     documents: [
//       { id: "GM-01-1", fileType: "Agreement BOQ", fileName: "Agreement BOQ.pdf" },
//       { id: "GM-01-2", fileType: "Schedule", fileName: "Schedule G.pdf" },
//       { id: "GM-01-3", fileType: "Variation", fileName: "Variation 1.pdf" },
//       { id: "GM-01-4", fileType: "Quantity Sheet", fileName: "Revised Quantity Sheet.pdf" },
//       { id: "GM-01-5", fileType: "Approved BOQ", fileName: "Approved BOQ Rev-02.pdf" },
//     ],
//   },
//   {
//     id: "PG-02",
//     projectName: "Pakur – Godda",
//     contractName: "Civil Works Package PG-02",
//     documents: [
//       { id: "PG-02-1", fileType: "Original BOQ", fileName: "Original BOQ.pdf" },
//       { id: "PG-02-2", fileType: "Price Schedule", fileName: "Price Schedule.pdf" },
//     ],
//   },
//   {
//     id: "SB-03",
//     projectName: "Sahibganj Bypass",
//     contractName: "Sahibganj Bypass Package SB-03",
//     documents: [],
//   },
//   {
//     id: "DF-04",
//     projectName: "Dumka Freight Corridor",
//     contractName: "Formation and Bridge Works DF-04",
//     documents: [
//       { id: "DF-04-1", fileType: "Tender BOQ", fileName: "Tender BOQ.pdf" },
//       { id: "DF-04-2", fileType: "Revised BOQ", fileName: "Revised BOQ R1.pdf" },
//       { id: "DF-04-3", fileType: "Abstract", fileName: "BOQ Abstract.pdf" },
//     ],
//   },
//   {
//     id: "MC-05",
//     projectName: "Malda Corridor",
//     contractName: "Track Linking Package MC-05",
//     documents: [
//       { id: "MC-05-1", fileType: "Approved BOQ", fileName: "Approved Track BOQ.pdf" },
//     ],
//   },
//   {
//     id: "BY-06",
//     projectName: "Bhagalpur Yard",
//     contractName: "Yard Remodelling Works BY-06",
//     documents: [
//       { id: "BY-06-1", fileType: "Main BOQ", fileName: "Main BOQ.pdf" },
//       { id: "BY-06-2", fileType: "Electrical BOQ", fileName: "Electrical BOQ.pdf" },
//       { id: "BY-06-3", fileType: "Signalling BOQ", fileName: "Signalling BOQ.pdf" },
//       { id: "BY-06-4", fileType: "Variation", fileName: "Variation BOQ.pdf" },
//     ],
//   },
// ];

const handleViewDocument = async (documentId) => {
  // Open a blank tab immediately to avoid popup blocking
  const newWindow = window.open("about:blank", "_blank");

  try {
    const blob = await getFileApi(
      `/api/boq-contract-documents/${documentId}/view`
    );

    const fileURL = window.URL.createObjectURL(blob);

    if (newWindow) {
      newWindow.location.href = fileURL;
    } else {
      window.open(fileURL, "_blank");
    }

    // Release the temporary URL later
    setTimeout(() => {
      window.URL.revokeObjectURL(fileURL);
    }, 60000);

  } catch (error) {
    console.error("Error viewing BOQ document:", error);

    if (newWindow) {
      newWindow.close();
    }

    alert("Unable to open the document.");
  }
};

const ExpandedDocumentsRow = ({ contract, onView, isEditMode,
  onDelete, }) => (
  <tr className={styles.expandedRow}>
    <td colSpan="4">
      <div
        id={`boq-files-${contract.id}`}
        className={styles.expandedContent}
      >
        <div className={styles.expandedHeader}>
          <div>
            <strong id={`boq-files-title-${contract.id}`}>BOQ files</strong>
            <span>
              {contract.documents.length} file
              {contract.documents.length === 1 ? "" : "s"} for {contract.contractName}
            </span>
          </div>
        </div>

        <div
          className={styles.documentList}
          role="region"
          aria-labelledby={`boq-files-title-${contract.id}`}
          tabIndex={0}
        >
          {contract.documents.map((document) => (
            <div className={styles.documentItem} key={document.id}>
              <div className={styles.documentIdentity}>
                <span className={styles.documentIcon} aria-hidden="true">
                  <FileText size={20} />
                </span>
                <div>
                  <span className={styles.documentType}>{document.fileType}</span>
                  <span className={styles.documentName}>{document.fileName}</span>
                </div>
              </div>

              <div className={styles.documentActions}>
                {!isEditMode && (
                  <>
                    <button
                      type="button"
                      className={styles.fileAction}
                      onClick={() => onView(document, contract)}
                      title={`Review ${document.fileName}`}
                      aria-label={`View ${document.fileName}`}
                    >
                      <Eye size={16} aria-hidden="true" />
                      View
                    </button>
                    {/* <button
                  type="button"
                  className={styles.fileAction}
                  disabled
                  title="File download will be enabled with API integration"
                  aria-label={`Download ${document.fileName}`}
                >
                  <Download size={16} aria-hidden="true" />
                  Download
                </button> */}

                    <button
                      type="button"
                      className={styles.fileAction}
                      onClick={async () => {
                        try {
                          const blob = await getFileApi(document.downloadUrl);

                          // Verify that the API returned a PDF/file
                          if (!(blob instanceof Blob) || blob.size === 0) {
                            throw new Error("Empty or invalid file response");
                          }

                          const fileURL = window.URL.createObjectURL(blob);

                          const link = window.document.createElement("a");
                          link.href = fileURL;
                          link.download = document.fileName.toLowerCase().endsWith(".pdf")
                            ? document.fileName
                            : `${document.fileName}.pdf`;

                          window.document.body.appendChild(link);
                          link.click();
                          link.remove();

                          setTimeout(() => window.URL.revokeObjectURL(fileURL), 1000);
                        } catch (error) {
                          console.error("Download error:", error);
                          alert("Unable to download PDF.");
                        }
                      }}
                      title={`Download ${document.fileName}`}
                      aria-label={`Download ${document.fileName}`}
                    >
                      <Download size={16} aria-hidden="true" />
                      Download
                    </button>
                  </>)}

                {isEditMode && (
                  <button
                    type="button"
                    className={styles.fileAction}
                    onClick={() => onDelete(document)}
                    title={`Delete ${document.fileName}`}
                    aria-label={`Delete ${document.fileName}`}
                  >
                    <Trash2 size={16} aria-hidden="true" />
                    Delete
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </td>
  </tr>
);

const UploadBOQ = () => {
  const navigate = useNavigate();
  const [expandedContractId, setExpandedContractId] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(0);
  const [itemsPerPage, setItemsPerPage] = useState(5);
  const [editingContractId, setEditingContractId] = useState(null);

  const [boqData, setBoqData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [reviewSelection, setReviewSelection] = useState(null);


  const fetchBoqDocuments = async () => {
    try {
      setLoading(true);

      const response = await getApi(
        "/api/boq-contract-documents/list"
      );

      // Use response.data if getApi returns Axios response
      setBoqData(response || []);

    } catch (error) {
      console.error("Error fetching BOQ documents:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBoqDocuments();
  }, []);

  const handleDeleteDocument = async (document) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${document.fileName}"?`
    );

    if (!confirmed) return;

    try {
      await deleteApi(`/api/boq-contract-documents/${document.id}`);

      alert("Document deleted successfully.");

      await fetchBoqDocuments();

    } catch (error) {
      console.error("Error deleting BOQ document:", error);
      alert("Unable to delete document.");
    }
  };

  const boqRecords = boqData.map((record) => ({
    id: `${record.projectId}-${record.contractId}`,
    projectName: record.projectId,
    contractName: record.contractId,
    documents: record.documents.map((document) => ({
      id: document.id,
      fileType: document.documentTypeName,
      fileName: document.fileName,
      fileId: document.fileId,
      contentType: document.contentType,
      uploadStatus: document.uploadStatus,
      viewUrl: document.viewUrl,
      downloadUrl: document.downloadUrl,
    })),
  }));

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const filteredRecords = normalizedSearch
    ? boqRecords.filter((record) =>
      [
        record.projectName,
        record.contractName,
        record.id,
        ...record.documents.flatMap((document) => [
          document.fileType,
          document.fileName,
        ]),
      ].some((value) =>
        String(value || "").toLowerCase().includes(normalizedSearch)
      )
    )
    : boqRecords;

  const totalRecords = filteredRecords.length;
  const totalPages = Math.ceil(totalRecords / itemsPerPage);

  const safeCurrentPage = Math.min(currentPage, Math.max(totalPages - 1, 0));

  const firstRecordIndex = safeCurrentPage * itemsPerPage;
  const lastRecordIndex = Math.min(firstRecordIndex + itemsPerPage, totalRecords);

  const visibleRecords = filteredRecords.slice(firstRecordIndex, lastRecordIndex);

  const toggleFiles = (contractId) => { setExpandedContractId((currentId) => currentId === contractId ? null : contractId); };

  const handleSearch = (event) => {
    setSearchQuery(event.target.value);
    setCurrentPage(0);
    setExpandedContractId(null);
  };

  const handleItemsPerPage = (event) => {
    setItemsPerPage(Number(event.target.value));
    setCurrentPage(0);
    setExpandedContractId(null);
  };

  const handlePageChange = ({ selected }) => {
    setCurrentPage(selected);
    setExpandedContractId(null);
  };

  return (
    <div className={styles.container}>
      <div className="pageHeading">
        <h2 className={styles.pageTitle}>
          <FileSpreadsheet size={24} aria-hidden="true" />
          Upload BOQ
        </h2>
        <div className="rightBtns">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => navigate("/updateforms/upload-boq/add")}
          >
            <Plus size={17} aria-hidden="true" />
            Add BOQ Documents
          </button>
        </div>
      </div>

      <div className="innerPage">
        <div className={styles.tableControls}>
          <label className={styles.entriesControl}>
            <span>Show</span>
            <select value={itemsPerPage} onChange={handleItemsPerPage}>
              {PAGE_SIZE_OPTIONS.map((size) => (
                <option value={size} key={size}>
                  {size}
                </option>
              ))}
            </select>
            <span>entries</span>
          </label>

          <label className={styles.searchControl}>
            <span className={styles.visuallyHidden}>Search BOQ records</span>
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={handleSearch}
              placeholder="Search project, contract or file"
            />
          </label>
        </div>

        <div className={styles.tableWrapper}>
          <table className={styles.boqTable}>
            <caption className={styles.visuallyHidden}>
              BOQ files grouped by project and contract
            </caption>
            <thead>
              <tr>
                <th scope="col">Project</th>
                <th scope="col">Contract</th>
                <th scope="col">BOQ Files</th>
                <th scope="col">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="4">Loading BOQ documents...</td>
                </tr>
              ) : visibleRecords.length > 0 ? (
                visibleRecords.map((contract) => {
                  const isExpanded = expandedContractId === contract.id;

                  return (
                    <Fragment key={contract.id}>
                      <ContractListItem
                        contract={contract}
                        isExpanded={isExpanded}
                        onToggle={(contractId) => {
                          setEditingContractId(null);
                          toggleFiles(contractId);
                        }}
                        onEdit={(contractId) => {
                          setEditingContractId(contractId);
                          setExpandedContractId(contractId);
                        }}
                      />
                      {isExpanded ? (
                        <ExpandedDocumentsRow
                          contract={contract}
                          isEditMode={editingContractId === contract.id}
                          onDelete={handleDeleteDocument}
                          onView={(document, selectedContract) =>
                            setReviewSelection({
                              document,
                              contract: selectedContract,
                            })
                          }
                        />
                      ) : null}
                    </Fragment>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="4">
                    <div className={styles.emptyState}>
                      <FileSpreadsheet size={30} aria-hidden="true" />
                      <strong>
                        {normalizedSearch
                          ? "No BOQ records match your search"
                          : "No BOQ documents found"}
                      </strong>
                      <span>
                        {normalizedSearch
                          ? "Change or clear the search term to see records."
                          : "Add BOQ documents to create the first record."}
                      </span>
                      {normalizedSearch ? (
                        <button
                          type="button"
                          className={styles.clearSearchButton}
                          onClick={() => {
                            setSearchQuery("");
                            setCurrentPage(0);
                            setExpandedContractId(null);
                          }}
                        >
                          Clear search
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {totalRecords > 0 ? (
          <div className={styles.paginationRow}>
            <span className={styles.paginationInfo}>
              Showing {firstRecordIndex + 1}-{lastRecordIndex} of{" "}
              {totalRecords} entries
            </span>

            <ReactPaginate
              breakLabel="..."
              previousLabel="‹"
              nextLabel="›"
              pageCount={totalPages}
              onPageChange={handlePageChange}
              forcePage={safeCurrentPage}
              containerClassName={styles.pagination}
              pageClassName={styles.pageItem}
              pageLinkClassName={styles.pageLink}
              previousClassName={styles.pageItem}
              nextClassName={styles.pageItem}
              previousLinkClassName={styles.pageLink}
              nextLinkClassName={styles.pageLink}
              breakClassName={styles.pageItem}
              breakLinkClassName={styles.pageLink}
              disabledClassName={styles.disabled}
              activeClassName={styles.active}
              pageRangeDisplayed={3}
              marginPagesDisplayed={1}
              renderOnZeroPageCount={null}
            />
          </div>
        ) : null}
      </div>
      {reviewSelection ? (
        <BOQReviewModal
          document={reviewSelection.document}
          contract={reviewSelection.contract}
          onClose={() => setReviewSelection(null)}
        />
      ) : null}
    </div>
  );
};

export default UploadBOQ;
