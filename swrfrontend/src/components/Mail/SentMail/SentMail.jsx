import React, { useMemo, useState } from "react";
import {
  Search,
  Filter,
  MoreVertical,
  Paperclip,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import styles from './SentMail.module.css';

export default function SentMail() {

  const sentMails = [
    {
      id: "SENT-20260001",
      to: "DRM Office, Bengaluru",
      subject: "Track Inspection Report Submission",
      date: "May 24, 2025",
      time: "10:30 AM",
      status: "Sent",
      attachment: true,
    },
    {
      id: "SENT-20260002",
      to: "Accounts Department",
      subject: "Budget Allocation for Q2",
      date: "May 24, 2025",
      time: "09:15 AM",
      status: "Sent",
      attachment: false,
    },
    {
      id: "SENT-20260003",
      to: "SWR HR Department",
      subject: "Recruitment Drive Notification",
      date: "May 23, 2025",
      time: "04:20 PM",
      status: "Sent",
      attachment: true,
    },
    {
      id: "SENT-20260004",
      to: "Electrical Department",
      subject: "Power Supply Maintenance Update",
      date: "May 23, 2025",
      time: "11:45 AM",
      status: "Sent",
      attachment: false,
    },
    {
      id: "SENT-20260005",
      to: "Signal & Telecom Dept.",
      subject: "Upgradation of Signaling System",
      date: "May 22, 2025",
      time: "03:30 PM",
      status: "Sent",
      attachment: true,
    },
    {
      id: "SENT-20260006",
      to: "Stores Department",
      subject: "Stock Verification Report",
      date: "May 22, 2025",
      time: "10:10 AM",
      status: "Sent",
      attachment: false,
    },
    {
      id: "SENT-20260007",
      to: "Workshop Hubballi",
      subject: "Workshop Weekly Summary",
      date: "May 21, 2025",
      time: "05:40 PM",
      status: "Sent",
      attachment: false,
    },
  ];

  const [search, setSearch] = useState("");
  const [showFilter, setShowFilter] = useState(false);
  const [page, setPage] = useState(1);

  const [entriesPerPage, setEntriesPerPage] = useState(10);

  const filteredMails = useMemo(() => {
    return sentMails.filter((mail) =>
      `${mail.to} ${mail.subject} ${mail.date} ${mail.status}`
        .toLowerCase()
        .includes(search.toLowerCase())
    );
  }, [search]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredMails.length / entriesPerPage)
  );

  const currentPage = Math.min(page, totalPages);

  const startIndex =
    (currentPage - 1) * entriesPerPage;

  const displayedMails = filteredMails.slice(
    startIndex,
    startIndex + entriesPerPage
  );

  const handleSearch = (value) => {
    setSearch(value);
    setPage(1);
  };

  return (
    <div className={styles.pageContainer}>

      {/* ================= HEADER ================= */}

      <div className={styles.pageHeader}>

        <div>
          <h1>Sent Mail</h1>

          <span>
            {sentMails.length} messages
          </span>
        </div>

        <div className={styles.headerActions}>

          <div className={styles.searchBox}>

            <Search size={16} />

            <input
              type="text"
              placeholder="Search sent mails..."
              value={search}
              onChange={(e) =>
                handleSearch(e.target.value)
              }
            />

          </div>

          <button
            className={styles.filterButton}
            onClick={() =>
              setShowFilter(!showFilter)
            }
          >
            <Filter size={15} />
            Filter
          </button>

        </div>

      </div>


      {/* ================= FILTER ================= */}

      {showFilter && (

        <div className={styles.filterPanel}>

          <button
            className={styles.filterOption}
            onClick={() => {
              setSearch("");
              setShowFilter(false);
            }}
          >
            All Sent Mail
          </button>

          <button
            className={styles.filterOption}
            onClick={() => {
              setSearch("Sent");
              setShowFilter(false);
            }}
          >
            Sent
          </button>

        </div>

      )}


      {/* ================= TABLE ================= */}

      <div className={styles.tableCard}>

        <table className={styles.mailTable}>

          <thead>

            <tr>

              <th>To</th>
              <th>Subject</th>
              <th>Date</th>
              <th>Status</th>

            </tr>

          </thead>

          <tbody>

            {displayedMails.length > 0 ? (

              displayedMails.map((mail) => (

                <tr key={mail.id}>

                  <td className={styles.recipient}>
                    {mail.to}
                  </td>

                  <td>

                    <div className={styles.subjectCell}>

                      {mail.subject}

                      {mail.attachment && (
                        <Paperclip size={13} />
                      )}

                    </div>

                  </td>

                  <td>

                    <div className={styles.dateCell}>

                      <span>
                        {mail.date}
                      </span>

                      <small>
                        {mail.time}
                      </small>

                    </div>

                  </td>

                  <td>

                    <span className={styles.sentBadge}>

                      <CheckCircle2 size={12} />

                      {mail.status}

                    </span>

                  </td>

                </tr>

              ))

            ) : (

              <tr>

                <td
                  colSpan="4"
                  className={styles.noRecords}
                >
                  No sent mails found
                </td>

              </tr>

            )}

          </tbody>

        </table>

      </div>


      {/* ================= FOOTER ================= */}

      <div className={styles.tableFooter}>

        <div className={styles.entriesInfo}>

          Showing{" "}
          {filteredMails.length === 0
            ? 0
            : startIndex + 1}
          -
          {Math.min(
            startIndex + entriesPerPage,
            filteredMails.length
          )}{" "}
          of {filteredMails.length} entries

        </div>

        <div className={styles.pagination}>

          <button
            disabled={currentPage === 1}
            onClick={() =>
              setPage((p) => p - 1)
            }
          >
            <ChevronLeft size={15} />
          </button>

          {Array.from(
            { length: totalPages },
            (_, i) => i + 1
          ).map((number) => (

            <button
              key={number}
              className={
                currentPage === number
                  ? styles.activePage
                  : ""
              }
              onClick={() =>
                setPage(number)
              }
            >
              {number}
            </button>

          ))}

          <button
            disabled={currentPage === totalPages}
            onClick={() =>
              setPage((p) => p + 1)
            }
          >
            <ChevronRight size={15} />
          </button>

        </div>

      </div>

    </div>
  );
}