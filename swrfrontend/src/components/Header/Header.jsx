import React, { useState, useEffect, useRef } from "react"; 
import styles from "./Header.module.css";
import { usePageTitle } from "../../context/PageTitleContext";
import logo from "../../assets/images/swr-logo.png";

export default function Header({ toggleSidebar }) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const { pageTitle } = usePageTitle();
  const [userName, setUserName] = useState("");
  const [designation, setDesignation] = useState("");

   const dropdownRef = useRef();

  //  const pageTitles = {
  //   "/dashboard": "Dashboard",
  //   "/updateforms": "Update Forms",
  //   "/reports": "Reports",
  //   "/modules": (
  //                 <>
  //                 <span className="fw-400">Project Name:</span>{" "} NS-1: DOUBLING
  //                 </>
  //               ),
  //   "/works": "Works",
  //   "/documents": "Documents",
  //   "/quicklinks": "Quick Links",
  //   "/admin": "Admin Panel",
  // };

  // const pageTitle = pageTitles[location.pathname] || "Western Central Railways";

  

  const toggleDropdown = () => {
    setDropdownOpen(!dropdownOpen);
  };

    const handleLogout = () => {
      localStorage.removeItem("token");
      window.location.href = "/swrpmis/";
    };

    useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      try {
        const parsedUser = JSON.parse(storedUser);
        setUserName(parsedUser.userName || parsedUser.userId || "User"); 
		setDesignation(localStorage.getItem("designation")); 
      } catch {
        setUserName("User");
      }
    }
  }, []);

    useEffect(() => {
  const handleClickOutside = (event) => {
    if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
      setDropdownOpen(false);
    }
  };
  document.addEventListener("mousedown", handleClickOutside);
  return () => document.removeEventListener("mousedown", handleClickOutside);
}, []);

   return (
    <>
    {/* MINISTRY STRIP */}


      <div className={styles.ministryStrip}>

      MINISTRY OF RAILWAYS • GOVERNMENT OF INDIA • PROJECT MANAGEMENT INFORMATION SYSTEM

      </div>

    <header className={styles.header}>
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
      
      

      <div className={styles.right}>
        <div className={styles.profile} onClick={toggleDropdown}>
          <img src={logo} alt="Logo" className={styles.logo} />
          <div className={styles.profileName}>
            <div className={styles.username}>
              <h6 className={`m0 ${styles.usernameText}`}>{userName}</h6>
              <p className={`m0 ${styles.userdesignationText}`}> {designation} </p>
            </div>
            <span className={styles.arrow}>▼</span>
          </div>
          
        </div>
      <div ref={dropdownRef}>
        {dropdownOpen && (
          <div className={styles.dropdownMenu}>
            <ul>
              {/* <li>My Profile</li>
              <li>Settings</li> */}
              <li onClick={handleLogout}>Logout</li>
            </ul>
          </div>
        )}
      </div>
      </div>
    </header>
    </>
  );
}
