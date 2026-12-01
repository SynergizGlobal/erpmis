import React, { useState, useEffect, useRef, useCallback } from "react";
import styles from "./Header.module.css";
import bellStyles from "./HeaderBell.module.css";
import logo from "../../assets/images/er-logo.png";
import { useNavigate } from "react-router-dom";
import { API_BASE_URL } from "../../config";
import {
  disableBrowserNotifications,
  getBrowserDeviceId,
  listenForForegroundMessages,
} from "../../firebaseWebPush";

// The React router runs under /erpmis, so notification redirect URLs such as
// "/rfi/inspection/56" or "/erpmis/rfi/inspection/56" must both end up as
// "/rfi/inspection/56" for navigate().
const APP_BASE_PATH = "/erpmis";
const NOTIFICATION_LIMIT = 30;
const REFRESH_INTERVAL_MS = 30000;

// Project identity shown in the header (matches the client's design).
const PROJECT_TITLE = "Godda – Mahagama New BG Line Project";
const PROJECT_LOCATION = "Jharkhand";

// "27 Oct 2026, 11:35 AM"
function formatHeaderDate(date) {
  return date
    .toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    })
    .replace(/\b(am|pm)\b/i, (m) => m.toUpperCase());
}

function toAppRoute(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return null;

  try {
    const url = new URL(rawUrl.trim(), window.location.origin);

    // Never navigate to another origin.
    if (url.origin !== window.location.origin) return null;

    let path = url.pathname;

    if (path === APP_BASE_PATH || path.startsWith(`${APP_BASE_PATH}/`)) {
      path = path.slice(APP_BASE_PATH.length) || "/";
    }

    return `${path}${url.search}${url.hash}`;
  } catch {
    return null;
  }
}

function formatTimeAgo(value) {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return "Just now";

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} day${days > 1 ? "s" : ""} ago`;

  return date.toLocaleDateString();
}

// Module label shown on each item: referenceType ("RFI") first,
// otherwise the prefix of type ("RFI_UPDATED" -> "RFI").
function getModuleLabel(notification) {
  const referenceType = String(notification.referenceType || "").trim();
  if (referenceType) return referenceType;

  const type = String(notification.type || "").trim();
  return type ? type.split("_")[0] : "";
}

function isNotificationRead(notification) {
  return Boolean(notification.read ?? notification.isRead);
}

export default function Header({ toggleSidebar }) {
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const [userName, setUserName] = useState("");
  const [designation, setDesignation] = useState("");
  const navigate = useNavigate();

  const [time, setTime] = useState(new Date());

  // Notification bell state
  const [bellOpen, setBellOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [notificationsError, setNotificationsError] = useState("");

  const dropdownRef = useRef();
  const bellRef = useRef();
  const bellOpenRef = useRef(false);

  /* ---------------- CLOCK ---------------- */
  useEffect(() => {
    const interval = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  /* ---------------- USER INFO ---------------- */
  useEffect(() => {
    const storedUser = localStorage.getItem("user");

    if (storedUser) {
      try {
        const parsedUser = JSON.parse(storedUser);
        setUserName(parsedUser.userName || parsedUser.userId || "User");
        setDesignation(localStorage.getItem("designation") || "Employee");
      } catch {
        setUserName("User");
      }
    }
  }, []);

  /* ---------------- OUTSIDE CLICK ---------------- */
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }

      if (bellRef.current && !bellRef.current.contains(event.target)) {
        setBellOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () =>
      document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  /* ---------------- NOTIFICATIONS (BELL) ---------------- */
  useEffect(() => {
    bellOpenRef.current = bellOpen;
  }, [bellOpen]);

  const fetchUnreadCount = useCallback(async () => {
    try {
      const response = await fetch(
        `${API_BASE_URL}/swr/notifications/unread-count`,
        { credentials: "include" }
      );

      // 401 means the session has expired; the rest of the app handles that.
      if (!response.ok) return;

      const data = await response.json();
      setUnreadCount(Number(data.count) || 0);
    } catch (error) {
      console.error("Could not load unread notification count:", error);
    }
  }, []);

  const fetchNotifications = useCallback(async () => {
    setNotificationsLoading(true);
    setNotificationsError("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/swr/notifications?limit=${NOTIFICATION_LIMIT}`,
        { credentials: "include" }
      );

      if (!response.ok) {
        throw new Error(`Request failed (${response.status})`);
      }

      const data = await response.json();
      setNotifications(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Could not load notifications:", error);
      setNotificationsError("Could not load notifications.");
    } finally {
      setNotificationsLoading(false);
    }
  }, []);

  // Refresh the badge, and the list too when the dropdown is open.
  const refreshNotifications = useCallback(() => {
    fetchUnreadCount();

    if (bellOpenRef.current) {
      fetchNotifications();
    }
  }, [fetchUnreadCount, fetchNotifications]);

  // Initial load, periodic refresh, and refresh when the tab regains focus.
  // The periodic refresh also covers messages that arrive while the tab is
  // in the background, because those are handled by the service worker only.
  useEffect(() => {
    refreshNotifications();

    const interval = setInterval(refreshNotifications, REFRESH_INTERVAL_MS);
    window.addEventListener("focus", refreshNotifications);

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", refreshNotifications);
    };
  }, [refreshNotifications]);

  // Foreground FCM messages. The popup itself is shown by
  // listenForForegroundMessages (firebaseWebPush.js); this callback only
  // refreshes the bell. The header is on every page, so the listener stays
  // active no matter which page is open.
  useEffect(() => {
    let unsubscribe = null;
    let cancelled = false;

    listenForForegroundMessages((payload) => {
      console.log("Foreground FCM message received:", payload);
      refreshNotifications();
    })
      .then((unsub) => {
        if (cancelled) {
          unsub();
        } else {
          unsubscribe = unsub;
        }
      })
      .catch((error) => {
        console.error("Could not register foreground FCM listener:", error);
      });

    return () => {
      cancelled = true;
      if (typeof unsubscribe === "function") unsubscribe();
    };
  }, [refreshNotifications]);

  const toggleBell = () => {
    const willOpen = !bellOpen;

    setBellOpen(willOpen);
    setDropdownOpen(false);

    if (willOpen) {
      fetchNotifications();
      fetchUnreadCount();
    }
  };

  const handleNotificationClick = (notification) => {
    setBellOpen(false);

    if (!isNotificationRead(notification)) {
      setNotifications((prev) =>
        prev.map((item) =>
          item.id === notification.id ? { ...item, read: true } : item
        )
      );
      setUnreadCount((count) => Math.max(0, count - 1));

      fetch(`${API_BASE_URL}/swr/notifications/${notification.id}/read`, {
        method: "POST",
        credentials: "include",
      }).catch((error) => {
        console.error("Could not mark notification as read:", error);
      });
    }

    const route = toAppRoute(notification.redirectUrl);
    if (route) navigate(route);
  };

  const handleMarkAllRead = async () => {
    try {
      const response = await fetch(
        `${API_BASE_URL}/swr/notifications/read-all`,
        { method: "POST", credentials: "include" }
      );

      if (!response.ok) throw new Error(`Request failed (${response.status})`);

      setNotifications((prev) => prev.map((item) => ({ ...item, read: true })));
      setUnreadCount(0);
    } catch (error) {
      console.error("Could not mark all notifications as read:", error);
      setNotificationsError("Could not mark all as read.");
    }
  };

  const handleDeleteNotification = async (event, notification) => {
    // Do not trigger the row's click (navigation).
    event.stopPropagation();

    try {
      const response = await fetch(
        `${API_BASE_URL}/swr/notifications/${notification.id}`,
        { method: "DELETE", credentials: "include" }
      );

      if (!response.ok) throw new Error(`Request failed (${response.status})`);

      setNotifications((prev) =>
        prev.filter((item) => item.id !== notification.id)
      );

      if (!isNotificationRead(notification)) {
        setUnreadCount((count) => Math.max(0, count - 1));
      }
    } catch (error) {
      console.error("Could not delete notification:", error);
      setNotificationsError("Could not delete the notification.");
    }
  };

  const handleClearAll = async () => {
    if (!window.confirm("Delete all notifications?")) return;

    try {
      const response = await fetch(`${API_BASE_URL}/swr/notifications`, {
        method: "DELETE",
        credentials: "include",
      });

      if (!response.ok) throw new Error(`Request failed (${response.status})`);

      setNotifications([]);
      setUnreadCount(0);
    } catch (error) {
      console.error("Could not delete notifications:", error);
      setNotificationsError("Could not delete notifications.");
    }
  };

  const toggleDropdown = () => {
    setDropdownOpen((prev) => !prev);
    setBellOpen(false);
  };

  const handleLogout = async () => {
    // Keep the device ID until backend deactivation has been attempted.
    const deviceId = getBrowserDeviceId();

    try {
      // 1. Deactivate this user's browser token while the session is still valid.
      try {
        const deactivateResponse = await fetch(
          `${API_BASE_URL}/swr/device-tokens/deactivate`,
          {
            method: "POST",
            credentials: "include",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              deviceId,
              platform: "web",
            }),
          }
        );

        if (!deactivateResponse.ok) {
          console.error(
            "Device deactivation failed:",
            deactivateResponse.status,
            await deactivateResponse.text()
          );
        }
      } catch (error) {
        console.error("Could not deactivate browser token on backend:", error);
      }

      // 2. Delete the local FCM token. This does not replace backend deactivation.
      try {
        await disableBrowserNotifications();
      } catch (error) {
        console.error("Could not delete browser FCM token:", error);
      }

      // 3. Invalidate the server-side session after the deactivation request.
      try {
        const logoutResponse = await fetch(
          `${API_BASE_URL}/logout`,
          {
            method: "GET",
            credentials: "include",
          }
        );

        if (!logoutResponse.ok) {
          console.error(
            "Backend logout failed:",
            logoutResponse.status,
            await logoutResponse.text()
          );
        }
      } catch (error) {
        console.error("Backend logout request failed:", error);
      }
    } finally {
      window.location.href = "/erpmis/login";
    }
  };

  return (
    <>
      {/* HEADER */}
      <header className={styles.header}>

        {/* LEFT: hamburger + Eastern Railway identity + project info */}
        <div className={styles.left}>
          <button
            className={styles.hamburger}
            onClick={toggleSidebar}
            aria-label="Toggle menu"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
              <path d="M3 6h18M3 12h18M3 18h18" />
            </svg>
          </button>

          <div className={styles.brand}>
            <img src={logo} alt="Eastern Railway" className={styles.logo} />
            <div className={styles.brandName}>
              <span className={styles.brandHindi}>पूर्व रेलवे</span>
              <span className={styles.brandEnglish}>EASTERN RAILWAY</span>
            </div>
          </div>

          <div className={styles.brandDivider} aria-hidden="true" />

          <div className={styles.projectInfo}>
            <div className={styles.appName}>ER PMIS</div>
            <div className={styles.projectTitle}>{PROJECT_TITLE}</div>

            <div className={styles.systemMeta}>
              <span className={styles.metaItem}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z" />
                </svg>
                {PROJECT_LOCATION}
              </span>

              <span className={styles.metaSep} aria-hidden="true">|</span>

              <span className={styles.metaItem}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <rect x="3" y="5" width="18" height="16" rx="2" />
                  <path d="M3 10h18M8 3v4M16 3v4" />
                </svg>
                {formatHeaderDate(time)}
              </span>

              <span className={styles.metaSep} aria-hidden="true">|</span>

              <span className={styles.metaItem}>
                <span className={styles.liveDot} aria-hidden="true" />
                Project Live
              </span>
            </div>
          </div>
        </div>

        {/* RIGHT: NOTIFICATION BELL + PROFILE */}
        <div className={bellStyles.rightGroup}>

          {/* NOTIFICATION BELL */}
          <div className={bellStyles.bellWrap} ref={bellRef}>
            <button
              type="button"
              className={bellStyles.bellBtn}
              onClick={toggleBell}
              aria-label={
                unreadCount > 0
                  ? `Notifications, ${unreadCount} unread`
                  : "Notifications"
              }
              aria-haspopup="true"
              aria-expanded={bellOpen}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>

              {unreadCount > 0 && (
                <span className={bellStyles.badge}>
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </button>

            {bellOpen && (
              <div className={bellStyles.panel} role="dialog" aria-label="Notifications">
                <div className={bellStyles.panelHeader}>
                  <h4>Notifications</h4>

                  <div className={bellStyles.panelActions}>
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      disabled={unreadCount === 0}
                    >
                      Mark all as read
                    </button>
                    <button
                      type="button"
                      onClick={handleClearAll}
                      disabled={notifications.length === 0}
                    >
                      Clear all
                    </button>
                  </div>
                </div>

                {notificationsError && (
                  <div className={bellStyles.errorRow}>{notificationsError}</div>
                )}

                <div className={bellStyles.list}>
                  {notificationsLoading && notifications.length === 0 && (
                    <div className={bellStyles.emptyRow}>Loading notifications...</div>
                  )}

                  {!notificationsLoading &&
                    !notificationsError &&
                    notifications.length === 0 && (
                      <div className={bellStyles.emptyRow}>
                        You have no notifications.
                      </div>
                    )}

                  {notifications.map((notification) => {
                    const read = isNotificationRead(notification);
                    const moduleLabel = getModuleLabel(notification);

                    return (
                      <div
                        key={notification.id}
                        className={`${bellStyles.item} ${
                          read ? "" : bellStyles.itemUnread
                        }`}
                        role="button"
                        tabIndex={0}
                        onClick={() => handleNotificationClick(notification)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            handleNotificationClick(notification);
                          }
                        }}
                      >
                        <span
                          className={`${bellStyles.dot} ${
                            read ? bellStyles.dotRead : ""
                          }`}
                          aria-hidden="true"
                        />

                        <div className={bellStyles.itemBody}>
                          <div className={bellStyles.itemTitleRow}>
                            <span className={bellStyles.itemTitle}>
                              {notification.title}
                            </span>
                            {moduleLabel && (
                              <span className={bellStyles.moduleTag}>
                                {moduleLabel}
                              </span>
                            )}
                          </div>

                          <div className={bellStyles.itemText}>
                            {notification.body}
                          </div>

                          <div className={bellStyles.itemTime}>
                            {formatTimeAgo(notification.createdAt)}
                          </div>
                        </div>

                        <button
                          type="button"
                          className={bellStyles.deleteBtn}
                          onClick={(event) =>
                            handleDeleteNotification(event, notification)
                          }
                          aria-label="Delete notification"
                          title="Delete"
                        >
                          &times;
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* PROFILE */}
          <div className={styles.right} ref={dropdownRef}>
            <div className={styles.profile} onClick={toggleDropdown}>

              <span className={styles.avatar} aria-hidden="true">
                <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
                  <circle cx="12" cy="8" r="4.2" />
                  <path d="M3.5 20.5c0-4.4 3.8-7.3 8.5-7.3s8.5 2.9 8.5 7.3z" />
                </svg>
              </span>

              <div className={styles.profileName}>
                <h6 className={styles.usernameText}>{userName}</h6>
                <p className={styles.userdesignationText}>{designation}</p>
              </div>

              <svg className={styles.arrow} width="18" height="18" viewBox="0 0 24 24"
                fill="none" stroke="currentColor" strokeWidth="2.4"
                strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M6 9l6 6 6-6" />
              </svg>
            </div>

            {/* DROPDOWN */}
            {dropdownOpen && (
              <div className={styles.dropdownMenu}>
                <div className={styles.profileCard}>
                  <h4>{userName}</h4>
                  <p>{designation}</p>
                </div>

                <div className={styles.divider}></div>

                <ul>
                  <li onClick={() => navigate("/my-profile")}>My Profile</li>
                  <li onClick={() => navigate("/settings")}>Settings</li>
                  <li className={styles.logout} onClick={handleLogout}>
                    Logout
                  </li>
                </ul>
              </div>
            )}
          </div>
        </div>
      </header>
    </>
  );
}