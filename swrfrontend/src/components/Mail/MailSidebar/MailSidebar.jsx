// MailSidebar.jsx

import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  Mail,
  Send,
  FileText,
  Trash2,
  Star,
  Clock3,
  PenSquare,
  FolderOpen,
  Tag,
  Plus,
} from "lucide-react";

import styles from "./MailSidebar.module.css";

export default function MailSidebar() {
  const navigate = useNavigate();

  return (
    <aside className={styles.sidebar}>

      <button
        className={styles.composeBtn}
        onClick={() => navigate("/mail/composemail")}
      >
        <PenSquare size={18} />
        <span>Compose Mail</span>
      </button>

      <div className={styles.section}>

        <div className={styles.sectionTitle}>
          MAILBOX
        </div>

        <NavLink
          to="/mail/inbox"
          className={({ isActive }) =>
            `${styles.menuItem} ${isActive ? styles.active : ""}`
          }
        >
          <div className={styles.left}>
            <Mail size={18} />
            <span>Inbox</span>
          </div>

          <span className={styles.badge}>24</span>
        </NavLink>

        <NavLink
          to="/mail/sentmail"
          className={({ isActive }) =>
            `${styles.menuItem} ${isActive ? styles.active : ""}`
          }
        >
          <div className={styles.left}>
            <Send size={18} />
            <span>Sent Mail</span>
          </div>
        </NavLink>

        <NavLink
          to="/mail/drafts"
          className={({ isActive }) =>
            `${styles.menuItem} ${isActive ? styles.active : ""}`
          }
        >
          <div className={styles.left}>
            <FileText size={18} />
            <span>Drafts</span>
          </div>

          <span className={styles.badge}>6</span>
        </NavLink>

        <NavLink
          to="/mail/trash"
          className={({ isActive }) =>
            `${styles.menuItem} ${isActive ? styles.active : ""}`
          }
        >
          <div className={styles.left}>
            <Trash2 size={18} />
            <span>Trash</span>
          </div>
        </NavLink>

        <NavLink
          to="/mail/important"
          className={({ isActive }) =>
            `${styles.menuItem} ${isActive ? styles.active : ""}`
          }
        >
          <div className={styles.left}>
            <Star size={18} />
            <span>Important</span>
          </div>
        </NavLink>

        <NavLink
          to="/mail/snoozed"
          className={({ isActive }) =>
            `${styles.menuItem} ${isActive ? styles.active : ""}`
          }
        >
          <div className={styles.left}>
            <Clock3 size={18} />
            <span>Snoozed</span>
          </div>
        </NavLink>

      </div>

      <div className={styles.divider} />

      <div className={styles.section}>

        <div className={styles.sectionTitle}>
          VIEWS
        </div>

        <div className={styles.menuItem}>
          <div className={styles.left}>
            <FolderOpen size={18} />
            <span>Unread</span>
          </div>

          <span className={styles.badge}>24</span>
        </div>

        <div className={styles.menuItem}>
          <div className={styles.left}>
            <Star size={18} />
            <span>Flagged</span>
          </div>
        </div>

        <div className={styles.menuItem}>
          <div className={styles.left}>
            <Mail size={18} />
            <span>All Mail</span>
          </div>
        </div>

      </div>

      <div className={styles.divider} />

      <div className={styles.section}>

        <div className={styles.labelHeader}>
          <span>LABELS</span>

          <button className={styles.addBtn}>
            <Plus size={15} />
          </button>
        </div>

        <div className={styles.labelItem}>
          <span
            className={styles.dot}
            style={{ background: "#2563eb" }}
          />
          Projects
        </div>

        <div className={styles.labelItem}>
          <span
            className={styles.dot}
            style={{ background: "#8b5cf6" }}
          />
          HR
        </div>

        <div className={styles.labelItem}>
          <span
            className={styles.dot}
            style={{ background: "#22c55e" }}
          />
          Finance
        </div>

        <div className={styles.labelItem}>
          <span
            className={styles.dot}
            style={{ background: "#f59e0b" }}
          />
          Stores
        </div>

        <div className={styles.labelItem}>
          <span
            className={styles.dot}
            style={{ background: "#ef4444" }}
          />
          Legal
        </div>

      </div>

    </aside>
  );
}