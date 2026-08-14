import React, { useMemo, useState } from "react";
import {
  Search,
  Filter,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import styles from './Drafts.module.css';

export default function Drafts() {

  const [drafts, setDrafts] = useState([
    {
      id: "DRAFT-001",
      subject: "Safety Compliance Report",
      modified: "May 24, 2025",
      time: "10:20 AM",
    },
    {
      id: "DRAFT-002",
      subject: "Quarterly Maintenance Plan",
      modified: "May 23, 2025",
      time: "03:15 PM",
    },
    {
      id: "DRAFT-003",
      subject: "New Project Proposal",
      modified: "May 22, 2025",
      time: "11:05 AM",
    },
    {
      id: "DRAFT-004",
      subject: "Training Program Schedule",
      modified: "May 21, 2025",
      time: "04:30 PM",
    },
  ]);

  const [search, setSearch] = useState("");
  const [showFilter, setShowFilter] = useState(false);

  const [page, setPage] = useState(1);
  const [entriesPerPage, setEntriesPerPage] = useState(10);

  const filteredDrafts = useMemo(() => {

    return drafts.filter((draft) =>
      `${draft.subject} ${draft.modified}`
        .toLowerCase()
        .includes(search.toLowerCase())
    );

  }, [drafts, search]);

  const totalPages = Math.max(
    1,
    Math.ceil(
      filteredDrafts.length / entriesPerPage
    )
  );

  const currentPage = Math.min(page, totalPages);

  const startIndex =
    (currentPage - 1) * entriesPerPage;

  const displayedDrafts =
    filteredDrafts.slice(
      startIndex,
      startIndex + entriesPerPage
    );


  const handleDelete = (id) => {

    const confirmed = window.confirm(
      "Move this draft to Trash?"
    );

    if (!confirmed) return;

    setDrafts((prev) =>
      prev.filter((draft) =>
        draft.id !== id
      )
    );
  };


  const handleEdit = (draft) => {

    console.log(
      "Edit draft:",
      draft
    );

    // Later navigate to Compose Mail
    // navigate(`/mail/compose/${draft.id}`);
  };


  return (

    <div className={styles.pageContainer}>

      {/* ================= HEADER ================= */}

      <div className={styles.pageHeader}>

        <div>

          <h1>Drafts</h1>

          <span>
            {drafts.length} draft messages
          </span>

        </div>

        <div className={styles.headerActions}>

          <div className={styles.searchBox}>

            <Search size={16} />

            <input
              type="text"
              placeholder="Search drafts..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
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
            All Drafts
          </button>

        </div>

      )}


      {/* ================= TABLE ================= */}

      <div className={styles.tableCard}>

        <table className={styles.mailTable}>

          <thead>

            <tr>

              <th>Subject</th>
              <th>Last Modified</th>
              <th className={styles.actionHeader}>
                Action
              </th>

            </tr>

          </thead>

          <tbody>

            {displayedDrafts.length > 0 ? (

              displayedDrafts.map((draft) => (

                <tr key={draft.id}>

                  <td className={styles.draftSubject}>
                    {draft.subject}
                  </td>

                  <td>

                    <div className={styles.dateCell}>

                      <span>
                        {draft.modified}
                      </span>

                      <small>
                        {draft.time}
                      </small>

                    </div>

                  </td>

                  <td>

                    <div className={styles.rowActions}>

                      <button
                        className={styles.iconButton}
                        title="Edit Draft"
                        onClick={() =>
                          handleEdit(draft)
                        }
                      >
                        <Pencil size={15} />
                      </button>

                      <button
                        className={`${styles.iconButton} ${styles.deleteIcon}`}
                        title="Delete Draft"
                        onClick={() =>
                          handleDelete(draft.id)
                        }
                      >
                        <Trash2 size={15} />
                      </button>

                    </div>

                  </td>

                </tr>

              ))

            ) : (

              <tr>

                <td
                  colSpan="3"
                  className={styles.noRecords}
                >
                  No drafts found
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
          {filteredDrafts.length === 0
            ? 0
            : startIndex + 1}
          -
          {Math.min(
            startIndex + entriesPerPage,
            filteredDrafts.length
          )}{" "}
          of {filteredDrafts.length} entries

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
            disabled={
              currentPage === totalPages
            }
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