
import React, { useEffect, useState } from "react";
import { API_BASE_URL } from "../../../config";
import "./EpcBillBank.css";

export default function EpcBillBank() {

	const [projects, setProjects] = useState([]);
	const [contracts, setContracts] = useState([]);
	const [projectId, setProjectId] = useState("");
	const [contractId, setContractId] = useState("");
	const [contractShortName, setContractShortName] = useState("");
	const [file, setFile] = useState(null);
	const [bills, setBills] = useState([]);
	const [loading, setLoading] = useState(false);
	const [uploadResult, setUploadResult] = useState(null);
	const [editing, setEditing] = useState(null);
	const [searchText, setSearchText] = useState("");
	const [successMessage, setSuccessMessage] = useState("");
	const [currentPage, setCurrentPage] = useState(1);
	const [pageSize, setPageSize] = useState(10);

	useEffect(() => {
		fetchProjects();
	}, []);

	// Common response handler
	const handleResponse = async (response) => {
		const contentType = response.headers.get("content-type");

		let data;

		if (contentType && contentType.includes("application/json")) {
			data = await response.json();
		} else {
			data = await response.text();
		}

		if (!response.ok) {
			const message =
				typeof data === "object"
					? data?.message || data?.error
					: data;

			throw new Error(
				message || `Request failed with status ${response.status}`
			);
		}

		return data;
	};

	// Fetch Projects
	const fetchProjects = async () => {
		try {
			const response = await fetch(
				`${API_BASE_URL}/contract/ajax/getProjectsFilterListInContract`,
				{
					method: "GET",
					credentials: "include"
				}
			);

			const data = await handleResponse(response);

			const projectList = Array.isArray(data)
				? data
				: data?.data || data?.projects || [];

			setProjects(projectList);

		} catch (err) {
			console.error("Projects load failed:", err);
			setProjects([]);
		}
	};

	// Fetch Contracts based on selected Project
	const fetchContracts = async (selectedProject) => {

		setContracts([]);
		setContractId("");
		setContractShortName("");

		if (!selectedProject) return;

		try {
			const params = new URLSearchParams();
			params.append("project_id_fk", selectedProject);

			const response = await fetch(
				`${API_BASE_URL}/contract/ajax/getContracts`,
				{
					method: "POST",
					credentials: "include",
					headers: {
						"Content-Type": "application/x-www-form-urlencoded"
					},
					body: params.toString()
				}
			);

			const data = await handleResponse(response);

			console.log("Selected Project ID:", selectedProject);
			console.log("Contracts API Response:", data);

			const contractList = Array.isArray(data)
				? data
				: data?.data || data?.contracts || [];

			setContracts(contractList);

		} catch (err) {
			console.error("Contracts load failed:", err);
			setContracts([]);
			alert(err.message || "Unable to load contracts");
		}
	};

	// Project selection
	const handleProjectChange = (e) => {
		const selectedProjectId = e.target.value;

		setProjectId(selectedProjectId);
		setContractId("");
		setContractShortName("");
		setContracts([]);

		fetchContracts(selectedProjectId);
	};

	// Get Project ID
	const getProjectId = (p) =>
		p.projectId ??
		p.project_id ??
		p.project_id_fk ??
		p.id;

	// Get Project Name
	const getProjectName = (p) =>
		p.projectName ??
		p.project_name ??
		p.name;

	// Get Contract ID
	const getContractId = (c) =>
		c.contractId ??
		c.contract_id ??
		c.contract_id_fk ??
		c.id;

	// Get Contract Short Name
	const getContractShortName = (c) =>
		c.contractShortName ??
		c.contract_short_name ??
		c.contract_shortname ??
		c.shortName ??
		c.short_name;

	// Contract selection
	const handleContractChange = (id) => {

		setContractId(id);

		const selected = contracts.find(
			(c) => String(getContractId(c)) === String(id)
		);

		setContractShortName(
			selected ? getContractShortName(selected) || "" : ""
		);

		console.log("Selected Contract:", selected);
		console.log("Contract ID:", id);
	};

	// Fetch EPC Bills
	const fetchBills = async () => {
		setLoading(true);

		try {
			const params = new URLSearchParams();

			if (projectId) {
				params.append("projectId", projectId);
			}

			if (contractId) {
				params.append("contractId", contractId);
			}

			const queryString = params.toString();

			const url = queryString
				? `${API_BASE_URL}/api/epc-bill-bank?${queryString}`
				: `${API_BASE_URL}/api/epc-bill-bank`;

			const response = await fetch(url, {
				method: "GET",
				credentials: "include"
			});

			const data = await handleResponse(response);

			console.log("EPC Bills API response:", data);

			setBills(Array.isArray(data) ? data : []);

		} catch (err) {
			console.error("Bills load failed:", err);

			alert(err.message || "Unable to load EPC Bill Bank records");

			setBills([]);
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => {
		fetchBills();
	}, [projectId, contractId]);

	// Upload Excel
	const handleUpload = async () => {

		if (!projectId || !contractId || !contractShortName || !file) {
			alert("Select Project, Contract and Excel file.");
			return;
		}

		const fd = new FormData();

		fd.append("projectId", projectId);
		fd.append("contractId", contractId);
		fd.append("contractShortName", contractShortName);
		fd.append("file", file);

		setLoading(true);
		setSuccessMessage("");

		try {
			const response = await fetch(
				`${API_BASE_URL}/api/epc-bill-bank/import`,
				{
					method: "POST",
					credentials: "include",
					body: fd
				}
			);

			const data = await handleResponse(response);

			console.log("Excel upload result:", data);

			setUploadResult(data);
			setSuccessMessage("Excel uploaded successfully!");

			setTimeout(() => {
				setSuccessMessage("");
			}, 30000);

			setFile(null);

			const fileInput = document.getElementById("epcExcelFile");
			if (fileInput) {
				fileInput.value = "";
			}

			await fetchBills();

		} catch (err) {
			console.error("Excel upload failed:", err);
			alert(err.message || "Excel upload failed");
		} finally {
			setLoading(false);
		}
	};

	// Convert API date into yyyy-MM-dd
	const normalizeDate = (value) => {

		if (!value) return "";

		// LocalDate returned as [year, month, day]
		if (Array.isArray(value)) {
			const [year, month, day] = value;

			return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
		}

		const date = String(value).trim();

		// yyyy-MM-dd or ISO date-time
		if (/^\d{4}-\d{2}-\d{2}/.test(date)) {
			return date.substring(0, 10);
		}

		// dd/MM/yyyy
		const slashMatch = date.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);

		if (slashMatch) {
			return `${slashMatch[3]}-${String(slashMatch[2]).padStart(2, "0")}-${String(slashMatch[1]).padStart(2, "0")}`;
		}

		// dd-MM-yyyy
		const dashMatch = date.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);

		if (dashMatch) {
			return `${dashMatch[3]}-${String(dashMatch[2]).padStart(2, "0")}-${String(dashMatch[1]).padStart(2, "0")}`;
		}

		return "";
	};

	// Display date as dd/MM/yyyy
	const formatDate = (value) => {

		const date = normalizeDate(value);

		if (!date) return "";

		const [year, month, day] = date.split("-");

		return `${day}/${month}/${year}`;
	};

	// Open Edit Modal with all existing values
	const handleEdit = (bill) => {

		setEditing({
			...bill,
			billDate: normalizeDate(bill.billDate),
			co6Date: normalizeDate(bill.co6Date),
			paidDate: normalizeDate(bill.paidDate),
			returnDate: normalizeDate(bill.returnDate),
			paidAmount: bill.paidAmount ?? ""
		});
	};

	// Update Bill


	const handleSave = async () => {
		if (!editing) return;

		try {
			const requestData = {
				co6Number: editing.co6Number || null,
				co6Date: editing.co6Date || null,
				paidAmount: editing.paidAmount === "" ? null : editing.paidAmount,
				paidDate: editing.paidDate || null,
				returnReason: editing.returnReason || null,
				returnDate: editing.returnDate || null
			};

			const response = await fetch(
				`${API_BASE_URL}/api/epc-bill-bank/${editing.id}`,
				{
					method: "PUT",
					credentials: "include",
					headers: {
						"Content-Type": "application/json"
					},
					body: JSON.stringify(requestData)
				}
			);

			const data = await handleResponse(response);

			alert("EPC Bill updated successfully!");

			setEditing(null);
			await fetchBills();

		} catch (err) {
			console.error("Update failed:", err);
			alert(err.message || "Failed to update EPC Bill");
		}
	};

	// Update edit field
	const updateField = (field, value) => {
		setEditing((prev) => ({
			...prev,
			[field]: value
		}));
	};

	// Search across bill fields
	const filteredBills = bills.filter((bill) => {

		const search = searchText.trim().toLowerCase();

		if (!search) return true;

		const searchableFields = [
			bill.projectName,
			bill.contractShortName,
			bill.billNo,
			bill.billType,
			bill.ipcNo,
			bill.ipcPeriod,
			bill.loaNo,
			bill.agreementNo,
			bill.workName,
			bill.currentStage,
			bill.certifiedBy,
			bill.co6Number,
			bill.paidAmount,
			bill.processingMode,
			bill.returnReason
		];

		return searchableFields.some((field) =>
			String(field ?? "").toLowerCase().includes(search)
		);
	});

	// Pagination
	const totalPages = Math.max(
		1,
		Math.ceil(filteredBills.length / pageSize)
	);

	const startIndex = (currentPage - 1) * pageSize;

	const paginatedBills = filteredBills.slice(
		startIndex,
		startIndex + pageSize
	);

	// Reset pagination when search or filters change
	useEffect(() => {
		setCurrentPage(1);
	}, [searchText, projectId, contractId, pageSize]);

	// Keep current page valid
	useEffect(() => {
		if (currentPage > totalPages) {
			setCurrentPage(totalPages);
		}
	}, [currentPage, totalPages]);

	// Clear Filters
	const clearFilters = () => {
		setProjectId("");
		setContractId("");
		setContractShortName("");
		setContracts([]);
		setUploadResult(null);
		setFile(null);

		const fileInput = document.getElementById("epcExcelFile");

		if (fileInput) {
			fileInput.value = "";
		}
	};

	return (
		<div className="epcBillBankPage">

			<h2>EPC Bill Bank</h2>

			{/* Project / Contract / Excel Upload */}
			<div className="epcUploadPanel">

				<div className="epcField">
					<label>Project Name</label>

					<select
						value={projectId}
						onChange={handleProjectChange}
					>
						<option value="">Select Project</option>

						{projects.map((p) => (
							<option
								key={getProjectId(p)}
								value={getProjectId(p)}
							>
								{getProjectName(p)}
							</option>
						))}
					</select>
				</div>

				<div className="epcField">
					<label>Contract Short Name</label>

					<select
						value={contractId}
						onChange={(e) =>
							handleContractChange(e.target.value)
						}
						disabled={!projectId}
					>
						<option value="">Select Contract</option>

						{contracts.map((c) => (
							<option
								key={getContractId(c)}
								value={getContractId(c)}
							>
								{getContractShortName(c)}
							</option>
						))}
					</select>
				</div>

				<div className="epcField epcExcelField">
					<label>Upload Monthly Excel</label>

					<input
						id="epcExcelFile"
						type="file"
						accept=".xlsx,.xls"
						onChange={(e) =>
							setFile(e.target.files?.[0] || null)
						}
					/>
				</div>

				<button
					type="button"
					onClick={handleUpload}
					disabled={
						!projectId ||
						!contractId ||
						!file ||
						loading
					}
				>
					{loading ? "Processing..." : "Upload Excel"}
				</button>

			</div>

			{/* Table Top Bar */}
			<div className="epcTableTopBar">

				<div className="epcEntriesControl">
					<label>Show</label>

					<select
						value={pageSize}
						onChange={(e) => setPageSize(Number(e.target.value))}
					>
						<option value={10}>10</option>
						<option value={25}>25</option>
						<option value={50}>50</option>
						<option value={100}>100</option>
					</select>

					<label>entries</label>
				</div>

				<div className="epcSearchActions">

					<div className="epcSearchField">
						<label>Search:</label>

						<div className="epcSearchInputWrapper">
							<input
								type="text"
								placeholder="Search EPC Bills..."
								value={searchText}
								onChange={(e) => setSearchText(e.target.value)}
							/>

							{searchText && (
								<button
									type="button"
									className="epcSearchCancel"
									onClick={() => setSearchText("")}
									title="Clear search"
								>
									×
								</button>
							)}
						</div>
					</div>

					<button
						type="button"
						className="epcClearFiltersBtn"
						onClick={clearFilters}
					>
						Clear Filters
					</button>

				</div>
			</div>

			{/* Upload Summary - kept commented */}
			{/* 
            {uploadResult && (
                <div className="epcUploadSummary">
                    <h3>Upload Summary</h3>
                    <p>Total Rows: {uploadResult.totalRows}</p>
                    <p>New Bills Added: {uploadResult.inserted}</p>
                    <p>Duplicate Bills Skipped: {uploadResult.skippedDuplicates}</p>
                    <p>Invalid Rows: {uploadResult.invalidRows}</p>
                </div>
            )}
            */}

			{successMessage && (
				<div className="epcSuccessMessage">
					{successMessage}
				</div>
			)}

			{/* Bill Records Table */}
			<div className="epcTableWrapper">

				<table className="epcBillTable">

					<thead>
						<tr>
							<th>Project Name</th>
							<th>Contract Short Name</th>
							<th>Bill No</th>
							<th>Bill Date</th>
							<th>Bill Type</th>
							<th>IPC No</th>
							<th>IPC Period</th>
							<th>LOA No</th>
							<th>Agreement No</th>
							<th>Current Stage</th>
							<th>Certified By</th>
							<th>CO6 No</th>
							<th>CO6 Date</th>
							<th>Paid Amount</th>
							<th>Paid Date</th>
							<th>Return Reason</th>
							<th>Return Date</th>
							<th>Mode</th>
							<th>Edit</th>
						</tr>
					</thead>

					<tbody>

						{paginatedBills.map((bill) => (
							<tr key={bill.id}>
								<td>{bill.projectName || bill.projectId || "-"}</td>
								<td>{bill.contractShortName || "-"}</td>
								<td>{bill.billNo}</td>
								<td>{formatDate(bill.billDate)}</td>
								<td>{bill.billType}</td>
								<td>{bill.ipcNo}</td>
								<td>{bill.ipcPeriod}</td>
								<td>{bill.loaNo}</td>
								<td>{bill.agreementNo}</td>
								<td>{bill.currentStage}</td>
								<td>{bill.certifiedBy}</td>
								<td>{bill.co6Number}</td>
								<td>{formatDate(bill.co6Date)}</td>
								<td>{bill.paidAmount}</td>
								<td>{formatDate(bill.paidDate)}</td>
								<td>{bill.returnReason}</td>
								<td>{formatDate(bill.returnDate)}</td>
								<td>{bill.processingMode}</td>

								<td>
									<button
										type="button"
										onClick={() => handleEdit(bill)}
									>
										Edit
									</button>
								</td>
							</tr>
						))}

						{filteredBills.length === 0 && (
							<tr>
								<td colSpan="19">
									{loading
										? "Loading records..."
										: bills.length === 0
											? "No EPC Bill records available"
											: "No records match your search or filters"}
								</td>
							</tr>
						)}

					</tbody>
				</table>
			</div>

			{/* Pagination */}
			<div className="epcPagination">

				<div className="epcPaginationInfo">
					Showing {filteredBills.length === 0 ? 0 : startIndex + 1}
					{" to "}
					{Math.min(startIndex + pageSize, filteredBills.length)}
					{" of "}
					{filteredBills.length} entries
				</div>

				<div className="epcPaginationControls">

					<button
						type="button"
						onClick={() => setCurrentPage(prev => prev - 1)}
						disabled={currentPage === 1}
					>
						Previous
					</button>

					<span className="epcPageNumber">
						Page {currentPage} of {totalPages}
					</span>

					<button
						type="button"
						onClick={() => setCurrentPage(prev => prev + 1)}
						disabled={currentPage >= totalPages}
					>
						Next
					</button>

				</div>
			</div>

			{/* Edit Modal */}
			{editing && (
				<div className="epcModalOverlay">

					<div className="epcEditModal">

						<h3>Edit EPC Bill</h3>

						<p>
							<b>Bill No:</b> {editing.billNo}
						</p>

						<label>CO6 Number</label>
						<input
							type="text"
							value={editing.co6Number || ""}
							onChange={(e) => updateField("co6Number", e.target.value)}
						/>

						<label>CO6 Date</label>
						<input
							type="date"
							value={normalizeDate(editing.co6Date)}
							onChange={(e) => updateField("co6Date", e.target.value)}
						/>

						<label>Paid Amount</label>
						<input
							type="number"
							step="any"
							value={editing.paidAmount ?? ""}
							onChange={(e) => updateField("paidAmount", e.target.value)}
						/>

						<label>Paid Date</label>
						<input
							type="date"
							value={normalizeDate(editing.paidDate)}
							onChange={(e) => updateField("paidDate", e.target.value)}
						/>

						<label>Return Reason</label>
						<textarea
							value={editing.returnReason || ""}
							onChange={(e) => updateField("returnReason", e.target.value)}
						/>

						<label>Return Date</label>
						<input
							type="date"
							value={normalizeDate(editing.returnDate)}
							onChange={(e) => updateField("returnDate", e.target.value)}
						/>
						<div className="epcModalActions">

							<button
								type="button"
								onClick={handleSave}
							>
								Save Changes
							</button>

							<button
								type="button"
								onClick={() => setEditing(null)}
							>
								Cancel
							</button>

						</div>

					</div>
				</div>
			)}

		</div>
	);
}
