
import React, { useEffect, useRef, useState } from "react";

import {
  Search,
  Filter,
  RefreshCw,
  Bell,
  Settings,
  CircleHelp,
  Grid2x2,
  Mail,
} from "lucide-react";

import { useNavigate } from "react-router-dom";

import styles from "./MailTopbar.module.css";
import { API_BASE_URL } from "../../../config.js";

export default function MailTopbar() {
  const [search, setSearch] = useState("");

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [loadingNotifications, setLoadingNotifications] = useState(false);

  const notificationRef = useRef(null);

  const navigate = useNavigate();

  // =========================================================
  // GET INBOX NOTIFICATIONS
  // =========================================================

  const fetchNotifications = async () => {
    try {
      setLoadingNotifications(true);

      const response = await fetch(`${API_BASE_URL}/api/mail/inbox`, {
        method: "GET",
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Failed to fetch inbox notifications");
      }

      const data = await response.json();

      const inboxMails = Array.isArray(data) ? data : [];

      // -------------------------------------------------------
      // GET ONLY UNREAD MAILS
      // -------------------------------------------------------

      const unreadMails = inboxMails.filter((mail) => {
        return (
          mail.isRead === false ||
          mail.read === false ||
          mail.readStatus === false ||
          mail.is_read === false ||
          mail.status === "UNREAD"
        );
      });

      setUnreadCount(unreadMails.length);

      // -------------------------------------------------------
      // SHOW LATEST 5 UNREAD MAILS
      // -------------------------------------------------------

      const latestUnread = [...unreadMails]
        .sort((a, b) => {
          const dateA = new Date(
            a.sentAt ||
              a.createdAt ||
              a.receivedAt ||
              a.mailDate ||
              0
          );

          const dateB = new Date(
            b.sentAt ||
              b.createdAt ||
              b.receivedAt ||
              b.mailDate ||
              0
          );

          return dateB - dateA;
        })
        .slice(0, 5);

      setNotifications(latestUnread);
    } catch (error) {
      console.error("Notification fetch error:", error);
    } finally {
      setLoadingNotifications(false);
    }
  };

  // =========================================================
  // INITIAL LOAD + AUTO REFRESH
  // =========================================================

  useEffect(() => {
    fetchNotifications();

    const interval = setInterval(() => {
      fetchNotifications();
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  // =========================================================
  // CLOSE DROPDOWN WHEN CLICKING OUTSIDE
  // =========================================================

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        notificationRef.current &&
        !notificationRef.current.contains(event.target)
      ) {
        setShowNotifications(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // =========================================================
  // GET MAIL ID
  // =========================================================

  const getMailId = (mail) => {
    return (
      mail?.id ||
      mail?.mailId ||
      mail?.mail_id ||
      mail?.mail?.id ||
      mail?.mailEntity?.id ||
      mail?.mailData?.id
    );
  };

  // =========================================================
  // GET SENDER EMAIL
  // =========================================================

  const getSenderEmail = (mail) => {
    return (
      mail?.emailId ||
      mail?.senderEmail ||
      mail?.fromEmail ||
      mail?.from ||
      mail?.sender?.email ||
      mail?.sender?.emailId ||
      "Unknown sender"
    );
  };

  // =========================================================
  // GET SUBJECT
  // =========================================================

  const getSubject = (mail) => {
    return mail?.subject || "(No subject)";
  };

  // =========================================================
  // GET PREVIEW
  // =========================================================

  const getPreview = (mail) => {
    const body = mail?.body || "";

    return body.length > 70
      ? `${body.substring(0, 70)}...`
      : body;
  };

  // =========================================================
  // OPEN NOTIFICATION
  // =========================================================

  const openNotification = async (mail) => {
    const mailId = getMailId(mail);

    if (!mailId) {
      console.error("Mail ID not found:", mail);
      return;
    }

    setShowNotifications(false);

    // Go to Inbox.
    //
    // If your Inbox route is different, change "/mail/inbox"
    // to your actual route.
    navigate("/mail/inbox", {
      state: {
        openMailId: mailId,
      },
    });
  };

  // =========================================================
  // REFRESH NOTIFICATIONS
  // =========================================================

  const handleRefresh = () => {
    fetchNotifications();
  };

  return (
    <div className={styles.topbar}>

      {/* LEFT */}
      <div className={styles.leftSection}>
        <h2 className={styles.title}>
          Mail
        </h2>
      </div>

      {/* SEARCH */}
      <div className={styles.searchSection}>
        <Search
          size={18}
          className={styles.searchIcon}
        />

        <input
          type="text"
          placeholder="Search mails..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* RIGHT */}
      <div className={styles.rightSection}>

        {/* REFRESH */}
        <button
          className={styles.iconButton}
          onClick={handleRefresh}
          title="Refresh"
        >
          <RefreshCw size={18} />
        </button>

        {/* FILTER */}
        <button
          className={styles.iconButton}
          title="Filter"
        >
          <Filter size={18} />
        </button>

        {/* GRID */}
        <button
          className={styles.iconButton}
          title="Apps"
        >
          <Grid2x2 size={18} />
        </button>

        {/* HELP */}
        <button
          className={styles.iconButton}
          title="Help"
        >
          <CircleHelp size={18} />
        </button>

        {/* SETTINGS */}
        <button
          className={styles.iconButton}
          title="Settings"
        >
          <Settings size={18} />
        </button>

        {/* =================================================
            NOTIFICATION
        ================================================= */}

        <div
          className={styles.notificationWrapper}
          ref={notificationRef}
        >

          <button
            className={styles.notification}
            onClick={() =>
              setShowNotifications((prev) => !prev)
            }
            title="Notifications"
          >
            <Bell size={19} />

            {unreadCount > 0 && (
              <span className={styles.badge}>
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>

          {/* =================================================
              NOTIFICATION DROPDOWN
          ================================================= */}

          {showNotifications && (
            <div className={styles.notificationDropdown}>

              <div className={styles.notificationHeader}>
                <div>
                  <strong>Notifications</strong>

                  {unreadCount > 0 && (
                    <span className={styles.unreadText}>
                      {unreadCount} unread
                    </span>
                  )}
                </div>

                <button
                  className={styles.refreshNotification}
                  onClick={fetchNotifications}
                  title="Refresh notifications"
                >
                  <RefreshCw size={15} />
                </button>
              </div>

              {/* LOADING */}
              {loadingNotifications && (
                <div className={styles.notificationMessage}>
                  Loading...
                </div>
              )}

              {/* NO NOTIFICATIONS */}
              {!loadingNotifications &&
                notifications.length === 0 && (
                  <div className={styles.notificationMessage}>
                    <Mail size={25} />

                    <span>
                      No new notifications
                    </span>
                  </div>
                )}

              {/* NOTIFICATION LIST */}
              {!loadingNotifications &&
                notifications.length > 0 && (
                  <div className={styles.notificationList}>

                    {notifications.map((mail) => {
                      const mailId = getMailId(mail);

                      return (
                        <div
                          key={mailId}
                          className={styles.notificationItem}
                          onClick={() =>
                            openNotification(mail)
                          }
                        >

                          <div
                            className={
                              styles.notificationMailIcon
                            }
                          >
                            <Mail size={17} />
                          </div>

                          <div
                            className={
                              styles.notificationContent
                            }
                          >

                            <div
                              className={
                                styles.notificationSender
                              }
                            >
                              {getSenderEmail(mail)}
                            </div>

                            <div
                              className={
                                styles.notificationSubject
                              }
                            >
                              {getSubject(mail)}
                            </div>

                            <div
                              className={
                                styles.notificationPreview
                              }
                            >
                              {getPreview(mail)}
                            </div>

                          </div>

                          <span
                            className={
                              styles.unreadDot
                            }
                          />
                        </div>
                      );
                    })}

                  </div>
                )}

              {/* GO TO INBOX */}
              <button
                className={styles.viewAllButton}
                onClick={() => {
                  setShowNotifications(false);
                  navigate("/mail/inbox");
                }}
              >
                View all inbox
              </button>

            </div>
          )}

        </div>

      </div>
    </div>
  );
}

