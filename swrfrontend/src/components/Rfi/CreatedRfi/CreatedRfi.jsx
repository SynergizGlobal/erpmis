import React, { useMemo, useState, useEffect } from 'react';
import { useTable, usePagination } from 'react-table';
import { useNavigate } from 'react-router-dom';
import './CreatedRfi.css';
import { useLocation } from "react-router-dom";
import ReactDOM from "react-dom";
import Select from "react-select";
import { API_BASE_URL } from "../../../config";

const CreatedRfi = () => {
	const [rfiData, setRfiData] = useState([]);
	const navigate = useNavigate();
	const location = useLocation();
	const filterStatus = location.state?.filterStatus || [];
	
	const [showDeletePopup, setShowDeletePopup] = useState(false);
	const [deleteReason, setDeleteReason] = useState("");
	const [selectedDeleteRow, setSelectedDeleteRow] = useState(null);
	const [deleteLoading, setDeleteLoading] = useState(false);
	
	

	const [projectOptions, setProjectOptions] = useState([]);
	const [contractOptions, setContractOptions] = useState([]);

	const [searchText, setSearchText] = useState("");

	const [formState, setFormState] = useState({
		project: "",
		contract: ""
	});
	
	const [isDataLoading,setIsDataLoading] = useState(false);

	
	
	const loadProjects = async (contract = "") => {
		try {

			const res = await fetch(
			    `${API_BASE_URL}/rfi/filter-project?contract=${encodeURIComponent(contract)}&requestedFormName=${encodeURIComponent("CreateRfi")}`,
			    {
			        credentials: "include"
			    }
			);
			const data = await res.json();

			setProjectOptions(
				(data || []).map(item => ({
					value: item,
					label: item
				}))
			);

		} catch (err) {
			console.error(err);
		}
	};
	
	
	
	
	const loadContracts = async (project = "") => {
		try {

			const res = await fetch(
			    `${API_BASE_URL}/rfi/filter-contract?project=${encodeURIComponent(project)}&requestedFormName=${encodeURIComponent("CreateRfi")}`,
			    {
			        credentials: "include"
			    }
			);

			const data = await res.json();

			setContractOptions(
				(data || []).map(item => ({
					value: item,
					label: item
				}))
			);

		} catch (err) {
			console.error(err);
		}
	};
	
	
	
	useEffect(() => {
	    console.log("filterStatus:", filterStatus);

	    if (!(filterStatus && filterStatus.length > 0)) {
	        console.log("Calling filter APIs");
	        loadProjects("");
	        loadContracts("");
	    } else {
	        console.log("Skipping filter APIs");
	    }
	}, []);
	
	

	const fetchRfiData = () => {

		setIsDataLoading(true);

		fetch(`${API_BASE_URL}/rfi/rfi-details?requestedFormName=CreateRfi`, {
			method: "GET",
			headers: {
				"Content-Type": "application/json",
			},
			credentials: "include",
		})
			.then((response) => {
				if (!response.ok) {
					throw new Error(
						`HTTP ${response.status} - ${response.statusText}`
					);
				}
				return response.json();
			})
			.then((data) => {

				const transformed = data.map((item) => ({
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
				}));

				if (filterStatus && filterStatus.length > 0) {

					const filtered = transformed.filter((item) =>
						filterStatus.includes(item.status)
					);

					setRfiData(filtered);

					// Project options
					const projects = [
						...new Set(
							filtered
								.map((item) => item.projectName)
								.filter(Boolean)
						),
					];

					setProjectOptions(
						projects.map((projectName) => ({
							value: projectName,
							label: projectName,
						}))
					);

					// Contract options
					const contracts = [
						...new Set(
							filtered
								.map((item) => item.contractName)
								.filter(Boolean)
						),
					];

					setContractOptions(
						contracts.map((contractName) => ({
							value: contractName,
							label: contractName,
						}))
					);

				} else {

					setRfiData(transformed);

					// Normal flow - load filter values from APIs
					loadProjects("");
					loadContracts("");
				}
			})
			.catch((error) => {

				console.error("❌ Error fetching RFI data:", error);

				setRfiData([]);

				alert(
					"Failed to fetch RFI data. Please check if you are logged in."
				);
			})
			.finally(() => {
				setIsDataLoading(false);
			});
	};

	useEffect(() => {
		fetchRfiData();
	}, []);

	
	
	
	
	
	
	const handleClearFilters = async () => {

		setFormState({
			project: "",
			contract: ""
		});

		setSearchText("");

		if (!(filterStatus && filterStatus.length > 0)) {
		   await loadProjects("");
		   await loadContracts("");
		} 

		gotoPage(0);
	};
	
	







	const handleEdit = (rfi) => {
		console.log("🟢 rfi object:", rfi);
		navigate('/CreateRfi', {
			state: {
				id: rfi.id,
				status: rfi.status,
				mode: 'edit'
			}
		});
		console.log("Navigating to edit with:", { rfiId: rfi.rfiId, status: rfi.status, mode: 'edit' });
	};
	


	const handleDelete = (rowObj) => {
		setSelectedDeleteRow(rowObj);
		setDeleteReason("");
		setShowDeletePopup(true);
	};

	const closeDeletePopup = () => {
		setShowDeletePopup(false);
		setDeleteReason("");
		setSelectedDeleteRow(null);
	};

	
	const confirmDelete = async () => {
	  if (!deleteReason.trim()) {
	    alert("Please enter reason for delete");
	    return;
	  }

	  try {
	    setDeleteLoading(true);

	    const deleteId = selectedDeleteRow?.id;

	    const url = `${API_BASE_URL}/rfi/delete`;

	    const res = await fetch(url, {
	      method: "DELETE",
	      credentials: "include",
	      headers: {
	        "Content-Type": "application/json",
	      },
	      body: JSON.stringify({
	        id: deleteId,
	        description: deleteReason,
	      }),
	    });

	    const msg = await res.text();

	    if (!res.ok) {
	      alert(msg || "Delete failed");
	      return;
	    }

	    alert(msg);
	    fetchRfiData();

	    closeDeletePopup();
	  } catch (err) {
	    console.error(err);
	    alert("Something went wrong! Please try after some time.");
	  } finally {
	    setDeleteLoading(false);
	  }
	};


	
	const deleteModalContent = (
		<div
			className="popup-modal-rfi-loglist bg-black bg-opacity-50 z-50"
			onClick={closeDeletePopup}
		>
			<div
				className="popup-modal-inner bg-white rounded-xl shadow-lg p-4 max-w-md w-full"
				onClick={(e) => e.stopPropagation()}
			>
				<h2 className="text-lg font-semibold mb-2">Delete RFI</h2>

				<label className="text-sm font-medium text-gray-700">
					Reason for delete
				</label>

				<textarea
					value={deleteReason}
					onChange={(e) => setDeleteReason(e.target.value)}
					rows={4}
					className="form-control mt-1"
					placeholder="Enter reason..."
				/>

				<div className="d-flex justify-content-end gap-2 mt-3">
					<button
						onClick={closeDeletePopup}
						className="btn btn-white"
						disabled={deleteLoading}
					>
						Close
					</button>

					<button
						onClick={confirmDelete}
						className="btn btn-danger"
						disabled={deleteLoading}
					>
						{deleteLoading ? "Deleting..." : "Confirm Delete"}
					</button>
				</div>
			</div>
		</div>
	);

	

	const userDepartment = localStorage.getItem("departmentFk");
	const userRole = localStorage.getItem("userRoleNameFk");
	const userType = localStorage.getItem("userTypeFk");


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
			Header: 'Actions',
			id: 'actions',
			Cell: ({ row }) => {

				const isEngineer =
					userDepartment?.toLowerCase() === 'engg';

				const isContractorRep =
					userType?.toLowerCase()?.trim() === 'contractor rep';

				const disableActions =
					isEngineer || isContractorRep;

				return (
					<div className="action-buttons">
						<button
							className="edit-btn"
							onClick={() => handleEdit(row.original)}
							disabled={disableActions}
							style={
								disableActions
									? {
											opacity: 0.5,
											cursor: 'not-allowed'
									  }
									: {}
							}
						>
							Edit
						</button>

						<button
							className="delete-btn"
							onClick={() => handleDelete(row.original)}
							disabled={disableActions}
							style={
								disableActions
									? {
											opacity: 0.5,
											cursor: 'not-allowed'
									  }
									: {}
							}
						>
							Delete
						</button>
					</div>
				);
			}
		}
	], [userDepartment, userType]);
	
	const filteredData = useMemo(() => {

		return rfiData.filter(item => {

			const projectMatch =
				!formState.project ||
				item.projectName === formState.project;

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

	}, [rfiData, formState, searchText]);


	const {
		getTableProps,
		getTableBodyProps,
		headerGroups,
		page,
		rows,
		prepareRow,
		nextPage,
		previousPage,
		canNextPage,
		canPreviousPage,
		pageOptions,
		state,
		setPageSize,
		gotoPage,
	} = useTable(
		{
			columns,
			data: filteredData,
			initialState: {
				pageSize: 5
			}
		},
		usePagination
	);

	const { pageIndex, pageSize } = state;


	return (
		<div className="dashboard">
			<div className="right">
				<div className="dashboard-main">

					<div className="rfi-table-container">

						<h2 className="section-heading">
							CREATED RFI LIST
						</h2>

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
												project
											}));

											if (filterStatus && filterStatus.length > 0) {

											    const contracts = [
											        ...new Set(
											            rfiData
											                .filter(r => !project || r.projectName === project)
											                .map(r => r.contractName)
											                .filter(Boolean)
											        ),
											    ];

											    setContractOptions(
											        contracts.map(contract => ({
											            value: contract,
											            label: contract,
											        }))
											    );

											} else {
											    await loadContracts(project);
											}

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
												contract
											}));

											if (filterStatus && filterStatus.length > 0) {

											    const projects = [
											        ...new Set(
											            rfiData
											                .filter(r => !contract || r.contractName === contract)
											                .map(r => r.projectName)
											                .filter(Boolean)
											        ),
											    ];

											    setProjectOptions(
											        projects.map(project => ({
											            value: project,
											            label: project,
											        }))
											    );

											} else {
											    await loadProjects(contract);
											}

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
									Show{" "}
									<select
										value={pageSize}
										onChange={(e) =>
											setPageSize(
												Number(e.target.value)
											)
										}
									>
										{[5, 10, 20, 50].map(size => (
											<option
												key={size}
												value={size}
											>
												{size}
											</option>
										))}
									</select>{" "}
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

						<div className="table-scroll-wrapper">

							<table
								{...getTableProps()}
								className="rfi-table datatable"
								border={1}
							>

								<thead>
									{headerGroups.map(group => (
										<tr {...group.getHeaderGroupProps()}>
											{group.headers.map(column => (
												<th {...column.getHeaderProps()}>
													{column.render("Header")}
												</th>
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
															{cell.render("Cell")}
														</td>
													))}
												</tr>
											);
										})
									)}
								</tbody>

							</table>

						</div>

						<div className="d-flex align-items-center justify-content-between">

							<span>
								Showing {rows.length === 0 ? 0 : pageIndex * pageSize + 1} to{" "}
								{Math.min((pageIndex + 1) * pageSize, rows.length)} of {rows.length} entries
							</span>

							<div className="pagination">

								<button
									onClick={() => previousPage()}
									disabled={!canPreviousPage}
								>
									&laquo;
								</button>

								<span style={{ fontWeight: "bold" }}>
									Page {pageIndex + 1} of {pageOptions.length || 1}
								</span>

								<button
									onClick={() => nextPage()}
									disabled={!canNextPage}
								>
									&raquo;
								</button>

							</div>

							<div></div>

						</div>

					</div>

				</div>
			</div>

			{showDeletePopup &&
				ReactDOM.createPortal(
					deleteModalContent,
					document.querySelector(".dashboard")
				)}
		</div>
	);
}
export default CreatedRfi;
