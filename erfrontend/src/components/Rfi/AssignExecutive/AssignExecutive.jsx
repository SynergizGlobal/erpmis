import React, { useState, useEffect, useRef } from "react";
import Select from "react-select";
import axios from "axios";
import "./AssignExecutive.css";
import { API_BASE_URL } from "../../../config";
import { FaTrashAlt } from "react-icons/fa";

const buildRepeatedParams = (values) => {
    const params = new URLSearchParams();

    Object.entries(values).forEach(([key, value]) => {
        (Array.isArray(value) ? value : [value]).forEach(item => {
            if (item !== null && item !== undefined && String(item).trim() !== "") {
                params.append(key, String(item));
            }
        });
    });

    return params;
};

// Label row shown above every multi-select: the field title on the left and a
// small boxed "Select All" checkbox (with a selected/total count) on the right.
const MultiSelectToolbar = ({ title, label, selectedCount, totalCount, onToggleAll, disabled }) => {
    const allSelected = totalCount > 0 && selectedCount === totalCount;
    const partiallySelected = selectedCount > 0 && selectedCount < totalCount;

    return (
        <div className="fieldLabelRow">
            <label>{title}</label>
            <label
                className={`selectAllCheck${disabled ? " disabled" : ""}`}
                title={`${selectedCount} ${label} selected`}
            >
                <input
                    type="checkbox"
                    checked={allSelected}
                    ref={el => {
                        if (el) el.indeterminate = partiallySelected;
                    }}
                    onChange={event => onToggleAll(event.target.checked)}
                    disabled={disabled}
                />
                <span>Select All</span>
                <span className="selectAllCount">{selectedCount}/{totalCount}</span>
            </label>
        </div>
    );
};

const AssignExecutive = () => {

    const [formState, setFormState] = useState({
        project: "",
        projectId: "",
        contract: [],
        contractId: [],
        structureType: [],
        structure: [],
        structureId: [],
        structureContractIds: [],
        executive: [],
        dyHodUserId: "",
        department: "",
        userId: ""
    });

    const [errors, setErrors] = useState({}); // error state
    const tableRef = useRef(null);
    const [projectOptions, setProjectOptions] = useState([]);
    const [projectIdMap, setProjectIdMap] = useState({});
    const [contractOptions, setContractOptions] = useState([]);
    const [contractIdMap, setContractIdMap] = useState({});
    const [structureTypeOptions, setStructureTypeOptions] = useState([]);
    const [structureOptions, setStructureOptions] = useState([]);
    const [executives, setExecutives] = useState([]);
    const [rfiIds, setRfiIds] = useState([]);

    const [assignments, setAssignments] = useState([]);

    const [message, setMessage] = useState("");
    const [entriesPerPage, setEntriesPerPage] = useState(5);
    const [currentPage, setCurrentPage] = useState(1);
    const [searchTerm, setSearchTerm] = useState("");
	const [logProjectFilter, setLogProjectFilter] = useState("");
    const [logContractFilter, setLogContractFilter] = useState("");
    const [logStructureTypeFilter, setLogStructureTypeFilter] = useState("");
    const [logStructureFilter, setLogStructureFilter] = useState("");
    const isEditable = true;
    const [isSubmitting, setIsSubmitting] = useState(false);
    const submitLockRef = useRef(false);
    const contractLoadRequestRef = useRef(0);
    // Reset the entire form and all dependent dropdown options.
    const resetForm = () => {
        contractLoadRequestRef.current += 1;
        setFormState({
            project: "",
            projectId: "",
            contract: [],
            contractId: [],
            structureType: [],
            structure: [],
            structureId: [],
            structureContractIds: [],
            executive: [],
            dyHodUserId: "",
            department: "",
            userId: "",
        });
        setErrors({});
        setMessage("");
        setContractOptions([]);
        setContractIdMap({});
        setStructureTypeOptions([]);
        setStructureOptions([]);
        setExecutives([]);
        setRfiIds([]);
    };

    // Each filter's options are calculated using the other active filters.
    // Changing one filter therefore does not clear any other selected filter.
    const matchesLogFilters = (item, excludedFilter = "") => {
        return (
            (excludedFilter === "project" || !logProjectFilter || item.project === logProjectFilter) &&
            (excludedFilter === "contract" || !logContractFilter || item.contract === logContractFilter) &&
            (excludedFilter === "structureType" || !logStructureTypeFilter || item.structureType === logStructureTypeFilter) &&
            (excludedFilter === "structure" || !logStructureFilter || item.structure === logStructureFilter)
        );
    };

    const uniqueSorted = values =>
        [...new Set(values.filter(value => value !== null && value !== undefined && String(value).trim() !== ""))]
            .sort((a, b) => String(a).localeCompare(String(b)));

    const logProjectOptions = uniqueSorted(
        assignments.filter(item => matchesLogFilters(item, "project")).map(item => item.project)
    );
    const logContractOptions = uniqueSorted(
        assignments.filter(item => matchesLogFilters(item, "contract")).map(item => item.contract)
    );
    const logStructureTypeOptions = uniqueSorted(
        assignments.filter(item => matchesLogFilters(item, "structureType")).map(item => item.structureType)
    );
    const logStructureOptions = uniqueSorted(
        assignments.filter(item => matchesLogFilters(item, "structure")).map(item => item.structure)
    );

    const filteredData = assignments.filter(item => {
        const matchesSearch = [
            item.project,
            item.contract,
            item.structureType,
            item.structure,
            item.assignedExecutive
        ].some(value =>
            String(value ?? "").toLowerCase().includes(searchTerm.trim().toLowerCase())
        );

        return matchesLogFilters(item) && matchesSearch;
    });
    const totalPages = Math.max(1, Math.ceil(filteredData.length / entriesPerPage));
    const startIndex = (currentPage - 1) * entriesPerPage;
    const endIndex = startIndex + entriesPerPage;
    const paginatedData = filteredData.slice(startIndex, endIndex);

    useEffect(() => {
        fetchAssignments();
    }, []);

    const fetchAssignments = async () => {
        try {
            const response = await axios.get(`${API_BASE_URL}/rfi/getAssinedExecutiveLogs`);
            setAssignments(response.data || []);
        } catch (error) {
            console.error("❌ Error fetching assignments:", error);
        }
    };

    useEffect(() => {
        axios
            .get(`${API_BASE_URL}/rfi/assign-executive/projects`, {
                withCredentials: true,
            })
            .then((response) => {
                const options = response.data.map((project) => ({
                    value: project.projectName,
                    label: project.projectName
                }));

                const map = {};
                response.data.forEach((project) => {
                    map[project.projectName] = project.projectId;
                });

                setProjectOptions(options);
                setProjectIdMap(map);
            })
            .catch((error) => {
                console.error("Error fetching project names:", error);
            });
    }, [API_BASE_URL]);

    // Disabled state shared by each select and its Select All toolbar.
    const contractDisabled = !isEditable || !formState.projectId;
    const structureTypeDisabled =
        !isEditable || !formState.contractId?.length || structureTypeOptions.length === 0;
    const structureDisabled =
        !isEditable || !formState.structureType?.length || structureOptions.length === 0;
    const executiveDisabled =
        !isEditable || !formState.structure?.length || executives.length === 0;

    // Each apply* function receives the full list of selected option objects.
    // It is used by the dropdown (onChange) and by the Select All checkbox.
    const applyContractSelection = async (selectedContracts) => {
        // Ensure that only the latest contract-selection request can update the form.
        const requestId = ++contractLoadRequestRef.current;

        const contractNames = selectedContracts.map(
            option => option.contractName ?? option.label
        );
        const contractIds = [...new Set(
            selectedContracts.map(option => String(option.contractId ?? option.value))
        )];

        // Preserve current selections while the dependent options are reloaded.
        const previouslySelectedTypes = [...formState.structureType];
        const previouslySelectedStructures = [...formState.structure];
        const previouslySelectedExecutives = [...formState.executive];

        // Changing contracts must not immediately clear the other selections.
        setFormState(prev => ({
            ...prev,
            contract: contractNames,
            contractId: contractIds
        }));

        setErrors(prev => ({
            ...prev,
            contract: "",
            structureType: "",
            structure: "",
            executive: ""
        }));

        // Clear dependent selections only when no contracts remain selected.
        if (contractIds.length === 0) {
            setStructureTypeOptions([]);
            setStructureOptions([]);
            setExecutives([]);

            setFormState(prev => ({
                ...prev,
                contract: [],
                contractId: [],
                structureType: [],
                structure: [],
                structureId: [],
                structureContractIds: [],
                executive: [],
                dyHodUserId: "",
                department: "",
                userId: ""
            }));
            return;
        }

        try {
            // Load structure types and executives for all currently selected contracts.
            const [typeResponse, executiveResponse] = await Promise.all([
                axios.get(`${API_BASE_URL}/rfi/assign-executive/structureType`, {
                    params: buildRepeatedParams({ contractIds })
                }),
                axios.get(`${API_BASE_URL}/rfi/getExecutivesList`, {
                    params: buildRepeatedParams({ contractIds })
                })
            ]);

            // Ignore responses belonging to an older selection.
            if (requestId !== contractLoadRequestRef.current) return;

            // Build unique structure-type options.
            const typeRows = Array.isArray(typeResponse.data)
                ? typeResponse.data
                : [];

            const uniqueTypes = Array.from(new Set(
                typeRows
                    .map(item => typeof item === "string"
                        ? item
                        : item?.structureType ??
                          item?.structureTypeFk ??
                          item?.structure_type ??
                          item?.structure_type_fk)
                    .filter(type => type != null && String(type).trim() !== "")
                    .map(type => String(type).trim())
            )).sort((a, b) => a.localeCompare(b));

            const newTypeOptions = uniqueTypes.map(type => ({
                value: type,
                label: type,
                structureType: type
            }));

            setStructureTypeOptions(newTypeOptions);

            // Keep only previously selected types that still belong to
            // at least one of the currently selected contracts.
            const retainedTypes = previouslySelectedTypes.filter(type =>
                uniqueTypes.some(availableType =>
                    String(availableType) === String(type)
                )
            );

            // Build unique executive options.
            const executiveRows = Array.isArray(executiveResponse.data)
                ? executiveResponse.data
                : [];

            const uniqueExecutives = Array.from(
                new Map(
                    executiveRows
                        .filter(exec => exec?.userId)
                        .map(exec => [String(exec.userId), exec])
                ).values()
            );

            const newExecutiveOptions = uniqueExecutives.map(exec => ({
                value: exec.userName,
                label: `${exec.department || "Department"} - ${exec.userName}`,
                department: exec.department || "",
                userId: String(exec.userId)
            }));

            setExecutives(newExecutiveOptions);

            // Retain selected executives that are still available for the
            // remaining selected contracts.
            const retainedExecutives = previouslySelectedExecutives.filter(selected =>
                newExecutiveOptions.some(available =>
                    String(available.userId) === String(selected.userId)
                )
            );

            // Reload structures only when at least one previously selected
            // structure type is still valid. The request includes ALL selected contracts.
            let newStructureOptions = [];
            let retainedStructures = [];

            if (retainedTypes.length > 0) {
                const structureParams = new URLSearchParams();
                contractIds.forEach(id =>
                    structureParams.append("contractIds", String(id))
                );
                retainedTypes.forEach(type =>
                    structureParams.append("structureTypes", String(type))
                );

                const structureResponse = await axios.get(
                    `${API_BASE_URL}/rfi/assign-executive/structure?${structureParams.toString()}`
                );

                if (requestId !== contractLoadRequestRef.current) return;

                const responseRows = Array.isArray(structureResponse.data)
                    ? structureResponse.data
                    : Array.isArray(structureResponse.data?.data)
                        ? structureResponse.data.data
                        : [];

                // Group by structure name but preserve every contract/type/ID mapping.
                const groupedStructures = new Map();

                responseRows.forEach(item => {
                    const contractId = String(
                        item.contractId ??
                        item.contract_id ??
                        item.contract_id_fk ??
                        ""
                    ).trim();

                    const structureId =
                        item.structureId ??
                        item.structure_id ??
                        item.structureIdFk ??
                        item.structure_id_fk ??
                        item.id;

                    const structureName = String(
                        item.structure ??
                        item.structureName ??
                        item.structure_name ??
                        item.name ??
                        ""
                    ).trim();

                    const structureType = String(
                        item.structureTypeFk ??
                        item.structureType ??
                        item.structure_type ??
                        item.structure_type_fk ??
                        ""
                    ).trim();

                    if (!contractId || structureId == null || !structureName || !structureType) {
                        return;
                    }

                    const key = structureName.toLowerCase();

                    if (!groupedStructures.has(key)) {
                        groupedStructures.set(key, {
                            value: structureName,
                            label: structureName,
                            mappings: []
                        });
                    }

                    const option = groupedStructures.get(key);
                    const mappingExists = option.mappings.some(mapping =>
                        String(mapping.contractId) === contractId &&
                        String(mapping.structureTypeFk) === structureType &&
                        String(mapping.structureId) === String(structureId)
                    );

                    if (!mappingExists) {
                        option.mappings.push({
                            contractId,
                            structureTypeFk: structureType,
                            structureId: String(structureId),
                            structure: structureName
                        });
                    }
                });

                newStructureOptions = Array.from(groupedStructures.values())
                    .sort((a, b) => a.value.localeCompare(b.value));

                // Keep a selected structure if it still exists under any
                // currently selected contract and retained structure type.
                retainedStructures = previouslySelectedStructures
                    .map(previousName => newStructureOptions.find(option =>
                        option.value.toLowerCase() === String(previousName).toLowerCase()
                    ))
                    .filter(Boolean);
            }

            if (requestId !== contractLoadRequestRef.current) return;

            setStructureOptions(newStructureOptions);

            // Commit the refreshed options and only remove selections that
            // are no longer valid for the selected contracts.
            setFormState(prev => ({
                ...prev,
                contract: contractNames,
                contractId: contractIds,
                structureType: retainedTypes,
                structure: retainedStructures.map(option => option.value),
                structureId: [],
                structureContractIds: [],
                executive: retainedExecutives,
                department: retainedExecutives
                    .map(item => item.department)
                    .join(","),
                userId: retainedExecutives
                    .map(item => item.userId)
                    .join(",")
            }));

        } catch (error) {
            if (requestId !== contractLoadRequestRef.current) return;

            console.error("Error loading selected contract details:", error);
            // Keep the user's current selections and existing options on API failure.
        }
    };

    const applyStructureTypeSelection = async (selectedTypeOptions) => {
        const selectedTypes = selectedTypeOptions.map(option => option.value);

        // Keep selected structure names when the selected structure types change.
        const previouslySelectedStructures = [...formState.structure];

        setFormState(prev => ({ ...prev, structureType: selectedTypes }));
        setErrors(prev => ({ ...prev, structureType: "", structure: "" }));

        const contractIds = formState.contractId.map(String);
        if (contractIds.length === 0 || selectedTypes.length === 0) {
            setStructureOptions([]);
            setFormState(prev => ({
                ...prev,
                structureType: selectedTypes,
                structure: [],
                structureId: [],
                structureContractIds: []
            }));
            return;
        }

        try {
            // One request for all selected contracts and Structure Types.
            // Build the repeated query parameters explicitly so Spring List<String>
            // receives every selected contractId and structureType.
            const structureParams = new URLSearchParams();
            contractIds.forEach(id => structureParams.append("contractIds", String(id)));
            selectedTypes.forEach(type => structureParams.append("structureTypes", String(type)));

            const response = await axios.get(
                `${API_BASE_URL}/rfi/assign-executive/structure?${structureParams.toString()}`
            );

            // Support both a direct List response and a wrapped { data: [...] } response.
            const responseRows = Array.isArray(response.data)
                ? response.data
                : Array.isArray(response.data?.data)
                    ? response.data.data
                    : [];

            // Display each structure name only once, while retaining every
            // contract/type/ID mapping for the assignment payload.
            const groupedStructures = new Map();

            responseRows.forEach(item => {
                const contractId = String(
                    item.contractId ?? item.contract_id ?? item.contract_id_fk ?? ""
                ).trim();
                const structureId = item.structureId ?? item.structure_id ??
                    item.structureIdFk ?? item.structure_id_fk ?? item.id;
                const structureName = String(
                    item.structure ?? item.structureName ?? item.structure_name ?? item.name ?? ""
                ).trim();
                const structureType = String(
                    item.structureTypeFk ?? item.structureType ??
                    item.structure_type ?? item.structure_type_fk ?? ""
                ).trim();

                if (!contractId || structureId == null || !structureName || !structureType) {
                    return;
                }

                // Case-insensitive distinct structure names.
                const key = structureName.toLowerCase();

                if (!groupedStructures.has(key)) {
                    groupedStructures.set(key, {
                        value: structureName,
                        label: structureName,
                        mappings: []
                    });
                }

                const option = groupedStructures.get(key);
                const mappingExists = option.mappings.some(mapping =>
                    String(mapping.contractId) === contractId &&
                    String(mapping.structureTypeFk) === structureType &&
                    String(mapping.structureId) === String(structureId)
                );

                if (!mappingExists) {
                    option.mappings.push({
                        contractId,
                        structureTypeFk: structureType,
                        structureId: String(structureId),
                        structure: structureName
                    });
                }
            });

            const uniqueStructures = Array.from(groupedStructures.values())
                .sort((a, b) => a.value.localeCompare(b.value));

            setStructureOptions(uniqueStructures);

            const validSelectedStructures = previouslySelectedStructures
                .map(previousName => uniqueStructures.find(option =>
                    option.value.toLowerCase() === String(previousName).toLowerCase()
                ))
                .filter(Boolean);

            setFormState(prev => ({
                ...prev,
                structureType: selectedTypes,
                structure: validSelectedStructures.map(option => option.value),
                structureId: [],
                structureContractIds: []
            }));
        } catch (error) {
            console.error("Error fetching structures:", error);
            setStructureOptions([]);
            setFormState(prev => ({
                ...prev,
                structureType: selectedTypes,
                structure: [],
                structureId: [],
                structureContractIds: []
            }));
        }
    };

    const applyStructureSelection = (selectedStructures) => {
        setFormState(prev => ({
            ...prev,
            structure: selectedStructures.map(option => option.value),
            structureId: [],
            structureContractIds: []
        }));

        setErrors(prev => ({
            ...prev,
            structure: ""
        }));
    };

    const applyExecutiveSelection = (selectedExecutives) => {
        setFormState(prev => ({
            ...prev,
            executive: selectedExecutives,
            department: selectedExecutives.map(item => item.department).join(","),
            userId: selectedExecutives.map(item => item.userId).join(",")
        }));

        setErrors(prev => ({
            ...prev,
            executive: ""
        }));
    };

	const validateForm = () => {
	  const newErrors = {};

	  if (!formState.project) {
	    newErrors.project = "Project is required";
	  }

	  if (!formState.contract?.length) {
	    newErrors.contract = "Contract is required";
	  }

      if (!formState.structureType?.length) {
          newErrors.structureType = "Structure Type is required";
      }

      if (!formState.structure?.length) {
          newErrors.structure = "Structure is required";
      }

      const selectedStructuresAreValid =
          formState.structure.length > 0 &&
          formState.structure.every(structureName =>
              structureOptions.some(option =>
                  option.value.toLowerCase() === String(structureName).toLowerCase()
              )
          );

      if (!selectedStructuresAreValid) {
          newErrors.structure = "Please select valid structures";
      }

	  if (!formState.executive?.length) {
	    newErrors.executive = "Executive is required";
	  }

	  setErrors(newErrors);
	  return newErrors;
	};
	
	
	
    const handleSubmit = async (e) => {
        e.preventDefault();

        // Synchronous lock prevents rapid multiple clicks before React rerenders.
        if (submitLockRef.current) return;

        const newErrors = validateForm();
        if (Object.keys(newErrors).length > 0) {
            const firstErrorField = Object.keys(newErrors)[0];
            const el = document.querySelector(`[name="${firstErrorField}"] input`);
            el?.focus();
            return;
        }

        const payload = {
            contract: formState.contract,
            contractId: formState.contractId,
            structureMappings: structureOptions
                .filter(option =>
                    formState.structure.some(name =>
                        String(name).toLowerCase() === option.value.toLowerCase()
                    )
                )
                .flatMap(option =>
                    option.mappings.map(mapping => ({
                        contractId: String(mapping.contractId),
                        structureType: mapping.structureTypeFk,
                        structure: mapping.structure,
                        structureId: String(mapping.structureId)
                    }))
                ),

            assignedPersonClient: (formState.executive ?? [])
                .map(e => String(e.value ?? "").trim())
                .filter(Boolean)
                .join(","),

            department: (formState.executive ?? [])
                .map((e) => e.department)
                .join(","),

            userId: (formState.executive ?? [])
                .map((e) => e.userId)
                .join(","),
        };

        submitLockRef.current = true;
        setIsSubmitting(true);




        try {
            const response = await axios.post(
                `${API_BASE_URL}/rfi/assign-executive`,
                payload
            );

            if (response.status === 200) {
                if (
                    typeof response.data === "string" &&
                    response.data.toLowerCase().includes("successfully")
                ) {
                    alert(response.data);
                    await fetchAssignments();
                    resetForm();

                    setTimeout(() => {
                        tableRef.current?.scrollIntoView({ behavior: "smooth" });
                    }, 300);
                } else {
                    alert(
                        typeof response.data === "string"
                            ? response.data
                            : "Unexpected response from server"
                    );
                }
            } else {
                alert("Unexpected response from server");
            }
        } catch (error) {
            console.error("Error assigning Executive:", error);

            if (error.response) {
                alert(
                    "Server error: " +
                    (typeof error.response.data === "string"
                        ? error.response.data
                        : "Unable to assign executive")
                );
            } else {
                alert("Failed to assign Executive!");
            }
        } finally {
            submitLockRef.current = false;
            setIsSubmitting(false);
        }
    };

    const handleDelete = (id) => {
        if (window.confirm("Are you sure you want to delete?")) {
            axios
                .post(`${API_BASE_URL}/rfi/assignExecutive/delete/${id}`)
                .then((res) => {
                    alert("Data Deleted successfully!");

                    fetchAssignments();
                    resetForm();
                    setTimeout(() => {
                        tableRef.current?.scrollIntoView({ behavior: "smooth" });
                    }, 300);


                })
                .catch((err) => {
                    console.error("Error deleting :", err);
                    // If delete fails, revert the UI change
                    alert("Failed to delete.");
                });
        }
    };


    return (
        <div className="dashboard credted-rfi inspection assign-executive">
            <div className="right">
                <div className="dashboard-main">
                    <div className="rfi-table-container">
                        <h2 className="section-heading">ASSIGN EXECUTIVE PAGE</h2>

                        {/* 🔹 Assignment Form */}
                        <form className="assign-form" onSubmit={handleSubmit}>
                            {/* Project */}
                            <div className="form-group">
                                <div className="fieldLabelRow">
                                    <label>Project</label>
                                </div>
                                {errors.project && <div className="error-text">{errors.project}</div>}
                                <Select
                                    name="project"
                                    classNamePrefix="react-select"
                                    options={projectOptions}
                                    isClearable
                                    placeholder="Select Project"
                                    value={formState.project ? { value: formState.project, label: formState.project } : null}
                                    onChange={(selected) => {
                                        contractLoadRequestRef.current += 1;
                                        const proj = selected?.value || "";
                                        const projId = projectIdMap[proj] || "";

                                        setFormState((prev) => ({
                                            ...prev,
                                            project: proj,
                                            projectId: projId,
                                            contract: [],
                                            contractId: [],
                                            structureType: [],
                                            structure: [],
                                            structureId: [],
                                            structureContractIds: [],
                                            executive: [],
                                            dyHodUserId: "",
                                            department: "",
                                            userId: "",
                                        }));
                                        setErrors({});

                                        setContractOptions([]);
                                        setStructureTypeOptions([]);
                                        setStructureOptions([]);
                                        setExecutives([]);
                                        setRfiIds?.([]);

                                        if (projId) {
                                            axios
                                                .get(`${API_BASE_URL}/rfi/assign-executive/contracts`, {
                                                    params: buildRepeatedParams({ projectIds: [projId] })
                                                })
                                                .then((res) => {
                                                    const map = {};
                                                    const opts = res.data.map((c) => {
                                                        const contractId = String(c.contractIdFk ?? c.contract_id ?? "").trim();
                                                        map[c.contractShortName] = contractId;
                                                        return {
                                                            value: contractId,
                                                            label: c.contractShortName,
                                                            contractId,
                                                            contractName: c.contractShortName,
                                                            dyHodUserId: c.dyHodUserId?.trim(),
                                                        };
                                                    });
                                                    setContractOptions(opts);
                                                    setContractIdMap(map);
                                                });
                                        }
                                    }}
                                    isDisabled={!isEditable}
                                />
                            </div>



							{/* Contract - multi select */}
							<div className="form-group">
							    <MultiSelectToolbar
							        title="Contract"
							        label="contract(s)"
							        selectedCount={formState.contractId.length}
							        totalCount={contractOptions.length}
							        disabled={contractDisabled || contractOptions.length === 0}
							        onToggleAll={checked =>
							            applyContractSelection(checked ? contractOptions : [])
							        }
							    />

							    {errors.contract && (
							        <div className="error-text">{errors.contract}</div>
							    )}

							    <Select
							        name="contract"
							        classNamePrefix="react-select"
							        options={contractOptions}
							        isMulti
							        closeMenuOnSelect={false}
							        placeholder="Select Contracts"
							        value={contractOptions.filter(option =>
							            formState.contractId.some(
							                id => String(id) === String(option.contractId ?? option.value)
							            )
							        )}
							        onChange={selected =>
							            applyContractSelection(selected || [])
							        }
							        isDisabled={contractDisabled}
							    />
							</div>

                            {/* Structure Type - multi select */}
                            <div className="form-group">
                                <MultiSelectToolbar
                                    title="Structure Type"
                                    label="structure type(s)"
                                    selectedCount={formState.structureType.length}
                                    totalCount={structureTypeOptions.length}
                                    disabled={structureTypeDisabled || structureTypeOptions.length === 0}
                                    onToggleAll={checked => applyStructureTypeSelection(checked ? structureTypeOptions : [])}
                                />
                                {errors.structureType && <div className="error-text">{errors.structureType}</div>}
                                <Select
                                    name="structureType"
                                    classNamePrefix="react-select"
                                    options={structureTypeOptions}
                                    isMulti
                                    closeMenuOnSelect={false}
                                    placeholder="Select Structure Types"
                                    value={structureTypeOptions.filter(option =>
                                        formState.structureType.includes(option.value)
                                    )}
                                    onChange={selected => applyStructureTypeSelection(selected || [])}
                                    isDisabled={structureTypeDisabled}
                                />
                            </div>

                            {/* Structure - multi select */}
                            <div className="form-group">
                                <MultiSelectToolbar
                                    title="Structure"
                                    label="structure(s)"
                                    selectedCount={formState.structure.length}
                                    totalCount={structureOptions.length}
                                    disabled={structureDisabled || structureOptions.length === 0}
                                    onToggleAll={checked => applyStructureSelection(checked ? structureOptions : [])}
                                />
                                {errors.structure && (
                                    <div className="error-text">{errors.structure}</div>
                                )}

                                <Select
                                    name="structure"
                                    classNamePrefix="react-select"
                                    options={structureOptions}
                                    getOptionLabel={option => option.value}
                                    getOptionValue={option => option.value.toLowerCase()}
                                    isMulti
                                    closeMenuOnSelect={false}
                                    placeholder="Select Structures"
                                    value={structureOptions.filter(option =>
                                        formState.structure.some(name =>
                                            String(name).toLowerCase() === option.value.toLowerCase()
                                        )
                                    )}
                                    onChange={selected => applyStructureSelection(selected || [])}
                                    styles={{
                                        option: (provided) => ({
                                            ...provided,
                                            whiteSpace: "nowrap",
                                            overflow: "hidden",
                                            textOverflow: "ellipsis"
                                        }),
                                        multiValue: (provided) => ({
                                            ...provided,
                                            maxWidth: "100%",
                                            minWidth: 0
                                        }),
                                        multiValueLabel: (provided) => ({
                                            ...provided,
                                            maxWidth: "260px",
                                            overflow: "hidden",
                                            textOverflow: "ellipsis",
                                            whiteSpace: "nowrap"
                                        }),
                                        menu: (provided) => ({
                                            ...provided,
                                            minWidth: "100%",
                                            width: "max-content",
                                            maxWidth: "450px"
                                        })
                                    }}
                                    isDisabled={structureDisabled}
                                />
                            </div>

                            {/* Executive */}
                            <div className="form-group">
                                <MultiSelectToolbar
                                    title="Assign Executive"
                                    label="executive(s)"
                                    selectedCount={formState.executive.length}
                                    totalCount={executives.length}
                                    disabled={executiveDisabled || executives.length === 0}
                                    onToggleAll={checked => applyExecutiveSelection(checked ? executives : [])}
                                />
                                {errors.executive && <div className="error-text">{errors.executive}</div>}
                                <Select
                                    name="executive"
                                    options={executives}
                                    isMulti
                                    classNamePrefix="react-select"
                                    placeholder="Select Executives"
                                    value={formState.executive}
                                    isDisabled={executiveDisabled}
                                    onChange={selected => applyExecutiveSelection(selected || [])}
                                />
                            </div>



                            <div className="form-actions">
                            <button
                                type="submit"
                                className="save-btn"
                                disabled={isSubmitting}
                                aria-busy={isSubmitting}
                                style={{
                                    opacity: isSubmitting ? 0.6 : 1,
                                    cursor: isSubmitting ? "not-allowed" : "pointer",
                                }}
                            >
                                {isSubmitting ? "Submitting..." : "Submit"}
                            </button>
                            <button type="button" className="reset-btn" onClick={resetForm} disabled={isSubmitting}>
                                Reset
                            </button>
                            </div>
                            <p className="assignment-note">
                                <strong>Note:</strong> Executive assignment is applicable only to RFIs under
                                the <strong>WORK</strong> and <strong>QUALITY_OR_SAFETY</strong> categories.
                            </p>
                        </form>

                        {message && <p className="error">{message}</p>}

                        {/* 🔹 Table */}
                        <div className="assigned-rfi-table" ref={tableRef}>
                            <h2 className="section-heading">ASSIGN EXECUTIVE LOG</h2>

                            <div className="log-filters">
                                <div className="filter-group">
                                    <label>Project</label>
                                    <Select
                                        classNamePrefix="react-select"
                                        options={logProjectOptions.map(value => ({ value, label: value }))}
                                        value={logProjectFilter ? { value: logProjectFilter, label: logProjectFilter } : null}
                                        onChange={selected => {
                                            setLogProjectFilter(selected?.value || "");
                                            setCurrentPage(1);
                                        }}
                                        isClearable
                                        placeholder="All Projects"
                                    />
                                </div>
                                <div className="filter-group">
                                    <label>Contract</label>
                                    <Select
                                        classNamePrefix="react-select"
                                        options={logContractOptions.map(value => ({ value, label: value }))}
                                        value={logContractFilter ? { value: logContractFilter, label: logContractFilter } : null}
                                        onChange={selected => {
                                            setLogContractFilter(selected?.value || "");
                                            setCurrentPage(1);
                                        }}
                                        isClearable
                                        placeholder="All Contracts"
                                    />
                                </div>
                                <div className="filter-group">
                                    <label>Structure Type</label>
                                    <Select
                                        classNamePrefix="react-select"
                                        options={logStructureTypeOptions.map(value => ({ value, label: value }))}
                                        value={logStructureTypeFilter ? { value: logStructureTypeFilter, label: logStructureTypeFilter } : null}
                                        onChange={selected => {
                                            setLogStructureTypeFilter(selected?.value || "");
                                            setCurrentPage(1);
                                        }}
                                        isClearable
                                        placeholder="All Structure Types"
                                    />
                                </div>
                                <div className="filter-group">
                                    <label>Structure</label>
                                    <Select
                                        classNamePrefix="react-select"
                                        options={logStructureOptions.map(value => ({ value, label: value }))}
                                        value={logStructureFilter ? { value: logStructureFilter, label: logStructureFilter } : null}
                                        onChange={selected => {
                                            setLogStructureFilter(selected?.value || "");
                                            setCurrentPage(1);
                                        }}
                                        isClearable
                                        placeholder="All Structures"
                                    />
                                </div>
                                <button type="button" className="filter-reset-btn" onClick={() => {
                                    setLogProjectFilter("");
                                    setLogContractFilter("");
                                    setLogStructureTypeFilter("");
                                    setLogStructureFilter("");
                                    setSearchTerm("");
                                    setCurrentPage(1);
                                }}>Reset Filters</button>
                            </div>

                            <div className="table-controls">
                                <div className="entries">
                                    Show{" "}
                                    <select
                                        value={entriesPerPage}
                                        onChange={(e) => {
                                            setEntriesPerPage(Number(e.target.value));
                                            setCurrentPage(1);
                                        }}
                                    >
                                        <option value={5}>5</option>
                                        <option value={10}>10</option>
                                        <option value={25}>25</option>
                                    </select>{" "}
                                    entries
                                </div>

                                <div className="search">
                                    <input
                                        type="text"
                                        placeholder="Search..."
                                        value={searchTerm}
                                        onChange={(e) => {
                                            setSearchTerm(e.target.value);
                                            setCurrentPage(1);
                                        }}
                                    />
                                </div>
                            </div>

                            <table>
                                <thead>
                                    <tr>
                                        <th>Project</th>
                                        <th>Contract</th>
                                        <th>Structure Type</th>
                                        <th>Structure</th>
                                        <th>Assigned Executive</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {paginatedData.length > 0 ? (
                                        paginatedData.map((assignments, idx) => (
                                            <tr key={idx}>
                                                <td>{assignments.project}</td>
                                                <td>{assignments.contract}</td>
                                                <td>{assignments.structureType}</td>
                                                <td>{assignments.structure}</td>
                                                <td>{assignments.assignedExecutive}</td>
												<td>
												    <button
												        type="button"
												        className="irf-btn-delete"
												        onClick={() => handleDelete(assignments.id)}
												        title="Delete"
												        aria-label="Delete"
												    >
												        <FaTrashAlt />
												    </button>
												</td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan="6" style={{ textAlign: "center" }}>
                                                No assignments found.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>

                            <div className="table-footer">
                                <div className="info">
                                    Showing {filteredData.length === 0 ? 0 : startIndex + 1} to {Math.min(endIndex, filteredData.length)} of{" "}
                                    {filteredData.length} entries
                                </div>
                                <div className="pagination">
                                    <button disabled={currentPage === 1} onClick={() => setCurrentPage((p) => p - 1)}>
                                        Prev
                                    </button>
                                    <span> Page {currentPage} of {totalPages} </span>
                                    <button
                                        disabled={currentPage === totalPages}
                                        onClick={() => setCurrentPage((p) => p + 1)}
                                    >
                                        Next
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AssignExecutive;
