// MailTopbar.jsx

import React, { useState } from "react";
import {
  Search,
  Filter,
  RefreshCw,
  Bell,
  Settings,
  CircleHelp,
  Grid2x2,
  UserCircle2
} from "lucide-react";

import styles from "./MailTopbar.module.css";

export default function MailTopbar() {

  const [search, setSearch] = useState("");

  return (

    <div className={styles.topbar}>

      {/* Left */}

      <div className={styles.leftSection}>

        <h2 className={styles.title}>
          Mail
        </h2>

      </div>

      {/* Search */}

      <div className={styles.searchSection}>

        <Search size={18} className={styles.searchIcon} />

        <input
          type="text"
          placeholder="Search mails..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

      </div>

      {/* Right */}

      <div className={styles.rightSection}>

        <button className={styles.iconButton}>
          <RefreshCw size={18} />
        </button>

        <button className={styles.iconButton}>
          <Filter size={18} />
        </button>

        <button className={styles.iconButton}>
          <Grid2x2 size={18} />
        </button>

        <button className={styles.iconButton}>
          <CircleHelp size={18} />
        </button>

        <button className={styles.iconButton}>
          <Settings size={18} />
        </button>

        <button className={styles.notification}>

          <Bell size={19} />

          <span className={styles.badge}>
            4
          </span>

        </button>

        {/* <div className={styles.profile}>

          <UserCircle2 size={38} />

          <div className={styles.profileText}>

            <span className={styles.name}>
              Admin
            </span>

            <span className={styles.role}>
              PMIS User
            </span>

          </div>

        </div> */}

      </div>

    </div>

  );

}