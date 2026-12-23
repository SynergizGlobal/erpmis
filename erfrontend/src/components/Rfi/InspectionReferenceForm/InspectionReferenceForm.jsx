import React, { useMemo, useState, useEffect, useRef } from "react";
import { useTable, usePagination, useGlobalFilter } from "react-table";
import axios from "axios";
import Select from 'react-select';
import './InspectionReferenceForm.css';
import { API_BASE_URL } from "../../../config";

const InspectionReferenceForm = () => {
	const [pageSize, setPageSize] = useState(10);
	const [selectedOption, setSelectedOption] = useState(""); // first dropdown
	const [subOption, setSubOption] = useState(""); // sub dropdown (dynamic)
	const [subOptionId, setSubOptionId] = useState(""); // store the ID of selected enclosure
	const [openEnclosers, setOpenEnclosers] = useState([]); // for RFI Enclosure List table
	const [enclosureList, setEnclosureList] = useState([]); // sub dropdown options
	const [checklistItems, setChecklistItems] = useState([]); // checklist table rows
	const [newDescription, setNewDescription] = useState(""); // for adding new description
	const [editingId, setEditingId] = useState(null); // track which row is being edited
	const [editDescription, setEditDescription] = useState(""); // for editing description
	const [editingEnclosureId, setEditingEnclosureId] = useState(null);
	const [editingEnclosureIds, setEditingEnclosureIds] = useState([]); // Table 1: every row currently in edit mode (multiple allowed)
	const [editInputs, setEditInputs] = useState({});
	const [firstPageIndex, setFirstPageIndex] = useState(0);
	const [firstSearchInput, setFirstSearchInput] = useState("");
	const [secondPageIndex, setSecondPageIndex] = useState(0);
	const [secondGlobalFilter, setSecondGlobalFilter] = useState("");
	const [secondSearchInput, setSecondSearchInput] = useState("");
	const [thirdTableData, setThirdTableData] = useState([]);
	const [thirdCurrentPage, setThirdCurrentPage] = useState(1);
	const [thirdEditInputs, setThirdEditInputs] = useState({});
	const [materialOptions, setMaterialOptions] = useState([]);
	const [loadingMaterials, setLoadingMaterials] = useState(false);
	const [thirdPageIndex, setThirdPageIndex] = useState(0);
	const [thirdSearchInput, setThirdSearchInput] = useState('');

	// Fetch all material subcategories for the Material RFI dropdown.
	useEffect(() => {
		
		if (selectedOption !== "third") {
		    return;
		}
		
	    const fetchAllMaterials = async () => {
	        setLoadingMaterials(true);
	        try {
	            const response = await fetch(
	                `${API_BASE_URL}/rfi/api/all-materials`,
	                { credentials: "include" }
	            );
	            if (!response.ok) {
	                throw new Error(
	                    `Failed to fetch materials (HTTP ${response.status})`
	                );
	            }
	            const data = await response.json();
	            setMaterialOptions(
	                (Array.isArray(data) ? data : []).map((item) => ({
	                    value: String(item.subCategoryId),
	                    label: item.subCategoryName
	                }))
	            );
	        } catch (error) {
	            console.error("Error fetching all materials:", error);
	            setMaterialOptions([]);
	        } finally {
	            setLoadingMaterials(false);
	        }
	    };
	    fetchAllMaterials();
	}, [selectedOption, API_BASE_URL]);
	
	
	const [isEnclosureLoading, setIsEnclosureLoading] =
	    useState(false);

	const [isChecklistLoading, setIsChecklistLoading] =
	    useState(false);
		
    const [isDescLoading, setIsDescLoading] = useState(false);
	
	const [newChecklistDescriptions, setNewChecklistDescriptions] =
	    useState([""]);




	const focusedRowIdRef = useRef(null); // row whose name input should (re)take focus after a re-render
	
	
	
	

	useEffect(() => {

	    if (selectedOption !== "first") {
	        return;
	    }

	    const fetchAllEnclosures = async () => {

	        setIsEnclosureLoading(true);

	        try {

	            const res = await axios.get(
	                `${API_BASE_URL}/api/v1/enclouser/enclosure_list`
	            );

	            setOpenEnclosers(
	                res.data || []
	            );

	        } catch (err) {

	            console.error(
	                "Error fetching all enclosures:",
	                err
	            );

	            setOpenEnclosers([]);

	        } finally {

	            setIsEnclosureLoading(false);
	        }
	    };

	    fetchAllEnclosures();

	}, [selectedOption, API_BASE_URL]);
	
	
	


	useEffect(() => {
		if (selectedOption === "second") {
			axios
				.get(`${API_BASE_URL}/api/v1/enclouser/by-action`)
				.then((res) => {
					console.log("Enclosure API Data:", res.data);

					// Ensure response is always an array
					if (Array.isArray(res.data)) {
						setEnclosureList(res.data);
					} else {
						setEnclosureList([]);
						console.error("Invalid API response format:", res.data);
					}
				})
				.catch((err) => {
					console.error("Error fetching enclosure list:", err);
					setEnclosureList([]);
				});
		}
	}, [selectedOption, API_BASE_URL]);

	

	const fetchChecklistItems = async () => {
	    if (!subOptionId) {
	        setChecklistItems([]);
	        return;
	    }

	    setIsChecklistLoading(true);

	    try {
	        const res = await axios.get(
	            `${API_BASE_URL}/api/v1/enclouser/get/${subOptionId}`
	        );

	        const checklistItems = (res.data || []).map((item, index) => ({
	            id: item.id,
	            sno: index + 1,
	            description:
	                item.checklistDescription ||
	                "No description available",
	            canBeDeleted: item.canBeDeleted === true
	        }));

	        setChecklistItems(checklistItems);
	        setSecondPageIndex(0);

	    } catch (err) {
	        console.error(
	            "Error fetching checklist:",
	            err
	        );

	        setChecklistItems([]);

	    } finally {
	        setIsChecklistLoading(false);
	    }
	};
	
	
	
	
	useEffect(() => {

	    if (
	        selectedOption === "second" &&
	        subOptionId
	    ) {
	        fetchChecklistItems();
	    } else if (
	        selectedOption === "second" &&
	        !subOptionId
	    ) {
	        setChecklistItems([]);
	        setIsChecklistLoading(false);
	    }

	}, [
	    selectedOption,
	    subOptionId,
	    API_BASE_URL
	]);
	
	
	
	
	
	const handleChecklistDescriptionChange = (index, value) => {

	    setNewChecklistDescriptions((prev) =>
	        prev.map((item, i) =>
	            i === index
	                ? value
	                : item
	        )
	    );
	};
	
	const handleAddChecklistDescriptionRow = () => {

	    setNewChecklistDescriptions((prev) => [
	        ...prev,
	        ""
	    ]);
	};
	
	const handleRemoveChecklistDescriptionRow = (index) => {

	    setNewChecklistDescriptions((prev) =>
	        prev.filter((_, i) => i !== index)
	    );
	};
	
	

	const handleAddChecklistDescriptions = async () => {

	    const checklistDescriptions =
	        newChecklistDescriptions
	            .map((value) => value.trim())
	            .filter(Boolean);

	    if (checklistDescriptions.length === 0) {

	        alert(
	            "Please enter at least one checklist description."
	        );

	        return;
	    }

	    /*
	     * Check duplicates entered in the current UI.
	     */
	    const normalizedDescriptions =
	        checklistDescriptions.map(
	            (value) => value.toLowerCase()
	        );

	    const duplicateInRequest =
	        normalizedDescriptions.some(
	            (value, index) =>
	                normalizedDescriptions.indexOf(value) !== index
	        );

	    if (duplicateInRequest) {

	        alert(
	            "Duplicate checklist descriptions found in the entered rows."
	        );

	        return;
	    }

	    try {

	        const response = await axios.post(
	            `${API_BASE_URL}/api/v1/enclouser/addChecklistDescriptions/${subOptionId}`,
	            {
	                checklistDescriptions
	            }
	        );

	        const result = response.data;

	        const saved =
	            result?.saved || [];

	        const duplicates =
	            result?.duplicateChecklistDescriptions || [];

	        let message = "";

	        if (saved.length > 0) {

	            message +=
	                `${saved.length} checklist descriptions added successfully.`;
	        }

	        if (duplicates.length > 0) {

	            if (message) {
	                message += "\n\n";
	            }

	            message +=
	                "Already existing checklist descriptions:\n";

	            message += duplicates
	                .map(
	                    (description) =>
	                        `• ${description}`
	                )
	                .join("\n");
	        }

	        if (!message) {

	            message =
	                "No checklist descriptions were added.";
	        }

	        alert(message);

	        setNewChecklistDescriptions([""]);

	        fetchChecklistItems();

	    } catch (error) {

	        console.error(
	            "Error adding checklist descriptions:",
	            error
	        );

	        console.error(
	            "Error response:",
	            error.response?.data
	        );

	        alert(
	            error.response?.data?.message ||
	            "Error adding checklist descriptions."
	        );
	    }
	};

	const handleUpdateDescription = async (id) => {
	    const description = editDescription
	        .trim()
	        .replace(/\s+/g, " ");

	    if (!description) {
	        alert("Please enter a description.");
	        return;
	    }

	    const duplicate = checklistItems.some((item) => {
	        if (Number(item.id) === Number(id)) {
	            return false;
	        }

	        const existingDescription = String(
	            item.description || ""
	        )
	            .trim()
	            .replace(/\s+/g, " ")
	            .toLowerCase();

	        return (
	            existingDescription ===
	            description.toLowerCase()
	        );
	    });

	    if (duplicate) {
	        alert(
	            "This checklist description already exists. Please enter a different description."
	        );
	        return;
	    }

	    try {
	        const dto = {
	            checkListDescription: description
	        };

	        await axios.put(
	            `${API_BASE_URL}/api/v1/enclouser/update-checklist-description/${id}`,
	            dto
	        );

	        setEditingId(null);
	        setEditDescription("");

	        await fetchChecklistItems();

	        alert("Checklist Description updated successfully.");
	    } catch (err) {
	        console.error(
	            "Error updating description:",
	            err
	        );

	        console.error(
	            "Error response:",
	            err.response?.data
	        );

	        alert(
	            err.response?.data?.message ||
	            "Error updating description."
	        );
	    }
	};
	const handleDeleteDescription = (id) => {
		if (window.confirm("Are you sure you want to delete this description?")) {
			setChecklistItems(prevItems => prevItems.filter(item => item.id !== id));
			axios
				.delete(`${API_BASE_URL}/api/v1/enclouser/delete/${id}`)
				.then((res) => {
					fetchChecklistItems();
					alert("Description deleted successfully!");
				})
				.catch((err) => {
					console.error("Error deleting description:", err);
					// If delete fails, revert the UI change
					fetchChecklistItems();
					alert("Error deleting description");
				});
		}
	};

	const startEditing = (item) => {
	    setEditingId(item.id);
	    setEditDescription(item.description || "");
	};

	const cancelEditing = () => {
	    setEditingId(null);
	    setEditDescription("");
	};

	const handleSubOptionChange = (e) => {
		const selectedId = e.target.value;
		setSubOptionId(selectedId);

		const selectedEnclosure = enclosureList.find(
			(enc) => String(enc.id) === String(selectedId)
		);

		setSubOption(selectedEnclosure?.encloserName || "");
	};

	// Table 2: Checklist Description Columns
	const table2Columns = useMemo(
	    () => [
	        {
	            Header: "S. No",
	            accessor: "sno",
	        },

	        {
	            Header: "Reference Description",
	            accessor: "description",
	            Cell: ({ row }) => {
	                const item = row.original;
	                const isEditing = editingId === item.id;

	                return isEditing ? (
	                    <input
	                        type="text"
	                        value={editDescription}
	                        onChange={(e) =>
	                            setEditDescription(e.target.value)
	                        }
	                        className="irf-description-input"
	                        autoFocus
	                    />
	                ) : (
	                    item.description
	                );
	            },
	        },

	        {
	            Header: "Actions",
	            accessor: "actions",
	            Cell: ({ row }) => {
	                const item = row.original;
	                const isEditing = editingId === item.id;

	                return isEditing ? (
	                    <div className="irf-edit-inline">

	                        <button
	                            type="button"
	                            onClick={() =>
	                                handleUpdateDescription(item.id)
	                            }
	                            className="irf-btn-save btn btn-primary"
	                        >
	                            Save
	                        </button>

	                        <button
	                            type="button"
	                            onClick={cancelEditing}
	                            className="irf-btn-cancel btn btn-white"
	                        >
	                            Cancel
	                        </button>

	                    </div>
	                ) : (
	                    <div className="irf-action-buttons">

	                        <button
	                            type="button"
	                            onClick={() => startEditing(item)}
	                            className="irf-btn-edit"
	                        >
	                            Edit
	                        </button>

	                        {item.canBeDeleted && (
	                            <button
	                                type="button"
	                                onClick={() =>
	                                    handleDeleteDescription(item.id)
	                                }
	                                className="irf-btn-delete"
	                            >
	                                Delete
	                            </button>
	                        )}

	                    </div>
	                );
	            },
	        },
	    ],
	    [
	        editingId,
	        editDescription,
	    ]
	);




	// Table 1: RFI Enclosure List Data & Columns

	const table1Data = useMemo(
		() => openEnclosers.map((item, idx) => ({
			...item,
			sr_no: idx + 1,
			enclosure_name: item.encloserName,
		})),
		[openEnclosers]
	);

	const EditableCell = React.memo(({ value, onChange, shouldFocus }) => {
		const localRef = useRef(null);

		useEffect(() => {
			if (shouldFocus && localRef.current) {
				const el = localRef.current;
				el.focus();
				const len = el.value.length;
				try { el.setSelectionRange(len, len); } catch (e) { /* ignore */ }
			}
			// eslint-disable-next-line react-hooks/exhaustive-deps
		}, []);

		return (
			<input
				ref={localRef}
				type="text"
				value={value}
				onChange={onChange}
				placeholder="Enter enclosure name"
				classname="irf-description-input"
			/>
		);
	});

	const handleEditClick = (row) => {
		focusedRowIdRef.current = row.id;
		setEditingEnclosureIds(prev => (prev.includes(row.id) ? prev : [...prev, row.id]));
		setEditInputs(prev => ({
			...prev,
			[row.id]: row.encloserName // prefill input
		}));
	};

	const handleInputChange = React.useCallback((id, e) => {
		const { value } = e.target;
		focusedRowIdRef.current = id;
		setEditInputs(inputs => ({ ...inputs, [id]: value }));
	}, []);

	const table1Columns = useMemo(() => [
		{ Header: "Sr No", accessor: "sr_no" },
		{
		    Header: "RFI Category",
		    accessor: "rfiCategory",
		    Cell: ({ row }) => {
		        const id = row.original.id;
		        const isEditing = editingEnclosureIds.includes(id);

		        return isEditing ? (
		            <select
		                value={editInputs[`${id}_rfiCategory`] ?? row.original.rfiCategory ?? ""}
		                onChange={(e) =>
		                    setEditInputs((prev) => ({
		                        ...prev,
		                        [`${id}_rfiCategory`]: e.target.value,
		                    }))
		                }
		                className="form-select"
		                style={{ minWidth: "170px" }}
		            >
					<option value="">Select</option>
					<option value="MATERIAL">Material</option>
					<option value="WORK">Work</option>
					<option value="QUALITY_OR_SAFETY">Quality/Safety</option>
		            </select>
		        ) : (
		            row.original.rfiCategory === "MATERIAL"
		                ? "Material"
		                : row.original.rfiCategory === "WORK"
		                ? "Work"
		                : row.original.rfiCategory === "QUALITY_OR_SAFETY"
		                ? "Quality/Safety"
		                : ""
		        );
		    },
		},
		{
			Header: "Enclosure Name",
			accessor: "enclosure_name",
			Cell: ({ row }) => {
				const id = row.original.id;
				const isEditing = editingEnclosureIds.includes(id);
				return isEditing ? (
					<EditableCell
						value={editInputs[id] ?? ""}
						onChange={(e) => handleInputChange(id, e)}
						shouldFocus={focusedRowIdRef.current === id}
					/>
				) : (
					row.original.encloserName || ""
				);
			},
		},
		{
			Header: "Action Type",
			accessor: "action", // matches backend field
			Cell: ({ row }) => {
				const id = row.original.id;
				const isEditing = editingEnclosureIds.includes(id);

				return isEditing ? (
					<select
						value={editInputs[`${id}_action`] ?? row.original.action ?? ""}
						onChange={(e) =>
							setEditInputs((prev) => ({
								...prev,
								[`${id}_action`]: e.target.value,
							}))
						}
						className="form-select"
						style={{ minWidth: "120px" }}
					>
						<option value="">Select</option>
						<option value="Open">Open</option>
						<option value="Upload">Upload</option>
					</select>
				) : (
					row.original.action || ""
				);
			},
		},
		{
		    Header: "Action",
		    accessor: "action_type",
		    Cell: ({ row }) => {
		        const {
		            id,
		            usedInRfiDescription
		        } = row.original;

		        const isEditing =
		            editingEnclosureIds.includes(id);

		        return isEditing ? (
		            <div className="irf-edit-inline">
		                <button
		                    type="button"
		                    onClick={() =>
		                        handleSubmitRow(id)
		                    }
		                    className="irf-btn-save btn btn-primary"
		                >
		                    Save
		                </button>

		                <button
		                    type="button"
		                    onClick={() =>
		                        cancelEditingNewRow(id)
		                    }
		                    className="irf-btn-cancel btn btn-white"
		                >
		                    Cancel
		                </button>
		            </div>
		        ) : (
		            <div className="irf-action-buttons">
		                <button
		                    type="button"
		                    onClick={() =>
		                        handleEditClick(row.original)
		                    }
		                    className="irf-btn-edit"
		                >
		                    Edit
		                </button>

		                {!usedInRfiDescription && (
		                    <button
		                        type="button"
		                        onClick={() =>
		                            handleDeleteRow(id)
		                        }
		                        className="irf-btn-delete"
		                    >
		                        Delete
		                    </button>
		                )}
		            </div>
		        );
		    }
		}
	], [editingEnclosureIds, editInputs, handleInputChange]);

	const firstTableInstance = useTable(
		{
			columns: table1Columns,
			data: table1Data,
			pageIndex: firstPageIndex,
			pageSize,
			initialState: { pageIndex: firstPageIndex, pageSize },
			autoResetPage: false,
			manualPagination: false,
		},
		useGlobalFilter,
		usePagination
	);

	const {
		getTableProps: getTableProps1,
		getTableBodyProps: getTableBodyProps1,
		headerGroups: headerGroups1,
		page: page1,
		prepareRow: prepareRow1,
		state: stateFirst,
		setGlobalFilter: setGlobalFilter1,
		canNextPage: canNextPage1,
		canPreviousPage: canPreviousPage1,
		nextPage: nextPage1,
		previousPage: previousPage1,
		gotoPage: gotoPage1,
		pageOptions: pageOptions1,
		setPageSize: setPageSize1,
 
	} = firstTableInstance;

/*useEffect(() => { setFirstPageIndex(stateFirst.pageIndex); setFirstGlobalFilter(stateFirst.globalFilter); }, [stateFirst.pageIndex, stateFirst.globalFilter]);*/
  useEffect(() => {
    setPageSize1(pageSize); // update table when dropdown changes
  }, [pageSize, setPageSize1]);
	// Second Table
	const secondTableInstance = useTable(
		{
			columns: table2Columns,
			data: checklistItems,
			pageSize,
			initialState: { pageIndex: secondPageIndex, pageSize, globalFilter: secondGlobalFilter },
			autoResetPage: false,
		},
		useGlobalFilter,
		usePagination,
	);

	const {
		getTableProps: getTableProps2,
		getTableBodyProps: getTableBodyProps2,
		headerGroups: headerGroups2,
		page: page2,
		prepareRow: prepareRow2,
		state: stateSecond,
		setGlobalFilter: setGlobalFilter2,
		canNextPage: canNextPage2,
		canPreviousPage: canPreviousPage2,
		nextPage: nextPage2,
		previousPage: previousPage2,
		gotoPage: gotoPage2,
		pageOptions: pageOptions2,
		setPageSize: setPageSize2,
 
		
	} = secondTableInstance;

  /*useEffect(() => { setSecondPageIndex(stateSecond.pageIndex); setSecondGlobalFilter(stateSecond.globalFilter); }, [stateSecond.pageIndex, stateSecond.globalFilter]);*/
  useEffect(() => {
    setPageSize2(pageSize); // update table when dropdown changes
	gotoPage2(0);
  }, [pageSize, setPageSize2, gotoPage2, checklistItems]);

	// Select columns and data depending on dropdown choice

	const activeColumns = useMemo(
		() => (selectedOption === "second" ? table2Columns : table1Columns),
		[selectedOption, table1Columns, table2Columns]
	);
	const activeData = useMemo(
		() => (selectedOption === "second" ? checklistItems : table1Data),
		[selectedOption, checklistItems, table1Data]
	);

	// React Table hook - IMPORTANT: Declare useTable before handlers that use its return

	const {
		getTableProps,
		getTableBodyProps,
		headerGroups,
		page,
		prepareRow,
		state: { pageIndex, globalFilter },
		setGlobalFilter,
		nextPage,
		previousPage,
		canNextPage,
		canPreviousPage,
		pageOptions,
		gotoPage,
		setPageSize: tableSetPageSize,
	} = useTable(
		{
			columns: activeColumns,
			data: activeData,
			initialState: { pageIndex: 0, pageSize },
			autoResetPage: false // keeps pagination stable on data changes
		},
		useGlobalFilter,
		usePagination
	);

	// Handler: Add Row (added after useTable hook so it has access to gotoPage, pageOptions)

	const [rowJustAdded, setRowJustAdded] = useState(false);

	const handleAddRow = () => {
		const newId = Date.now();
		const newRow = {
			id: newId,
			encloserName: "",
			action_type: "edit",
			isNew: true,
		};
		setOpenEnclosers(prev => [...prev, newRow]);
		focusedRowIdRef.current = newId;
		setEditingEnclosureIds(prev => [...prev, newId]); // keep previous unsaved rows in edit mode
		setEditInputs(inputs => ({ ...inputs, [newId]: "" }));
		setRowJustAdded(true); // mark that we just added a row
	};

	useEffect(() => {
		if (rowJustAdded) {
			const timer = setTimeout(() => {
				if (pageOptions1.length > 0) {
					gotoPage1(pageOptions1.length - 1); // ✅ use firstTableInstance here
				}
				setRowJustAdded(false);
			}, 0);

			return () => clearTimeout(timer);
		}
	}, [rowJustAdded, pageOptions1, gotoPage1]);

	const handleSubmitRow = async (id) => {
		
		
		const rowData = openEnclosers.find((item) => item.id === id);

		const inputVal = (editInputs[id] ?? rowData?.encloserName ?? "").trim();

		const updatedAction =
		    editInputs[`${id}_action`] ?? rowData?.action ?? "";

		const updatedRfiCategory =
		    editInputs[`${id}_rfiCategory`] ?? rowData?.rfiCategory ?? "";

	    // Mandatory validations
	    if (!inputVal) {
	        alert("Please enter an enclosure name.");
	        return;
	    }

	    if (!updatedAction) {
	        alert("Please select an Action.");
	        return;
	    }

	    if (!updatedRfiCategory) {
	        alert("Please select RFI Category.");
	        return;
	    }

	    // Duplicate check (Enclosure Name + Action + RFI Type)
	    const duplicate = openEnclosers.some(
	        (item) =>
	            item.id !== id &&
	            item.encloserName?.trim().toLowerCase() === inputVal.toLowerCase() &&
	            item.action?.trim().toLowerCase() === updatedAction.toLowerCase() &&
	            item.rfiCategory === updatedRfiCategory
	    );

	    if (duplicate) {
	        alert("This enclosure already exists for the selected Action and RFI Category.");
	        return;
	    }


	    const payload = {
	        encloserName: inputVal,
	        action: updatedAction,
	        rfiCategory: updatedRfiCategory,
	    };

	    try {
	        if (rowData?.isNew) {
	            // Create new row
	            const res = await axios.post(
	                `${API_BASE_URL}/api/v1/enclouser/submit`,
	                payload
	            );

	            const savedRow = res.data;

	            setOpenEnclosers((prev) =>
	                prev.map((item) =>
	                    item.id === id
	                        ? {
	                              ...item,
	                              id: savedRow.id,
	                              encloserName: savedRow.encloserName,
	                              action: savedRow.action,
	                              rfiCategory: savedRow.rfiCategory,
	                              isNew: false,
	                          }
	                        : item
	                )
	            );
	        } else {
	            // Update existing row
	            await axios.put(
	                `${API_BASE_URL}/api/v1/enclouser/updateEnclosureName/${id}`,
	                payload
	            );

	            setOpenEnclosers((prev) =>
	                prev.map((item) =>
	                    item.id === id
	                        ? {
	                              ...item,
	                              encloserName: inputVal,
	                              action: updatedAction,
	                              rfiCategory: updatedRfiCategory,
	                          }
	                        : item
	                )
	            );
	        }

	        // Clear editing state for THIS row only
	        setEditingEnclosureIds((prev) => prev.filter((x) => x !== id));

	        setEditInputs((inputs) => {
	            const copy = { ...inputs };
	            delete copy[id];
	            delete copy[`${id}_action`];
	            delete copy[`${id}_rfiCategory`];
	            return copy;
	        });

	        console.log("Row saved successfully");
	    } catch (error) {
	        console.error("Error saving row:", error);
	        alert("Failed to save row. Please try again.");
	    }
	};

	// Handler: Cancel row editing

	const cancelEditingNewRow = (id) => {
		setEditingEnclosureIds(prev => prev.filter(x => x !== id));
		setEditInputs(inputs => {
			const copy = { ...inputs };
			delete copy[id];
			delete copy[`${id}_action`];
			delete copy[`${id}_rfiCategory`];
			return copy;
		});
		const isNewRow = openEnclosers.find(item => item.id === id)?.isNew;
		if (isNewRow) {
			setOpenEnclosers(prev => prev.filter(item => item.id !== id));
		}
	};

	// Handler: Delete row

	const handleDeleteRow = async (id) => {
		const confirmDelete = window.confirm("Are you sure you want to delete this row?");
		if (!confirmDelete) return;

		try {
			await axios.delete(`${API_BASE_URL}/api/v1/enclouser/deleteEncloserName/${id}`);
			console.log("Deleting row with ID:", id);
			setOpenEnclosers(prev => prev.filter(item => item.id !== id));
			console.log("Row deleted successfully");
		} catch (error) {
			console.error("Error deleting row:", error);
			alert("Failed to delete row");
		}
	};
	
	
	
	
	
	
	
	
	
	
	
	// ------------------- ADD ROW -------------------
	const handleThirdAddRow = () => {
		setThirdTableData((prev) => {
			const newRow = {
				sr_no: prev.length + 1,
				rfiCategory: "",
				activity: "",
				material: "",
				rfiDescription: "",
				enclosures: [],
				enclosureNames: "",
				isNew: true,
				isEditing: true,
			};

			const newData = [...prev, newRow];

			// Correct zero-based page index
			const lastPageIndex = Math.max(
				0,
				Math.ceil(newData.length / pageSize) - 1
			);

			setThirdPageIndex(lastPageIndex);
			setThirdCurrentPage(lastPageIndex + 1);

			// Clear search when adding
			setThirdSearchInput("");

			return newData;
		});
	};


	useEffect(() => {

	    if (selectedOption !== "third") {
	        return;
	    }

	    const fetchDescriptionData = async () => {

	        setIsDescLoading(true);

	        try {

	            const response = await fetch(
	                `${API_BASE_URL}/rfi/get-descriptions`
	            );

	            if (!response.ok) {
	                throw new Error(
	                    `HTTP error! Status: ${response.status}`
	                );
	            }

	            const data = await response.json();

	            const withSrNo = (data || []).map(
	                (item, index) => {

	                    let enclosureIds = [];

	                    if (
	                        item.enclosureIds !== null &&
	                        item.enclosureIds !== undefined
	                    ) {

	                        if (Array.isArray(item.enclosureIds)) {

	                            enclosureIds = item.enclosureIds
	                                .map(Number)
	                                .filter(Number.isFinite);

	                        } else {

	                            enclosureIds = item.enclosureIds
	                                .toString()
	                                .split(",")
	                                .map((id) =>
	                                    Number(id.trim())
	                                )
	                                .filter(Number.isFinite);
	                        }
	                    }

	                    return {
	                        id: item.id,

	                        sr_no: index + 1,

	                        rfiCategory:
	                            item.rfiCategory || "",

	                        activity:
	                            item.activity || "",

	                        material:
	                            item.material == null && item.materialId == null
	                                ? ""
	                                : String(item.material ?? item.materialId),

	                        rfiDescription:
	                            item.rfiDescription || "",

	                        enclosures:
	                            enclosureIds,

	                        enclosureNames:
	                            item.enclosures || "",

	                        // IMPORTANT
	                        // Comes from backend
	                        canDelete:
	                            item.canDelete === true,

	                        isNew: false,

	                        isEditing: false
	                    };
	                }
	            );

	            setThirdTableData(withSrNo);

	            setThirdCurrentPage(1);

	            setThirdPageIndex(0);

	            setThirdEditInputs({});

	            /*
	             * Find only categories actually used
	             * by the existing records.
	             */
	            const categories = [
	                ...new Set(
	                    withSrNo
	                        .map((row) => row.rfiCategory)
	                        .filter(Boolean)
	                )
	            ];

				await Promise.all(
				    categories.map((category) =>
				        fetchEnclosuresByCategory(category, true)
				    )
				);

	        } catch (error) {

	            console.error(
	                "Error fetching third form data:",
	                error
	            );

	            setThirdTableData([]);

	        } finally {

	            setIsDescLoading(false);
	        }
	    };

	    fetchDescriptionData();

	}, [selectedOption, API_BASE_URL]);
	
	
	
	
	const handleDeleteRfiDescription = async (id) => {

	    if (!id) {
	        alert("RFI Description ID not found.");
	        return;
	    }

	    const confirmed = window.confirm(
	        "Are you sure you want to delete this RFI Description?"
	    );

	    if (!confirmed) {
	        return;
	    }

	    try {

	        const response = await fetch(
	            `${API_BASE_URL}/rfi/delete-rfi-description/${id}`,
	            {
	                method: "DELETE",
	                credentials: "include"
	            }
	        );

	        const data = await response.json();

	        if (!response.ok || !data.success) {
	            throw new Error(
	                data.message ||
	                "Failed to delete RFI Description."
	            );
	        }

	        alert(
	            data.message ||
	            "RFI Description deleted successfully."
	        );

	        setThirdTableData((prev) =>
	            prev
	                .filter((item) => item.id !== id)
	                .map((item, index) => ({
	                    ...item,
	                    sr_no: index + 1
	                }))
	        );

	    } catch (error) {

	        console.error(
	            "Error deleting RFI Description:",
	            error
	        );

	        alert(
	            error.message ||
	            "Failed to delete RFI Description."
	        );
	    }
	};
	
	
	
	
	

	// ------------------- PAGINATION + FILTER -------------------

	const paginateAndFilter = (data, filter, page, size) => {
	    const lowerFilter = (filter || "").trim().toLowerCase();

	    const getCategoryLabel = (category) => {
	        switch (category) {
	            case "MATERIAL":
	                return "Material";

	            case "WORK":
	                return "Work";

	            case "QUALITY_OR_SAFETY":
	                return "Quality/Safety";

	            default:
	                return category || "";
	        }
	    };

	    const filtered = data.filter((row) => {

	        // Always keep newly added/editing row visible
	        if (row.isNew || row.isEditing) {
	            return true;
	        }

	        if (!lowerFilter) {
	            return true;
	        }

	        const category = getCategoryLabel(
	            row.rfiCategory
	        ).toLowerCase();

	        const activity = String(
	            row.activity || ""
	        ).toLowerCase();

	        const material = String(
	            materialOptions.find(
	                (option) =>
	                    String(option.value) === String(row.material ?? "")
	            )?.label || row.material || ""
	        ).toLowerCase();

	        const rfiDescription = String(
	            row.rfiDescription || ""
	        ).toLowerCase();

	        const enclosureNames = String(
	            row.enclosureNames || ""
	        ).toLowerCase();

	        const description = String(
	            row.description || ""
	        ).toLowerCase();

	        return (
	            category.includes(lowerFilter) ||
	            activity.includes(lowerFilter) ||
	            material.includes(lowerFilter) ||
	            rfiDescription.includes(lowerFilter) ||
	            enclosureNames.includes(lowerFilter) ||
	            description.includes(lowerFilter)
	        );
	    });

	    const totalRows = filtered.length;

	    const totalPages = Math.max(
	        1,
	        Math.ceil(totalRows / size)
	    );

	    const safePage = Math.min(
	        Math.max(page, 0),
	        totalPages - 1
	    );

	    const start = safePage * size;

	    return {
	        paginated: filtered.slice(
	            start,
	            start + size
	        ),
	        totalPages,
	        totalRows,
	        safePage
	    };
	};

	// First Table
	const { paginated: firstPaginated, totalPages: firstTotalPages, totalRows: firstTotalRows } = useMemo(
		() => paginateAndFilter(table1Data, firstSearchInput, firstPageIndex, pageSize),
		[table1Data, firstSearchInput, firstPageIndex, pageSize]
	);

	// Second Table
	const { paginated: secondPaginated, totalPages: secondTotalPages, totalRows: secondTotalRows } = useMemo(
		() => paginateAndFilter(checklistItems, secondSearchInput, secondPageIndex, pageSize),
		[checklistItems, secondSearchInput, secondPageIndex, pageSize]
	);

	// Third Table
	const { paginated: thirdPaginated, totalPages: thirdTotalPages, totalRows: thirdTotalRows } = useMemo(
		() => paginateAndFilter(thirdTableData, thirdSearchInput, thirdPageIndex, pageSize),
		[thirdTableData, thirdSearchInput, thirdPageIndex, pageSize, materialOptions]
	);
	
	
	// Keep third table page index valid when data/page size changes
	useEffect(() => {
		const totalPages = Math.max(
			1,
			Math.ceil(thirdTotalRows / pageSize)
		);

		if (thirdPageIndex >= totalPages) {
			const lastValidPage = totalPages - 1;

			setThirdPageIndex(lastValidPage);
			setThirdCurrentPage(lastValidPage + 1);
		}
	}, [
		thirdTotalRows,
		pageSize,
		thirdPageIndex,
	]);


	// ============================================================
	// HANDLERS
	// ============================================================

	const handleThirdInputChange = (sr_no, field, value) => {

	    // Update table data
	    setThirdTableData((prev) =>
	        prev.map((row) =>
	            row.sr_no === sr_no
	                ? {
	                      ...row,
	                      [field]: value
	                  }
	                : row
	        )
	    );

	    // Update temporary edit inputs
	    setThirdEditInputs((prev) => ({
	        ...prev,

	        [sr_no]: {
	            ...(prev[sr_no] || {}),
	            [field]: value
	        }
	    }));
	};


	// ============================================================
	// ENCLOSURE OPTIONS BY CATEGORY
	// ============================================================

	const [
	    enclosureOptionsByCategory,
	    setEnclosureOptionsByCategory
	] = useState({});


	// ============================================================
	// FETCH ENCLOSURES BY CATEGORY
	// ============================================================

	const fetchEnclosuresByCategory = async (
	    category,
	    forceRefresh = false
	) => {
	    if (!category) {
	        return [];
	    }

	    if (
	        !forceRefresh &&
	        enclosureOptionsByCategory[category]
	    ) {
	        return enclosureOptionsByCategory[category];
	    }

	    try {
	        const res = await axios.get(
	            `${API_BASE_URL}/api/v1/enclouser/names`,
	            {
	                params: {
	                    rfiCategory: category
	                }
	            }
	        );

	        const options = (res.data || []).map((e) => ({
	            value: Number(e.id),
	            label: e.encloserName,
	            action: e.action,
	            rfiCategory: e.rfiCategory
	        }));

	        setEnclosureOptionsByCategory((prev) => ({
	            ...prev,
	            [category]: options
	        }));

	        return options;
	    } catch (error) {
	        console.error(
	            "Error fetching enclosure options:",
	            error
	        );
	        return [];
	    }
	};
	
	
	
	







	// ============================================================
	// NORMALIZE TEXT
	// ============================================================

	const normalizeThirdField = (value) => {
	    return String(value ?? "")
	        .trim()
	        .replace(/\s+/g, " ")
	        .toLowerCase();
	};


	// ============================================================
	// NORMALIZE CATEGORY
	// ============================================================

	const normalizeThirdCategory = (category) => {
	    return String(category ?? "")
	        .trim()
	        .toUpperCase();
	};


	// ============================================================
	// CHECK DUPLICATE THIRD TABLE ROW
	//
	// RULE:
	//
	// WORK:
	//     Category + Activity + Description
	//
	// MATERIAL:
	//     Category + Description
	//
	// QUALITY_OR_SAFETY:
	//     Category + Description
	//
	// IMPORTANT:
	//     Current row is ALWAYS excluded.
	// ============================================================

	const isDuplicateThirdRow = (
	    rowData,
	    currentSrNo = null
	) => {

	    const category =
	        normalizeThirdCategory(
	            rowData?.rfiCategory
	        );

	    const description =
	        normalizeThirdField(
	            rowData?.rfiDescription
	        );

	    const activity =
	        normalizeThirdField(
	            rowData?.activity
	        );


	    // --------------------------------------------------------
	    // Do not perform duplicate check for incomplete data
	    // --------------------------------------------------------

	    if (!category || !description) {
	        return false;
	    }


	    // --------------------------------------------------------
	    // WORK requires activity
	    // --------------------------------------------------------

	    if (
	        category === "WORK" &&
	        !activity
	    ) {
	        return false;
	    }


	    return thirdTableData.some((row) => {

	        // ====================================================
	        // ALWAYS IGNORE CURRENT ROW
	        //
	        // This fixes duplicate alert on the row itself.
	        // ====================================================

	        if (
	            currentSrNo !== null &&
	            String(row.sr_no) ===
	                String(currentSrNo)
	        ) {
	            return false;
	        }


	        // Ignore completely empty/new incomplete rows
	        if (!row) {
	            return false;
	        }


	        const existingCategory =
	            normalizeThirdCategory(
	                row.rfiCategory
	            );


	        // Different category = not duplicate
	        if (
	            existingCategory !== category
	        ) {
	            return false;
	        }


	        const existingDescription =
	            normalizeThirdField(
	                row.rfiDescription
	            );


	        // Do not treat blank description as duplicate
	        if (!existingDescription) {
	            return false;
	        }


	        // ====================================================
	        // WORK
	        //
	        // Category + Activity + Description
	        // ====================================================

	        if (
	            category === "WORK"
	        ) {

	            const existingActivity =
	                normalizeThirdField(
	                    row.activity
	                );


	            // Existing WORK row must also have activity
	            if (!existingActivity) {
	                return false;
	            }


	            return (
	                existingActivity ===
	                    activity &&
	                existingDescription ===
	                    description
	            );
	        }


	        // ====================================================
	        // MATERIAL
	        //
	        // Category + Description
	        //
	        // Activity is ignored.
	        // ====================================================

	        if (
	            category === "MATERIAL"
	        ) {

	            return (
	                existingDescription ===
	                description
	            );
	        }


	        // ====================================================
	        // QUALITY / SAFETY
	        //
	        // Category + Description
	        //
	        // Activity is ignored.
	        // ====================================================

	        if (
	            category ===
	            "QUALITY_OR_SAFETY"
	        ) {

	            return (
	                existingDescription ===
	                description
	            );
	        }


	        return false;
	    });
	};


	// ============================================================
	// VALIDATE THIRD TABLE ROW
	// ============================================================

	const validateThirdRow = (rowData) => {

	    const category =
	        normalizeThirdCategory(
	            rowData?.rfiCategory
	        );


	    // ========================================================
	    // CATEGORY
	    // ========================================================

	    if (!category) {

	        alert(
	            "Please select RFI Category."
	        );

	        return false;
	    }


	    // ========================================================
	    // DESCRIPTION
	    // ========================================================

	    const description =
	        String(
	            rowData?.rfiDescription ?? ""
	        ).trim();


	    if (!description) {

	        alert(
	            "Please enter RFI Description."
	        );

	        return false;
	    }


	    // ========================================================
	    // WORK
	    //
	    // Activity is mandatory ONLY for WORK.
	    // ========================================================

	    if (
	        category === "WORK"
	    ) {

	        const activity =
	            String(
	                rowData?.activity ?? ""
	            ).trim();


	        if (!activity) {

	            alert(
	                "Please enter Activity for Work RFI."
	            );

	            return false;
	        }
	    }


	    if (category === "MATERIAL") {
	        const material =
	            String(
	                thirdEditInputs[rowData?.sr_no]?.material ??
	                rowData?.material ??
	                ""
	            ).trim();

	        if (!material) {
	            alert("Please select a Material.");
	            return false;
	        }
	    }


	    // ========================================================
	    // MATERIAL / QUALITY & SAFETY
	    //
	    // Activity is NOT required.
	    // It is ignored when saving.
	    // ========================================================

	    if (
	        category === "MATERIAL" ||
	        category === "QUALITY_OR_SAFETY"
	    ) {

	        // Do NOT do:
	        // rowData.activity = "";
	        //
	        // We don't mutate the original row here.
	    }


	    // ========================================================
	    // ENCLOSURES
	    // ========================================================

	    if (
	        !Array.isArray(
	            rowData?.enclosures
	        ) ||
	        rowData.enclosures.length === 0
	    ) {

	        alert(
	            "Please select at least one enclosure."
	        );

	        return false;
	    }


	    return true;
	};


// ============================================================
// SUBMIT NEW ROW
// ============================================================

const handleThirdSubmit = async (rowData) => {

    try {

        // ====================================================
        // VALIDATION
        // ====================================================

        if (!validateThirdRow(rowData)) {
            return;
        }


        // ====================================================
        // DUPLICATE CHECK
        //
        // IMPORTANT:
        // Exclude THIS row because the new row is already
        // present inside thirdTableData.
        // ====================================================

        if (
            isDuplicateThirdRow(
                rowData,
                rowData.sr_no
            )
        ) {

            const category =
                normalizeThirdCategory(
                    rowData.rfiCategory
                );


            if (
                category === "WORK"
            ) {

                alert(
                    "The same Work RFI Category with the same Activity or RFI Description already exists."
                );

            } else if (
                category === "MATERIAL"
            ) {

                alert(
                    "The same Material RFI Category with the same RFI Description already exists."
                );

            } else if (
                category ===
                "QUALITY_OR_SAFETY"
            ) {

                alert(
                    "The same Quality/Safety RFI with the same RFI Description already exists."
                );
            }

            return;
        }


        // ====================================================
        // CATEGORY
        // ====================================================

        const category =
            normalizeThirdCategory(
                rowData.rfiCategory
            );


        // ====================================================
        // ACTIVITY
        //
        // ONLY WORK gets activity.
        // ====================================================

        const activity =
            category === "WORK"
                ? String(
                      rowData.activity ?? ""
                  ).trim()
                : "";


        // ====================================================
        // DESCRIPTION
        // ====================================================

        const material =
            category === "MATERIAL"
                ? String(
                      thirdEditInputs[rowData.sr_no]?.material ??
                      rowData.material ??
                      ""
                  ).trim()
                : "";

        const rfiDescription =
            String(
                rowData.rfiDescription ?? ""
            ).trim();


        // ====================================================
        // ENCLOSURES
        // ====================================================

        const enclosureIds =
            Array.isArray(
                rowData.enclosures
            )
                ? rowData.enclosures
                      .map(Number)
                      .filter(
                          (id) =>
                              Number.isFinite(id)
                      )
                : [];


        if (
            enclosureIds.length === 0
        ) {

            alert(
                "Please select at least one enclosure."
            );

            return;
        }


        // ====================================================
        // PAYLOAD
        // ====================================================

        const payload = {

            rfiCategory:
                category,

            activity,

            material: material || null,

            rfiDescription,

            enclosures:
                enclosureIds.join(",")
        };


        console.log(
            "Submit payload:",
            payload
        );


        // ====================================================
        // API
        // ====================================================

        const response =
            await fetch(
                `${API_BASE_URL}/rfi/description-save`,
                {
                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    credentials: "include",

                    body:
                        JSON.stringify(
                            payload
                        )
                }
            );


        // ====================================================
        // SUCCESS
        // ====================================================

        if (response.ok) {

            const saved =
                await response.json();


            setThirdTableData(
                (prev) =>
                    prev.map(
                        (r) =>
                            r.sr_no ===
                            rowData.sr_no
                                ? {
                                      ...r,

                                      id:
                                          saved.id,

                                      rfiCategory:
                                          saved.rfiCategory ??
                                          category,

                                      activity:
                                          saved.activity ??
                                          activity,

                                      material:
                                          saved.material == null
                                              ? material
                                              : String(saved.material),

                                      rfiDescription:
                                          saved.rfiDescription ??
                                          rfiDescription,

                                      enclosures:
                                          enclosureIds,

                                      enclosureNames:
                                          saved.enclosureNames ??
                                          r.enclosureNames,

                                      isNew:
                                          false,

                                      isEditing:
                                          false
                                  }
                                : r
                    )
            );


            // Clear temporary inputs
            setThirdEditInputs(
                (prev) => {

                    const updated = {
                        ...prev
                    };

                    delete updated[
                        rowData.sr_no
                    ];

                    return updated;
                }
            );


            setEditingEnclosureId(null);


            alert(
                "Row submitted successfully."
            );

        } else {

            const errorText =
                await response.text();

            console.error(
                "Submit error:",
                errorText
            );

            alert(
                "Error submitting row: " +
                    errorText
            );
        }

    } catch (error) {

        console.error(
            "Submit error:",
            error
        );

        alert(
            "Error submitting row: " +
                error.message
        );
    }
};

// ============================================================
// EDIT / UPDATE EXISTING ROW
// ============================================================

const handleThirdEdit = async (rowData) => {

    if (!rowData?.id) {
        alert(
            "Row does not exist in DB yet. Please submit first."
        );
        return;
    }

    try {

        if (!validateThirdRow(rowData)) {
            return;
        }

        const category =
            normalizeThirdCategory(
                rowData.rfiCategory
            );

        const activity =
            category === "WORK"
                ? String(
                    rowData.activity ?? ""
                ).trim()
                : "";

        const material =
            category === "MATERIAL"
                ? String(
                      thirdEditInputs[rowData.sr_no]?.material ??
                      rowData.material ??
                      ""
                  ).trim()
                : "";

        const rfiDescription =
            String(
                rowData.rfiDescription ?? ""
            ).trim();

        const enclosureIds =
            Array.isArray(rowData.enclosures)
                ? rowData.enclosures
                    .map(Number)
                    .filter(Number.isFinite)
                : [];

        if (enclosureIds.length === 0) {
            alert(
                "Please select at least one enclosure."
            );
            return;
        }

        const duplicate =
            isDuplicateThirdRow(
                {
                    ...rowData,
                    rfiCategory: category,
                    activity,
                    material,
                    rfiDescription,
                    enclosures: enclosureIds
                },
                rowData.sr_no
            );

        if (duplicate) {

            if (category === "WORK") {
                alert(
                    "The same Work RFI Category with the same Activity and RFI Description already exists."
                );
            } else if (category === "MATERIAL") {
                alert(
                    "The same Material RFI Category with the same RFI Description already exists."
                );
            } else if (
                category === "QUALITY_OR_SAFETY"
            ) {
                alert(
                    "The same Quality/Safety RFI Category with the same RFI Description already exists."
                );
            }

            return;
        }

        const payload = {
            rfiCategory: category,
            activity,
            material: material || null,
            rfiDescription,
            enclosures: enclosureIds.join(",")
        };

        const response = await fetch(
            `${API_BASE_URL}/rfi/description-update/${rowData.id}`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "include",
                body: JSON.stringify(payload)
            }
        );

        if (!response.ok) {

            const errorText =
                await response.text();

            console.error(
                "Update failed:",
                errorText
            );

            alert(
                "Error updating row: " +
                errorText
            );

            return;
        }

        let updated = {};

        try {
            updated = await response.json();
        } catch (error) {
            console.warn(
                "Update successful but response is not JSON.",
                error
            );
        }

        let updatedEnclosures =
            enclosureIds;

        if (
            updated?.enclosures !== undefined &&
            updated?.enclosures !== null
        ) {

            if (
                Array.isArray(
                    updated.enclosures
                )
            ) {

                updatedEnclosures =
                    updated.enclosures
                        .map(Number)
                        .filter(Number.isFinite);

            } else if (
                typeof updated.enclosures === "string"
            ) {

                updatedEnclosures =
                    updated.enclosures
                        .split(",")
                        .map(
                            (value) =>
                                Number(
                                    value.trim()
                                )
                        )
                        .filter(Number.isFinite);
            }
        }

        const categoryOptions =
            enclosureOptionsByCategory[
                category
            ] || [];

        const updatedEnclosureNames =
            categoryOptions
                .filter((option) =>
                    updatedEnclosures.includes(
                        Number(option.value)
                    )
                )
                .map((option) =>
                    option.label
                )
                .join(", ");

        const updatedRow = {
            ...rowData,

            id: rowData.id,

            sr_no: rowData.sr_no,

            rfiCategory: category,

            activity:
                category === "WORK"
                    ? activity
                    : "",

            material:
                category === "MATERIAL"
                    ? (updated?.material == null
                        ? material
                        : String(updated.material))
                    : "",

            rfiDescription,

            enclosures:
                updatedEnclosures,

            enclosureNames:
                updatedEnclosureNames,

            isEditing: false,

            isNew: false
        };

        setThirdTableData((prev) =>
            prev.map((row) =>
                String(row.sr_no) ===
                String(rowData.sr_no)
                    ? updatedRow
                    : row
            )
        );

        setThirdEditInputs((prev) => {
            const updatedInputs = {
                ...prev
            };

            delete updatedInputs[
                rowData.sr_no
            ];

            return updatedInputs;
        });

        setThirdOriginalRows((prev) => {
            const updatedRows = {
                ...prev
            };

            delete updatedRows[
                rowData.sr_no
            ];

            return updatedRows;
        });

        setEditingEnclosureId(null);

        alert(
            "Row updated successfully."
        );

    } catch (error) {

        console.error(
            "Update error:",
            error
        );

        alert(
            "Error updating row: " +
            error.message
        );
    }
};



// ============================================================
// ENTER EDIT MODE
// ============================================================

const [thirdOriginalRows, setThirdOriginalRows] = useState({});

const handleThirdAction = async (sr_no) => {
    const rowData = thirdTableData.find(
        (row) => row.sr_no === sr_no
    );

    if (!rowData) {
        return;
    }

    const category = rowData.rfiCategory;

    // Save original row for Cancel
    setThirdOriginalRows((prev) => ({
        ...prev,
        [sr_no]: {
            ...rowData,
            enclosures: Array.isArray(rowData.enclosures)
                ? [...rowData.enclosures]
                : []
        }
    }));

    // Always fetch latest enclosures
    if (category) {
        await fetchEnclosuresByCategory(
            category,
            true
        );
    }

    // Initialize edit values
    setThirdEditInputs((prev) => ({
        ...prev,
        [sr_no]: {
            rfiCategory:
                rowData.rfiCategory || "",

            activity:
                rowData.activity || "",

            material:
                rowData.material == null
                    ? ""
                    : String(rowData.material),

            rfiDescription:
                rowData.rfiDescription || "",

            enclosures:
                Array.isArray(rowData.enclosures)
                    ? [...rowData.enclosures]
                    : []
        }
    }));

    // Enter edit mode
    setThirdTableData((prev) =>
        prev.map((row) =>
            row.sr_no === sr_no
                ? {
                      ...row,
                      isEditing: true
                  }
                : row
        )
    );

    setEditingEnclosureId(rowData.id);
};


// ============================================================
// CANCEL EDIT
// ============================================================

const handleThirdCancelEdit = (sr_no) => {

    const originalRow = thirdOriginalRows[sr_no];

    if (!originalRow) {

        setThirdTableData((prev) =>
            prev.filter(
                (row) => row.sr_no !== sr_no
            )
        );

    } else {
        setThirdTableData((prev) =>
            prev.map((row) =>
                row.sr_no === sr_no
                    ? {
                        ...originalRow,

                        enclosures:
                            Array.isArray(
                                originalRow.enclosures
                            )
                                ? [
                                    ...originalRow.enclosures
                                ]
                                : [],

                        isEditing: false,
                        isNew: false
                    }
                    : row
            )
        );
    }

    setThirdEditInputs((prev) => {

        const updated = {
            ...prev
        };

        delete updated[sr_no];

        return updated;
    });
    setThirdOriginalRows((prev) => {

        const updated = {
            ...prev
        };

        delete updated[sr_no];

        return updated;
    });

    setEditingEnclosureId(null);
};




	

	
	
	
	// ------------------- TABLE COLUMNS -------------------

	const thirdTableColumns = [
	    {
	        Header: "Sr No",
	        accessor: "sr_no",
	    },
	    {
	        Header: "RFI Category",
	        accessor: "rfiCategory",

	        Cell: ({ row }) => {

	            const {
	                sr_no,
	                rfiCategory,
	                isEditing,
	                isNew
	            } = row.original;

	            const categoryDisabled =
	                isEditing && !isNew;

	            const canEdit =
	                isEditing || isNew;

	            if (!canEdit) {
	                return (
	                    {
	                        MATERIAL: "Material",
	                        WORK: "Work",
	                        QUALITY_OR_SAFETY:
	                            "Quality/Safety"
	                    }[rfiCategory] || ""
	                );
	            }

	            return (
	                <select
	                    value={rfiCategory ?? ""}
	                    disabled={categoryDisabled}

	                    onChange={async (e) => {

	                        const category =
	                            e.target.value;

	                        /*
	                         * Update table row.
	                         */
	                        setThirdTableData((prev) =>
	                            prev.map((item) =>
	                                item.sr_no === sr_no
	                                    ? {
	                                          ...item,
	                                          rfiCategory:
	                                              category,

	                                          enclosures: [],

	                                          material: "",

	                                          activity:
	                                              category === "WORK"
	                                                  ? item.activity
	                                                  : ""
	                                      }
	                                    : item
	                            )
	                        );


	                        handleThirdInputChange(
	                            sr_no,
	                            "rfiCategory",
	                            category
	                        );


	                        handleThirdInputChange(
	                            sr_no,
	                            "enclosures",
	                            []
	                        );

	                        // Clear material when the category changes.
	                        handleThirdInputChange(
	                            sr_no,
	                            "material",
	                            ""
	                        );

	                        if (category !== "WORK") {
	                            handleThirdInputChange(
	                                sr_no,
	                                "activity",
	                                ""
	                            );
	                        }

							if (category) {
							    await fetchEnclosuresByCategory(category, true);
							}
	                    }}

	                    className="form-select"

	                    style={{
	                        minWidth: "170px"
	                    }}
	                >

	                    <option value="">
	                        Select
	                    </option>

	                    <option value="MATERIAL">
	                        Material
	                    </option>

	                    <option value="WORK">
	                        Work
	                    </option>

	                    <option value="QUALITY_OR_SAFETY">
	                        Quality/Safety
	                    </option>

	                </select>
	            );
	        },
	    },

		{
		    Header: "Activity",
		    accessor: "activity",

		    Cell: ({ row }) => {

		        const {
		            sr_no,
		            activity,
		            rfiCategory,
		            isEditing,
		            isNew
		        } = row.original;


		        const activityAllowed =
		            rfiCategory === "WORK";


		        if (!activityAllowed) {

		            return (
		                <input
		                    type="text"
		                    value=""
		                    disabled
		                    placeholder="N/A"
		                    className="form-control"
		                />
		            );
		        }

		        if (isEditing || isNew) {

		            return (
		                <input
		                    type="text"
		                    value={
		                        thirdEditInputs[
		                            sr_no
		                        ]?.activity ??
		                        activity ??
		                        ""
		                    }
		                    onChange={(e) =>
		                        handleThirdInputChange(
		                            sr_no,
		                            "activity",
		                            e.target.value
		                        )
		                    }
		                    className="form-control"
		                    placeholder="Enter Activity"
		                />
		            );
		        }
		        return activity || "";
		    }
		},

		{
		    Header: "Material",
		    accessor: "material",

		    Cell: ({ row }) => {
		        const {
		            sr_no,
		            material,
		            rfiCategory,
		            isEditing,
		            isNew
		        } = row.original;

		        if (rfiCategory !== "MATERIAL") {
		            return (
		                <input
		                    type="text"
		                    value=""
		                    disabled
		                    placeholder="N/A"
		                    className="form-control"
		                />
		            );
		        }

		        if (isEditing || isNew) {
		            const selectedMaterial =
		                thirdEditInputs[sr_no]?.material ??
		                material ??
		                "";

		            return (
		                <select
		                    className="form-select"
		                    value={
		                        selectedMaterial == null
		                            ? ""
		                            : String(selectedMaterial)
		                    }
		                    disabled={loadingMaterials}
		                    onChange={(e) =>
		                        handleThirdInputChange(
		                            sr_no,
		                            "material",
		                            e.target.value
		                        )
		                    }
		                >
		                    <option value="">
		                        {loadingMaterials
		                            ? "Loading materials..."
		                            : "Select Material"}
		                    </option>

		                    {materialOptions.map((option) => {
		                        const isSelectedInAnotherRow =
		                            thirdTableData.some((otherRow) => {
		                                return (
		                                    otherRow.sr_no !== sr_no &&
		                                    otherRow.rfiCategory === "MATERIAL" &&
		                                    String(otherRow.material ?? "") ===
		                                        String(option.value) &&
		                                    String(otherRow.material ?? "") !== ""
		                                );
		                            });

		                        return (
		                            <option
		                                key={option.value}
		                                value={String(option.value)}
		                                disabled={isSelectedInAnotherRow}
		                            >
		                                {option.label}
		                                {isSelectedInAnotherRow
		                                    ? " (Already Selected)"
		                                    : ""}
		                            </option>
		                        );
		                    })}
		                </select>
		            );
		        }

		        const selectedOption = materialOptions.find(
		            (option) =>
		                String(option.value) === String(material ?? "")
		        );

		        return selectedOption?.label ?? "";
		    }
		},
	    {
	        Header: "RFI Description",
	        accessor: "rfiDescription",

	        Cell: ({ row }) => {

	            const {
	                sr_no,
	                rfiDescription,
	                isEditing,
	                isNew
	            } = row.original;

	            const canEdit =
	                isEditing || isNew;

	            if (canEdit) {

	                return (
	                    <input
	                        type="text"

	                        value={
	                            thirdEditInputs[
	                                sr_no
	                            ]?.rfiDescription ??
	                            rfiDescription ??
	                            ""
	                        }

	                        onChange={(e) =>
	                            handleThirdInputChange(
	                                sr_no,
	                                "rfiDescription",
	                                e.target.value
	                            )
	                        }

	                        className="form-control"

	                        placeholder="Enter RFI Description"
	                    />
	                );
	            }

	            return rfiDescription || "";
	        },
	    },


		{
		    Header: "Enclosure/Attachments",
		    accessor: "enclosures",

		    Cell: ({ row }) => {

		        const {
		            sr_no,
		            enclosures,
		            rfiCategory,
		            isEditing,
		            isNew
		        } = row.original;



		        const categoryOptions =
		            enclosureOptionsByCategory[
		                rfiCategory
		            ] || [];


		        const selectedEnclosures =
		            Array.isArray(enclosures)
		                ? enclosures
		                      .map(Number)
		                      .filter(
		                          (id) =>
		                              Number.isFinite(id)
		                      )
		                : (
		                    typeof enclosures === "string"
		                        ? enclosures
		                              .split(",")
		                              .map(
		                                  (id) =>
		                                      Number(
		                                          id.trim()
		                                      )
		                              )
		                              .filter(
		                                  (id) =>
		                                      Number.isFinite(id)
		                              )
		                        : []
		                );

		        const selectedOptions =
		            categoryOptions.filter(
		                (option) =>
		                    selectedEnclosures.includes(
		                        Number(option.value)
		                    )
		            );


		        if (isEditing || isNew) {

		            return (
						<Select
						    isMulti
						    isDisabled={!rfiCategory}
						    options={categoryOptions}
						    value={selectedOptions}
						    onChange={(selectedValues) => {
						        const newEnclosureIds = selectedValues
						            ? selectedValues.map((option) => Number(option.value))
						            : [];

						        handleThirdInputChange(
						            sr_no,
						            "enclosures",
						            newEnclosureIds
						        );
						    }}
						    placeholder={
						        rfiCategory
						            ? "Select Enclosures"
						            : "Select RFI Category first"
						    }
						    className="react-select-container"
						    classNamePrefix="react-select"
						    menuPortalTarget={document.body}
						    menuPosition="fixed"
						    styles={{
						        menuPortal: (base) => ({
						            ...base,
						            zIndex: 99999
						        })
						    }}
						/>
		            );
		        }

		        if (
		            selectedOptions.length > 0
		        ) {

		            return selectedOptions
		                .map(
		                    (option) =>
		                        option.label
		                )
		                .join(", ");
		        }


		        return "";
		    },
		},
		{
		    Header: "Action",
		    accessor: "action",

		    Cell: ({ row }) => {

		        const {
		            id,
		            sr_no,
		            isEditing,
		            isNew,
		            canDelete
		        } = row.original;

		        const handleClick = async () => {

		            if (isNew) {
		                await handleThirdSubmit(row.original);
		                return;
		            }

		            if (isEditing) {
		                await handleThirdEdit(row.original);
		                return;
		            }

		            await handleThirdAction(sr_no);
		        };

		        if (isEditing || isNew) {

		            return (
		                <div className="irf-edit-inline">

		                    <button
		                        type="button"
		                        onClick={handleClick}
		                        className="irf-btn-save btn btn-primary"
		                    >
		                        {isNew ? "Submit" : "Save"}
		                    </button>

		                    <button
		                        type="button"
		                        onClick={() =>
		                            handleThirdCancelEdit(sr_no)
		                        }
		                        className="irf-btn-cancel btn btn-white"
		                    >
		                        Cancel
		                    </button>

		                </div>
		            );
		        }

		        return (
		            <div className="irf-action-buttons">

		                <button
		                    type="button"
		                    onClick={handleClick}
		                    className="irf-btn-edit"
		                >
		                    Edit
		                </button>

		                {canDelete && (
		                    <button
		                        type="button"
		                        onClick={() =>
		                            handleDeleteRfiDescription(id)
		                        }
		                        className="irf-btn-delete"
		                    >
		                        Delete
		                    </button>
		                )}

		            </div>
		        );
		    }
		}
	];
	
	

	return (
		<div className="dashboard create-rfi inspection three-table-page">
			<div className="right">
				<div className="dashboard-main">
					<div className="irf-rfi-table-container">
						<h2 className="irf-section-heading">REFERENCE FORM</h2>

						{/* Dropdowns */}
						<div className="irf-form-row">
							<div className="irf-form-fields">
								<label>Select Form: </label>
								<select
									value={selectedOption}
									onChange={(e) => {
										setSelectedOption(e.target.value);
										setSubOption("");
										setSubOptionId("");
										setChecklistItems([]);
										setEditingId(null);
										setEditDescription("");
									}}
								>
									<option value="">-- Select --</option>
									<option value="first">RFI Enclosure List</option>
									<option value="second">Checklist Description</option>
									<option value="third">RFI Description</option>
								</select>

							</div>
							{/*						{selectedOption === "first" && <ReferenceForm />}
*/}
							<div className="irf-form-fields">
								{selectedOption === "second" && (
									<>
										<label>Sub Option: </label>
										<select value={subOptionId} onChange={handleSubOptionChange}>
											<option value="">-- Select Enclosure --</option>
											{Array.isArray(enclosureList) &&
												enclosureList.map((enc) => (
													<option key={enc.id} value={enc.id}>
														{enc.encloserName}
													</option>
												))}
										</select>




									</>
								)}
							</div>
						</div>

						{/* Add Checklist Descriptions */}

						{selectedOption === "second" &&
						    subOptionId && (

						        <div className="irf-add-description-form">

						            <h3>
						                Add Checklist Descriptions
						            </h3>

						            {newChecklistDescriptions.map(
						                (checklistDescription, index) => (

						                    <div
						                        className="irf-form-row"
						                        key={index}
						                    >

						                        <input
						                            type="text"
						                            value={
						                                checklistDescription
						                            }
						                            onChange={(e) =>
						                                handleChecklistDescriptionChange(
						                                    index,
						                                    e.target.value
						                                )
						                            }
						                            placeholder="Enter checklist description"
						                            className="irf-description-input"
						                        />

												{newChecklistDescriptions.length > 1 && (
												    <button
												        type="button"
												        className="btn btn-danger"
												        onClick={() =>
												            handleRemoveChecklistDescriptionRow(index)
												        }
												        style={{
												            backgroundColor: "#dc3545",
												            borderColor: "#dc3545",
												            color: "#fff",
												            transition: "all 0.2s ease",
												        }}
												        onMouseEnter={(e) => {
												            e.currentTarget.style.backgroundColor = "#b02a37";
												            e.currentTarget.style.borderColor = "#b02a37";
												        }}
												        onMouseLeave={(e) => {
												            e.currentTarget.style.backgroundColor = "#dc3545";
												            e.currentTarget.style.borderColor = "#dc3545";
												        }}
												    >
												        Remove
												    </button>
												)}

						                    </div>

						                )
						            )}

									<div
									    className="irf-form-row"
									    style={{
									        marginTop: "15px",
									        gap: "10px",
									        justifyContent: "center",
									        alignItems: "center",
									        width: "100%"
									    }}
									>
									    <button
									        type="button"
									        className="btn btn-secondary"
									        onClick={handleAddChecklistDescriptionRow}
									    >
									        + Add Another Row
									    </button>

									    <button
									        type="button"
									        className="btn btn-primary"
									        onClick={handleAddChecklistDescriptions}
									    >
									        Save All
									    </button>
									</div>

						        </div>
						    )}

						

						{/* Display selected sub-option */}
						{selectedOption === "second" && subOption && (
							<div className="irf-selected-suboption">
								<h3>Checklist for: {subOption}</h3>
							</div>
						)}

						{/* Table Controls */}
						<div className="irf-table-top-bar">
							<div className="left-controls">
								<label>
									Show{" "}
									<select
										value={pageSize}
										onChange={(e) => {
											setPageSize(Number(e.target.value));
											tableSetPageSize(Number(e.target.value));
										}}
									>
										{[5, 10, 20].map((size) => (
											<option key={size} value={size}>
												{size}
											</option>
										))}
									</select>{" "}
									entries
								</label>
							</div>
							<div className="right-controls">
							    <div style={{ position: "relative", display: "inline-block" }}>
							        <input
							            className="irf-input search"
							            value={
							                selectedOption === "first"
							                    ? firstSearchInput
							                    : selectedOption === "second"
							                    ? secondSearchInput
							                    : thirdSearchInput
							            }
							            onChange={(e) => {
							                const value = e.target.value;

							                if (selectedOption === "first") {
							                    setFirstSearchInput(value);
							                    setGlobalFilter1(value || undefined);
							                    gotoPage1(0);
							                } else if (selectedOption === "second") {
							                    setSecondSearchInput(value);
							                    setGlobalFilter2(value || undefined);
							                    gotoPage2(0);
							                } else {
							                    setThirdSearchInput(value);
							                    setThirdPageIndex(0);
							                    setThirdCurrentPage(1);
							                }
							            }}
							            placeholder={"Search.."}
							        />

							        {(
							            (selectedOption === "first" && firstSearchInput) ||
							            (selectedOption === "second" && secondSearchInput) ||
							            (selectedOption === "third" && thirdSearchInput)
							        ) && (
							            <span
							                style={{
							                    position: "absolute",
							                    right: "10px",
							                    top: "50%",
							                    transform: "translateY(-50%)",
							                    cursor: "pointer",
							                    fontSize: "18px",
							                    color: "#777",
							                    userSelect: "none"
							                }}
							                onClick={() => {
							                    if (selectedOption === "first") {
							                        setFirstSearchInput("");
							                        setGlobalFilter1(undefined);
							                        gotoPage1(0);
							                    } else if (selectedOption === "second") {
							                        setSecondSearchInput("");
							                        setGlobalFilter2(undefined);
							                        gotoPage2(0);
							                    } else {
							                        setThirdSearchInput("");
							                        setThirdPageIndex(0);
							                        setThirdCurrentPage(1);
							                    }
							                }}
							            >
							                ✕
							            </span>
							        )}
							    </div>
							</div>
						</div>

						<div style={{ display: "flex", justifyContent: "flex-end", margin: "6px 0" }}>
							{(selectedOption === "first") && (
								<button
									className="btn btn-primary"
									onClick={() => {
										handleAddRow();
										setTimeout(() => {
											gotoPage(pageOptions.length > 0 ? pageOptions.length - 1 : 0);
										}, 0);
									}}
								>
									Add Row
								</button>
							)}
							{selectedOption === "third" && (
								<button className="btn btn-primary" onClick={handleThirdAddRow}>Add Row</button>
							)}

						</div>



						{/* Table */}
						{/* ============================================================
						    TABLE
						    ============================================================ */}

						{(
						    selectedOption === "first" ||
						    selectedOption === "second"
						) && (

						    <div className="table-section">

						        <div className="table-wrapper">

						            <table
						                {...getTableProps()}
						                className="irf-responsive-table"
						            >

						                <thead>

						                    {headerGroups.map(
						                        (group) => (

						                            <tr
						                                {...group.getHeaderGroupProps()}
						                            >

						                                {group.headers.map(
						                                    (col) => (

						                                        <th
						                                            {...col.getHeaderProps()}
						                                        >
						                                            {col.render(
						                                                "Header"
						                                            )}
						                                        </th>

						                                    )
						                                )}

						                            </tr>

						                        )
						                    )}

						                </thead>


						                <tbody
						                    {...(
						                        selectedOption === "first"
						                            ? getTableBodyProps1()
						                            : getTableBodyProps2()
						                    )}
						                >

						                    {/* =================================================
						                        FIRST - LOADING
						                        ================================================= */}

						                    {selectedOption === "first" &&
						                    isEnclosureLoading ? (

						                        <tr>

						                            <td
						                                colSpan={
						                                    activeColumns.length
						                                }
						                                className="irf-no-data"
						                            >

						                                <div
						                                    style={{
						                                        display: "flex",
						                                        justifyContent:
						                                            "center",
						                                        alignItems:
						                                            "center",
						                                        gap: "10px",
						                                        padding: "20px"
						                                    }}
						                                >

						                                    <span
						                                        className="spinner-border spinner-border-sm"
						                                        role="status"
						                                        aria-hidden="true"
						                                    />

						                                    <span>
						                                        Loading enclosures...
						                                    </span>

						                                </div>

						                            </td>

						                        </tr>

						                    ) : selectedOption === "second" &&
						                      !subOptionId ? (

						                        /* =============================================
						                           SECOND - NO ENCLOSURE SELECTED
						                           ============================================= */

						                        <tr>

						                            <td
						                                colSpan={
						                                    activeColumns.length
						                                }
						                                className="irf-no-data"
						                            >

						                                Please select an enclosure first

						                            </td>

						                        </tr>

						                    ) : selectedOption === "second" &&
						                      isChecklistLoading ? (

						                        /* =============================================
						                           SECOND - LOADING CHECKLIST
						                           ============================================= */

						                        <tr>

						                            <td
						                                colSpan={
						                                    activeColumns.length
						                                }
						                                className="irf-no-data"
						                            >

						                                <div
						                                    style={{
						                                        display: "flex",
						                                        justifyContent:
						                                            "center",
						                                        alignItems:
						                                            "center",
						                                        gap: "10px",
						                                        padding: "20px"
						                                    }}
						                                >

						                                    <span
						                                        className="spinner-border spinner-border-sm"
						                                        role="status"
						                                        aria-hidden="true"
						                                    />

						                                    <span>
						                                        Loading checklist items...
						                                    </span>

						                                </div>

						                            </td>

						                        </tr>

						                    ) : (
						                        /* =============================================
						                           DATA / NO DATA
						                           ============================================= */

						                        (
						                            selectedOption === "first"
						                                ? page1
						                                : page2
						                        ).length > 0 ? (

						                            (
						                                selectedOption === "first"
						                                    ? page1
						                                    : page2
						                            ).map((row) => {

						                                (
						                                    selectedOption === "first"
						                                        ? prepareRow1
						                                        : prepareRow2
						                                )(row);

						                                return (

						                                    <tr
						                                        {...row.getRowProps()}
						                                        key={
						                                            row.original.id
						                                        }
						                                    >

						                                        {row.cells.map(
						                                            (cell) => {

						                                                const columnId =
						                                                    cell.column.id;

						                                                const rowId =
						                                                    row.original
						                                                        ? row.original.id
						                                                        : undefined;

						                                                return (

						                                                    <td
						                                                        {...cell.getCellProps()}
						                                                    >

						                                                        {
						                                                            columnId ===
						                                                                "encloserName" &&
						                                                            row.original &&
						                                                            editingEnclosureId ===
						                                                                rowId
						                                                                ? (

						                                                                    <input
						                                                                        value={
						                                                                            editInputs[
						                                                                                rowId
						                                                                            ] ??
						                                                                            ""
						                                                                        }
						                                                                        onChange={(
						                                                                            e
						                                                                        ) =>
						                                                                            setEditInputs(
						                                                                                (
						                                                                                    prev
						                                                                                ) => ({
						                                                                                    ...prev,
						                                                                                    [rowId]:
						                                                                                        e
						                                                                                            .target
						                                                                                            .value
						                                                                                })
						                                                                            )
						                                                                        }
						                                                                        placeholder="Enter enclosure name"
						                                                                    />

						                                                                )
						                                                                : (

						                                                                    cell.render(
						                                                                        "Cell"
						                                                                    )

						                                                                )
						                                                        }

						                                                    </td>

						                                                );
						                                            }
						                                        )}

						                                    </tr>

						                                );
						                            })

						                        ) : (

						                            /* =========================================
						                               NO DATA AFTER SELECTION
						                               ========================================= */

						                            <tr>

						                                <td
						                                    colSpan={
						                                        activeColumns.length
						                                    }
						                                    className="irf-no-data"
						                                >

						                                    {selectedOption === "second"
						                                        ? "No checklist items available"
						                                        : "No data available"}

						                                </td>

						                            </tr>

						                        )
						                    )}

						                </tbody>

						            </table>

						        </div>

						    </div>

						)}

						{/* Third Table */}
						{selectedOption === "third" && (
						    <div className="table-section">
						        <div className="table-wrapper">
						            <table className="irf-responsive-table">
						                <thead>
						                    <tr>
						                        {thirdTableColumns.map((col) => (
						                            <th key={col.accessor}>{col.Header}</th>
						                        ))}
						                    </tr>
						                </thead>

										<tbody>
										    {isDescLoading ? (

										        <tr>

										            <td
										                colSpan={
										                    thirdTableColumns.length
										                }
										                className="irf-no-data"
										            >
										                <div
										                    style={{
										                        display: "flex",
										                        justifyContent:
										                            "center",
										                        alignItems:
										                            "center",
										                        gap: "10px",
										                        padding: "20px"
										                    }}
										                >

										                    <span
										                        className="spinner-border spinner-border-sm"
										                        role="status"
										                        aria-hidden="true"
										                    />

										                    <span>
										                        Loading data...
										                    </span>

										                </div>
										            </td>

										        </tr>

										    ) : thirdPaginated.length > 0 ? (

										        thirdPaginated.map((row) => (

										            <tr key={row.sr_no}>

										                {thirdTableColumns.map(
										                    (col) => (

										                        <td
										                            key={
										                                col.accessor
										                            }
										                        >

										                            {col.Cell
										                                ? col.Cell({
										                                      row: {
										                                          original:
										                                              row
										                                      }
										                                  })
										                                : row[
										                                      col.accessor
										                                  ]}

										                        </td>

										                    )
										                )}

										            </tr>

										        ))

										    ) : (
										        <tr>

										            <td
										                colSpan={
										                    thirdTableColumns.length
										                }
										                className="irf-no-data"
										            >
										                No data available
										            </td>

										        </tr>

										    )}

										</tbody>
						            </table>
						        </div>
						    </div>
						)}

						{/* Pagination */}
						<div className="d-flex align-items-center justify-content-between mt-2">
							<span className="irf-showing-entries">
							{selectedOption === "third" ? (
								<>
									Showing{" "}
									{thirdTotalRows === 0
										? 0
										: thirdPageIndex * pageSize + 1}{" "}
									to{" "}
									{Math.min(
										(thirdPageIndex + 1) * pageSize,
										thirdTotalRows
									)}{" "}
									of {thirdTotalRows} entries
								</>
							) : selectedOption === "first" ? (
								<>
									Showing{" "}
									{stateFirst.pageIndex * pageSize + 1} to{" "}
									{Math.min(
										(stateFirst.pageIndex + 1) * pageSize,
										table1Data.length
									)}{" "}
									of {table1Data.length} entries
								</>
							) : selectedOption === "second" ? (
								<>
									Showing{" "}
									{stateSecond.pageIndex * pageSize + 1} to{" "}
									{Math.min(
										(stateSecond.pageIndex + 1) * pageSize,
										checklistItems.length
									)}{" "}
									of {checklistItems.length} entries
								</>
							) : null}
							</span>


							{(selectedOption === "first" || selectedOption === "second") && (
								<>
									{/* Pagination Controls */}
									<div className="irf-pagination">
										<button
											disabled={selectedOption === "first" ? !canPreviousPage1 : !canPreviousPage2}
											onClick={selectedOption === "first" ? previousPage1 : previousPage2}
										>
											Prev
										</button>
										{[...(selectedOption === "first" ? pageOptions1 : pageOptions2).keys()].map(i => (
											<button
												key={i}
												className={
													i === (selectedOption === "first" ? stateFirst.pageIndex : stateSecond.pageIndex)
														? "irf-activePage"
														: ""
												}
												onClick={() => (selectedOption === "first" ? gotoPage1(i) : gotoPage2(i))}
											>
												{i + 1}
											</button>
										))}
										<button
											disabled={selectedOption === "first" ? !canNextPage1 : !canNextPage2}
											onClick={selectedOption === "first" ? nextPage1 : nextPage2}
										>
											Next
										</button>
									</div>
								</>

							)}
							{selectedOption === "third" && (
							    <div className="irf-pagination">
							        <button
							            disabled={thirdPageIndex === 0}
							            onClick={() =>
							                setThirdPageIndex((i) => Math.max(i - 1, 0))
							            }
							        >
							            Prev
							        </button>

							        {(() => {
							            const totalPages = thirdTotalPages;
							            const currentPage = thirdPageIndex;

							            if (totalPages <= 7) {
							                return [...Array(totalPages).keys()].map((i) => (
							                    <button
							                        key={i}
							                        className={
							                            i === currentPage
							                                ? "irf-activePage"
							                                : ""
							                        }
							                        onClick={() =>
							                            setThirdPageIndex(i)
							                        }
							                    >
							                        {i + 1}
							                    </button>
							                ));
							            }

							            const pages = [];

							            // First page
							            pages.push(
							                <button
							                    key={0}
							                    className={
							                        currentPage === 0
							                            ? "irf-activePage"
							                            : ""
							                    }
							                    onClick={() =>
							                        setThirdPageIndex(0)
							                    }
							                >
							                    1
							                </button>
							            );

							            // Left ellipsis
							            if (currentPage > 3) {
							                pages.push(
							                    <span
							                        key="left-ellipsis"
							                        className="irf-ellipsis"
							                    >
							                        ...
							                    </span>
							                );
							            }

							            // Middle pages
							            const start = Math.max(
							                1,
							                currentPage - 1
							            );

							            const end = Math.min(
							                totalPages - 2,
							                currentPage + 1
							            );

							            for (let i = start; i <= end; i++) {
							                pages.push(
							                    <button
							                        key={i}
							                        className={
							                            i === currentPage
							                                ? "irf-activePage"
							                                : ""
							                        }
							                        onClick={() =>
							                            setThirdPageIndex(i)
							                        }
							                    >
							                        {i + 1}
							                    </button>
							                );
							            }

							            // Right ellipsis
							            if (currentPage < totalPages - 4) {
							                pages.push(
							                    <span
							                        key="right-ellipsis"
							                        className="irf-ellipsis"
							                    >
							                        ...
							                    </span>
							                );
							            }

							            // Last page
							            pages.push(
							                <button
							                    key={totalPages - 1}
							                    className={
							                        currentPage === totalPages - 1
							                            ? "irf-activePage"
							                            : ""
							                    }
							                    onClick={() =>
							                        setThirdPageIndex(
							                            totalPages - 1
							                        )
							                    }
							                >
							                    {totalPages}
							                </button>
							            );

							            return pages;
							        })()}

							        <button
							            disabled={
							                thirdPageIndex >= thirdTotalPages - 1
							            }
							            onClick={() =>
							                setThirdPageIndex((i) =>
							                    Math.min(
							                        i + 1,
							                        thirdTotalPages - 1
							                    )
							                )
							            }
							        >
							            Next
							        </button>
							    </div>
							)}

						</div>


					</div>
				</div>
			</div>
		</div>
	);
};

export default InspectionReferenceForm;