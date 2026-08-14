import React, { useMemo, useState } from "react";
import {
  Search,
  Filter,
  Trash2,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import styles from './Trash.module.css';

export default function Trash() {

  const [trashMails, setTrashMails] = useState([
    {
      id: "TRASH-001",
      subject: "Old Inspection Report",
      deletedOn: "May 24, 2025",
      time: "09:10 AM",
    },
    {
      id: "TRASH-002",
      subject: "Obsolete Document",
      deletedOn: "May 23, 2025",
      time: "02:45 PM",
    },
    {
      id: "TRASH-003",
      subject: "Previous Meeting Notes",
      deletedOn: "May 22, 2025",
      time: "10:30 AM",
    },
    {
      id: "TRASH-004",
      subject: "Archive File",
      deletedOn: "May 21, 2025",
      time: "03:20 PM",
    },
    {
      id: "TRASH-005",
      subject: "Old Budget Report",
      deletedOn: "May 20, 2025",
      time: "11:15 AM",
    },
  ]);

  const [search, setSearch] = useState("");
  const [showFilter, setShowFilter] = useState(false);

  const [page, setPage] = useState(1);
  const [entriesPerPage, setEntriesPerPage] = useState(10);


  const filteredMails = useMemo(() => {

    return trashMails.filter((mail) =>
      `${mail.subject} ${mail.deletedOn}`
        .toLowerCase()
        .includes(search.toLowerCase())
    );

  }, [trashMails, search]);


  const totalPages = Math.max(
    1,
    Math.ceil(
      filteredMails.length /
      entriesPerPage
    )
  );


  const currentPage = Math.min(
    page,
    totalPages
  );


  const startIndex =
    (currentPage - 1) *
    entriesPerPage;


  const displayedMails =
    filteredMails.slice(
      startIndex,
      startIndex + entriesPerPage
    );


  const handleDelete = (id) => {

    const confirmed = window.confirm(
      "Permanently delete this mail?"
    );

    if (!confirmed) return;

    setTrashMails((prev) =>
      prev.filter(
        (mail) => mail.id !== id
      )
    );

  };


  const handleRestore = (id) => {

    const confirmed = window.confirm(
      "Restore this mail?"
    );

    if (!confirmed) return;

    setTrashMails((prev) =>
      prev.filter(
        (mail) => mail.id !== id
      )
    );

    alert(
      "Mail restored successfully."
    );
  };


  const handleRestoreAll = () => {

    if (trashMails.length === 0) return;

    const confirmed = window.confirm(
      "Restore all deleted mails?"
    );

    if (!confirmed) return;

    setTrashMails([]);

    alert(
      "All mails restored successfully."
    );
  };


  return (

    <div className={styles.pageContainer}>

      {/* ================= HEADER ================= */}

      <div className={styles.pageHeader}>

        <div>

          <h1>Trash</h1>

          <span>
            {trashMails.length} deleted items
          </span>

        </div>


        <div className={styles.headerActions}>

          <div className={styles.searchBox}>

            <Search size={16} />

            <input
              type="text"
              placeholder="Search trash..."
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
            All Deleted Items
          </button>

        </div>

      )}


      {/* ================= TABLE ================= */}

      <div className={styles.tableCard}>

        <table className={styles.mailTable}>

          <thead>

            <tr>

              <th>
                Subject
              </th>

              <th>
                Deleted On
              </th>

              <th className={styles.actionHeader}>
                Action
              </th>

            </tr>

          </thead>


          <tbody>

            {displayedMails.length > 0 ? (

              displayedMails.map((mail) => (

                <tr key={mail.id}>

                  <td className={styles.draftSubject}>
                    {mail.subject}
                  </td>


                  <td>

                    <div className={styles.dateCell}>

                      <span>
                        {mail.deletedOn}
                      </span>

                      <small>
                        {mail.time}
                      </small>

                    </div>

                  </td>


                  <td>

                    <div className={styles.rowActions}>

                      <button
                        className={styles.iconButton}
                        title="Restore"
                        onClick={() =>
                          handleRestore(mail.id)
                        }
                      >
                        <RotateCcw size={15} />
                      </button>


                      <button
                        className={`${styles.iconButton} ${styles.deleteIcon}`}
                        title="Delete Permanently"
                        onClick={() =>
                          handleDelete(mail.id)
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
                  Trash is empty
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


        {/* RESTORE ALL */}

        <button
          className={styles.restoreAllButton}
          onClick={handleRestoreAll}
          disabled={trashMails.length === 0}
        >
          <RotateCcw size={14} />
          Restore All
        </button>

      </div>

    </div>
  );
}