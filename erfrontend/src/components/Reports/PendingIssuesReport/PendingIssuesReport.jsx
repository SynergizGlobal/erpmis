import React, { useContext, useEffect, useState } from "react";
import { RefreshContext } from "../../../context/RefreshContext";
import Select from "react-select";
import styles from "./PendingIssuesReport.module.css";
import api from "../../../api/axiosInstance";
import { Outlet, useLocation } from "react-router-dom";
import { API_BASE_URL } from "../../../config";

export default function PendingIssuesReport() {
	const { refresh } = useContext(RefreshContext);
	const location = useLocation();

	const [search, setSearch] = useState("");
	const [page, setPage] = useState(1);

	const [hodOptions, setHodOptions] = useState([]);
	const [contractOptions, setContractOptions] = useState([]);

	const [filters, setFilters] = useState({
		hod: "",
		contract: "",
	});

	/* =========================
	   CLEAR FILTERS
	========================== */
	const handleClearFilters = () => {
		setFilters({
			hod: "",
			contract: "",
		});
		setSearch("");
		setPage(1);
	};

	/* =========================
	   LOAD DROPDOWN DATA
	========================== */
	useEffect(() => {
		loadFilters();
	}, []);

	const loadFilters = async () => {
		try {
			const hodRes = await api.post(
				`${API_BASE_URL}/api/issues-report/getHodList`,
				{},
				{ withCredentials: true }
			);

			setHodOptions(
				(hodRes.data || []).map(h => ({
					value: h.hod_user_id_fk,
					label: h.hod_name
				}))
			);

			// Initially load all contracts
			const contractRes = await api.post(
				`${API_BASE_URL}/api/issues-report/getContractList`,
				{},
				{ withCredentials: true }
			);

			setContractOptions(
				(contractRes.data || []).map(c => ({
					value: c.contract_id,
					label: c.contract_short_name
						? `${c.contract_short_name} - ${c.contract_name}`
						: c.contract_name
				}))
			);

		} catch (err) {
			console.error("Error loading filters", err);
		}
	};

	const handleHodChange = async (opt) => {
		const hodId = opt?.value || "";

		setFilters(prev => ({
			...prev,
			hod: hodId,
			contract: ""
		}));

		setContractOptions([]);
		setPage(1);

		try {
			const contractRes = await api.post(
				`${API_BASE_URL}/api/issues-report/getContractList`,
				{
					hod_user_id_fk: hodId
				},
				{ withCredentials: true }
			);

			setContractOptions(
				(contractRes.data || []).map(c => ({
					value: c.contract_id,
					label: c.contract_short_name
						? `${c.contract_short_name} - ${c.contract_name}`
						: c.contract_name
				}))
			);

		} catch (err) {
			console.error("Error loading HOD-based contracts", err);
			setContractOptions([]);
		}
	};

	/* =========================
	   GENERATE REPORT
	========================== */
	const handleGenerateReport = async () => {
		try {
			const response = await api.post(
				"/api/issues-report/generate-pending",
				{
					hod_user_id_fk: filters.hod,
					contract_id_fk: filters.contract
				},
				{
					responseType: "blob"
				}
			);

			const url = window.URL.createObjectURL(
				new Blob([response.data])
			);

			const link = document.createElement("a");
			link.href = url;
			link.setAttribute("download", "Pending_Issues_Report.docx");
			document.body.appendChild(link);
			link.click();
			link.remove();

		} catch (error) {
			console.error("Report generation failed", error);
		}
	};

	/* const handleGeneratePdf = async () => {
	   try {
		 const response = await api.post(
		   "/api/issues-report/generate-pending-pdf",
		   {
			 hod_user_id_fk: filters.hod,
			 contract_id_fk: filters.contract
		   },
		   {
			 responseType: "blob"
		   }
		 );
   
		 const url = window.URL.createObjectURL(
		   new Blob([response.data])
		 );
   
		 const link = document.createElement("a");
		 link.href = url;
		 link.setAttribute("download", "Pending_Issues_Report.pdf");
		 document.body.appendChild(link);
		 link.click();
		 link.remove();
   
	   } catch (error) {
		 console.error("PDF generation failed", error);
	   }
	 };*/
	/* =========================
	   RENDER
	========================== */
	return (
		<div className={styles.container}>
			{/* Top Bar */}
			<div className="pageHeading">
				<h2>Pending Issues Report</h2>
				<div className="rightBtns">&nbsp;</div>
			</div>

			<div className="innerPage">
				<div className="form-row">
					{/* HOD */}
					<div className="form-field">
						<label className={styles.label}>HOD</label>
						<Select
							options={hodOptions}
							value={hodOptions.find(o => o.value === filters.hod) || null}
							onChange={handleHodChange}
							placeholder="Select HOD"
							className={styles.filterOptions}
							isClearable
						/>
					</div>

					{/* Contract */}
					<div className="form-field">
						<label className={styles.label}>Contract</label>
						<Select
							options={contractOptions}
							value={contractOptions.find((o) => o.value === filters.contract) || null}
							onChange={(opt) =>
								setFilters({ ...filters, contract: opt.value })
							}
							placeholder="Select Contract"
							className={styles.filterOptions}
						/>
					</div>
				</div>

				{/* BUTTON ROW */}
				<div className="form-action-btns">
					<button
						className="btn btn-2 btn-primary"
						onClick={handleClearFilters}
					>
						Clear Filters
					</button>

					<button
						className="btn btn-2 btn-primary"
						onClick={handleGenerateReport}
					>
						Generate Report
					</button>
					{/* <button
		    className="btn btn-secondary"
		    onClick={handleGeneratePdf}
		  >
		    Generate PDF
		  </button>*/}
				</div>
			</div>

			<Outlet />
		</div>
	);
}