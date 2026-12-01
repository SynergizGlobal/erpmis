import React, { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ChevronDown } from "react-feather";
import styles from "./WorkOverviewDashboard.module.css";
import { usePageTitle } from "../../context/PageTitleContext";
import { API_BASE_URL } from "../../config";

export default function SitePhotos() {
	const location = useLocation();
	const navigate = useNavigate();
	const menuRef = useRef(null);

	const searchParams = new URLSearchParams(location.search);
	const projectId = searchParams.get("project_id");
	const contractId = searchParams.get("contract_id");
	const structureType = searchParams.get("structure_type");
	const from = searchParams.get("from");
	const to = searchParams.get("to");

	const { setPageTitle } = usePageTitle();

	const [openMenu, setOpenMenu] = useState(null);
	const [activeItem, setActiveItem] = useState("Execution Overview");

	const [projectName, setProjectName] = useState("");
	const [contractName, setContractName] = useState("");
	const [contractorName, setContractorName] = useState("");
	
	useEffect(() => {
	  if (!projectId || !contractId) return;

	  fetch(
	    `${API_BASE_URL}/execution/project-contract-info?projectId=${projectId}&contractId=${contractId}`
	  )
	    .then((res) => res.json())
	    .then((data) => {
	      setProjectName(data.projectName || "");
	      setContractName(data.contractName || "");
		  setContractorName(data.contractorName || "");
	    })
	    .catch(console.error);
	}, [projectId, contractId]);

	useEffect(() => {
	  if (projectName && contractName) {
	   setPageTitle(`${projectName} - ${contractName}- ${contractorName}`);
	  }
	}, [projectName, contractName, setPageTitle]);	
	
	const menuItems = [
	    {
	      label: "Execution Overview",
	      path: "execution-overview-dashboard",
	      urllink:
	        "/views/Civilworks3/Civilworks?:showAppBanner=false&:display_count=n&:showVizHome=n&:origin=viz_share_link&:toolbar=no&:tabs=no",
	    },
	    {
	      label: "Contract Overview",
	      path: "contract-overview-dashboard",
	      urllink:
		  "/views/Contract_engineering/2_EngineeringExe?:showAppBanner=false&:display_count=n&:showVizHome=n&:origin=viz_share_link&:toolbar=no&:tabs=no",
	    },
	    {
	      label: "Progress Table",
	      path: "progress-table-dashboard",
	      urllink:
	        "/views/Progress_table_new_contract_level/structuretype?:showAppBanner=false&:display_count=n&:showVizHome=n&:origin=viz_share_link&:toolbar=no&:tabs=no",
	    },
	    {
	      label: "Timeline Schedule",
	      path: "timeline-schedule-dashboard",
	      urllink:
	        "/views/Timelineshedule-WORKS_17667291338900/Contractleveldash?:showAppBanner=false&:display_count=n&:showVizHome=n&:origin=viz_share_link&:toolbar=no&:tabs=no",
	    },
	    {
	      label: "Issues",
	      path: "issues-overview-dashboard",
	      urllink:
	        "/views/issue_overview_17665490518840/Issuesoverview?:showAppBanner=false&:display_count=n&:showVizHome=n&:origin=viz_share_link&:toolbar=no&:tabs=no",
	    },
	    {
	      label: "Monthwise Progress",
	      path: "monthwise-progress-dashboard",
	      urllink:
	        "/views/MonthwiseProgress_17665495233480/Dashboard1?:showAppBanner=false&:display_count=n&:showVizHome=n&:origin=viz_share_link&:toolbar=no&:tabs=no",
	    },
	    {
	      label: "Monthwise Plan",
	      path: "monthwise-plan-dashboard",
	      urllink:
		  "/views/MonthlyPlanned/Dashboard1?:showAppBanner=false&:display_count=n&:showVizHome=n&:origin=viz_share_link&:toolbar=no&:tabs=no",
	    },
	    {
	      label: "Daily Progress",
	      path: "daily-progress-dashboard",
	      urllink:
	        "/views/DailyProgress_17665488107090/DailyProgressoverview?:showAppBanner=false&:display_count=n&:showVizHome=n&:origin=viz_share_link&:toolbar=no&:tabs=no",
	    },
	    {
	      label: "GIS Map",
	      path: "gis-map-dashboard",
	      urllink:
		  "/views/gismap/GISMAP?:showAppBanner=false&:display_count=n&:showVizHome=n&:origin=viz_share_link&:toolbar=no&:tabs=no",
	    },
	    {
	      label: "Site Photos",
	      path: "site-photos-dashboard",
	      urllink: "", // no Tableau link provided
	    },
		{
		  label: "Execution Strip Chart",
		  path: "execution-overview-dashboard-contractlevel",
		  urllink:
		    "/views/Execution_Stripchart_contract_level/EngineeringStripChart?:showAppBanner=false&:display_count=n&:showVizHome=n&:origin=viz_share_link&:toolbar=no&:tabs=no",
		 }	
	];
	
	const navigateToPage = (path, label) => {
	  setActiveItem(label);

	  navigate(
	    `../${path}?project_id=${projectId}&contract_id=${contractId}` +
	      (structureType ? `&structure_type=${structureType}` : "") +
	      (from ? `&from=${from}` : "") +
	      (to ? `&to=${to}` : "")
	  );
	};
	

  return (
	<nav className={styles.dashboardMenu} ref={menuRef}>
	  <ul className={styles.menuList}>
	    {menuItems.map((item) => (
	      <li
	        key={item.label}
	        className={`${styles.menuItem} ${
	          activeItem === item.label ? styles.active : ""
	        }`}
	        onClick={() => navigateToPage(item.path, item.label)}
	      >
	        <div className={styles.menuLabel}>
	          <span>{item.label}</span>
	          <ChevronDown size={14} style={{ opacity: 0 }} />
	        </div>
	      </li>
	    ))}
	  </ul>
	</nav>
  );
}
