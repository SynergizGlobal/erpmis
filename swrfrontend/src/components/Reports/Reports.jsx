import React, { useEffect, useRef, useState } from "react";
import { Link, Outlet, useNavigate, useLocation } from "react-router-dom";
import styles from "./Reports.module.css";
import { 
  ChevronRight, 
  FileText, 
  BarChart2, 
  TrendingUp, 
  AlertCircle, 
  Map, 
  Wrench 
} from "lucide-react";
import api from "../../api/axiosInstance";
import { API_BASE_URL } from "../../config";
import axios from "axios";

export default function Reports() {
  const menuRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();
  const issuesRef = useRef(null);
  const contractsRef = useRef(null);
  const progressReportRef = useRef(null);
  const [openMenu, setOpenMenu] = useState(null);

  const [openIssues, setOpenIssues] = useState(false);
  const [openContracts, setOpenContracts] = useState(false);
  const [openProgressReport, setOpenProgressReport] = useState(false);
  const [openLandAcquisition, setOpenLandAcquisition] = useState(false);

  const isSubRoute =
    !location.pathname.endsWith("/reports") &&
    !location.pathname.endsWith("/reports/");
	
	
	const [forms, setForms] = useState([]);

	useEffect(() => {
	  fetchForms();
	}, []);

	const fetchForms = async () => {
	  try {
	    const res = await api.get(`${API_BASE_URL}/forms/api/getReportForms`, {
	      withCredentials: true,
	    });
	    setForms(res.data);
	  } catch (err) {
	    console.error("Error fetching report forms:", err);
	  }
	};

  const handleIssuesClick = () => {
    setOpenIssues((prev) => !prev);
  };

  const handleContractsClick = () => {
    setOpenContracts((prev) => !prev);
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (issuesRef.current && !issuesRef.current.contains(event.target)) {
        setOpenIssues(false);
      }
      if (contractsRef.current && !contractsRef.current.contains(event.target)) {
        setOpenContracts(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const goTo = (path) => {
    setOpenIssues(false);
    setOpenContracts(false);
    setOpenLandAcquisition(false);
    navigate(path);
  };

  const handleTPCClick = async () => {
    setOpenProgressReport(false);
    try {
      const res = await axios.post(
        `${API_BASE_URL}/api/activities-export/tpc-status-report`,
        {},
        {
          responseType: "blob",
          withCredentials: true,
          headers: { "Content-Type": "application/json" },
        }
      );
      const disposition = res.headers["content-disposition"];
      let fileName = "TPC-Report.docx";
      if (disposition) {
        const match = disposition.match(/filename="(.+)"/);
        if (match) fileName = match[1];
      }
      const blob = new Blob([res.data]);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      a.click();
      window.URL.revokeObjectURL(url);
      setOpenProgressReport(false);
    } catch (err) {
      console.error("TPC report download failed", err);
    }
  };

  const handleSIPROnClick = async () => {
    setOpenProgressReport(false);
    try {
      const res = await axios.post(
        `${API_BASE_URL}/api/activities-export/station-improvements-report`,
        {},
        { responseType: "blob", withCredentials: true }
      );
      const disposition = res.headers["content-disposition"];
      let fileName = "Station-Improvements.docx";
      if (disposition) {
        const match = disposition.match(/filename="(.+)"/);
        if (match && match[1]) fileName = match[1];
      }
      const blob = new Blob([res.data]);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      setOpenProgressReport(false);
    } catch (err) {
      console.error("Report download failed", err);
    }
  };		

  const handleIssuesSummaryDownload = async () => {
      try {
        const response = await api.get(   
          `${API_BASE_URL}/api/issues-report/issues-summary-report/ALL`,  
          { responseType: "blob", withCredentials: true }
        );
      const blob = new Blob([response.data], {
        type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "Issues_Summary_Report.docx";
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error("Error downloading summary report", error);
    }
  };

  const handleContractorsDownload = async () => {
    try {
      const res = await api.post(
        "/contract-report/contractorslist",
        {},
        { responseType: "blob" }
      );
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = "List_of_Contractors_Report.docx";
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Contractors report download failed", err);
    }
  };
  
  const getIconForModule = (name) => {
    const lower = name.toLowerCase();
    if (lower.includes("contract-wise activities")) return <BarChart2 size={18} className={styles.cardIcon} />;
    if (lower.includes("contract")) return <FileText size={18} className={styles.cardIcon} />;
    if (lower.includes("progress report")) return <TrendingUp size={18} className={styles.cardIcon} />;
    if (lower.includes("issues")) return <AlertCircle size={18} className={styles.cardIcon} />;
    if (lower.includes("land acquisition")) return <Map size={18} className={styles.cardIcon} />;
    if (lower.includes("utility shifting")) return <Wrench size={18} className={styles.cardIcon} />;
    if (lower.includes("custom report")) return <Wrench size={18} className={styles.cardIcon} />;
    if (lower.includes("alert")) return <AlertCircle size={18} className={styles.cardIcon} />;
    return <FileText size={18} className={styles.cardIcon} />;
  };

  const handleFormNavigation = (formName, webFormUrl) => {
    const lower = formName.toLowerCase();
    if (lower.includes("contract-wise activities")) { goTo("/activitiesexportreport"); return; }
    if (lower.includes("land acquisition")) { goTo("/landacquisitionreport"); return; }
    if (lower.includes("custom report")) { goTo("/admin/custom-report"); return; }
    if (webFormUrl && webFormUrl.trim() !== "") { goTo(`/reports/${webFormUrl}`); return; }
    goTo(`/reports/${formName.toLowerCase().replace(/\s+/g, "-")}`);
  };

  const renderSubMenuItems = (formName, subMenus) => {
    const lower = formName.toLowerCase();

    if (lower.includes("contract")) {
      return (
        <div className={styles.subDropdown}>
          <div className={styles.menuItem}><Link to="/reports/contracts/2" onClick={() => setOpenMenu(null)}>Contract Detail</Link></div>
          <div className={styles.menuItem} ref={contractsRef}><Link to="#" onClick={(e) => { e.preventDefault(); setOpenMenu(null); handleContractorsDownload(); }}>List of Contractors</Link></div>
          <div className={styles.menuItem}><Link to="/reports/contracts/7" onClick={() => setOpenMenu(null)}>List of Contracts</Link></div>
          <div className={styles.menuItem}><Link to="/reports/contracts/8" onClick={() => setOpenMenu(null)}>BG/Insurance Report</Link></div>
          <div className={styles.menuItem}><Link to="/reports/contracts/9" onClick={() => setOpenMenu(null)}>Date of Completion Report</Link></div>
          <div className={styles.menuItem}><Link to="/reports/bg-contractual-letters" onClick={() => setOpenMenu(null)}>BG Contractual Letters</Link></div>
          <div className={styles.menuItem}><Link to="/reports/insurance-contractual-letters" onClick={() => setOpenMenu(null)}>Insurance Contractual Letters</Link></div>
          <div className={styles.menuItem}><Link to="/reports/doc-contractual-letters" onClick={() => setOpenMenu(null)}>Date of Completion Letters</Link></div>
        </div>
      );
    }

    if (lower.includes("progress report")) {
      return (
        <div className={styles.progSubDropdown}>
          <span className={styles.progMenuLink} onClick={() => { setOpenMenu(null); handleTPCClick(); }}>TCP</span>
          <span className={styles.progMenuLink} onClick={() => { setOpenMenu(null); handleSIPROnClick(); }}>Station Improvement Progress Report</span>
        </div>
      );
    }

	if (lower.includes("issues")) {
	  return (
	    <div className={styles.subDropdown}>
	      {subMenus.map((sub) => {
	        const subLower = sub.formName.toLowerCase();

	        if (subLower.includes("pending")) {
	          return (
	            <div className={styles.menuItem} key={sub.formId}>
	              <Link to="/pendingissuesreport" onClick={() => setOpenMenu(null)}>
	                {sub.formName}
	              </Link>
	            </div>
	          );
	        }

	        if (subLower.includes("summary")) {
	          return (
	            <div className={styles.menuItem} key={sub.formId}>
	              <Link to="#" onClick={(e) => { 
	                e.preventDefault(); 
	                handleIssuesSummaryDownload(); 
	                setOpenMenu(null); 
	              }}>
	                {sub.formName}
	              </Link>
	            </div>
	          );
	        }

	        if (subLower.includes("details")) {
	          return (
	            <div className={styles.menuItem} key={sub.formId}>
	              <Link to="/issuesdetailsreport" onClick={() => setOpenMenu(null)}>
	                {sub.formName}
	              </Link>
	            </div>
	          );
	        }

	        // default
	        return (
	          <div className={styles.menuItem} key={sub.formId}>
	            <Link to={`/reports/${sub.webFormUrl || subLower.replace(/\s+/g, "-")}`} onClick={() => setOpenMenu(null)}>
	              {sub.formName}
	            </Link>
	          </div>
	        );
	      })}
	    </div>
	  );
	}

	if (lower.includes("utility shifting")) {
	  return (
	    <div className={styles.subDropdown}>
	      {subMenus.map((sub) => (
	        <div className={styles.menuItem} key={sub.formId}>
	          <Link to="/utility-report" onClick={() => setOpenMenu(null)}>
	            {sub.formName}
	          </Link>
	        </div>
	      ))}
	    </div>
	  );
	}

    return (
      <div className={styles.subDropdown}>
        {subMenus.map((sub) => (
          <div className={styles.menuItem} key={sub.formId}>
            <Link to={`/reports/${sub.webFormUrl || sub.formName.toLowerCase().replace(/\s+/g, "-")}`} onClick={() => setOpenMenu(null)}>
              {sub.formName}
            </Link>
          </div>
        ))}
      </div>
    );
  };
  

  return (
    <div
      className={`${styles.adminsContainer} ${isSubRoute ? styles.noStyle : ""}`}
      ref={menuRef}
    >
      {!isSubRoute && (
        <div className={styles.adminMenuListInner}>
		<div className={styles.adminMenuList}>
		  {forms.map((form) => {
		    const icon = getIconForModule(form.formName);
		    const lower = form.formName.toLowerCase();
		    const hasSubMenu =
		      form.formsSubMenu?.length > 0 ||
		      lower.includes("contracts") ||
		      lower.includes("progress report") ||
		      lower.includes("issues");
		      lower.includes("utility shifting");

		    return (
		      <div className={styles.card} key={form.formId}>
		        <div
		          className={styles.cardHeader}
		          onClick={() =>
		            hasSubMenu
		              ? setOpenMenu(openMenu === form.formId ? null : form.formId)
		              : handleFormNavigation(form.formName, form.webFormUrl)
		          }
		        >
		          {icon}
		          <span>{form.formName}</span>
		          {hasSubMenu && (
		            <ChevronRight
		              size={16}
		              className={`${styles.arrow} ${openMenu === form.formId ? styles.arrowOpen : ""}`}
		            />
		          )}
		        </div>
		        {openMenu === form.formId &&
		          renderSubMenuItems(form.formName, form.formsSubMenu || [])}
		      </div>
		    );
		  })}

		  {/* Custom Report — hardcoded since not in DB */}
		  <div className={styles.card}>
		    <div className={styles.cardHeader} onClick={() => goTo("/admin/custom-report")}>
		      <Wrench size={18} className={styles.cardIcon} />
		      <span>Custom Report</span>
		    </div>
		  </div>
		</div>
        </div>
      )}
      <Outlet />
    </div>
  );
}