import React from "react";
import styles from "./Footer.module.css";

import logo from "../../assets/images/swr-logo.png";
import sygLogo from "../../assets/images/syg-logo.png";

export default function Footer() {
  return (
    <footer className={styles.footer}>

      <div className={styles.left}>
        <img src={logo} className={styles.logo} alt="SWR Logo" />
        <span>© 2025 SWR PMIS</span>
      </div>

      <div className={styles.center}>
        <span className={styles.tagline}>
          Designed & Developed by
        </span>
        <img src={sygLogo} className={styles.sygLogo} alt="SYG" />
      </div>

      <div className={styles.right}>
        <select className={styles.dropdown}>
          <option>Production</option>
          <option>Testing</option>
          <option>Development</option>
        </select>

        <span className={styles.status}>
          ● System Active
        </span>
      </div>

    </footer>
  );
}