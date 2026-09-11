import React, { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";

import {
  Mail,
  Send,
  FileText,
  Trash2,
  Star,
  PenSquare,
  Plus,
  ChevronDown,
  ChevronRight,
  HardDrive,
} from "lucide-react";

import styles from "./MailSidebar.module.css";

export default function MailSidebar() {

  const navigate = useNavigate();

  const [labelsOpen, setLabelsOpen] = useState(false);

  /*
   * Temporary frontend labels.
   * Later these can come from backend.
   */
  const labels = [
    {
      name: "Projects",
      color: "#2563eb"
    },
    {
      name: "HR",
      color: "#8b5cf6"
    },
    {
      name: "Finance",
      color: "#22c55e"
    },
    {
      name: "Stores",
      color: "#f59e0b"
    },
    {
      name: "Legal",
      color: "#ef4444"
    }
  ];

  /*
   * Add label
   */
  const handleAddLabel = (event) => {

    event.stopPropagation();

    // For now only frontend.
    // Later open Add Label popup here.
    console.log("Add new label");

  };

  return (

    <aside className={styles.sidebar}>

      {/* =====================================================
          COMPOSE
      ===================================================== */}

      <button
        type="button"
        className={styles.composeBtn}
        onClick={() =>
          navigate("/mail/composemail")
        }
      >

        <PenSquare size={18} />

        <span>
          Compose Mail
        </span>

      </button>


      {/* =====================================================
          MAILBOX
      ===================================================== */}

      <div className={styles.section}>

        <div className={styles.sectionTitle}>
          MAILBOX
        </div>


        {/* INBOX */}

        <NavLink
          to="/mail/inbox"
          className={({ isActive }) =>
            `${styles.menuItem} ${
              isActive ? styles.active : ""
            }`
          }
        >

          <div className={styles.left}>

            <Mail size={18} />

            <span>
              Inbox
            </span>

          </div>

          <span className={styles.badge}>
            24
          </span>

        </NavLink>


        {/* SENT MAIL */}

        <NavLink
          to="/mail/sentmail"
          className={({ isActive }) =>
            `${styles.menuItem} ${
              isActive ? styles.active : ""
            }`
          }
        >

          <div className={styles.left}>

            <Send size={18} />

            <span>
              Sent Mail
            </span>

          </div>

        </NavLink>


        {/* DRAFTS */}

        <NavLink
          to="/mail/drafts"
          className={({ isActive }) =>
            `${styles.menuItem} ${
              isActive ? styles.active : ""
            }`
          }
        >

          <div className={styles.left}>

            <FileText size={18} />

            <span>
              Drafts
            </span>

          </div>

          <span className={styles.badge}>
            6
          </span>

        </NavLink>


        {/* TRASH */}

        <NavLink
          to="/mail/trash"
          className={({ isActive }) =>
            `${styles.menuItem} ${
              isActive ? styles.active : ""
            }`
          }
        >

          <div className={styles.left}>

            <Trash2 size={18} />

            <span>
              Trash
            </span>

          </div>

        </NavLink>


        {/* IMPORTANT */}

        <NavLink
          to="/mail/important"
          className={({ isActive }) =>
            `${styles.menuItem} ${
              isActive ? styles.active : ""
            }`
          }
        >

          <div className={styles.left}>

            <Star size={18} />

            <span>
              Important
            </span>

          </div>

        </NavLink>

      </div>

       <div className={styles.divider} />


      {/* =====================================================
          REPOSITORY
      ===================================================== */}

      <div className={styles.section}>

        <div className={styles.sectionTitle}>
          STORAGE
        </div>

        <NavLink
          to="/mail/repository"
          className={({ isActive }) =>
            `${styles.menuItem} ${
              isActive
                ? styles.active
                : ""
            }`
          }
        >

          <div className={styles.left}>

            <HardDrive size={18} />

            <span>
              My Repository
            </span>

          </div>

        </NavLink>

      </div>



      <div className={styles.divider} />


      {/* =====================================================
          VIEWS
      ===================================================== */}

      <div className={styles.section}>

        <div className={styles.sectionTitle}>
          VIEWS
        </div>


        <NavLink
          to="/mail/flagged"
          className={({ isActive }) =>
            `${styles.menuItem} ${
              isActive ? styles.active : ""
            }`
          }
        >

          <div className={styles.left}>

            <Star size={18} />

            <span>
              Flagged
            </span>

          </div>

        </NavLink>

      </div>


      <div className={styles.divider} />


      {/* =====================================================
          LABELS
      ===================================================== */}

      <div className={styles.section}>

        {/* LABEL HEADER */}

        <div className={styles.labelHeader}>

          <button
            type="button"
            className={styles.labelHeaderLeft}
            onClick={() =>
              setLabelsOpen(prev => !prev)
            }
          >

            {labelsOpen ? (
              <ChevronDown size={16} />
            ) : (
              <ChevronRight size={16} />
            )}

            <span>
              LABELS
            </span>

          </button>


          {/* ADD LABEL */}

          <button
            type="button"
            className={styles.addBtn}
            onClick={handleAddLabel}
            aria-label="Add label"
          >

            <Plus size={15} />

          </button>

        </div>


        {/* =================================================
            LABEL LIST
        ================================================= */}

        {labelsOpen && (

          <div className={styles.labelsList}>

            {labels.map(label => (

              <NavLink
                key={label.name}
                to={`/mail/label/${encodeURIComponent(
                  label.name
                )}`}
                className={({ isActive }) =>
                  `${styles.labelItem} ${
                    isActive
                      ? styles.labelActive
                      : ""
                  }`
                }
              >

                <span
                  className={styles.dot}
                  style={{
                    backgroundColor: label.color
                  }}
                />

                <span>
                  {label.name}
                </span>

              </NavLink>

            ))}

          </div>

        )}

      </div>

    </aside>

  );
}