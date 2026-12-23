import { useEffect, useRef, useState } from "react";
import { Download, Eye, Info, Search, Upload } from "lucide-react";
import ReactPaginate from "react-paginate";
import styles from "./CodesAndManuals.module.css";
import UploadReferenceModal from "./UploadReferenceModal";
import api from "../../../api/axiosInstance";
import { API_BASE_URL } from "../../../config";

const DEFAULT_PAGE_SIZE = 10;
const PAGE_SIZE_OPTIONS = [10, 20, 50];
const SEARCH_DELAY_MS = 300;

const DISCIPLINES = ["Civil", "Track", "Electrical", "OHE", "Signalling", "Telecom"];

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

const SORT_OPTIONS = [
  { value: "title_asc", label: "Title (A–Z)" },
  { value: "title_desc", label: "Title (Z–A)" },
];

// badge colour classes (the backend only sends names)
const DOCUMENT_TONES = {
  "RDSO Specification": "rdso",
  "IS Code": "is_code",
  "BIS Code": "bis_code",
  "Method Statement": "method",
  "User Manual": "manual",
  "Standard Drawing": "drawing",
  "Technical Specification": "technical_specification",
  "Technical Guidelines": "technical_guidelines",
  "Railway Board Circular": "railway_circular",
  "Other": "other",
};

const FILE_URL = (id, action) => `${API_BASE_URL}/api/codes-manuals/${id}/${action}`;

const getExtension = (fileName = "") => fileName.split(".").pop().toLowerCase();

// error body comes back as a Blob when responseType is "blob"
const getFileErrorMessage = async (error) => {
  try {
    const text = await error.response.data.text();
    return JSON.parse(text).message;
  } catch {
    return "Unable to open the file. Please try again.";
  }
};

const CodesAndManuals = () => {
  const [showModal, setShowModal] = useState(false);

  const [references, setReferences] = useState([]);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState("");

  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState(""); // debounced value sent to the API
  const [type, setType] = useState("");
  const [discipline, setDiscipline] = useState("");
  const [sort, setSort] = useState("title_asc");
  const [page, setPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] =
    useState(DEFAULT_PAGE_SIZE);
  const [reloadKey, setReloadKey] = useState(0);

  const timerRef = useRef(0);

  // wait until the user stops typing before searching
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchText.trim());
      setPage(1);
    }, SEARCH_DELAY_MS);

    return () => clearTimeout(timer);
  }, [searchText]);

  // load the grid whenever a filter, the page or the reload key changes
  useEffect(() => {
    let cancelled = false;

    const loadReferences = async () => {
      setIsLoading(true);
      setLoadError("");

      try {
        const response = await api.get(`${API_BASE_URL}/api/codes-manuals`, {
          params: { search, type, discipline, sort, page, size: itemsPerPage },
        });

        if (cancelled) return;

        if (!response.data?.success) {
          throw new Error(response.data?.message || "Failed to load references.");
        }

        const result = response.data.data;
        setReferences(result.items ?? []);
        setTotalElements(result.totalElements ?? 0);
        setTotalPages(result.totalPages ?? 0);
      } catch (error) {
        if (cancelled) return;

        console.error("Error loading references:", error);
        setReferences([]);
        setTotalElements(0);
        setTotalPages(0);
        setLoadError(
          error.response?.data?.message ||
          error.message ||
          "Failed to load references."
        );
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    loadReferences();

    return () => {
      cancelled = true; // ignore an older response that arrives late
    };
  }, [search, type, discipline, sort, page, itemsPerPage, reloadKey]);

  useEffect(() => {
    if (totalPages > 0 && page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  const handleFilterChange = (setter) => (event) => {
    setter(event.target.value);
    setPage(1);
  };

  const handlePageChange = ({ selected }) => {
    setPage(selected + 1);
  };

  const handlePageSizeChange = (event) => {
    setItemsPerPage(Number(event.target.value));
    setPage(1);
  };

  const handleDownload = async (reference) => {
    try {
      const response = await api.get(FILE_URL(reference.id, "download"), {
        responseType: "blob",
      });

      const blobUrl = window.URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = reference.fileName;
      link.click();
      window.URL.revokeObjectURL(blobUrl);
    } catch (error) {
      alert(await getFileErrorMessage(error));
    }
  };

  const handleView = async (reference) => {
    // Excel files cannot be shown in the browser, so download them instead
    const extension = getExtension(reference.fileName);
    if (extension === "xls" || extension === "xlsx") {
      handleDownload(reference);
      return;
    }

    // open the tab first (inside the click) so the popup blocker allows it
    const tab = window.open("", "_blank");

    try {
      const response = await api.get(FILE_URL(reference.id, "view"), {
        responseType: "blob",
      });

      const blobUrl = window.URL.createObjectURL(response.data);
      if (tab) {
        tab.location.href = blobUrl;
      } else {
        window.open(blobUrl, "_blank");
      }
      setTimeout(() => window.URL.revokeObjectURL(blobUrl), 60000);
    } catch (error) {
      tab?.close();
      alert(await getFileErrorMessage(error));
    }
  };

  const handleUploadSuccess = () => {
    setPage(1);
    setReloadKey((key) => key + 1);
  };

  const handleOnClose = () => {
    timerRef.current && clearTimeout(timerRef.current);
    setShowModal(false);
  };
  const pageCount = Math.max(totalPages, 1);
  const safePage = Math.min(page, pageCount);
  const firstRow = totalElements === 0 ? 0 : (safePage - 1) * itemsPerPage + 1;
  const lastRow = Math.min(safePage * itemsPerPage, totalElements);

  return (
    <div className={styles.pageWrapper}>
      <section className={styles.card} aria-labelledby="codes-and-manuals-title">
        <div className={styles.header}>
          <span className={styles.headerBalance} aria-hidden="true" />
          <h1 id="codes-and-manuals-title">Codes &amp; Specifications</h1>
          <div className={styles.headerActions}>
            <button
              type="button"
              className={styles.uploadBtn}
              onClick={() => setShowModal(true)}
            >
              <Upload size={15} aria-hidden="true" />
              Upload Reference
            </button>
          </div>
        </div>

        <div className={styles.content}>
          <div className={styles.listingToolbar}>
            <label
              className={`${styles.filterField} ${styles.pageSizeField}`}
            >
              <span>Show:</span>

              <select
                value={itemsPerPage}
                onChange={handlePageSizeChange}
                aria-label="Records per page"
              >
                {PAGE_SIZE_OPTIONS.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>

              <span>entries</span>
            </label>
            <div className={styles.filters}>
              <label className={styles.filterField}>
                <span>Type:</span>
                <select
                  value={type}
                  onChange={handleFilterChange(setType)}
                  aria-label="Filter by document type"
                >
                  <option value="">All</option>
                  {DOCUMENT_TYPES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>

              <label className={styles.filterField}>
                <span>Discipline:</span>
                <select
                  value={discipline}
                  onChange={handleFilterChange(setDiscipline)}
                  aria-label="Filter by discipline"
                >
                  <option value="">All</option>
                  {DISCIPLINES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>

              <label className={styles.filterField}>
                <span>Sort:</span>
                <select
                  value={sort}
                  onChange={handleFilterChange(setSort)}
                  aria-label="Sort references"
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <div className={styles.listingSearch}>
                <label className={styles.visuallyHidden} htmlFor="reference-search">
                  Search references
                </label>
                <Search className={styles.listingSearchIcon} size={18} aria-hidden="true" />
                <input
                  id="reference-search"
                  type="text"
                  placeholder="Search by title, number or keyword..."
                  className={styles.listingSearchInput}
                  value={searchText}
                  onChange={(event) => setSearchText(event.target.value)}
                />
              </div>

            </div>
          </div>

          <div className={styles.tableWrapper}>
            <table className={styles.referencesTable}>
              <caption className={styles.visuallyHidden}>
                Codes and specifications reference documents
              </caption>
              <thead>
                <tr>
                  <th scope="col">S.No.</th>
                  <th scope="col">Title / Description</th>
                  <th scope="col">Reference Number</th>
                  <th scope="col">Discipline</th>
                  <th scope="col">Document Type</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoading && references.length === 0 ? (
                  <tr>
                    <td colSpan={6} className={styles.tableMessage}>
                      Loading...
                    </td>
                  </tr>
                ) : loadError ? (
                  <tr>
                    <td colSpan={6} className={styles.tableMessage} role="alert">
                      {loadError}
                    </td>
                  </tr>
                ) : references.length === 0 ? (
                  <tr>
                    <td colSpan={6} className={styles.tableMessage}>
                      No references found.
                    </td>
                  </tr>
                ) : (
                  references.map((reference, index) => (
                    <tr key={reference.id}>
                      <td className={styles.serialNumber}>
                        {(safePage - 1) * itemsPerPage + index + 1}
                      </td>
                      <td className={styles.titleCell}>{reference.title}</td>
                      <td className={styles.referenceNumber}>{reference.referenceNumber}</td>
                      <td className={styles.centerCell}>
                        <span
                          className={`${styles.badge} ${styles[`discipline_${reference.discipline.toLowerCase()}`] ?? ""
                            }`}
                        >
                          {reference.discipline}
                        </span>
                      </td>
                      <td className={styles.centerCell}>
                        <span
                          className={`${styles.badge} ${styles[`document_${DOCUMENT_TONES[reference.documentType]}`] ?? ""
                            }`}
                        >
                          {reference.documentType}
                        </span>
                      </td>
                      <td>
                        <div className={styles.rowActions}>
                          <button
                            type="button"
                            className={styles.viewBtn}
                            onClick={() => handleView(reference)}
                          >
                            <Eye size={16} aria-hidden="true" />
                            View
                          </button>
                          <button
                            type="button"
                            className={styles.downloadBtn}
                            aria-label={`Download ${reference.title}`}
                            onClick={() => handleDownload(reference)}
                          >
                            <Download size={16} aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {totalElements > 0 && (
            <nav
              className={styles.pager}
              aria-label="Codes and Manuals pagination"
            >
              <span className={styles.pagerInfo}>
                Showing {firstRow} to {lastRow} of{" "}
                {totalElements} records
              </span>

              <ReactPaginate
                breakLabel="..."
                previousLabel="‹"
                nextLabel="›"
                pageCount={pageCount}
                onPageChange={handlePageChange}
                forcePage={safePage - 1}
                containerClassName={styles.pagerButtons}
                pageClassName={styles.paginationItem}
                pageLinkClassName={styles.paginationButton}
                previousClassName={styles.paginationItem}
                nextClassName={styles.paginationItem}
                previousLinkClassName={styles.paginationButton}
                nextLinkClassName={styles.paginationButton}
                breakClassName={styles.paginationItem}
                breakLinkClassName={styles.paginationButton}
                disabledClassName={
                  styles.paginationButtonDisabled
                }
                activeClassName={
                  styles.paginationButtonActive
                }
                pageRangeDisplayed={3}
                marginPagesDisplayed={1}
              />
            </nav>
          )}

          <aside className={styles.infoStrip} aria-label="Reference information">
            <Info size={18} aria-hidden="true" />
            <span>
              Reference details and amendments are as listed in the source document. Verify
              applicability before use.
            </span>
          </aside>
        </div>
      </section>

      <UploadReferenceModal
        timerRef={timerRef}
        isOpen={showModal}
        onClose={handleOnClose}
        onSuccess={handleUploadSuccess}
      />
    </div>
  );
};

export default CodesAndManuals;