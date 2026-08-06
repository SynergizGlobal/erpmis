import React from 'react';
import styles from './Mail.module.css';

import { Outlet, useNavigate, useLocation } from "react-router-dom"; 

import MailSidebar from "../Mail/MailSidebar/MailSidebar";
import MailTopbar from "../Mail/MailTopbar/MailTopbar";



export default function Mail() {

  const location = useLocation();
  const navigate = useNavigate();

  // const isMailHome =
  //   location.pathname === "/mail" ||
  //   location.pathname === "/mail/";

  return (
    <>
    <div className={styles.container}>
       {/* Left Sidebar */}
        <MailSidebar />

        {/* Right Content */}
        <div className={styles.mailContent}>

          {/* Common Top Search/Header */}
          <MailTopbar />

          {/* Child Pages (Inbox, Sent, Drafts...) */}
          <div className={styles.pageContent}>
            <Outlet />
          </div>

        </div>
    </div>
    </>
  );
}