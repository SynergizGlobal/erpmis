import React, { useEffect, useMemo, useState } from "react";
import {
  ChevronDown, ChevronRight, Download, Eye, Folder, FolderOpen, Mail,
  MessageSquare, RefreshCw, Search, X,
} from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import api from "../../api/axiosInstance";
import { API_BASE_URL } from "../../config";
import styles from "./RdsoDigitalLibrary.module.css";

function formatFileSize(bytes) {
  if (bytes === null || bytes === undefined) return "—";
  const n = Number(bytes);
  if (!Number.isFinite(n) || n < 0) return "—";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDateTime(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  return `${dd}-${mm}-${yyyy} ${hh}:${min}`;
}

const fileUrl = (id, action) => `${API_BASE_URL}/api/rdso/files/${id}/${action}`;
const failedFilesUrl = (runId) => `${API_BASE_URL}/api/rdso/admin/crawl/runs/${runId}/failed-files`;

const RUN_PHASE_LABELS = {
  CATALOG: "crawling catalog",
  FILES: "crawling files for available drawings",
  RETRY: "crawling failed files",
};

function runStatusLabel(run) {
  if (run.status === "RUNNING") {
    const phaseText = RUN_PHASE_LABELS[run.phase];
    return phaseText ? `RUNNING - ${phaseText}` : "RUNNING";
  }
  // FAILED is always final now: the only thing that ever brings an
  // interrupted run back is the backend resuming the exact same run on its
  // own next startup, which happens (or doesn't) before this row would even
  // reach FAILED - there's no separate "the scheduler will retry this FAILED
  // run soon" window to show a distinct label for anymore. A manual or
  // scheduled start is always allowed the moment a run shows FAILED.
  return run.status;
}

const DRAWINGS_PER_PAGE = 8;

function pageNumbers(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const wanted = [1, total, current, current - 1, current + 1];
  const pages = [...new Set(wanted)].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b);
  const out = [];
  pages.forEach((n, i) => {
    out.push(n);
    if (i < pages.length - 1 && pages[i + 1] - n > 1) out.push("…");
  });
  return out;
}

export default function RdsoDigitalLibrary() {
  const isAdmin = (localStorage.getItem("userRoleNameFk") || "").toLowerCase().includes("it admin");
  const currentUserId = localStorage.getItem("userId");

  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState("");

  const [expandedCategoryId, setExpandedCategoryId] = useState(null);
  const [subheadsByCategory, setSubheadsByCategory] = useState({});
  const [subheadsLoadingId, setSubheadsLoadingId] = useState(null);

  const [selectedSubhead, setSelectedSubhead] = useState(null);
  const [drawings, setDrawings] = useState([]);
  const [drawingsLoading, setDrawingsLoading] = useState(false);
  const [drawingsError, setDrawingsError] = useState("");

  const [selectedDrawing, setSelectedDrawing] = useState(null);
  const [drawingFiles, setDrawingFiles] = useState([]);
  const [filesLoading, setFilesLoading] = useState(false);
  const [posts, setPosts] = useState([]);
  const [postsLoading, setPostsLoading] = useState(false);
  const [viewerError, setViewerError] = useState("");

  const [commentText, setCommentText] = useState("");
  const [commentType, setCommentType] = useState("comment");
  const [postingComment, setPostingComment] = useState(false);

  const [search, setSearch] = useState("");
  const [filterCategoryId, setFilterCategoryId] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [page, setPage] = useState(1);
  const [notice, setNotice] = useState("");

  const [searchResults, setSearchResults] = useState([]);
  const [searchMode, setSearchMode] = useState(false);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");

  const [mailFile, setMailFile] = useState(null);
  const [mailRecipient, setMailRecipient] = useState("");
  const [mailMessage, setMailMessage] = useState("");
  const [sendingMail, setSendingMail] = useState(false);

  const [runsModalOpen, setRunsModalOpen] = useState(false);
  const [runs, setRuns] = useState([]);
  const [runsLoading, setRunsLoading] = useState(false);
  const [queuingCrawl, setQueuingCrawl] = useState(false);
  const [cancellingId, setCancellingId] = useState(null);
  const [logsRunId, setLogsRunId] = useState(null);
  const [logsText, setLogsText] = useState("");
  const [logsLoading, setLogsLoading] = useState(false);

  const showNotice = (message, ms = 3000) => {
    setNotice(message);
    window.setTimeout(() => setNotice(""), ms);
  };

  useEffect(() => {
    setCategoriesLoading(true);
    api.get("/api/rdso/categories")
      .then(({ data }) => setCategories(Array.isArray(data) ? data : []))
      .catch(() => setCategoriesError("Could not load RDSO categories."))
      .finally(() => setCategoriesLoading(false));
  }, []);

  const toggleCategory = async (category) => {
    if (expandedCategoryId === category.id) {
      setExpandedCategoryId(null);
      return;
    }
    setExpandedCategoryId(category.id);
    if (subheadsByCategory[category.id]) return;
    setSubheadsLoadingId(category.id);
    try {
      const { data } = await api.get(`/api/rdso/categories/${category.id}/subheads`);
      setSubheadsByCategory((prev) => ({ ...prev, [category.id]: Array.isArray(data) ? data : [] }));
    } catch {
      setSubheadsByCategory((prev) => ({ ...prev, [category.id]: [] }));
      showNotice("Could not load subheads for this category.");
    } finally {
      setSubheadsLoadingId(null);
    }
  };

  const selectSubhead = async (subhead) => {
    setSearchMode(false);
    setSearchResults([]);
    setSearchError("");
    setSelectedSubhead(subhead);
    setSelectedDrawing(null);
    setDrawingFiles([]);
    setPosts([]);
    setDrawings([]);
    setDrawingsError("");
    setDrawingsLoading(true);
    try {
      const { data } = await api.get(`/api/rdso/subheads/${subhead.id}/drawings`);
      setDrawings(Array.isArray(data) ? data : []);
    } catch {
      setDrawingsError("Could not load drawings for this subhead.");
    } finally {
      setDrawingsLoading(false);
    }
  };

  const selectDrawing = async (drawing) => {
    setSelectedDrawing(drawing);
    setViewerError("");
    setFilesLoading(true);
    setPostsLoading(true);
    try {
      const { data } = await api.get(`/api/rdso/drawings/${drawing.id}/files`);
      setDrawingFiles(Array.isArray(data) ? data : []);
    } catch {
      setViewerError("Could not load files for this drawing.");
    } finally {
      setFilesLoading(false);
    }
    try {
      const { data } = await api.get(`/api/rdso/drawings/${drawing.id}/posts`);
      setPosts(Array.isArray(data) ? data : []);
    } catch {
      // Comments are supplementary; failing to load them shouldn't block the viewer.
    } finally {
      setPostsLoading(false);
    }
  };

  // Opened from the Revision Monitor's "View" icon: go straight to that drawing.
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    const drawing = location.state?.openDrawing;
    if (drawing?.id) {
      selectDrawing(drawing);
      navigate(location.pathname, { replace: true, state: null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);

  const backToLibrary = () => {
    setSelectedDrawing(null);
    setDrawingFiles([]);
    setPosts([]);
  };

  const submitComment = async () => {
    const content = commentText.trim();
    if (!content || !selectedDrawing) return;
    setPostingComment(true);
    try {
      await api.post("/api/rdso/posts", {
        drawingId: selectedDrawing.id,
        postType: commentType,
        content,
        parentId: null,
      });
      setCommentText("");
      const { data } = await api.get(`/api/rdso/drawings/${selectedDrawing.id}/posts`);
      setPosts(Array.isArray(data) ? data : []);
    } catch {
      showNotice("Could not post your comment. Please try again.");
    } finally {
      setPostingComment(false);
    }
  };

  const openMail = (file) => {
    setMailFile(file);
    setMailRecipient("");
    setMailMessage("");
  };

  const sendMail = async () => {
    if (!mailFile || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mailRecipient)) {
      showNotice("Enter a valid recipient email address.");
      return;
    }
    setSendingMail(true);
    try {
      await api.post(`/api/rdso/files/${mailFile.id}/send-mail`, {
        recipient: mailRecipient,
        message: mailMessage,
      });
      showNotice(`${mailFile.originalFileName} has been queued for sending.`);
      setMailFile(null);
    } catch {
      showNotice("Could not send the file by mail. Please try again.");
    } finally {
      setSendingMail(false);
    }
  };

  const runCrawl = async () => {
    setQueuingCrawl(true);
    try {
      await api.post("/api/rdso/admin/crawl");
      showNotice("Crawler run queued.");
    } catch (err) {
      if (err?.response?.status === 409) {
        showNotice(typeof err.response.data === "string" && err.response.data
          ? err.response.data
          : "A crawler run is already active.");
      } else showNotice("Could not queue a crawler run.");
    } finally {
      setQueuingCrawl(false);
    }
  };

  const loadRuns = async () => {
    try {
      const { data } = await api.get("/api/rdso/admin/crawl/runs");
      setRuns(Array.isArray(data) ? data : []);
    } catch {
      setRuns([]);
      showNotice("Could not load crawler run status.");
    }
  };

  const openImportStatus = async () => {
    setRunsModalOpen(true);
    setRunsLoading(true);
    await loadRuns();
    setRunsLoading(false);
  };

  const cancelRun = async (id) => {
    setCancellingId(id);
    try {
      await api.post(`/api/rdso/admin/crawl/runs/${id}/cancel`);
      showNotice(`Run #${id} cancelled.`);
      await loadRuns();
    } catch (err) {
      showNotice(typeof err?.response?.data === "string" && err.response.data
        ? err.response.data
        : "Could not cancel the run.");
    } finally {
      setCancellingId(null);
    }
  };

  const viewLogs = async (id) => {
    setLogsRunId(id);
    setLogsLoading(true);
    try {
      const { data } = await api.get(`/api/rdso/admin/crawl/runs/${id}/logs`);
      setLogsText(typeof data === "string" ? data : "");
    } catch {
      setLogsText("");
      showNotice("Could not load this run's logs.");
    } finally {
      setLogsLoading(false);
    }
  };

  // Fetched (not a plain link) so an empty CSV or a log-rebuilt one can be explained.
  const downloadFailedFiles = async (id) => {
    try {
      const res = await api.get(failedFilesUrl(id), { responseType: "blob" });
      const source = res.headers?.["x-failed-files-source"];
      if (source === "none" || !res.data || res.data.size === 0) {
        showNotice(`No failed-files list for run #${id} is stored on this server.`, 5000);
        return;
      }
      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = `failed-files-run-${id}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      if (source === "log") {
        showNotice("The full CSV is on the server that ran this crawl - this list is rebuilt from the run log and may be partial.", 7000);
      }
    } catch {
      showNotice("Could not download the failed files CSV.");
    }
  };

  const filteredDrawings = useMemo(() => {
    let list = searchMode ? searchResults : drawings;
    if (!searchMode) {
      const term = search.trim().toLowerCase();
      if (term) {
        list = list.filter((d) =>
          `${d.name} ${d.description || ""}`.toLowerCase().includes(term));
      }
    }
    if (filterStatus === "Current") list = list.filter((d) => d.hasCurrentFile);
    if (filterStatus === "Archived") list = list.filter((d) => d.hasArchivedFile);
    return list;
  }, [drawings, search, searchMode, searchResults, filterStatus]);

  const runSearch = async () => {
    const q = search.trim();
    if (!q && !filterCategoryId) {
      showNotice("Type a drawing no./title/keyword or pick a category, then Search.");
      return;
    }
    setSearching(true);
    setSearchError("");
    setSearchMode(true);
    setSelectedSubhead(null);
    setSelectedDrawing(null);
    setDrawings([]);
    setPage(1);
    try {
      const { data } = await api.get("/api/rdso/drawings/search", {
        params: { q: q || undefined, categoryId: filterCategoryId || undefined },
      });
      setSearchResults(Array.isArray(data) ? data : []);
    } catch {
      setSearchError("Search failed. Please try again.");
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const clearSearch = () => {
    setSearch("");
    setFilterCategoryId("");
    setFilterStatus("");
    setExpandedCategoryId(null);
    setSearchMode(false);
    setSearchResults([]);
    setSearchError("");
  };

  // The "Archived Drawings" category is shown on its own card below the tree,
  // exactly like slide 2 - not as a row inside the tree.
  const isArchive = (c) => (c.name || "").toLowerCase().includes("archiv");
  const treeCategories = useMemo(() => categories.filter((c) => !isArchive(c)), [categories]);
  const archiveCategory = useMemo(() => categories.find(isArchive) || null, [categories]);

  const totalPages = Math.max(1, Math.ceil(filteredDrawings.length / DRAWINGS_PER_PAGE));
  const currentPage = Math.min(page, totalPages);
  const pagedDrawings = useMemo(
    () => filteredDrawings.slice((currentPage - 1) * DRAWINGS_PER_PAGE, currentPage * DRAWINGS_PER_PAGE),
    [filteredDrawings, currentPage],
  );
  const firstRow = filteredDrawings.length === 0 ? 0 : (currentPage - 1) * DRAWINGS_PER_PAGE + 1;
  const lastRow = Math.min(currentPage * DRAWINGS_PER_PAGE, filteredDrawings.length);

  useEffect(() => { setPage(1); }, [selectedSubhead, search, searchMode, searchResults, filterStatus]);

  const renderCategory = (category) => (
    <div key={category.id}>
      <button className={styles.categoryRow} onClick={() => toggleCategory(category)}>
        {expandedCategoryId === category.id
          ? <FolderOpen size={16} className={styles.folderIcon} />
          : <Folder size={16} className={styles.folderIcon} />}
        <span>{category.name}</span>
        {expandedCategoryId === category.id
          ? <ChevronDown size={14} className={styles.chevron} />
          : <ChevronRight size={14} className={styles.chevron} />}
      </button>
      {expandedCategoryId === category.id && (
        <div className={styles.subheadList}>
          {subheadsLoadingId === category.id && (
            <div className={styles.emptyStateSmall}>Loading subheads...</div>
          )}
          {subheadsLoadingId !== category.id
            && (subheadsByCategory[category.id] || []).length === 0 && (
            <div className={styles.emptyStateSmall}>No subheads in this category.</div>
          )}
          {(subheadsByCategory[category.id] || []).map((subhead) => (
            <button
              key={subhead.id}
              className={selectedSubhead?.id === subhead.id ? styles.subheadActive : styles.subheadRow}
              onClick={() => selectSubhead(subhead)}
            >
              {subhead.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className={styles.page}>
      <div className={styles.breadcrumb}>
        Home <ChevronRight size={13} /> RDSO Digital Library
        {searchMode && !selectedDrawing && (
          <> <ChevronRight size={13} /> <b>Search results</b></>
        )}
        {selectedSubhead && !searchMode && !selectedDrawing && (
          <> <ChevronRight size={13} /> <b>{selectedSubhead.name}</b></>
        )}
        {selectedDrawing && (selectedSubhead?.name || selectedDrawing.subheadName) && (
          <> <ChevronRight size={13} /> <b>{selectedSubhead?.name || selectedDrawing.subheadName}</b></>
        )}
        {selectedDrawing && (
          <> <ChevronRight size={13} /> <b>{selectedDrawing.name}</b></>
        )}
      </div>

      <div className={styles.titleRow}>
        <div>
          <h1>RDSO Digital Library</h1>
          <p>Browse RDSO categories, subheads and drawings synchronized from the RDSO crawler.</p>
        </div>
        {isAdmin && (
          <div className={styles.titleActions}>
            <button className={styles.secondaryBtn} onClick={openImportStatus}>
              Import Status
            </button>
            <button className="btn btn-primary" onClick={runCrawl} disabled={queuingCrawl}>
              <RefreshCw size={15} className={queuingCrawl ? styles.spin : ""} /> Sync Now
            </button>
          </div>
        )}
      </div>

      {notice && <div className={styles.notice}>{notice}</div>}

      {!selectedDrawing && (
        <>
          <div className={styles.filters}>
            <div className={styles.search}>
              <Search size={16} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") runSearch(); }}
                placeholder="Search drawing no., title, keyword across all categories..."
              />
            </div>
            <select
              className={styles.filterSelect}
              value={filterCategoryId}
              onChange={(e) => setFilterCategoryId(e.target.value)}
            >
              <option value="">-- Select Category --</option>
              {treeCategories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            {/* Department is not provided by the crawler/backend yet
                (see slide 3 register metadata) - shown for parity, kept empty. */}
            <select className={styles.filterSelect} disabled>
              <option>-- Select Dept. --</option>
            </select>
            <select
              className={styles.filterSelect}
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="">-- Select Status --</option>
              <option value="Current">Current</option>
              <option value="Archived">Archived</option>
            </select>
            <div className={styles.searchActions}>
              <button className="btn btn-primary" onClick={runSearch} disabled={searching}>
                <Search size={15} /> {searching ? "Searching..." : "Search"}
              </button>
              <button
                className={styles.reset}
                onClick={clearSearch}
                disabled={!filterCategoryId && !filterStatus}
              >
                Reset
              </button>
            </div>
          </div>

          <div className={styles.libraryGrid}>
            <div className={styles.treeCol}>
              <section className={styles.tree}>
                <div className={styles.sectionHead}><b>Category Tree</b></div>
                {categoriesLoading && <div className={styles.emptyState}>Loading categories...</div>}
                {categoriesError && <div className={styles.errorState}>{categoriesError}</div>}
                {!categoriesLoading && !categoriesError && categories.length === 0 && (
                  <div className={styles.emptyState}>
                    No RDSO categories found yet. The catalog is populated by the crawler, which has not
                    run yet.
                  </div>
                )}
                {!categoriesLoading && treeCategories.length > 0 && (
                  <div className={styles.treeScroll}>
                    {treeCategories.map(renderCategory)}
                  </div>
                )}
              </section>

              {!categoriesLoading && archiveCategory && (
                <section className={styles.archiveCard}>
                  {renderCategory(archiveCategory)}
                </section>
              )}
            </div>

            <section className={styles.tablePanel}>
              <div className={styles.tableTitle}>
                <h2>
                  {searchMode
                    ? "Search results"
                    : selectedSubhead ? selectedSubhead.name : "Drawing Library"}
                </h2>
                {(selectedSubhead || searchMode) && !drawingsLoading && !searching && (
                  <span>{filteredDrawings.length} drawing(s)</span>
                )}
              </div>
              {!selectedSubhead && !searchMode && (
                <div className={styles.emptyState}>
                  Select a subhead from the tree, or search by drawing no./title/keyword or by category.
                </div>
              )}
              {(drawingsLoading || searching) && (
                <div className={styles.emptyState}>{searching ? "Searching..." : "Loading drawings..."}</div>
              )}
              {(drawingsError || searchError) && (
                <div className={styles.errorState}>{drawingsError || searchError}</div>
              )}
              {(selectedSubhead || searchMode) && !drawingsLoading && !searching && !drawingsError
                && !searchError && filteredDrawings.length === 0 && (
                <div className={styles.emptyState}>
                  {filterStatus
                    ? `No "${filterStatus}" drawings here.`
                    : searchMode ? "No drawings match your search." : "No drawings found under this subhead yet."}
                </div>
              )}
              {!drawingsLoading && !searching && filteredDrawings.length > 0 && (
                <>
                  <div className={styles.tableScroll}>
                    <table>
                      <thead>
                        <tr>
                          <th style={{ width: "130px" }}>Drawing No.</th>
                          <th style={{ width: "30%" }}>Title</th>
                          <th style={{ width: "15%" }}>Department</th>
                          <th style={{ width: "70px" }}>Rev.</th>
                          <th style={{ width: "110px" }}>Rev. Date</th>
                          <th style={{ width: "100px" }}>Status</th>
                          <th style={{ width: "100px" }}>File Size</th>
                          <th style={{ width: "110px" }}>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {pagedDrawings.map((drawing) => (
                          <tr key={drawing.id}>
                            <td>
                              <button className={styles.link} onClick={() => selectDrawing(drawing)}>
                                {drawing.name}
                              </button>
                            </td>
                            <td>{drawing.description || "—"}</td>
                            <td>{drawing.department || "—"}</td>
                            <td>{drawing.revision || "—"}</td>
                            <td>{formatDateTime(drawing.revisionDate)}</td>
                            <td>
                              {!drawing.hasCurrentFile && !drawing.hasArchivedFile ? "—" : (
                                <>
                                  {drawing.hasCurrentFile && <span className={styles.status}>Current</span>}
                                  {drawing.hasArchivedFile && <span className={styles.statusArchived}>Archived</span>}
                                </>
                              )}
                            </td>
                            <td>{formatFileSize(drawing.fileSize)}</td>
                            <td>
                              <div className={styles.actionsCell}>
                                <button
                                  className={styles.iconButton}
                                  title="Open drawing"
                                  aria-label="Open drawing"
                                  onClick={() => selectDrawing(drawing)}
                                >
                                  <Eye size={16} />
                                </button>
                                {drawing.fileId && (
                                  <a
                                    className={styles.iconButton}
                                    href={fileUrl(drawing.fileId, "download")}
                                    title="Download file"
                                    aria-label="Download file"
                                  >
                                    <Download size={16} />
                                  </a>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className={styles.pager}>
                    <span className={styles.pagerInfo}>
                      Showing {firstRow} to {lastRow} of {filteredDrawings.length} entries
                    </span>
                    <div className={styles.pagerBtns}>
                      <button
                        className={styles.pagerBtn}
                        onClick={() => setPage(currentPage - 1)}
                        disabled={currentPage <= 1}
                      >
                        <ChevronRight size={14} style={{ transform: "rotate(180deg)" }} />
                      </button>
                      {pageNumbers(currentPage, totalPages).map((n, i) => (
                        n === "…" ? (
                          <span key={`gap-${i}`} className={styles.pagerGap}>…</span>
                        ) : (
                          <button
                            key={n}
                            className={n === currentPage ? styles.pagerBtnActive : styles.pagerBtn}
                            onClick={() => setPage(n)}
                          >
                            {n}
                          </button>
                        )
                      ))}
                      <button
                        className={styles.pagerBtn}
                        onClick={() => setPage(currentPage + 1)}
                        disabled={currentPage >= totalPages}
                      >
                        <ChevronRight size={14} />
                      </button>
                    </div>
                  </div>
                </>
              )}
            </section>
          </div>
        </>
      )}

      {selectedDrawing && (
        <section className={styles.viewer}>
          <div className={styles.viewerHead}>
            <button className={styles.back} onClick={backToLibrary}>
              <ChevronRight size={15} style={{ transform: "rotate(180deg)" }} /> Back to Library
            </button>
            <div>
              <h1>{selectedDrawing.name}</h1>
              {selectedDrawing.description && <p className={styles.viewerDesc}>{selectedDrawing.description}</p>}
            </div>
          </div>

          {viewerError && <div className={styles.errorState}>{viewerError}</div>}

          <div className={styles.filesPanel}>
            <div className={styles.sectionHead}><b>Files</b></div>
            {filesLoading && <div className={styles.emptyState}>Loading files...</div>}
            {!filesLoading && drawingFiles.length === 0 && (
              <div className={styles.emptyState}>
                No files are available for this drawing yet. Files appear here once the crawler
                downloads them.
              </div>
            )}
            {!filesLoading && drawingFiles.length > 0 && (
              <div className={styles.tableScroll}>
                <table>
                  <thead>
                    <tr>
                      <th style={{ width: "36%" }}>File Name</th>
                      <th style={{ width: "13%" }}>Type</th>
                      <th style={{ width: "90px" }}>Size</th>
                      <th style={{ width: "140px" }}>Downloaded</th>
                      <th style={{ width: "100px" }}>Status</th>
                      <th style={{ width: "110px" }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {drawingFiles.map((file) => (
                      <tr key={file.id}>
                        <td>
                          {file.originalFileName}
                          {file.available === false && (
                            <div className={styles.fileMissing}>Not in this server's storage</div>
                          )}
                        </td>
                        <td>{file.contentType || "—"}</td>
                        <td>{formatFileSize(file.fileSize)}</td>
                        <td>{formatDateTime(file.downloadedAt)}</td>
                        <td>
                          <span className={file.current ? styles.status : styles.statusArchived}>
                            {file.current ? "Current" : "Archived"}
                          </span>
                        </td>
                        <td className={styles.actionsCell}>
                          {file.available === false ? (
                            <span className={styles.iconDisabled} title="This file is not present in this server's RDSO storage">
                              <Eye size={16} /> <Download size={16} /> <Mail size={16} />
                            </span>
                          ) : (
                            <>
                              <a
                                className={styles.iconButton}
                                href={fileUrl(file.id, "view")}
                                target="_blank"
                                rel="noreferrer"
                                title="View"
                              >
                                <Eye size={16} />
                              </a>
                              <a
                                className={styles.iconButton}
                                href={fileUrl(file.id, "download")}
                                title="Download"
                              >
                                <Download size={16} />
                              </a>
                              <button
                                className={styles.iconButton}
                                title="Send via mail"
                                onClick={() => openMail(file)}
                              >
                                <Mail size={16} />
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className={styles.commentsPanel}>
            <div className={styles.sectionHead}><b><MessageSquare size={15} /> Comments &amp; Feedback</b></div>
            {postsLoading && <div className={styles.emptyState}>Loading comments...</div>}
            {!postsLoading && posts.length === 0 && (
              <div className={styles.emptyState}>No comments or feedback yet. Be the first to add one.</div>
            )}
            {!postsLoading && posts.length > 0 && (
              <div className={styles.commentList}>
                {posts.map((post) => (
                  <div className={styles.comment} key={post.id}>
                    <div className={styles.commentMeta}>
                      <span className={styles.commentAuthor}>
                        {post.userId === currentUserId ? "You" : post.userId}
                      </span>
                      <span className={post.postType === "feedback" ? styles.feedbackTag : styles.commentTag}>
                        {post.postType}
                      </span>
                      <span className={styles.commentDate}>{formatDateTime(post.createdAt)}</span>
                    </div>
                    <div className={styles.commentContent}>{post.content}</div>
                  </div>
                ))}
              </div>
            )}
            <div className={styles.commentForm}>
              <select value={commentType} onChange={(e) => setCommentType(e.target.value)}>
                <option value="comment">Comment</option>
                <option value="feedback">Feedback</option>
              </select>
              <textarea
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write a comment or feedback for this drawing..."
                rows={2}
              />
              <button
                className="btn btn-primary"
                onClick={submitComment}
                disabled={postingComment || !commentText.trim()}
              >
                Post
              </button>
            </div>
          </div>
        </section>
      )}

      {mailFile && (
        <div className={styles.modalShade} onClick={() => setMailFile(null)}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <button className={styles.close} onClick={() => setMailFile(null)}><X size={18} /></button>
            <h2>Send via mail</h2>
            <p>{mailFile.originalFileName}</p>
            <label className={styles.fieldLabel}>Recipient email</label>
            <input
              className={styles.textInput}
              type="email"
              value={mailRecipient}
              onChange={(e) => setMailRecipient(e.target.value)}
              placeholder="name@example.com"
            />
            <label className={styles.fieldLabel}>Message (optional)</label>
            <textarea
              className={styles.textInput}
              rows={3}
              value={mailMessage}
              onChange={(e) => setMailMessage(e.target.value)}
            />
            <button className="btn btn-primary" onClick={sendMail} disabled={sendingMail}>
              {sendingMail ? "Sending..." : "Send"}
            </button>
          </div>
        </div>
      )}

      {runsModalOpen && (
        <div className={styles.modalShade} onClick={() => setRunsModalOpen(false)}>
          <div className={`${styles.modal} ${styles.runsModal}`} onClick={(e) => e.stopPropagation()}>
            <button className={styles.close} onClick={() => setRunsModalOpen(false)}><X size={18} /></button>
            <h2>Crawler run status</h2>
            {runsLoading && <div className={styles.emptyState}>Loading...</div>}
            {!runsLoading && runs.length === 0 && (
              <div className={styles.emptyState}>No crawler runs recorded yet.</div>
            )}
            {!runsLoading && runs.length > 0 && (
              <div className={styles.runsList}>
                {runs.map((run) => (
                  <div className={styles.runRow} key={run.id}>
                    <div className={styles.runHead}>
                      <div className={styles.runInfo}>
                        <b>Run #{run.id}</b> &mdash; {runStatusLabel(run)}
                        <div className={styles.runDates}>
                          <span>Queued {formatDateTime(run.queuedAt)}</span>
                          <span>Started {formatDateTime(run.startedAt)}</span>
                          <span>Finished {formatDateTime(run.finishedAt)}</span>
                        </div>
                      </div>
                      <div className={styles.runHeadActions}>
                        <button className={styles.viewLogsBtn} onClick={() => viewLogs(run.id)}>
                          View logs
                        </button>
                        {(run.failedFiles ?? 0) > 0 && (
                          <button
                            className={styles.viewLogsBtn}
                            onClick={() => downloadFailedFiles(run.id)}
                            title="Download a CSV of every file that permanently failed in this run (drawing, URL, reason)"
                          >
                            Failed files CSV
                          </button>
                        )}
                        {run.status === "RUNNING" && (
                          <button
                            className={styles.reset}
                            onClick={() => cancelRun(run.id)}
                            disabled={cancellingId === run.id}
                            title="Stop this run so a new crawl can be started"
                          >
                            {cancellingId === run.id ? "Cancelling..." : "Cancel"}
                          </button>
                        )}
                      </div>
                    </div>
                    <div className={styles.runCounts}>
                      {run.downloadedFiles ?? 0} downloaded &middot; {run.changedFiles ?? 0} changed
                      &middot; {run.skippedFiles ?? 0} already up to date &middot; {run.missingFiles ?? 0} not on RDSO
                      &middot; {run.failedFiles ?? 0} failed
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {logsRunId !== null && (
        <div className={styles.modalShade} onClick={() => setLogsRunId(null)}>
          <div className={`${styles.modal} ${styles.logsModal}`} onClick={(e) => e.stopPropagation()}>
            <button className={styles.close} onClick={() => setLogsRunId(null)}><X size={18} /></button>
            <h2>Run #{logsRunId} logs</h2>
            {logsLoading && <div className={styles.emptyState}>Loading...</div>}
            {!logsLoading && !logsText && (
              <div className={styles.emptyState}>No log entries yet for this run.</div>
            )}
            {!logsLoading && logsText && <pre className={styles.logsPre}>{logsText}</pre>}
          </div>
        </div>
      )}
    </div>
  );
}
