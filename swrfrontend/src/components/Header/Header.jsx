import React, { useState, useEffect, useRef, useCallback } from "react";
import styles from "./Header.module.css";
import bellStyles from "./HeaderBell.module.css";
import { usePageTitle } from "../../context/PageTitleContext";
import logo from "../../assets/images/swr-logo.png";
import { useNavigate } from "react-router-dom";
import { API_BASE_URL } from "../../config";
import {
  disableBrowserNotifications,
  getBrowserDeviceId,
  listenForForegroundMessages,
} from "../../firebaseWebPush";

// The React router runs under /swrpmis, so notification redirect URLs such as
// "/rfi/inspection/56" or "/swrpmis/rfi/inspection/56" must both end up as
// "/rfi/inspection/56" for navigate().
const APP_BASE_PATH = "/swrpmis";
const NOTIFICATION_LIMIT = 30;
const REFRESH_INTERVAL_MS = 30000;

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
  const { pageTitle } = usePageTitle();

  const [userName, setUserName] = useState("");
  const [designation, setDesignation] = useState("");
  const navigate = useNavigate();

  const [time, setTime] = useState(new Date());
  const [locationName, setLocationName] = useState("Detecting...");
  const [locationCoords, setLocationCoords] = useState(null);
  const [locationLoading, setLocationLoading] = useState(true);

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

  /* ---------------- LOCATION (BROWSER) ---------------- */
  useEffect(() => {
    if (!navigator.geolocation) {
      setLocationName("Geolocation not supported");
      setLocationLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;

          setLocationCoords({ lat, lng });

          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`
          );

          const data = await res.json();

          const city =
            data.address.city ||
            data.address.town ||
            data.address.village ||
            data.address.county;

          const state = data.address.state;

          setLocationName(`${city || "Unknown"}, ${state || ""}`);
        } catch (err) {
          setLocationName("Location unavailable");
        } finally {
          setLocationLoading(false);
        }
      },
      (error) => {
        console.error("Geo error:", error);

        if (error.code === 1) {
          setLocationName("Location permission denied");
        } else {
          setLocationName("Location error");
        }

        setLocationLoading(false);
      }
    );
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
      window.location.href = "/swrpmis/login";
    }
  };

  return (
    <>
      {/* MINISTRY STRIP */}
	  <div className={styles.ministryStrip}>
	    <span className={styles.govText}>
	      MINISTRY OF RAILWAYS • GOVERNMENT OF INDIA
	    </span>
	    <span className={styles.systemText}>
	      PROJECT MANAGEMENT INFORMATION SYSTEM (PMIS)
	    </span>
	  </div>

      {/* HEADER */}
      <header className={styles.header}>

        {/* LEFT SECTION */}
        <div className={styles.left}>
          <button className={styles.hamburger} onClick={toggleSidebar}>
            &#9776;
          </button>

          <img src={logo} alt="Logo" className={styles.logo} />

          <div className={styles.brandName}>
            <h1>SWR PMIS</h1>
            <p>South Western Railways</p>
          </div>
        </div>

        {/* CENTER SYSTEM INFO */}
        <div className={styles.centerInfo}>
          <div className={styles.pageTitle}>{pageTitle}</div>

          <div className={styles.systemMeta}>
            <span>🕒 {time.toLocaleString()}</span>
			<span
			  className={styles.locationChip}
			  onClick={() => {
			    if (locationCoords) {
			      window.open(
			        `https://www.google.com/maps?q=${locationCoords.lat},${locationCoords.lng}`,
			        "_blank"
			      );
			    }
			  }}
			>
			  📍 {locationLoading ? "Detecting..." : locationName}
			</span>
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

              <img src={logo} alt="User" className={styles.profileImg} />

              <div className={styles.profileName}>
                <div className={styles.usernameRow}>
                  <h6 className={styles.usernameText}>{userName}</h6>
                  <span className={styles.onlineDot}></span>
                </div>

                <p className={styles.userdesignationText}>{designation}</p>
              </div>

              <span className={styles.arrow}>▼</span>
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
