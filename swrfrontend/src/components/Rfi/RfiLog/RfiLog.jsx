import React, { useMemo, useState, useEffect, useRef } from 'react';
import { useTable, usePagination } from 'react-table';
import ReactDOM from 'react-dom';
import './RfiLog.css';
import Select from "react-select";
import { API_BASE_URL } from "../../../config";

const DropdownMenu = ({ anchorRef, children }) => {
	const [coords, setCoords] = useState(null);



	useEffect(() => {
		if (anchorRef.current) {
			const rect = anchorRef.current.getBoundingClientRect();
			setCoords({
				top: rect.bottom + window.scrollY,
				left: rect.right - 150 + window.scrollX,
			});
		}
	}, [anchorRef]);

	if (!coords) return null;

	return ReactDOM.createPortal(
		<div className="drop-down-menu" style={{ position: 'absolute', top: coords.top, left: coords.left }}>
			{children}
		</div>,
		document.getElementById('dropdown-portal')
	);
};

const RfiLog = () => {
	const [data, setData] = useState([]);
	const [loading, setLoading] = useState(true);
	const [selectedRfi, setSelectedRfi] = useState(null);
	const [assignedPersons, setAssignedPersons] = useState({});
	const [showPopup, setShowPopup] = useState(false);
	const [openDropdownRow, setOpenDropdownRow] = useState(null);
	const buttonRefs = useRef({});
	const [selectedPerson, setSelectedPerson] = useState('');
	const [engineerOptions, setEngineerOptions] = useState([]);

	const [isDataLoading, setIsDataLoading] = useState(false);
	const fetchRfis = async () => {
		try {
			setLoading(true);
			setIsDataLoading(true);

			const response = await fetch(
				`${API_BASE_URL}/rfi/rfi-details?requestedFormName=RfiLog`,
				{
					method: "GET",
					headers: {
						"Content-Type": "application/json",
					},
					credentials: "include",
				}
			);

			if (!response.ok) {
				throw new Error(`HTTP error! status: ${response.status}`);
			}

			const result = await response.json();

			const formatted = result.map(item => ({
				id: item.id,
				rfiId: item.rfi_Id,
				project: item.project,
				projectName: item.projectName || item.project,
				contractName: item.contractName,
				structure: item.structure,
				element: item.element,
				activity: item.activity,
				assignedPersonClient: item.assignedPersonClient,
				nameOfRepresentative: item.nameOfRepresentative,
				dateOfSubmission: item.dateOfSubmission,
				dateOfInspection: item.dateOfInspection,
				timeOfInspection: item.timeOfInspection,
				contractorSubmittedOn: item.contractorSubmittedOn,
				status: item.status,
				contractId: item.contractId,
			}));

			setData(formatted);

		} catch (error) {
			console.error("Failed to fetch RFI data:", error);
			setData([]);
		} finally {
			setLoading(false);
			setIsDataLoading(false);
		}
	};
	
	
	useEffect(() => {
		fetchRfis();
	}, []);
	
	// ======================= FILTER STATES =======================

	const [projectOptions, setProjectOptions] = useState([]);
	const [contractOptions, setContractOptions] = useState([]);

	const [searchText, setSearchText] = useState("");

	const [formState, setFormState] = useState({
		project: "",
		contract: ""
	});

	// ======================= FILTER APIS =======================

	const loadProjects = async (contract = "") => {
		try {

			const response = await fetch(
				`${API_BASE_URL}/rfi/filter-project?contract=${encodeURIComponent(contract)}&requestedFormName=RfiLog`,
				{
					credentials: "include"
				}
			);

			const result = await response.json();

			setProjectOptions(
				(result || []).map(item => ({
					value: item,
					label: item
				}))
			);

		} catch (error) {
			console.error("Error loading projects:", error);
		}
	};

	const loadContracts = async (project = "") => {
		try {

			const response = await fetch(
				`${API_BASE_URL}/rfi/filter-contract?project=${encodeURIComponent(project)}&requestedFormName=RfiLog`,
				{
					credentials: "include"
				}
			);

			const result = await response.json();

			setContractOptions(
				(result || []).map(item => ({
					value: item,
					label: item
				}))
			);

		} catch (error) {
			console.error("Error loading contracts:", error);
		}
	};

	useEffect(() => {
		loadProjects();
		loadContracts();
	}, []);

	// ======================= CLEAR FILTER =======================

	const handleClearFilters = async () => {

		setFormState({
			project: "",
			contract: ""
		});

		setSearchText("");

		await loadProjects();
		await loadContracts();

		gotoPage(0);
	};

	// ======================= FILTER DATA =======================

	const filteredData = useMemo(() => {

		return data.filter(item => {

			const projectMatch =
				!formState.project ||
				item.projectName === formState.project ||
				item.project === formState.project;

			const contractMatch =
				!formState.contract ||
				item.contractName === formState.contract;

			const searchMatch =
				!searchText ||
				JSON.stringify(item)
					.toLowerCase()
					.includes(searchText.toLowerCase());

			return (
				projectMatch &&
				contractMatch &&
				searchMatch
			);

		});

	}, [data, formState, searchText]);

	const userName = localStorage.getItem('userName');
	const userId = localStorage.getItem('userId');
	console.log("👤 userId from localStorage:", userId);
	if (!userId) {
		console.warn("⚠️ userName not found in sessionStorage — engineer fetch will fail.");
	}

	const fetchEngineersForContract = async (contractId) => {
		const userId = localStorage.getItem('userId');
		if (!userId) {
			console.error("❌ Missing userId in localStorage, cannot fetch engineers");
			return;
		}

		if (!contractId) {
			console.error("❌ No contractId provided to fetch engineers");
			return;
		}
		try {
			setIsDataLoading(true);
			const response = await fetch(
				`${API_BASE_URL}/api/auth/engineer-names?userId=${encodeURIComponent(userId)}&contractId=${encodeURIComponent(contractId)}`
			);

			console.log(`Request URL: ${API_BASE_URL}/api/auth/engineer-names?userId=${userId}&contractId=${contractId}`);
			console.log("Response OK?", response.ok, "Status:", response.status);

			const contentType = response.headers.get("Content-Type");
			const body = contentType && contentType.includes("application/json")
				? await response.json()
				: await response.text();

			if (!response.ok) {
				console.error("❌ Backend error:", body);
				throw new Error(`Failed to fetch engineers for ${contractId}`);
			}

			console.log("✅ Engineers:", body);
			setEngineerOptions(Array.isArray(body) ? body : []); // ensure array
		} catch (err) {
			console.error("🔥 Fetch error:", err);
		}
		finally{
			setIsDataLoading(false);
		}
	};



	const handleSelect = (e) => {
	    const selectedValue = e.target.value;

	    const [userId, userName, department] = selectedValue.split(",");

	    setSelectedPerson({
	        userId,
	        username: userName,
	        department
	    });
	};
	
	
	
	const handleAssignSubmit = async () => {

		const selectedRow = data.find(d => d.rfiId === selectedRfi);
		if (!selectedRow) return;
		const rfiId = selectedRow.rfiId;

		try {
			const response = await fetch(`${API_BASE_URL}/rfi/assign-client-person`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({
					rfi_Id: rfiId,
					clientUserId: selectedPerson.userId,
					assignedPersonClient: selectedPerson?.username,
					clientDepartment: selectedPerson.department,
				}),
			});

			if (response.ok) {

				setShowPopup(false);
				setSelectedPerson(null);

				await fetchRfis(); 

			} else {
				alert("Assignment failed: " + (await response.text()));
			}
		} catch (err) {
			console.error("Error assigning person:", err);
			alert("Error assigning person");
		}
	};


	useEffect(() => {
		const handleClickOutside = (e) => {
			const refs = Object.values(buttonRefs.current);
			if (!refs.some(ref => ref?.current?.contains(e.target))) {
				setOpenDropdownRow(null);
			}
		};
		document.addEventListener('mousedown', handleClickOutside);
		return () => document.removeEventListener('mousedown', handleClickOutside);
	}, []);

	const columns = useMemo(() => [
		{
			Header: 'RFI ID',
			accessor: 'rfiId'
		},
		{
			Header: 'Project',
			accessor: 'project'
		},
		{
			Header: 'Structure',
			accessor: 'structure'
		},
		{
			Header: 'Element',
			accessor: 'element'
		},
		{
			Header: 'Activity',
			accessor: 'activity'
		},
		{
			Header: 'Assigned Contractor',
			accessor: 'nameOfRepresentative'
		},
		{
			Header: 'Assigned Person',
			accessor: 'assignedPersonClient'
		},
		{
			Header: 'Raised Date',
			accessor: 'dateOfSubmission'
		},
		{
			Header: 'Scheduled On',
			Cell: ({ row }) =>
				row.original.dateOfInspection
					? `${row.original.dateOfInspection} ${row.original.timeOfInspection || ''}`
					: '-'
		},
		{
			Header: 'Contractor Submitted On',
			accessor: 'contractorSubmittedOn',
			Cell: ({ value }) => value || '-'
		},
		{
			Header: 'Status',
			accessor: 'status'
		},

		{
			Header: 'Action',
			Cell: ({ row }) => {
				const btnRef = (buttonRefs.current[row.id] ||= React.createRef());
				const assignedPerson = assignedPersons[row.id] || row.values.clientPerson;

				return (
					<div className="action-dropdown">
						<button
							ref={btnRef}
							className="action-button"
							onClick={() => setOpenDropdownRow(openDropdownRow === row.id ? null : row.id)}
						>
							⋮
						</button>
						{openDropdownRow === row.id && (
							<DropdownMenu anchorRef={btnRef}>
								<button
									onMouseDown={(e) => {
										e.preventDefault();
										const contractId = row.original.contractId;
										setSelectedRfi(row.values.rfiId);
										setShowPopup(true);
										setOpenDropdownRow(null);
										if (contractId) {
											fetchEngineersForContract(contractId);
										} else {
											console.warn("⚠️ No contractId found in row:", row);
										}
									}}
								>
									{assignedPerson && assignedPerson !== '—'
										? "Change Executive"
										: "Assign Executive"}
								</button>
								<button>Close RFI</button>
								<button>Delete</button>
							</DropdownMenu>
						)}
					</div>
				);
			}
		}
	], [assignedPersons, selectedRfi, openDropdownRow]);


	const {
		getTableProps,
		getTableBodyProps,
		headerGroups,
		page,
		rows,
		prepareRow,
		state,
		nextPage,
		previousPage,
		canNextPage,
		canPreviousPage,
		pageOptions,
		setPageSize,
		gotoPage
	} = useTable(
		{
			columns,
			data: filteredData,
			getRowId: row => row.rfiId,
			initialState: {
				pageSize: 5
			}
		},
		usePagination
	);

	const { pageIndex, pageSize } = state;




	if (loading) {
		return (
			<div className="dashboard">
				<div className="right">
					<div className="dashboard-main">
						<h3>Loading RFIs...</h3>
					</div>
				</div>
			</div>
		);
	}

	return (
		<div className="dashboard credted-rfi">
			<div className="right">
				<div className="dashboard-main">
					<div className="rfi-table-container">
						<h2 className="section-heading">RFI CREATED</h2>
						
						<div className="filters">
							<div className="form-row">

								<div className="form-fields flex-2">
									<label>Project:</label>

									<Select
										options={projectOptions}
										isClearable
										value={
											formState.project
												? {
													value: formState.project,
													label: formState.project
												}
												: null
										}
										onChange={async (selected) => {

											const project = selected?.value || "";

											setFormState(prev => ({
												...prev,
												project,
												contract: ""
											}));

											await loadContracts(project);

											gotoPage(0);
										}}
									/>
								</div>

								<div className="form-fields flex-2">
									<label>Contract:</label>

									<Select
										options={contractOptions}
										isClearable
										value={
											formState.contract
												? {
													value: formState.contract,
													label: formState.contract
												}
												: null
										}
										onChange={async (selected) => {

											const contract = selected?.value || "";

											setFormState(prev => ({
												...prev,
												contract,
												project: ""
											}));

											await loadProjects(contract);

											gotoPage(0);
										}}
									/>
								</div>

								<div className="reset-button-wrapper">
									<button
										type="button"
										className="reset-button"
										onClick={handleClearFilters}
									>
										Clear Filters
									</button>
								</div>

							</div>
						</div>
						
						

						<div className="table-top-bar d-flex justify-content-between align-items-center">
							<div className="left-controls">
								<label>
									Show{' '}
									<select
										value={pageSize}
										onChange={e => setPageSize(Number(e.target.value))}
									>
										{[5, 10, 20, 50].map(size => (
											<option key={size} value={size}>
												{size}
											</option>
										))}
									</select>{' '}
									entries
								</label>
							</div>
							<div className="right-controls">
								<input
									className="search-input"
									value={searchText}
									onChange={(e) => {
										setSearchText(e.target.value);
										gotoPage(0);
									}}
									placeholder="Search RFI..."
								/>
							</div>
						</div>

						<div className="table-section">
							<div className="table-wrapper">
								<table {...getTableProps()} className="responsive-table">
									<thead>
										{headerGroups.map(group => (
											<tr {...group.getHeaderGroupProps()}>
												{group.headers.map(col => (
													<th {...col.getHeaderProps()}>{col.render('Header')}</th>
												))}
											</tr>
										))}
									</thead>
									<tbody {...getTableBodyProps()}>
										{isDataLoading ? (
											<tr>
												<td
													colSpan={columns.length}
													className="message-cell"
												>
													<i className="fa fa-spinner fa-spin"></i> Loading...
												</td>
											</tr>
										) : page.length === 0 ? (
											<tr>
												<td
													colSpan={columns.length}
													className="message-cell"
												>
													No RFIs Found
												</td>
											</tr>
										) : (
											page.map(row => {
												prepareRow(row);

												return (
													<tr {...row.getRowProps()}>
														{row.cells.map(cell => (
															<td {...cell.getCellProps()}>
																{cell.render('Cell')}
															</td>
														))}
													</tr>
												);
											})
										)}
									</tbody>
								</table>
							</div>
						</div>
						<div className="d-flex align-items-center justify-content-between">
							<span>
								Showing {rows.length === 0 ? 0 : pageIndex * pageSize + 1} to{" "}
								{Math.min((pageIndex + 1) * pageSize, rows.length)} of {rows.length} entries
							</span>

							<div className="pagination">
								<button onClick={previousPage} disabled={!canPreviousPage}>
									&laquo;
								</button>

								<span style={{ fontWeight: "bold" }}>
									Page {pageIndex + 1} of {pageOptions.length || 1}
								</span>

								<button onClick={nextPage} disabled={!canNextPage}>
									&raquo;
								</button>
							</div>

							<div></div>
						</div>

						{showPopup && (
							<div className="popup-overlay">
								<div className="popup">
									<h3>Select Person to Assign</h3>
									<select
									    onChange={handleSelect}
									    disabled={isDataLoading}
									    value={
									        selectedPerson
									            ? `${selectedPerson.userId},${selectedPerson.username},${selectedPerson.department}`
									            : ""
									    }
									>
									    <option value="">
									        {isDataLoading
									            ? "Loading Engineers..."
									            : "Select"}
									    </option>

									    {!isDataLoading &&
									        engineerOptions.map((person, idx) => {
									            const [, userName, department] = person.split(",");

									            return (
									                <option key={idx} value={person}>
									                    {userName} ({department})
									                </option>
									            );
									        })}
									</select>
									<div className='rfilog-popup-btn'>
										<button onClick={() => setShowPopup(false)}>Cancel</button>
										<button onClick={handleAssignSubmit}>Done</button>
									</div>
								</div>
							</div>
						)}


					</div>
				</div>
			</div>
		</div>
	);
};

export default RfiLog;
