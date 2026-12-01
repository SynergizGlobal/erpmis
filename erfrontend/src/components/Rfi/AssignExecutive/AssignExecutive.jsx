import React, { useState, useEffect, useRef } from "react";
import Select from "react-select";
import axios from "axios";
import "./AssignExecutive.css";
import { API_BASE_URL } from "../../../config";


const AssignExecutive = () => {

    const [formState, setFormState] = useState({
        project: "",
        projectId: "",
        contract: [],
        contractId: [],
        structureType: [],
        structure: [],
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
    const isEditable = true;
    const [isSubmitting, setIsSubmitting] = useState(false);
    const submitLockRef = useRef(false);
    // Reset the entire form and all dependent dropdown options.
    const resetForm = () => {
        setFormState({
            project: "",
            projectId: "",
            contract: [],
            contractId: [],
            structureType: [],
            structure: [],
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

    const filteredData = assignments.filter((item) => {
        return (
            String(item.contract ?? "").toLowerCase().includes(searchTerm.toLowerCase()) ||
            String(item.structureType ?? "").toLowerCase().includes(searchTerm.toLowerCase()) ||
            String(item.structure ?? "").toLowerCase().includes(searchTerm.toLowerCase()) ||
            String(item.assignedExecutive ?? "").toLowerCase().includes(searchTerm.toLowerCase())
        );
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
            .get(`${API_BASE_URL}/rfi/projectNames`, {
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

    const fetchExecutives = async (contractIds) => {
        try {
            const ids = Array.isArray(contractIds)
                ? contractIds
                : [contractIds];

            const responses = await Promise.all(
                ids.map(id =>
                    axios.get(`${API_BASE_URL}/rfi/getExecutivesList`, {
                        params: { contractId: id }
                    })
                )
            );

            const allExecutives = responses.flatMap(res => res.data);

            // Remove duplicates by userId
            const uniqueExecutives = Array.from(
                new Map(
                    allExecutives.map(exec => [exec.userId, exec])
                ).values()
            );

            setExecutives(
                uniqueExecutives.map(exec => ({
                    value: exec.userName,
                    label: `${exec.department} - ${exec.userName}`,
                    department: exec.department,
                    userId: exec.userId
                }))
            );
        } catch (error) {
            console.error("Error fetching executives:", error);
            setExecutives([]);
        }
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

	  if (
	    !formState.structureId?.length ||
	    formState.structureId.length !== formState.structure?.length ||
	    formState.structureId.some((id) => !id)
	  ) {
	    newErrors.structure = "Please select valid structures with their IDs";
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
            structureType: formState.structureType,
            structure: formState.structure,
            structureId: formState.structureId,

            assignedPersonClient: (formState.executive ?? []).map(
                (e) => e.value
            ),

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
                                <label>Project</label>
                                {errors.project && <div className="error-text">{errors.project}</div>}
                                <Select
                                    name="project"
                                    options={projectOptions}
                                    value={formState.project ? { value: formState.project, label: formState.project } : null}
                                    onChange={(selected) => {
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
                                                .get(`${API_BASE_URL}/rfi/contractNames`, { params: { projectId: projId } })
                                                .then((res) => {
                                                    const map = {};
                                                    const opts = res.data.map((c) => {
                                                        map[c.contractShortName] = c.contractIdFk.trim();
                                                        return {
                                                            value: c.contractShortName,
                                                            label: c.contractShortName,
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



                            {/* Contract */}
                            <div className="form-group">
                                <label>Contract</label>
                                {errors.contract && <div className="error-text">{errors.contract}</div>}
                                <Select
                                    name="contract"
                                    options={contractOptions}
                                    isMulti
                                    value={contractOptions.filter(option =>
                                        (formState.contract || []).includes(option.value)
                                    )}
                                    onChange={(selected) => {
                                        const contracts = selected
                                            ? selected.map(item => item.value)
                                            : [];

                                        const contractIds = selected
                                            ? selected.map(item => contractIdMap[item.value])
                                            : [];

                                        setExecutives([]);

                                        setFormState((prev) => ({
                                            ...prev,
                                            contract: contracts,
                                            contractId: contractIds,
                                            dyHodUserId: "",
                                            structureType: [],
                                            structure: [],
                                            executive: [],
                                            department: "",
                                            userId: "",
                                        }));

                                        setErrors((prev) => ({
                                            ...prev,
                                            contract: "",
                                            structureType: "",
                                            structure: "",
                                            executive: "",
                                        }));

                                        setStructureTypeOptions([]);
                                        setStructureOptions([]);
                                        setExecutives([]);
                                        setRfiIds?.([]);

                                        // Load structure types for all selected contracts
                                        if (contractIds.length > 0) {
                                            Promise.all(
                                                contractIds.map(id =>
                                                    axios.get(`${API_BASE_URL}/rfi/structureType`, {
                                                        params: { contractId: id }
                                                    })
                                                )
                                            ).then((responses) => {
                                                const allTypes = [
                                                    ...new Set(
                                                        responses.flatMap(res => res.data)
                                                    )
                                                ];

                                                setStructureTypeOptions(
                                                    allTypes.map(type => ({
                                                        value: type,
                                                        label: type
                                                    }))
                                                );
                                            });

                                            // If fetchExecutives supports only one contract,
                                            // you'll need to modify it to accept multiple IDs.
                                            fetchExecutives(contractIds);
                                        }
                                    }}
                                    isDisabled={!isEditable || !formState.projectId}
                                />
                            </div>

                            {/* Structure Type */}
                            <div className="form-group">
                                <label>Structure Type</label>
                                {errors.structureType && <div className="error-text">{errors.structureType}</div>}
                                <Select
                                    name="structureType"
                                    options={structureTypeOptions}
                                    isMulti
                                    value={structureTypeOptions.filter(option =>
                                        (formState.structureType || []).includes(option.value)
                                    )}
                                    onChange={async (selected) => {
                                        const types = selected
                                            ? selected.map(item => item.value)
                                            : [];

                                        setFormState((prev) => ({
                                            ...prev,
                                            structureType: types,
                                            structure: [],
                                            executive: [],
                                            department: "",
                                            userId: "",
                                        }));

                                        setErrors((prev) => ({
                                            ...prev,
                                            structureType: "",
                                            structure: "",
                                            executive: "",
                                        }));

                                        setStructureOptions([]);
                                        setRfiIds?.([]);

                                        if (formState.contractId?.length > 0 && types.length > 0) {
                                            try {
                                                const requests = [];

                                                for (const contractId of formState.contractId) {
                                                    for (const type of types) {
                                                        requests.push(
                                                            axios.get(`${API_BASE_URL}/rfi/structure`, {
                                                                params: {
                                                                    contractId,
                                                                    structureType: type,
                                                                },
                                                            })
                                                        );
                                                    }
                                                }

                                                const responses = await Promise.all(requests);

                                                const allStructures = responses.flatMap(
                                                    (res) => res.data || []
                                                );

                                                // API returns objects: { structureId, structure }
                                                // Keep the structure name as the Select value/label.
                                                const uniqueStructures = Array.from(
                                                    new Map(
                                                        allStructures.map((item) => [
                                                            item.structureId,
                                                            {
                                                                value: item.structure,
                                                                label: item.structure,
                                                                structureId: item.structureId,
                                                            },
                                                        ])
                                                    ).values()
                                                ).filter((item) => item.value);

                                                setStructureOptions(uniqueStructures);
                                            } catch (err) {
                                                console.error("❌ Error fetching structures:", err);
                                                setStructureOptions([]);
                                            }
                                        }
                                    }}
                                    isDisabled={
                                        !isEditable ||
                                        !formState.contractId?.length ||
                                        structureTypeOptions.length === 0
                                    }
                                />
                            </div>

                            {/* Structure */}
                            <div className="form-group">
                                <label>Structure</label>
                                {errors.structure && <div className="error-text">{errors.structure}</div>}
                                <Select
                                    name="structure"
                                    options={structureOptions}
                                    isMulti
                                    value={structureOptions.filter((s) =>
                                        (formState.structure || []).includes(s.value)
                                    )}
                                    onChange={(selected) => {
                                        const newStructures = selected
                                            ? selected.map((item) => item.value)
                                            : [];

                                        const newStructureIds = selected
                                            ? selected.map((item) => String(item.structureId))
                                            : [];

                                        setFormState((prev) => ({
                                            ...prev,
                                            structure: newStructures,
                                            structureId: newStructureIds,
                                            executive: [],
                                            department: "",
                                            userId: "",
                                        }));

                                        setErrors((prev) => ({
                                            ...prev,
                                            structure: "",
                                            executive: "",
                                        }));
                                    }}
                                    isDisabled={
                                        !isEditable ||
                                        !formState.structureType?.length ||
                                        structureOptions.length === 0
                                    }
                                />
                            </div>

                            {/* Executive */}
                            <div className="form-group">
                                <label>Assign Executive</label>
                                {errors.executive && <div className="error-text">{errors.executive}</div>}
                                <Select
                                    name="executive"
                                    options={executives}
                                    isMulti
                                    classNamePrefix="react-select"
                                    placeholder="Select Executives"
                                    value={formState.executive}
                                    isDisabled={
                                        !isEditable ||
                                        !formState.structure?.length ||
                                        executives.length === 0
                                    }
                                    onChange={(selected) => {
                                        setFormState(prev => ({
                                            ...prev,
                                            executive: selected || [],
                                            departments: selected?.map(item => item.department) || [],
                                            userIds: selected?.map(item => item.userId) || []
                                        }));

                                        setErrors(prev => ({
                                            ...prev,
                                            executive: ""
                                        }));
                                    }}
                                />
                            </div>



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
                        </form>

                        {message && <p className="error">{message}</p>}

                        {/* 🔹 Table */}
                        <div className="assigned-rfi-table" ref={tableRef}>
                            <h2 className="section-heading">ASSIGN EXECUTIVE LOG</h2>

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
                                                <td>{assignments.contract}</td>
                                                <td>{assignments.structureType}</td>
                                                <td>{assignments.structure}</td>
                                                <td>{assignments.assignedExecutive}</td>
                                                <td>						<button
                                                    className="irf-btn-delete"
                                                    onClick={() => handleDelete(assignments.id)}
                                                >
                                                    Delete
                                                </button></td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan="5" style={{ textAlign: "center" }}>
                                                No assignments found.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>

                            <div className="table-footer">
                                <div className="info">
                                    Showing {startIndex + 1} to {Math.min(endIndex, filteredData.length)} of{" "}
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
