
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    Mail, MailWarning, CheckCircle2, Clock3, UsersRound,
    AlertTriangle, Search, CalendarDays, ChevronDown,
    Eye, FileSpreadsheet, X
} from "lucide-react";
import styles from "./MailDashboard.module.css";

import { API_BASE_URL } from "../../../config.js";

// Sample rows for the initial UI.
// Replace these with your correspondence API response.



const initialFilters = {
    contract: "",
    dateFrom: "2026-10-01",
    dateTo: "2026-10-21",
    replyRequired: "All",
    status: "All",
    search: ""
};

const formatDate = (value) => {
    if (!value) return "—";

    return new Date(`${value}T00:00:00`).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
};

export default function MailDashboard() {
    const navigate = useNavigate();
    const [mails, setMails] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [selectedMail, setSelectedMail] = useState(null);
    const [pageSize, setPageSize] = useState(10);
    const [currentPage, setCurrentPage] = useState(1);
    const [activeCardFilter, setActiveCardFilter] = useState("All");

    const [summary, setSummary] = useState({
      totalMail: 0,
      replyRequired: 0,
      replied: 0,
      pendingToReply: 0,
      pendingWithOthers: 0,
      overdueMails: 0
    });

    const [appliedFilters, setAppliedFilters] = useState({
      contract: "",
      dateFrom: "",
      dateTo: "",
      replyRequired: "All",
      status: "All",
      search: ""
  });

    const [filters, setFilters] = useState({
      contract: "",
      dateFrom: "",
      dateTo: "",
      replyRequired: "All",
      status: "All",
      search: ""
    });

    const loadDashboard = useCallback(async () => {
      setLoading(true);
      setError("");

      try {
          const response = await fetch(
              `${API_BASE_URL}/api/mail/dashboard`,
              {
                  method: "GET",
                  credentials: "include",
                  headers: {
                      Accept: "application/json"
                  },
                  cache: "no-store"
              }
          );

          const result = await response.json().catch(() => ({}));

          if (!response.ok) {
              throw new Error(
                  typeof result === "string"
                      ? result
                      : result.message || "Failed to load mail dashboard."
              );
          }

          setMails(Array.isArray(result.rows) ? result.rows : []);

          setSummary({
              totalMail: result.summary?.totalMail ?? 0,
              replyRequired: result.summary?.replyRequired ?? 0,
              replied: result.summary?.replied ?? 0,
              pendingToReply: result.summary?.pendingToReply ?? 0,
              pendingWithOthers: result.summary?.pendingWithOthers ?? 0,
              overdueMails: result.summary?.overdueMails ?? 0
          });
      } catch (err) {
          setError(err.message || "Unable to load the dashboard.");
      } finally {
          setLoading(false);
      }
  }, []);

  useEffect(() => {
      loadDashboard();
  }, [loadDashboard]);

  // const contracts = useMemo(
  //     () => [...new Set(mails.map(mail => mail.contract).filter(Boolean))],
  //     [mails]
  // );

     
    const filteredMails = useMemo(() => {
        const query = appliedFilters.search.trim().toLowerCase();
        const selected = appliedFilters.contract.trim().toLowerCase();

        return mails.filter(mail => {
            const matchesContract =
                !selected ||
                String(mail.contract || "").trim().toLowerCase() === selected ||
                String(mail.contractor || "").trim().toLowerCase() === selected;

            const mailDate = String(mail.date || "").slice(0, 10);

            const matchesFrom =
                !appliedFilters.dateFrom ||
                (mailDate && mailDate >= appliedFilters.dateFrom);

            const matchesTo =
                !appliedFilters.dateTo ||
                (mailDate && mailDate <= appliedFilters.dateTo);

            const matchesReply =
                appliedFilters.replyRequired === "All" ||
                mail.replyRequired === appliedFilters.replyRequired;

            const matchesStatus =
                appliedFilters.status === "All" ||
                mail.status === appliedFilters.status;

            const searchable = [
                mail.mailNo,
                mail.reference,
                mail.subject,
                mail.contract,
                mail.contractor,
                mail.person
            ].join(" ").toLowerCase();

            return (
                matchesContract &&
                matchesFrom &&
                matchesTo &&
                matchesReply &&
                matchesStatus &&
                (!query || searchable.includes(query))
            );
        });
    }, [mails, appliedFilters]);

    
    const tableMails = useMemo(() => {
        switch (activeCardFilter) {
            case "Reply Required":
                return filteredMails.filter(
                    mail => mail.replyRequired === "Yes"
                );

            case "Replied":
                return filteredMails.filter(
                    mail => mail.status === "Replied"
                );

            case "Pending to Reply":
                return filteredMails.filter(
                    mail =>
                        mail.mailType === "INBOX" &&
                        (mail.status === "Pending" || mail.status === "Overdue")
                );

            case "Pending with Others":
                return filteredMails.filter(
                    mail =>
                        mail.mailType === "SENT" &&
                        (mail.status === "Pending" || mail.status === "Overdue")
                );

            case "Overdue Mails":
                return filteredMails.filter(
                    mail => mail.status === "Overdue"
                );

            default:
                return filteredMails;
        }
    }, [filteredMails, activeCardFilter]);

    const handleSummaryCardClick = label => {
        setActiveCardFilter(current =>
            current === label ? "All" : label
        );
        setCurrentPage(1);
    };



  const filteredSummary = useMemo(() => {
      const pending = mail =>
          mail.status === "Pending" || mail.status === "Overdue";

      return {
          totalMail: filteredMails.length,

          replyRequired: filteredMails.filter(
              mail => mail.replyRequired === "Yes"
          ).length,

          replied: filteredMails.filter(
              mail => mail.status === "Replied"
          ).length,

          pendingToReply: filteredMails.filter(
              mail => mail.mailType === "INBOX" && pending(mail)
          ).length,

          pendingWithOthers: filteredMails.filter(
              mail => mail.mailType === "SENT" && pending(mail)
          ).length,

          overdueMails: filteredMails.filter(
              mail => mail.status === "Overdue"
          ).length
      };
  }, [filteredMails]);

  const totalRecords = tableMails.length;

  const totalPages = Math.max(1, Math.ceil(totalRecords / pageSize));

  const paginatedMails = useMemo(() => {
      const startIndex = (currentPage - 1) * pageSize;

      return tableMails.slice(startIndex, startIndex + pageSize);
  }, [tableMails, currentPage, pageSize]);

  const startRecord =
      totalRecords === 0 ? 0 : (currentPage - 1) * pageSize + 1;

  const endRecord = Math.min(currentPage * pageSize, totalRecords);

  useEffect(() => {
      setCurrentPage(1);
  }, [appliedFilters, pageSize, activeCardFilter]);

  const contracts = useMemo(() => {
      const values = mails.flatMap(mail => [
          mail.contract,
          mail.contractor
      ]);

      return [...new Set(
          values
              .filter(Boolean)
              .map(value => String(value).trim())
              .filter(Boolean)
      )].sort((a, b) => a.localeCompare(b));
  }, [mails]);

    const updateFilter = (name, value) => {
        setFilters(previous => ({
            ...previous,
            [name]: value
        }));
    };

    const clearFilters = () => {
        const cleared = {
            contract: "",
            dateFrom: "",
            dateTo: "",
            replyRequired: "All",
            status: "All",
            search: ""
        };

        setFilters(cleared);
        setAppliedFilters(cleared);
    };

 

  const summaryCards = [
    {
        label: "Total Mail",
        value: filteredSummary.totalMail,
        icon: Mail,
        tone: "blue"
    },
    {
        label: "Reply Required",
        value: filteredSummary.replyRequired,
        icon: MailWarning,
        tone: "red"
    },
    {
        label: "Replied",
        value: filteredSummary.replied,
        icon: CheckCircle2,
        tone: "green"
    },
    {
        label: "Pending to Reply",
        value: filteredSummary.pendingToReply,
        icon: Clock3,
        tone: "orange"
    },
    {
        label: "Pending with Others",
        value: filteredSummary.pendingWithOthers,
        icon: UsersRound,
        tone: "blue"
    },
    {
        label: "Overdue Mails",
        value: filteredSummary.overdueMails,
        icon: AlertTriangle,
        tone: "red"
    }
];

    const exportCsv = () => {
        const headers = [
            "S. No.", "Contract", "Contractor Name", "Mail No.",
            "Reference", "Date", "Reply Required", "Due Date",
            "Person to Reply", "Designation", "Replied",
            "Reply Mail No.", "Reply Reference", "Reply Date", "Status"
        ];

        const rows = tableMails.map((mail, index) => [
            index + 1,
            mail.contract,
            mail.contractor,
            mail.mailNo,
            mail.reference,
            mail.date,
            mail.replyRequired,
            mail.dueDate,
            mail.person,
            mail.designation,
            mail.replied,
            mail.replyMailNo,
            mail.replyReference,
            mail.replyDate,
            mail.status
        ]);

        const csv = [headers, ...rows]
            .map(row =>
                row.map(value =>
                    `"${String(value ?? "").replace(/"/g, '""')}"`
                ).join(",")
            )
            .join("\r\n");

        const blob = new Blob(["\uFEFF", csv], {
            type: "text/csv;charset=utf-8;"
        });

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = "mail-correspondence-register.csv";
        link.click();

        URL.revokeObjectURL(url);
    };

    return (
        <main className={styles.dashboard}>
            <header className={styles.headingRow}>
                <div>
                    <h1>Mail Correspondence Dashboard</h1>
                </div>
            </header>

            {error && (
                <div role="alert" className={styles.errorMessage}>
                    {error}
                    <button type="button" onClick={loadDashboard}>
                        Retry
                    </button>
                </div>
            )}

            {/* FILTERS */}
            <section className={styles.filters}>
                <label className={styles.filterField}>
                    <span>Contract / Contractor</span>
                    <div className={styles.selectWrap}>
                        <select
                            value={filters.contract}
                            onChange={e =>
                                updateFilter("contract", e.target.value)
                            }
                        >
                            <option value="">All Contracts / Contractors</option>
                            {contracts.map(contract => (
                                <option key={contract} value={contract}>
                                    {contract}
                                </option>
                            ))}
                        </select>
                        <ChevronDown size={16} />
                    </div>
                </label>

                <label className={styles.filterField}>
                    <span>Date From</span>
                    <div className={styles.dateWrap}>
                        <CalendarDays size={18} />
                        <input
                            type="date"
                            value={filters.dateFrom}
                            onChange={e =>
                                updateFilter("dateFrom", e.target.value)
                            }
                        />
                    </div>
                </label>

                <label className={styles.filterField}>
                    <span>Date To</span>
                    <div className={styles.dateWrap}>
                        <CalendarDays size={18} />
                        <input
                            type="date"
                            value={filters.dateTo}
                            onChange={e =>
                                updateFilter("dateTo", e.target.value)
                            }
                        />
                    </div>
                </label>

                <label className={styles.filterField}>
                    <span>Reply Required</span>
                    <div className={styles.selectWrap}>
                        <select
                            value={filters.replyRequired}
                            onChange={e =>
                                updateFilter("replyRequired", e.target.value)
                            }
                        >
                            <option>All</option>
                            <option>Yes</option>
                            <option>No</option>
                        </select>
                        <ChevronDown size={16} />
                    </div>
                </label>

                <label className={styles.filterField}>
                    <span>Status</span>
                    <div className={styles.selectWrap}>
                        <select
                            value={filters.status}
                            onChange={e =>
                                updateFilter("status", e.target.value)
                            }
                        >
                            <option>All</option>
                            <option>Replied</option>
                            <option>Pending</option>
                            <option>Overdue</option>
                            <option>No Reply Required</option>
                        </select>
                        <ChevronDown size={16} />
                    </div>
                </label>

                <div className={styles.filterActions}>
                    <button
                        type="button"
                        className={styles.searchButton}
                        onClick={() => setAppliedFilters({ ...filters })}
                    >
                        <Search size={17} /> Search
                    </button>
                    <button
                        type="button"
                        className={styles.clearButton}
                        onClick={clearFilters}
                    >
                        Clear
                    </button>
                </div>
            </section>

            
            {/* SUMMARY CARDS */}
            <section className={styles.summaryGrid}>
                {summaryCards.map(({ label, value, icon: Icon, tone }) => (
                    <button
                        type="button"
                        key={label}
                        className={`${styles.summaryCard} ${
                            activeCardFilter === label ? styles.summaryCardActive : ""
                        }`}
                        onClick={() => handleSummaryCardClick(label)}
                        aria-pressed={activeCardFilter === label}
                        title={`Show ${label.toLowerCase()} in the register`}
                    >
                        <div className={`${styles.summaryIcon} ${styles[tone]}`}>
                            <Icon size={29} strokeWidth={2.2} />
                        </div>

                        <div className={styles.summaryText}>
                            <span>{label}</span>
                            <strong
                                className={
                                    label === "Overdue Mails"
                                        ? styles.overdueValue
                                        : ""
                                }
                            >
                                {value}
                            </strong>
                        </div>
                    </button>
                ))}
            </section>

            {activeCardFilter !== "All" && (
                <div className={styles.activeFilterNotice}>
                    Showing: <strong>{activeCardFilter}</strong>
                    <button
                        type="button"
                        onClick={() => {
                            setActiveCardFilter("All");
                            setCurrentPage(1);
                        }}
                    >
                        Clear card filter <X size={14} />
                    </button>
                </div>
            )}


            {/* REGISTER */}
            <section className={styles.register}>
                <div className={styles.registerHeader}>
                    <h2>Mail Correspondence Register</h2>

                    <div className={styles.registerTools}>
                        <label className={styles.searchBox}>
                            <Search size={18} />
                            <input
                                type="search"
                                value={filters.search}
                                onChange={e => {
                                    const search = e.target.value;

                                    setFilters(previous => ({ ...previous, search }));
                                    setAppliedFilters(previous => ({ ...previous, search }));
                                }}
                                placeholder="Search by mail no., reference no., contractor..."
                            />
                            {filters.search && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setFilters(previous => ({ ...previous, search: "" }));
                                        setAppliedFilters(previous => ({ ...previous, search: "" }));
                                    }}
                                    aria-label="Clear search"
                                >
                                    <X size={15} />
                                </button>
                            )}
                        </label>

                        <button
                            className={styles.exportButton}
                            type="button"
                            onClick={exportCsv}
                        >
                            <FileSpreadsheet size={19} />
                            Export Excel
                        </button>
                    </div>
                </div>

                <div className={styles.tableScroll}>
                    <table className={styles.mailTable}>
                        <thead>
                            <tr>
                                <th>S.<br />No.</th>
                                <th style={{ width: '15%'}}>Contract<br />Short Name</th>
                                <th>Contractor Name</th>
                                <th>Mail No.<small>Ref. Correspondence No.</small></th>
                                <th style={{ width: '15%'}}>Date</th>
                                <th>Reply<br />Reqd. (Y/N)</th>
                                <th>Due Date</th>
                                <th>Person to Reply<small>(Name, Designation)</small></th>
                                <th>Replied<br />(Y/N)</th>
                                <th>Reply Mail No.<small>Ref. Correspondence No.</small></th>
                                <th>Reply Date</th>
                                <th>View<br />Details</th>
                            </tr>
                        </thead>

                        <tbody>
                            {loading ? (
                              <tr>
                                  <td colSpan="12" className={styles.emptyState}>
                                      Loading correspondence...
                                  </td>
                              </tr>
                          ) : tableMails.length === 0 ? (
                              <tr>
                                  <td colSpan="12" className={styles.emptyState}>
                                      No correspondence matches the selected filters.
                                  </td>
                              </tr>
                          ) : (
                              paginatedMails.map((mail, index) => (
                                  <tr key={mail.id}>
                                    <td>{startRecord + index}</td>
                                    <td>{mail.contract}</td>
                                    <td>
                                        <span className={styles.personName}>
                                            {mail.contractorName || mail.contractor || "—"}
                                        </span>
                                        {mail.contractorId && (
                                            <small className={styles.contractorId}>
                                                {mail.contractorId}
                                            </small>
                                        )}
                                    </td>
                                    <td>
                                        <span className={styles.mailNumber}>
                                            {mail.mailNo}
                                        </span>
                                        <small>Ref: {mail.reference || "—"}</small>
                                    </td>
                                    <td>{formatDate(mail.date)}</td>
                                    <td>{mail.replyRequired}</td>
                                    <td className={
                                        mail.status === "Overdue"
                                            ? styles.overdueDate
                                            : mail.status === "Pending"
                                                ? styles.pendingDate
                                                : ""
                                    }>
                                        {formatDate(mail.dueDate)}
                                    </td>
                                    <td>
                                        <span className={styles.personName}>
                                            {mail.person || mail.personName || mail.assignedUserName || "—"}
                                        </span>

                                        <small>
                                            {mail.personId || mail.assignedUserId
                                                ? `(${mail.personId || mail.assignedUserId})`
                                                : mail.designation || ""}
                                        </small>
                                    </td>
                                    <td className={
                                        mail.replied === "Yes"
                                            ? styles.yes
                                            : mail.replied === "No"
                                                ? styles.no
                                                : ""
                                    }>
                                        {mail.replied}
                                    </td>
                                    <td>
                                        {mail.replyMailNo}
                                        <small>
                                            {mail.replyReference
                                                ? `Ref: ${mail.replyReference}`
                                                : ""}
                                        </small>
                                    </td>
                                    <td>{formatDate(mail.replyDate)}</td>
                                    <td>
                                        <button
                                            className={styles.viewButton}
                                            type="button"
                                            onClick={() => setSelectedMail(mail)}
                                        >
                                            <Eye size={16} /> View
                                        </button>
                                    </td>
                                </tr>
                              ))
                          )}
                            {/* {filteredMails.map((mail, index) => (
                                <tr key={mail.id}>
                                    <td>{index + 1}</td>
                                    <td>{mail.contract}</td>
                                    <td>{mail.contractor}</td>
                                    <td>
                                        <span className={styles.mailNumber}>
                                            {mail.mailNo}
                                        </span>
                                        <small>Ref: {mail.reference || "—"}</small>
                                    </td>
                                    <td>{formatDate(mail.date)}</td>
                                    <td>{mail.replyRequired}</td>
                                    <td className={
                                        mail.status === "Overdue"
                                            ? styles.overdueDate
                                            : mail.status === "Pending"
                                                ? styles.pendingDate
                                                : ""
                                    }>
                                        {formatDate(mail.dueDate)}
                                    </td>
                                    <td>
                                        <span className={styles.personName}>
                                            {mail.person}
                                        </span>
                                        <small>{mail.designation}</small>
                                    </td>
                                    <td className={
                                        mail.replied === "Yes"
                                            ? styles.yes
                                            : mail.replied === "No"
                                                ? styles.no
                                                : ""
                                    }>
                                        {mail.replied}
                                    </td>
                                    <td>
                                        {mail.replyMailNo}
                                        <small>
                                            {mail.replyReference
                                                ? `Ref: ${mail.replyReference}`
                                                : ""}
                                        </small>
                                    </td>
                                    <td>{formatDate(mail.replyDate)}</td>
                                    <td>
                                        <button
                                            className={styles.viewButton}
                                            type="button"
                                            onClick={() => setSelectedMail(mail)}
                                        >
                                            <Eye size={16} /> View
                                        </button>
                                    </td>
                                </tr>
                            ))} 

                            {filteredMails.length === 0 && (
                                <tr>
                                    <td colSpan="12" className={styles.emptyState}>
                                        No correspondence matches the selected filters.
                                    </td>
                                </tr>
                            )} */}
                        </tbody>
                    </table>
                </div>
      
                <div className={styles.tableFooter}>
                    <span>
                        Showing {startRecord} to {endRecord} of {totalRecords} records
                    </span>

                    <span className={styles.pageControls}>
                        <select
                            aria-label="Records per page"
                            value={pageSize}
                            onChange={e => {
                                setPageSize(Number(e.target.value));
                                setCurrentPage(1);
                            }}
                        >
                            <option value={5}>5</option>
                            <option value={10}>10</option>
                            <option value={20}>20</option>
                            <option value={50}>50</option>
                            <option value={100}>100</option>
                        </select>

                        <button
                            type="button"
                            onClick={() => setCurrentPage(page => Math.max(1, page - 1))}
                            disabled={currentPage === 1}
                            aria-label="Previous page"
                        >
                            ‹
                        </button>

                        <button
                            type="button"
                            className={styles.currentPage}
                            aria-current="page"
                            disabled
                        >
                            {currentPage}
                        </button>

                        <button
                            type="button"
                            onClick={() =>
                                setCurrentPage(page => Math.min(totalPages, page + 1))
                            }
                            disabled={currentPage >= totalPages}
                            aria-label="Next page"
                        >
                            ›
                        </button>
                    </span>
                </div>

            </section>

            {/* VIEW DETAILS MODAL */}
            {selectedMail && (
                <div
                    className={styles.modalBackdrop}
                    onMouseDown={event => {
                        if (event.target === event.currentTarget) {
                            setSelectedMail(null);
                        }
                    }}
                >
                    <section
                        className={styles.detailsModal}
                        role="dialog"
                        aria-modal="true"
                    >
                        <div className={styles.modalHeader}>
                            <div>
                                <h2>Mail Correspondence Details</h2>
                                <p>{selectedMail.mailNo}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedMail(null)}
                                aria-label="Close details"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <dl className={styles.detailsGrid}>
                            <dt>Contract</dt>
                            <dd>{selectedMail.contract}</dd>
                            <dt>Contractor</dt>
                            <dd>{selectedMail.contractor}</dd>
                            <dt>Reference No.</dt>
                            <dd>{selectedMail.reference || "—"}</dd>
                            <dt>Date</dt>
                            <dd>{formatDate(selectedMail.date)}</dd>
                            <dt>Reply Required</dt>
                            <dd>{selectedMail.replyRequired}</dd>
                            <dt>Due Date</dt>
                            <dd>{formatDate(selectedMail.dueDate)}</dd>
                            <dt>Person to Reply</dt>
                            <dd>
                                {selectedMail.person} — {selectedMail.designation}
                            </dd>
                            <dt>Reply Status</dt>
                            <dd>{selectedMail.status}</dd>
                            <dt>Reply Mail No.</dt>
                            <dd>{selectedMail.replyMailNo}</dd>
                            <dt>Reply Date</dt>
                            <dd>{formatDate(selectedMail.replyDate)}</dd>
                        </dl>

                        <div className={styles.modalFooter}>
                            <button
                            className="btn btn-primary"
                                type="button"
                                onClick={() => {
                                    const mailId =
                                        selectedMail.mailId ??
                                        selectedMail.id;

                                    if (!mailId) {
                                        alert("Mail ID is missing. Unable to preview this mail.");
                                        return;
                                    }

                                    setSelectedMail(null);

                                    navigate("/mail/inbox", {
                                        state: {
                                            previewMailId: mailId
                                        }
                                    });
                                }}
                            >
                                <Eye size={16} />
                                Preview
                            </button>
                                &nbsp;
                            <button
                            className="btn btn-white"
                                type="button"
                                onClick={() => setSelectedMail(null)}
                            >
                                Close
                            </button>
                        </div>
                    </section>
                </div>
            )}
        </main>
    );
}
