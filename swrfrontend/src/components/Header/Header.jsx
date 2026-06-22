import React, { useState, useEffect, useRef } from "react";
import styles from "./Header.module.css";
import { usePageTitle } from "../../context/PageTitleContext";
import logo from "../../assets/images/swr-logo.png";
import { useNavigate } from "react-router-dom";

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

  const dropdownRef = useRef();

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
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () =>
      document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const toggleDropdown = () => setDropdownOpen((prev) => !prev);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/swrpmis/";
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

        {/* RIGHT PROFILE */}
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
      </header>
    </>
  );
}