import React, { useEffect, useState, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import styles from "./Dashboard.module.css";
import { ChevronDown } from "lucide-react";
import { usePageTitle } from "../../context/PageTitleContext";
import axios from "axios";
import { API_BASE_URL } from "../../config";

export default function Dashboard({ title, data, children }) {
  const { setPageTitle } = usePageTitle();
  const [openMenu, setOpenMenu] = useState(null);
  const [menuItems, setMenuItems] = useState([]);
  const menuRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();
  const [loadingMenus, setLoadingMenus] = useState(true);

  // Get projectId from URL query param
  // 1️⃣ Try query param first
  const searchParams = new URLSearchParams(location.search);
  let projectId = searchParams.get("project_id");

  // 2️⃣ Fallback to path param if query param is missing
  if (!projectId) {
    const segments = location.pathname.split("/").filter(Boolean);
    const lastSegment = segments[segments.length - 1];

    // prevent route names being treated as ID
    if (lastSegment && !lastSegment.includes("-")) {
      projectId = lastSegment;
    }
  }


  // ------------------- LOAD MENUS FROM API -------------------
  useEffect(() => {
     const cachedMenus = sessionStorage.getItem("menus");
  const userRole = localStorage.getItem("userRoleNameFk");

  if (userRole !== "Contractor") {
     if (cachedMenus) {
       setMenuItems(JSON.parse(cachedMenus));
       setLoadingMenus(false);
       return;
     }
  }

  const fetchMenus = async () => {
    try {
      const { data } = await axios.get(`${API_BASE_URL}/execution/menu`, {
        withCredentials: true,
      });
	  console.log(data);

      const formatted = data.map((m) => {
        let url;

        if (m.menuName === "Daily Progress") {
          url = "daily-progress-by-project-level";
        } 
  	  else if (m.menuName === "Site Photos") {
  	    url = "site-photos-by-project-level";
  	  }		  
  	  
  	  else {
          url = m.menuName.toLowerCase().replace(/\s+/g, "-");
        }

        return {
          label: m.menuName,
          url: url,
          subItems:
            m.subMenus?.map((s) => ({
              label: s.subMenuName,
              url: s.subMenuName.toLowerCase().replace(/\s+/g, "-"),
            })) || [],
        };
      });

      setMenuItems(formatted);
      sessionStorage.setItem("menus", JSON.stringify(formatted));
    } catch (err) {
      console.error("Failed to load menus:", err);
    } finally {
      setLoadingMenus(false);
    }
  };



  if (userRole !== "Contractor") {
    fetchMenus();
  } else {
    setLoadingMenus(false);
  }
     
   }, []);

  // ------------------- ACTIVE MENU HIGHLIGHT -------------------
  const getActiveClass = (item) => {
    const pathParts = location.pathname.split("/");
    return pathParts.includes(item.url) ? styles.active : "";
  };

  const toggleSubMenu = (label) => {
    setOpenMenu(openMenu === label ? null : label);
  };

  const navigateToMenu = (url) => {
    navigate(`/${url}/${projectId}`);
    setOpenMenu(null);
  };


  // ------------------- CLOSE MENU ON OUTSIDE CLICK -------------------
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, []);

  useEffect(() => {
    if (title) setPageTitle(title);
  }, [title, setPageTitle]);

  useEffect(() => {
    setOpenMenu(null);
  }, [location.pathname]);

  const handleMainMenuClick = (item, index) => {
    if (!projectId) return;

    // first menu special case
    if (index === 0) {
      navigate(`/Works?project_id=${projectId}`);
    } else {
      navigate(`/${item.url}/${projectId}`);
    }

    setOpenMenu(null);
  };


  return (
    <>
	<div className={styles.topBar}>
	  <nav className={styles.dashboardMenu} ref={menuRef}>
	    <ul className={styles.menuList}>

	      {loadingMenus ? (
	        <li className={styles.menuLoading}>Loading menu...</li>
	      ) : (
	        menuItems.map((item, index) => {
	          const hasSubmenu = item.subItems?.length > 0;
	          const isOpen = openMenu === item.label;

	          return (
	            <li
	              key={item.label}
	              className={styles.menuItem}
	            >

				<div
          className={`${styles.menuButton} ${
            getActiveClass(item) ? styles.active : ""
          }`}
          onClick={() => {
            if (hasSubmenu) {
              toggleSubMenu(item.label);
            } else {
              handleMainMenuClick(item, index);
            }
          }}
        >
          <span>{item.label}</span>

          {hasSubmenu && (
            <ChevronDown
              size={13}
              className={`${styles.arrow} ${
                isOpen ? styles.rotate : ""
              }`}
            />
          )}
        </div>

	              {/* SUB MENU (FLOATING CARD STYLE) */}
	              {hasSubmenu && isOpen && (
	                <div className={styles.subMenuCard}>
	                  {item.subItems.map((sub) => (
	                    <div
	                      key={sub.label}
	                      className={styles.subMenuItem}
	                      onClick={(e) => {
	                        e.stopPropagation();
	                        navigateToMenu(sub.url);
	                      }}
	                    >
	                      {sub.label}
	                    </div>
	                  ))}
	                </div>
	              )}

	            </li>
	          );
	        })
	      )}

	    </ul>
	  </nav>
      </div>
	<div className={styles.containerFluid}>
      

      <div className={styles.container}>
        <h2>{title}</h2>
        {data && <p>Total Records: {data.length}</p>}
        {children}
      </div>
      </div>
    </>
  );
}
