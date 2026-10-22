import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, ChevronRight, Download, Eye, Archive, Search } from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "../../api/axiosInstance";
import { API_BASE_URL } from "../../config";
import styles from "./RdsoRevisionMonitor.module.css";

const PER_PAGE = 8;

function formatFileSize(bytes) {
  if (bytes === null || bytes === undefined) return "—";
  const n = Number(bytes);
  if (!Number.isFinite(n) || n < 0) return "—";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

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

const fileUrl = (id, action) => `${API_BASE_URL}/api/rdso/files/${id}/${action}`;

export default function RdsoRevisionMonitor() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);

  const [q, setQ] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [status, setStatus] = useState("");
  const [date, setDate] = useState("");
  const [applied, setApplied] = useState({ q: "", categoryId: "", status: "", date: "" });
  const [page, setPage] = useState(1);

  const [data, setData] = useState({ items: [], total: 0, currentFiles: 0, archivedFiles: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/api/rdso/categories")
      .then(({ data }) => setCategories(Array.isArray(data) ? data : []))
      .catch(() => setCategories([]));
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data: res } = await api.get("/api/rdso/drawings/register", {
        params: {
          q: applied.q || undefined,
          categoryId: applied.categoryId || undefined,
          status: applied.status || undefined,
          date: applied.date || undefined,
          page: page - 1,
          size: PER_PAGE,
        },
      });
      setData({
        items: Array.isArray(res.items) ? res.items : [],
        total: res.total || 0,
        currentFiles: res.currentFiles || 0,
        archivedFiles: res.archivedFiles || 0,
      });
    } catch (e) {
      const s = e?.response?.status;
      setError(s ? `Could not load the revision monitor (HTTP ${s}).` : "Could not load the revision monitor.");
      setData((d) => ({ ...d, items: [], total: 0 }));
    } finally {
      setLoading(false);
    }
  }, [applied, page]);

  useEffect(() => { load(); }, [load]);

  const totalPages = Math.max(1, Math.ceil(data.total / PER_PAGE));
  const currentPage = Math.min(page, totalPages);
  const firstRow = data.total === 0 ? 0 : (currentPage - 1) * PER_PAGE + 1;
  const lastRow = Math.min(currentPage * PER_PAGE, data.total);

  const runSearch = () => {
    setApplied({ q: q.trim(), categoryId, status, date });
    setPage(1);
  };
  const reset = () => {
    setQ(""); setCategoryId(""); setStatus(""); setDate("");
    setApplied({ q: "", categoryId: "", status: "", date: "" });
    setPage(1);
  };
  const dirty = q.trim() || categoryId || status || date
    || applied.q || applied.categoryId || applied.status || applied.date;

  return (
    <div className={styles.page}>
      <div className={styles.breadcrumb}>
        Home <ChevronRight size={13} /> RDSO Drawings <ChevronRight size={13} /> <b>Revision Monitor</b>
      </div>

      <div className={styles.titleRow}>
        <div>
          <h1>Revision Monitor</h1>
          <p>Every RDSO drawing in the catalog, with its current / archived file status.</p>
        </div>
      </div>

      <div className={styles.cards}>
        <div className={`${styles.card} ${styles.cardCurrent}`}>
          <div className={styles.cardIcon}><CheckCircle2 size={22} /></div>
          <div>
            <div className={styles.cardLabel}>Current Files</div>
            <div className={styles.cardValue}>{data.currentFiles.toLocaleString()}</div>
          </div>
        </div>
        <div className={`${styles.card} ${styles.cardArchived}`}>
          <div className={styles.cardIcon}><Archive size={20} /></div>
          <div>
            <div className={styles.cardLabel}>Archived / Superseded Files</div>
            <div className={styles.cardValue}>{data.archivedFiles.toLocaleString()}</div>
          </div>
        </div>
      </div>

      <div className={styles.filters}>
        <div className={styles.search}>
          <Search size={16} />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") runSearch(); }}
            placeholder="Search drawing no., title, keyword..."
          />
        </div>
        <select className={styles.select} value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
          <option value="">-- Select Category --</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        {/* Department is not available from the crawler / RDSO - shown for parity, disabled. */}
        <select className={styles.select} disabled>
          <option>-- Select Department --</option>
        </select>
        <select className={styles.select} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">-- Select Status --</option>
          <option value="Current">Current</option>
          <option value="Archived">Archived</option>
        </select>
        <input
          className={styles.select}
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          title="Show drawings whose file was downloaded on or after this date"
        />
        <div className={styles.actions}>
          <button className="btn btn-primary" onClick={runSearch}><Search size={15} /> Search</button>
          <button className={styles.reset} onClick={reset} disabled={!dirty}>Reset</button>
        </div>
      </div>

      <section className={styles.tablePanel}>
        <div className={styles.tableTitle}>
          <h2>Drawings</h2>
          {!loading && <span>{data.total.toLocaleString()} drawing(s)</span>}
        </div>

        {loading && <div className={styles.emptyState}>Loading drawings...</div>}
        {error && <div className={styles.errorState}>{error}</div>}
        {!loading && !error && data.items.length === 0 && (
          <div className={styles.emptyState}>No drawings match these filters.</div>
        )}

        {!loading && !error && data.items.length > 0 && (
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
                  {data.items.map((d) => (
                    <tr key={d.id}>
                      <td className={styles.dwgNo}>{d.drawingKey}</td>
                      <td>{d.description || "—"}</td>
                      <td>{d.department || "—"}</td>
                      <td>{d.revision || "—"}</td>
                      <td>—</td>
                      <td>
                        {!d.hasCurrentFile && !d.hasArchivedFile ? "—" : (
                          <>
                            {d.hasCurrentFile && <span className={styles.status}>Current</span>}
                            {d.hasArchivedFile && <span className={styles.statusArchived}>Archived</span>}
                          </>
                        )}
                      </td>
                      <td>{formatFileSize(d.fileSize)}</td>
                      <td className={styles.actionsCell}>
                        {/* Same as the Digital Library: open the drawing, which lists its current and archived files. */}
                        <button
                          className={styles.iconButton}
                          title="Open drawing"
                          aria-label="Open drawing"
                          onClick={() => navigate("/rdso-digital-library", { state: { openDrawing: d } })}
                        >
                          <Eye size={16} />
                        </button>
                        {d.fileId && (
                          <a className={styles.iconButton} href={fileUrl(d.fileId, "download")} title="Download file">
                            <Download size={16} />
                          </a>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className={styles.pager}>
              <span className={styles.pagerInfo}>
                Showing {firstRow} to {lastRow} of {data.total.toLocaleString()} entries
              </span>
              <div className={styles.pagerBtns}>
                <button className={styles.pagerBtn} onClick={() => setPage(currentPage - 1)} disabled={currentPage <= 1}>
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
                <button className={styles.pagerBtn} onClick={() => setPage(currentPage + 1)} disabled={currentPage >= totalPages}>
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
