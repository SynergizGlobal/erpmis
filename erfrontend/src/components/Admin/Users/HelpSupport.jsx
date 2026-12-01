import React, { useEffect, useState, useRef } from "react";
import { Link } from "react-router-dom";
import styles from "../Admin.module.css";
import { Outlet, useNavigate, useLocation } from "react-router-dom"; 

export default function HelpSupport() {

    const menuRef = useRef(null);
    const navigate = useNavigate();
    const location = useLocation();

  return (
        <div
          className={`${styles.adminsContainer}`}
          ref={menuRef}
        >
  
      <div className={styles.adminMenuListInner}>
        <div className={styles.adminMenuList}>

		  
		  <div className={styles.menuItem}>
		      <Link to="/tutorialvideos">Tutorial Videos</Link>
		  </div>

		  <div className={styles.menuItem}>
		      <Link to="/support/chats">Assigned Queries</Link>
		  </div>

		  <div className={styles.menuItem}>
		      <Link to="/chatbox">Support Chat</Link>
		  </div>
		  
        </div>
      </div>
      <Outlet />
    </div>
  );
}