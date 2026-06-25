import React, { useEffect, useState, useRef } from "react";
import { useForm, Controller, useFieldArray } from "react-hook-form";
import Select from "react-select";
import { useNavigate, useLocation } from "react-router-dom";
import api from "../../../../api/axiosInstance";
import styles from "./UpdateStructureForm.module.css";
import { API_BASE_URL } from "../../../../config";
import DateInput from "../../../DateInput";

import { MdOutlineDeleteSweep } from "react-icons/md";
import { BiListPlus } from "react-icons/bi";
import { RiAttachment2 } from "react-icons/ri";

export default function UpdateStructureForm() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const structureId =
    state?.structure_id || state?.updateStructureform?.structure_id;

  const [dropdownData, setDropdownData] = useState({
    projectsList: [],
    structuresList: [],
    responsiblePeopleList: [],
    workStatusList: [],
    executionStatusList: [],
    fileType: [],
    departmentsList: [],
    unitsList: [],
    loading: true,
    error: null,
  });

  const supportedStructureTypes = [
    "Formation",
    "Track Work",
    "Station Works",
    "Electrification",
    "Electrical Facilities",
    "Important Bridge",
    "Major Bridge",
    "Minor Bridge",
    "ROB",
    "RUB",
    "Flyovers",
  ];

  // Separate state for contracts (fetched per project)
  const [contractsList, setContractsList] = useState([]);
  const [contractsLoading, setContractsLoading] = useState(false);

  const [structureApiData, setStructureApiData] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fileNames, setFileNames] = useState({});
  const [fileSources, setFileSources] = useState({});

  const [noPiers, setNoPiers] = useState(0);

const [pierRows, setPierRows] = useState([]);
const [spanRows, setSpanRows] = useState([]);

const [showRccSection, setShowRccSection] = useState(false);

const [showPrerequisites, setShowPrerequisites] = useState(false);

const [showGroundImprovements, setShowGroundImprovements] =
  useState(false);

const [showRailwayBlock, setShowRailwayBlock] =
  useState(false);

  // Ref to skip clearing contracts on initial prefill
  const isInitialPrefill = useRef(true);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      project_id_fk: "",
      structure_type_fk: "",
      structure_name: "",
      structure: "",
      work_status_fk: "",
      contractExecutionExecutives: [{ contracts_id_fk: "", excecutives: "" }],
      target_date: "",
      estimated_cost: "",
      estimated_cost_unit: "",
      remarks: "",
      latitude: "",
      longitude: "",
      construction_start_date: "",
      revised_completion: "",
      structureDetails: [{ structure_details: "", structure_values: "" }],
      documents: [
        {
          structure_file_types: "",
          structureDocumentNames: "",
          structureFiles: "",
          attachment: "",
        },
      ],
    },
  });

  const {
    fields: contractExecutionExecutivesFields,
    append: appendContractExecutionExecutives,
    remove: removeContractExecutionExecutives,
  } = useFieldArray({ control, name: "contractExecutionExecutives" });

  const {
    fields: structureDetailsFields,
    append: appendStructureDetails,
    remove: removeStructureDetails,
  } = useFieldArray({ control, name: "structureDetails" });

  const {
    fields: documentsFields,
    append: appendDocuments,
    remove: removeDocuments,
  } = useFieldArray({ control, name: "documents" });

  // Watch selected project (read-only, used only for contract fetch)
  const selectedProject = watch("project_id_fk");

  const selectedStructureType = watch("structure_type_fk")?.label || "";

  // Fetch contracts when project value is set
  useEffect(() => {
    const projectId = selectedProject?.value || selectedProject;

    if (!projectId) {
      setContractsList([]);
      return;
    }

    const fetchContracts = async () => {
      setContractsLoading(true);
      try {
        const res = await api.get(
          `${API_BASE_URL}/ajax/getContractsListForStructureFrom`,
          { params: { project_id_fk: projectId } }
        );
        setContractsList(res.data || []);
      } catch (err) {
        console.error("Failed to fetch contracts for project:", err);
        setContractsList([]);
      } finally {
        setContractsLoading(false);
      }
    };

    fetchContracts();
  }, [selectedProject]);

  // Track file changes
  const handleFileChange = (index, e) => {
    const file = e.target.files?.[0];
    if (file) {
      setFileNames((prev) => ({ ...prev, [index]: file.name }));
      setFileSources((prev) => ({ ...prev, [index]: "new" }));
      setValue(`documents.${index}.structureFiles`, e.target.files);
    } else {
      setFileNames((prev) => {
        const n = { ...prev };
        delete n[index];
        return n;
      });
      setFileSources((prev) => {
        const n = { ...prev };
        delete n[index];
        return n;
      });
    }
  };

  // Clear file input when row is removed
  const handleRemoveDocument = (index) => {
    removeDocuments(index);
    const shiftMap = (obj) => {
      const updated = {};
      Object.keys(obj).forEach((key) => {
        const k = parseInt(key);
        if (k < index) updated[k] = obj[key];
        else if (k > index) updated[k - 1] = obj[key];
      });
      return updated;
    };
    setFileNames((prev) => shiftMap(prev));
    setFileSources((prev) => shiftMap(prev));
  };

  // Date helpers
  const toInputDate = (value) => {
    if (!value) return "";
    if (typeof value === "string") {
      if (value.includes("/")) {
        const [dd, mm, yyyy] = value.split("/");
        return `${yyyy}-${mm.padStart(2, "0")}-${dd.padStart(2, "0")}`;
      }
      if (value.includes("-") && value.split("-")[0].length === 2) {
        const [dd, mm, yyyy] = value.split("-");
        return `${yyyy}-${mm.padStart(2, "0")}-${dd.padStart(2, "0")}`;
      }
      if (value.includes("-") && value.split("-")[0].length === 4) {
        return value.slice(0, 10);
      }
    }
    const d = new Date(value);
    if (isNaN(d.getTime())) return "";
    return d.toISOString().split("T")[0];
  };

  const formatDateForBackend = (dateString) => {
    if (!dateString) return null;
    try {
      const d = new Date(dateString);
      if (isNaN(d.getTime())) return dateString;
      const day = String(d.getDate()).padStart(2, "0");
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const year = d.getFullYear();
      return `${day}/${month}/${year}`;
    } catch {
      return dateString;
    }
  };

  const findOption = (options, value, labelFallback) => {
    if (value == null && labelFallback == null) return null;
    const v = value != null ? String(value).trim().toUpperCase() : null;
    const l =
      labelFallback != null ? String(labelFallback).trim().toUpperCase() : null;
    return (
      options.find(
        (o) =>
          (v && String(o.value).trim().toUpperCase() === v) ||
          (l && String(o.label).trim().toUpperCase() === l) ||
          (v && String(o.label).trim().toUpperCase() === v) ||
          (l && String(o.value).trim().toUpperCase() === l)
      ) || null
    );
  };

  // Fetch dropdown data & structure
  useEffect(() => {
    const fetchData = async () => {
      try {
        setDropdownData((prev) => ({ ...prev, loading: true, error: null }));
        setStructureApiData(null);
        setFileNames({});
        setFileSources({});
        isInitialPrefill.current = true;

        const params = {};
        if (structureId) params.structure_id = structureId;

        const res = await api.get(`${API_BASE_URL}/get-structure-form`, {
          params,
        });
        const data = res.data || {};

        setDropdownData({
          projectsList: data.projectsList || [],
          structuresList: data.structuresList || [],
          responsiblePeopleList: data.responsiblePeopleList || [],
          workStatusList: data.workStatusList || [],
          executionStatusList:
            data.executionStatusList || [
              "Not Started",
              "In Progress",
              "On Hold",
              "Commissioned",
              "Completed",
              "Dropped",
            ],
          fileType: data.fileType || [],
          departmentsList: data.departmentsList || [],
          unitsList: data.unitsList || [],
          loading: false,
          error: null,
        });

        setStructureApiData(data);
      } catch (err) {
        console.error("Error loading structure form:", err);
        setDropdownData((prev) => ({
          ...prev,
          loading: false,
          error: err.message || "Failed to load data",
        }));
      }
    };

    fetchData();
  }, [structureId]);

  // Format select options
  const formatProjects = (dropdownData.projectsList || [])
    .filter(Boolean)
    .map((item) => ({
      value: item.project_id_fk ?? item.project_id ?? item.id,
      label:
        item.project_name ||
        String(item.project_id_fk ?? item.project_id ?? item.id),
    }));

    const formatContract = (dropdownData.contractList || [])
    .filter(Boolean)
    .map((item) => ({
      value: item.contract_id_fk ?? item.contract_id ?? item.id,
      label:
        item.contract_name ||
        String(item.contract_id_fk ?? item.contract_id ?? item.id),
    }));

  const formatStructures = (dropdownData.structuresList || [])
    .filter(Boolean)
    .map((item) => ({
      value: item.structure_type_fk || item.structure_type,
      label: item.structure_type || String(item.structure_type_fk || ""),
    }));

  // Contracts derived from per-project fetch
  const formatContracts = contractsList
    .filter(Boolean)
    .map((item) => {
      const value = item.contract_id_fk ?? item.contract_id ?? item.id;
      const label =
        item.contract_short_name || item.contract_name || String(value);
      return { value, label };
    });

  const formatResponsiblePeople = (dropdownData.responsiblePeopleList || [])
    .filter(Boolean)
    .map((item) => ({
      value: item.user_id,
      label: `${item.designation || ""} - ${item.user_name || ""}`,
    }));

  const formatWorkStatus = (dropdownData.executionStatusList || [])
    .filter(Boolean)
    .map((status) => ({
      value: status,
      label: status,
    }));

  const formatFileTypes = (dropdownData.fileType || [])
    .filter(Boolean)
    .map((item) => ({
      value: item.value || item.structure_file_type,
      label: item.value || item.structure_file_type,
    }));

  const formatUnits = (dropdownData.unitsList || [])
    .filter(Boolean)
    .map((item) => {
      if (typeof item === "string") return { value: item, label: item };
      return {
        value: item.unit_id || item.value || item.unit || item,
        label:
          item.unit ||
          item.label ||
          String(item.unit_id || item.value || item),
      };
    });

  // Prefill form
  useEffect(() => {
    if (dropdownData.loading || !structureApiData) return;

    const rawDetails =
      structureApiData.structuresListDetails ||
      structureApiData.structureDetails ||
      structureApiData.structure;

    let d = null;
    if (Array.isArray(rawDetails)) {
      if (rawDetails.length === 0) return;
      d = rawDetails[0];
    } else if (rawDetails && typeof rawDetails === "object") {
      d = rawDetails;
    } else {
      return;
    }
    if (!d) return;

    const projectOption = findOption(
      formatProjects,
      d.project_id_fk,
      d.project_name
    );
    const structureTypeOption = findOption(
      formatStructures,
      d.structure_type_fk,
      d.structure_type
    );
    const workStatusOption = findOption(
      formatWorkStatus,
      d.work_status_fk,
      d.work_status
    );

    const unitRaw =
      d.unit || d.estimated_cost_unit || d.estimated_cost_units || d.unit_id;
    const costUnitOption = findOption(formatUnits, unitRaw, unitRaw);

    const projectId = projectOption?.value;

    const prefillForm = (contractsForProject) => {
      const contractOptions = contractsForProject
        .filter(Boolean)
        .map((item) => {
          const value = item.contract_id_fk ?? item.contract_id ?? item.id;
          const label =
            item.contract_short_name || item.contract_name || String(value);
          return { value, label };
        });

      // contractExecutionExecutives prefill
      let execSource =
        d.executivesList ||
        structureApiData.executivesList ||
        structureApiData.structureDetailsTypes ||
        [];

      if (!Array.isArray(execSource)) execSource = [execSource];
      execSource = execSource.filter(Boolean);

      const contractExecutionExecutives =
        execSource.length > 0
          ? execSource.map((exec) => {
              const contractOpt = findOption(
                contractOptions,
                exec.contracts_id_fk,
                exec.contract_short_name
              );

              let execValues = [];

              if (exec.excecutives) {
                const parts = String(exec.excecutives)
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean);
                execValues = parts
                  .map(
                    (p) =>
                      findOption(formatResponsiblePeople, p, null) ||
                      findOption(formatResponsiblePeople, null, p)
                  )
                  .filter(Boolean);
              } else if (exec.responsiblePeopleLists) {
                execValues = exec.responsiblePeopleLists
                  .map((p) =>
                    findOption(
                      formatResponsiblePeople,
                      p.responsible_people_id_fk || p.user_id,
                      p.user_name
                    )
                  )
                  .filter(Boolean);
              }

              return {
                contracts_id_fk: contractOpt,
                excecutives: execValues,
              };
            })
          : [{ contracts_id_fk: "", excecutives: "" }];

      // Structure Details prefill
      let structureDetailsUI = [];
      if (
        d.structureDetailsList1 &&
        Array.isArray(d.structureDetailsList1) &&
        d.structureDetailsList1.length > 0
      ) {
        structureDetailsUI = d.structureDetailsList1.map((sd) => ({
          structure_details: sd.structure_detail || sd.structure_details || "",
          structure_values: sd.structure_value || sd.structure_values || "",
        }));
      } else if (
        structureApiData.structureDetailsList1 &&
        Array.isArray(structureApiData.structureDetailsList1)
      ) {
        structureDetailsUI = structureApiData.structureDetailsList1.map(
          (sd) => ({
            structure_details:
              sd.structure_detail || sd.structure_details || "",
            structure_values: sd.structure_value || sd.structure_values || "",
          })
        );
      } else {
        const sdArr =
          d.structure_details || structureApiData.structure_details || [];
        const svArr =
          d.structure_values || structureApiData.structure_values || [];
        const maxLen = Math.max(sdArr?.length || 0, svArr?.length || 0);
        for (let i = 0; i < maxLen; i++) {
          structureDetailsUI.push({
            structure_details: (sdArr && sdArr[i]) || "",
            structure_values: (svArr && svArr[i]) || "",
          });
        }
        if (structureDetailsUI.length === 0)
          structureDetailsUI = [{ structure_details: "", structure_values: "" }];
      }

      // Documents prefill
      let docsSrc = d.documentsList || structureApiData.documentsList || [];
      if (!Array.isArray(docsSrc)) docsSrc = [docsSrc];
      docsSrc = docsSrc.filter(Boolean);

      const documents =
        docsSrc.length > 0
          ? docsSrc.map((doc, index) => {
              const fileName = doc.attachment || doc.file_name || "";
              if (fileName) {
                setFileNames((prev) => ({ ...prev, [index]: fileName }));
                setFileSources((prev) => ({ ...prev, [index]: "existing" }));
              }
              return {
                structure_file_types: findOption(
                  formatFileTypes,
                  doc.structure_file_type_fk || doc.structure_file_type,
                  doc.structure_file_type
                ),
                structureDocumentNames: doc.name || doc.file_name || "",
                structureFiles: "",
                attachment: fileName,
              };
            })
          : [
              {
                structure_file_types: "",
                structureDocumentNames: "",
                structureFiles: "",
                attachment: "",
              },
            ];

      reset({
        project_id_fk: projectOption,
        structure_type_fk: structureTypeOption,
        work_status_fk: workStatusOption,
        structure_name: d.structure_name || "",
        structure: d.structure || d.structure_id || "",
        target_date: toInputDate(d.target_date),
        estimated_cost: d.estimated_cost || "",
        estimated_cost_unit: costUnitOption,
        remarks: d.remarks || "",
        latitude: d.latitude || "",
        longitude: d.longitude || "",
        construction_start_date: toInputDate(d.construction_start_date),
        revised_completion: toInputDate(d.revised_completion),
        contractExecutionExecutives,
        structureDetails: structureDetailsUI,
        documents,
      });

      setTimeout(() => {
        isInitialPrefill.current = false;
      }, 0);
    };

    if (projectId) {
      api
        .get(`${API_BASE_URL}/ajax/getContractsListForStructureFrom`, {
          params: { project_id_fk: projectId },
        })
        .then((res) => {
          const contracts = res.data || [];
          setContractsList(contracts);
          prefillForm(contracts);
        })
        .catch((err) => {
          console.error("Failed to fetch contracts during prefill:", err);
          setContractsList([]);
          prefillForm([]);
        });
    } else {
      prefillForm([]);
      isInitialPrefill.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dropdownData.loading, structureApiData, reset]);

  // Submit
  const onSubmit = async (data) => {
    setIsSubmitting(true);
    try {
      const normalizeSingle = (sel) => {
        if (sel == null) return null;
        if (typeof sel === "object" && "value" in sel) return sel.value;
        return sel;
      };
      const normalizeMulti = (sel) => {
        if (!sel) return [];
        if (Array.isArray(sel)) {
          return sel.map((s) =>
            typeof s === "object" && "value" in s ? s.value : s
          );
        }
        if (typeof sel === "string") {
          return sel
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);
        }
        return [];
      };

      const contracts_id_fk_arr = [];
      const responsible_people_id_fks_arr = [];

      (data.contractExecutionExecutives || []).forEach((item) => {
        const cVal = normalizeSingle(item.contracts_id_fk);
        const execIds = normalizeMulti(item.excecutives);

        contracts_id_fk_arr.push(
          cVal != null && cVal !== "" ? String(cVal) : null
        );
        responsible_people_id_fks_arr.push(
          execIds.length > 0 ? execIds.join(",") : null
        );
      });

      const structure_details_arr = (data.structureDetails || []).map((it) =>
        it?.structure_details ? String(it.structure_details) : null
      );
      const structure_values_arr = (data.structureDetails || []).map((it) =>
        it?.structure_values ? String(it.structure_values) : null
      );
      const hasAnyStructureDetail = structure_details_arr.some(
        (x) => x != null && x !== ""
      );
      const hasAnyStructureValue = structure_values_arr.some(
        (x) => x != null && x !== ""
      );

      const formData = new FormData();

      const addField = (key, value) => {
        if (value !== undefined && value !== null && value !== "") {
          formData.append(key, value);
        }
      };

      const addArrayField = (key, array) => {
        if (array && array.length > 0) {
          array.forEach((item) =>
            formData.append(key, item != null ? String(item) : "")
          );
        }
      };

      addField("project_id_fk", data.project_id_fk?.value || data.project_id_fk);
      addField("structure_type_fk", data.structure_type_fk?.value || data.structure_type_fk);
      addField("structure_name", data.structure_name);
      addField("structure", data.structure);
      addField("work_status_fk", data.work_status_fk?.value || data.work_status_fk);
      addField("estimated_cost", data.estimated_cost);
      addField("estimated_cost_unit", data.estimated_cost_unit?.value || data.estimated_cost_unit);
      addField("estimated_cost_units", data.estimated_cost_unit?.value || data.estimated_cost_unit);
      addField("remarks", data.remarks);
      addField("latitude", data.latitude);
      addField("longitude", data.longitude);
      addField("target_date", formatDateForBackend(data.target_date));
      addField("construction_start_date", formatDateForBackend(data.construction_start_date));
      addField("revised_completion", formatDateForBackend(data.revised_completion));

      if (structureId) addField("structure_id", structureId);

      addArrayField("contracts_id_fk", contracts_id_fk_arr);
      addArrayField("responsible_people_id_fks", responsible_people_id_fks_arr);
	  addField("contract_id_fk", contracts_id_fk_arr[0] || "");
      if (hasAnyStructureDetail)
        addArrayField("structure_details", structure_details_arr);
      if (hasAnyStructureValue)
        addArrayField("structure_values", structure_values_arr);

      const structure_file_types_arr = [];
      const structureDocumentNames_arr = [];
      const structureFileNames_arr = [];
      const structureFiles_arr = [];

      (data.documents || []).forEach((doc, index) => {
        const typeVal = normalizeSingle(doc.structure_file_types);
        const nameVal = doc.structureDocumentNames || "";
        const existingAttachment = doc.attachment || "";
        const isNewFile = fileSources[index] === "new";
        const uploadedFileName = fileNames[index] || "";
        const uploadedFile = isNewFile ? doc.structureFiles?.[0] : null;

        structure_file_types_arr.push(typeVal || "");
        structureDocumentNames_arr.push(nameVal || "");

        if (isNewFile && uploadedFile && uploadedFile.name) {
          structureFileNames_arr.push(uploadedFileName);
          structureFiles_arr.push(uploadedFile);
        } else if (existingAttachment && !isNewFile) {
          structureFileNames_arr.push(existingAttachment);
          structureFiles_arr.push(null);
        } else {
          structureFileNames_arr.push("");
          structureFiles_arr.push(null);
        }
      });

      addArrayField("structure_file_types", structure_file_types_arr);
      addArrayField("structureDocumentNames", structureDocumentNames_arr);
      addArrayField("structureFileNames", structureFileNames_arr);

      structureFiles_arr.forEach((file) => {
        if (file instanceof File) {
          formData.append("structureFiles", file);
        } else {
          formData.append(
            "structureFiles",
            new Blob([], { type: "application/octet-stream" })
          );
        }
      });

      const res = await api.post(
        `${API_BASE_URL}/update-structure-form`,
        formData,
        { headers: { "Content-Type": "multipart/form-data" } }
      );

      if (res.data?.success) {
        alert("✅ Structure updated successfully!");
        navigate("/updateforms/structure-form", {
          state: { refresh: true, timestamp: Date.now() },
        });
      } else {
        alert(
          `❌ ${res.data?.message || "Failed to update structure. Please try again."}`
        );
      }
    } catch (err) {
      console.error("Error updating structure:", err, err?.response?.data ?? "");
      alert(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Error updating structure"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const generatePierRows = (count) => {
    const rows = [
      {
        name: "Abutment 1",
        foundation: "",
        piles: "",
        lifts: "",
      },
      {
        name: "Abutment 2",
        foundation: "",
        piles: "",
        lifts: "",
      }
    ];

    for (let i = 1; i <= count; i++) {
      rows.push({
        name: `Pier ${i}`,
        foundation: "",
        piles: "",
        lifts: "",
      });
    }

    setPierRows(rows);
  };

  const generateSpanRows = (count) => {
    const spans = [];

    let previous = "A1";

    for (let i = 1; i <= count; i++) {
      spans.push({
        span: `${previous}-P${i}`,
        spanType: "",
        girders: "",
      });

      previous = `P${i}`;
    }

    spans.push({
      span: `${previous}-A2`,
      spanType: "",
      girders: "",
    });

    setSpanRows(spans);
  };

  const handlePierCountChange = (e) => {
    const count = Number(e.target.value);

    setNoPiers(count);

    generatePierRows(count);
    generateSpanRows(count);
  };

  const watchRemarks = watch("remarks");
  const watchLatitude = watch("latitude") || "";
  const watchLongitude = watch("longitude") || "";

  const showDynamicStructureForm =
    [
      "Formation",
      "Track Work",
      "Station Works",
      "Electrification",
      "Electrical Facilities",
      "Important Bridge",
      "Major Bridge",
      "Minor Bridge",
      "ROB",
      "RUB",
    ].includes(selectedStructureType);

  if (dropdownData.loading) {
    return (
      <div className={`${styles.container} container-padding`}>
        <div className="card">
          <div
            className="innerPage d-flex justify-content-center align-items-center"
            style={{ minHeight: "200px" }}
          >
            <div className="text-center">
              <div className="spinner-border" role="status" />
              <p className="mt-2 mb-0">Loading structure data...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (dropdownData.error) {
    return (
      <div className={`${styles.container} container-padding`}>
        <div className="card">
          <div className="innerPage text-center">
            <p className="text-danger mb-2">
              Failed to load data: {dropdownData.error}
            </p>
            <button
              className="btn btn-primary"
              type="button"
              onClick={() => window.location.reload()}
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`${styles.container} container-padding`}>
      <div className="card">
        <div className="formHeading">
          <h2 className="center-align ps-relative">Update Structure Form</h2>
        </div>

        <div className="innerPage">
          <form onSubmit={handleSubmit(onSubmit)} encType="multipart/form-data">

            {/* Row 1 */}
            <div className="form-row">

			<div className="form-field">
			   <label>
			     Project<span className="red">*</span>
			   </label>
			   <Controller
			     name="project_id_fk"
			     control={control}
			     rules={{ required: true }}
			     render={({ field }) => (
			       <Select
			         {...field}
			         classNamePrefix="react-select"
			         options={formatProjects}
			         placeholder="Select Project"
			         isSearchable
			         isDisabled={isSubmitting}
			       />
			     )}
			   />
			   {errors.project_id_fk && (
			     <span className="text-danger">Required</span>
			   )}
			 </div>

              <div className="form-field">
                <label>
                  Structure Type <span className="red">*</span>
                </label>
                <Controller
                  name="structure_type_fk"
                  control={control}
                  rules={{ required: true }}
                  render={({ field }) => (
                    <Select
                      {...field}
                      classNamePrefix="react-select"
                      options={formatStructures}
                      placeholder="Select Structure Type"
                      isSearchable
                    />
                  )}
                />
                {errors.structure_type_fk && (
                  <span className="text-danger">Required</span>
                )}
              </div>

              <div className="form-field">
                <label>
                  Structure Name <span className="red">*</span>
                </label>
                <input
                  {...register("structure_name", { required: true })}
                  type="text"
                  placeholder="Enter Value"
                />
                {errors.structure_name && (
                  <span className="text-danger">Required</span>
                )}
              </div>

              <div className="form-field">
                <label>
                  Structure ID <span className="red">*</span>
                </label>
                <input
                  {...register("structure", { required: true })}
                  type="text"
                  placeholder="Enter Value"
                />
                {errors.structure && (
                  <span className="text-danger">Required</span>
                )}
              </div>

              <div className="form-field">
                <label>
                  Work Status
                </label>
                <Controller
                  name="work_status_fk"
                  control={control}
                  render={({ field }) => (
                    <Select
                      {...field}
                      classNamePrefix="react-select"
                      options={formatWorkStatus}
                      placeholder="Select Work Status"
                      isSearchable
                    />
                  )}
                />
              </div>
            </div>

            {/* Contract - Execution Executives */}
            <div className="row mt-1 mb-2">
              <h3 className="mb-1 d-flex align-center justify-content-center">
                Contract - Execution Executives
              </h3>

              <div className="table-responsive dataTable">
                <table className="table table-bordered align-middle">
                  <thead className="table-light">
                    <tr>
                      <th style={{ width: "40%" }}>
                        Contract <span className="red">*</span>
                      </th>
                      <th style={{ width: "45%" }}>
                        Responsible Executives <span className="red">*</span>
                      </th>
                      <th style={{ width: "15%" }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {contractExecutionExecutivesFields.length > 0 ? (
                      contractExecutionExecutivesFields.map((item, index) => (
                        <tr key={item.id}>
                          <td>
                            <Controller
                              name={`contractExecutionExecutives.${index}.contracts_id_fk`}
                              control={control}
                              rules={{ required: "Required" }}
                              render={({ field }) => (
                                <Select
                                  {...field}
                                  classNamePrefix="react-select"
                                  options={formatContracts}
                                  placeholder={
                                    contractsLoading
                                      ? "Loading contracts..."
                                      : "Select Contract"
                                  }
                                  isSearchable
                                  isClearable
                                  isLoading={contractsLoading}
                                  isDisabled={contractsLoading || isSubmitting}
                                />
                              )}
                            />
                            {errors.contractExecutionExecutives?.[index]
                              ?.contracts_id_fk && (
                              <span className="red">Required</span>
                            )}
                          </td>
                          <td>
                            <Controller
                              name={`contractExecutionExecutives.${index}.excecutives`}
                              control={control}
                              rules={{ required: "Please select executives" }}
                              render={({ field }) => (
                                <Select
                                  {...field}
                                  options={formatResponsiblePeople}
                                  isMulti
                                  placeholder="Select Executives"
                                  classNamePrefix="react-select"
                                  isDisabled={isSubmitting}
                                />
                              )}
                            />
                            {errors.contractExecutionExecutives?.[index]
                              ?.excecutives && (
                              <span className="red">Required</span>
                            )}
                          </td>
                          <td className="text-center d-flex align-center justify-content-center">
                            <button
                              type="button"
                              className="btn btn-outline-danger"
                              onClick={() =>
                                removeContractExecutionExecutives(index)
                              }
                              disabled={isSubmitting}
                            >
                              <MdOutlineDeleteSweep size="26" />
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="3" className="text-center text-muted">
                          No contract executives added yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="d-flex align-center justify-content-center mt-1">
                <button
                  type="button"
                  className="btn-2 btn-green"
                  onClick={() =>
                    appendContractExecutionExecutives({
                      contracts_id_fk: "",
                      excecutives: "",
                    })
                  }
                  disabled={isSubmitting}
                >
                  <BiListPlus size="24" />
                </button>
              </div>
            </div>

            {/* Dynamic Structure Details */}
            {showDynamicStructureForm && (
              <div className="row mt-1 mb-3">
                <h3 className="mb-1 d-flex align-center justify-content-center">
                  {selectedStructureType} Details
                </h3>

                {/* Formation */}
                {selectedStructureType === "Formation" && (
                  <div className="table-responsive dataTable">
                    <table className="table table-bordered">
                      <thead>
                        <tr>
                          <th>From Chainage</th>
                          <th>To Chainage</th>
                          <th>Activity</th>
                          <th>Side Slope</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[
                          "Earthwork Filling",
                          "Earthwork Cutting",
                          "Rock Cutting",
                          "Railway Earth Filling",
                        ].map((activity, index) => (
                          <tr key={index}>
                            <td>
                              <input
                                className="form-control"
                                {...register(
                                  `formationDetails.${index}.fromChainage`
                                )}
                              />
                            </td>
                            <td>
                              <input
                                className="form-control"
                                {...register(
                                  `formationDetails.${index}.toChainage`
                                )}
                              />
                            </td>
                            <td>
                              <input
                                className="form-control"
                                defaultValue={activity}
                                readOnly
                              />
                            </td>
                            <td>
                              <input
                                className="form-control"
                                {...register(
                                  `formationDetails.${index}.sideSlope`
                                )}
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Bridges */}
                {
                  [
                  "Important Bridge",
                  "Major Bridge",
                  "Minor Bridge",
                  "ROB",
                  "RUB",
                  ].includes(selectedStructureType) && (

                  <div className="row mt-3">

                    <div className="form-row">

                       <div className="form-field">
                        <label>Bridge Type:</label>
                        <Controller
                          name="bridge_type"
                          control={control}
                          render={({ field }) => (
                            <Select
                              {...field}
                              classNamePrefix="react-select"
                              placeholder="Select Contract"
                              isSearchable
                              isDisabled={isSubmitting}
                            />
                          )}
                        />
                      </div>

                      <div className="form-field">
                        <label>Bridge Number:</label>
                        <input type="text" />
                      </div>

                      <div className="form-field">
                        <label>Bridge Details:</label>
                        <input type="text" />
                      </div>

                      <div className="form-field">
                        <label>Cost:</label>

                        <input
                          type="number"
                          className="form-control"
                        />
                      </div>

                      <div className="form-field">
                        <label>Start Date:</label>

                        <input
                          type="date"
                          className="form-control"
                        />
                      </div>

                      <div className="form-field">
                        <label>End Date:</label>

                        <input
                          type="date"
                          className="form-control"
                        />
                      </div>

                      <div className="form-field">
                        <label>No Of Piers</label>

                        <input
                          type="number"
                          className="form-control"
                          value={noPiers}
                          onChange={handlePierCountChange}
                          onWheel={(e) => e.target.blur()}
                        />
                      </div>
                    </div>

                    {
                      pierRows.length > 0 && (
                      <div className="table-responsive dataTable mt-3">
                        <table className="table table-bordered">

                          <thead>
                            <tr>
                              <th>Pier</th>
                              <th>Foundation</th>
                              <th>No Of Piles</th>
                              <th>No Of Lifts</th>
                            </tr>
                          </thead>

                          <tbody>

                            {pierRows.map((row,index)=>(
                              <tr key={index}>

                                <td>{row.name}</td>

                                <td>
                                  <select className="form-control">

                                    <option value="">
                                      Select
                                    </option>

                                    <option value="Open Foundation">
                                      Open Foundation
                                    </option>

                                    <option value="Pile Foundation">
                                      Pile Foundation
                                    </option>

                                  </select>
                                </td>

                                <td>
                                  <input
                                    type="number"
                                    className="form-control"
                                  />
                                </td>

                                <td>
                                  <input
                                    type="number"
                                    className="form-control"
                                  />
                                </td>

                              </tr>
                            ))}

                          </tbody>

                        </table>
                      </div>
                      )
                      }

                      {
                        spanRows.length > 0 && (
                        <div className="table-responsive dataTable mt-3">

                        <table className="table table-bordered">

                        <thead>
                        <tr>
                          <th>Span</th>
                          <th>Type Of Span</th>
                          <th>No Of Girders</th>
                        </tr>
                        </thead>

                        <tbody>

                        {spanRows.map((row,index)=>(
                        <tr key={index}>

                        <td>{row.span}</td>

                        <td>
                        <input
                        className="form-control"
                        />
                        </td>

                        <td>
                        <input
                        type="number"
                        className="form-control"
                        />
                        </td>

                        </tr>
                        ))}

                        </tbody>

                        </table>

                        </div>
                        )
                        }

                        <div className="form-check mt-3">

                          <div className="d-flex align-center justify-content-center gap-3 mt-3">
                            <label>Any Prerequisites for starting work?</label>

                            &nbsp;

                            <label>
                              <input
                                type="radio"
                                checked={showPrerequisites === true}
                                onChange={() => setShowPrerequisites(true)}
                              />
                              &nbsp;Yes
                            </label>

                            &nbsp;

                            <label>
                              <input
                                type="radio"
                                checked={showPrerequisites === false}
                                onChange={() => setShowPrerequisites(false)}
                              />
                              &nbsp;No
                            </label>
                          </div>

                          </div>

                          {showPrerequisites && (
                            <div className="table-responsive mt-3">

                              <h5 className="mb-2 d-flex align-center justify-content-center">
                                Prerequisites Activity Data
                              </h5>

                              <div className="table-responsive dataTable">
                                <table className="table table-bordered">

                                  <thead>
                                    <tr>
                                      <th>Component</th>
                                      <th>Prerequisites Activity</th>
                                    </tr>
                                  </thead>

                                  <tbody>

                                    {pierRows.map((row, index) => (
                                      <tr key={index}>

                                        <td>{row.name}</td>

                                        <td>
                                          <input
                                            className="form-control"
                                            placeholder="Enter prerequisites activity"
                                          />
                                        </td>

                                      </tr>
                                    ))}

                                  </tbody>

                                </table>
                              </div>

                            </div>
                          )}

                            <div className="form-check mt-3">

                              <div className="d-flex align-center justify-content-center gap-3 mt-4">
                                <label>Any Ground Improvements?</label> &nbsp;

                                <label>
                                  <input
                                    type="radio"
                                    name="prerequisite"
                                    checked={showGroundImprovements === true}
                                    onChange={() => setShowGroundImprovements(true)}
                                  />
                                  &nbsp;Yes
                                </label>

                                &nbsp;

                                <label>
                                  <input
                                    type="radio"
                                    name="prerequisite"
                                    checked={showGroundImprovements === false}
                                    onChange={() => setShowGroundImprovements(false)}
                                  />
                                  &nbsp;No
                                </label>
                              </div>

                              </div>

                              {showGroundImprovements && (
                                <div className="table-responsive dataTable mt-3">
                                  <h5 className="mb-2 d-flex align-center justify-content-center">
                                    Ground Improvements Data
                                  </h5>

                                  <table className="table table-bordered">

                                    <thead>
                                      <tr>
                                        <th>Component</th>
                                        <th>Ground Improvements Activity</th>
                                      </tr>
                                    </thead>

                                    <tbody>

                                      {pierRows.map((row,index)=>(
                                        <tr key={index}>
                                          <td>{row.name}</td>

                                          <td>
                                            <input
                                              className="form-control"
                                              placeholder="Enter ground improvements activity"
                                            />
                                          </td>
                                        </tr>
                                      ))}

                                    </tbody>

                                  </table>
                                </div>
                              )}

                              <div className="form-check mt-3">

                                <div className="d-flex align-center justify-content-center gap-3 mt-4">
                                  <label>Railway Block Required?</label>

                                  &nbsp;

                                  <label>
                                    <input
                                      type="radio"
                                      checked={showRailwayBlock === true}
                                      onChange={() => setShowRailwayBlock(true)}
                                    />
                                    &nbsp;Yes
                                  </label>

                                  &nbsp;

                                  <label>
                                    <input
                                      type="radio"
                                      checked={showRailwayBlock === false}
                                      onChange={() => setShowRailwayBlock(false)}
                                    />
                                    &nbsp;No
                                  </label>
                                </div>

                                </div>

                                {showRailwayBlock && (
                                  <div className="table-responsive dataTable mt-3">

                                    <h5 className="mb-2 d-flex align-center justify-content-center">
                                      Railway Block Activity Data
                                    </h5>
                                    
                                    <table className="table table-bordered">

                                      <thead>
                                        <tr>
                                          <th>Component</th>
                                          <th>Railway Block Activity</th>
                                        </tr>
                                      </thead>

                                      <tbody>

                                        {pierRows.map((row,index)=>(
                                          <tr key={index}>
                                            <td>{row.name}</td>

                                            <td>
                                              <input
                                                className="form-control"
                                                placeholder="Enter railway block activity"
                                              />
                                            </td>
                                          </tr>
                                        ))}

                                      </tbody>

                                    </table>
                                  </div>
                                )}

                  </div>

                  )
                  }

                {/* Track Work */}
                {selectedStructureType === "Track Work" && (
                  <div className="table-responsive dataTable">
                    <table className="table table-bordered">
                      <thead>
                        <tr>
                          <th>From Chainage</th>
                          <th>To Chainage</th>
                          <th>Length In Km</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[0, 1, 2, 3, 4].map((row) => (
                          <tr key={row}>
                            <td>
                              <input
                                className="form-control"
                                {...register(
                                  `trackWork.${row}.fromChainage`
                                )}
                              />
                            </td>
                            <td>
                              <input
                                className="form-control"
                                {...register(
                                  `trackWork.${row}.toChainage`
                                )}
                              />
                            </td>
                            <td>
                              <input
                                className="form-control"
                                {...register(
                                  `trackWork.${row}.lengthKm`
                                )}
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Station Works */}
                {selectedStructureType === "Station Works" && (
                  <div className="table-responsive dataTable">
                    <table className="table table-bordered">
                      <thead>
                        <tr>
                          <th>Component</th>
                          <th>Available (Y/N)</th>
                          <th>Description</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[
                          "Station Building",
                          "FOB",
                          "HL Platforms",
                          "RL Platforms",
                          "COP",
                          "Tower Wagon Shed",
                          "Cabin",
                          "Goods Shed",
                          "Goomties",
                          "ALH",
                          "Service Buildings ORH",
                          "Service Buildings SRH",
                          "Residential Quarters Tier II",
                          "Residential Quarters Tier III",
                          "Residential Quarters Tier IV",
                          "Residential Quarters Tier V",
                          "Officers Rest House",
                          "Supervisors Rest House",
                          "TMS Rest House",
                        ].map((item, index) => (
                          <tr key={index}>
                            <td>{item}</td>
                            <td>
                              <select
                                className="form-control"
                                {...register(
                                  `stationWorks.${index}.available`
                                )}
                              >
                                <option value="">Select</option>
                                <option value="Y">Yes</option>
                                <option value="N">No</option>
                              </select>
                            </td>
                            <td>
                              <input
                                className="form-control"
                                {...register(
                                  `stationWorks.${index}.description`
                                )}
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Electrification */}
                {selectedStructureType === "Electrification" && (
                  <div className="table-responsive dataTable">
                    <table className="table table-bordered">
                      <thead>
                        <tr>
                          <th>Mast Number</th>
                          <th>Chainage</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[0, 1, 2, 3, 4].map((row) => (
                          <tr key={row}>
                            <td>
                              <input
                                className="form-control"
                                {...register(
                                  `electrification.${row}.mastNumber`
                                )}
                              />
                            </td>
                            <td>
                              <input
                                className="form-control"
                                {...register(
                                  `electrification.${row}.chainage`
                                )}
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Electrical Facilities */}
                {selectedStructureType === "Electrical Facilities" && (
                  <div className="table-responsive dataTable">
                    <table className="table table-bordered">
                      <thead>
                        <tr>
                          <th>Building Type</th>
                          <th>Number</th>
                          <th>Chainage</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[
                          "Relay Hut",
                          "11 KV Substation",
                          "33 KV Substation",
                          "SP",
                          "SSP",
                          "TSS",
                        ].map((item, index) => (
                          <tr key={index}>
                            <td>{item}</td>
                            <td>
                              <input
                                className="form-control"
                                {...register(
                                  `electricalFacilities.${index}.number`
                                )}
                              />
                            </td>
                            <td>
                              <input
                                className="form-control"
                                {...register(
                                  `electricalFacilities.${index}.chainage`
                                )}
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* Structure Details */}
            <div className="row mt-1 mb-2">
              <h3 className="mb-1 d-flex align-center justify-content-center">
                Structure Details
              </h3>
              <div className="table-responsive dataTable">
                <table className="table table-bordered align-middle">
                  <thead className="table-light">
                    <tr>
                      <th style={{ width: "45%" }}>Structure Detail</th>
                      <th style={{ width: "40%" }}>Value</th>
                      <th style={{ width: "15%" }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {structureDetailsFields.length > 0 ? (
                      structureDetailsFields.map((item, index) => (
                        <tr key={item.id}>
                          <td>
                            <input
                              type="text"
                              {...register(
                                `structureDetails.${index}.structure_details`
                              )}
                              className="form-control"
                              placeholder="Enter detail description"
                              disabled={isSubmitting}
                            />
                          </td>
                          <td>
                            <input
                              type="text"
                              {...register(
                                `structureDetails.${index}.structure_values`
                              )}
                              className="form-control"
                              placeholder="Enter value"
                              disabled={isSubmitting}
                            />
                          </td>
                          <td className="text-center d-flex align-center justify-content-center">
                            <button
                              type="button"
                              className="btn btn-outline-danger"
                              onClick={() => removeStructureDetails(index)}
                              disabled={isSubmitting}
                            >
                              <MdOutlineDeleteSweep size="26" />
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="3" className="text-center text-muted">
                          No structure details added yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="d-flex align-center justify-content-center mt-1">
                <button
                  type="button"
                  className="btn-2 btn-green"
                  onClick={() =>
                    appendStructureDetails({
                      structure_details: "",
                      structure_values: "",
                    })
                  }
                  disabled={isSubmitting}
                >
                  <BiListPlus size="24" />
                </button>
              </div>
            </div>

            {/* Documents */}
            <div className="row mt-1 mb-2">
              <h3 className="mb-1 d-flex align-center justify-content-center">
                Documents
              </h3>

              <div className="table-responsive dataTable">
                <table className="table table-bordered align-middle">
                  <thead className="table-light">
                    <tr>
                      <th style={{ width: "25%" }}>File Type</th>
                      <th style={{ width: "35%" }}>Name</th>
                      <th style={{ width: "25%" }}>Attachment</th>
                      <th style={{ width: "15%" }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {documentsFields.length > 0 ? (
                      documentsFields.map((item, index) => (
                        <tr key={item.id}>
                          <td>
                            <Controller
                              name={`documents.${index}.structure_file_types`}
                              control={control}
                              render={({ field }) => (
                                <Select
                                  {...field}
                                  classNamePrefix="react-select"
                                  options={formatFileTypes}
                                  placeholder="Select File Type"
                                  isSearchable
                                  isClearable
                                  isDisabled={isSubmitting}
                                />
                              )}
                            />
                          </td>
                          <td>
                            <input
                              type="text"
                              {...register(
                                `documents.${index}.structureDocumentNames`
                              )}
                              className="form-control"
                              placeholder="File Name"
                              disabled={isSubmitting}
                            />
                            <input
                              type="hidden"
                              {...register(`documents.${index}.attachment`)}
                            />
                          </td>
                          <td>
                            <div className={styles["file-upload-wrapper"]}>
                              <label
                                htmlFor={`file-${index}`}
                                className={styles["file-upload-label-icon"]}
                                style={
                                  isSubmitting
                                    ? { opacity: 0.6, cursor: "not-allowed" }
                                    : {}
                                }
                              >
                                <RiAttachment2
                                  size={20}
                                  style={{ marginRight: "6px" }}
                                />
                                {isSubmitting ? "Uploading..." : "Upload File"}
                              </label>
                              <input
                                id={`file-${index}`}
                                type="file"
                                className={styles["file-upload-input"]}
                                disabled={isSubmitting}
                                onChange={(e) => handleFileChange(index, e)}
                              />

                              <div style={{ marginTop: "6px" }}>
							  {fileSources[index] === "new" && fileNames[index] ? (
							    <p style={{ fontSize: "0.9rem", color: "#1e40af", fontWeight: "bold", margin: 0 }}>
							      📎 New file: {fileNames[index]}
							      {item.attachment && (
							        <span style={{ fontSize: "0.8rem", color: "#666", fontStyle: "italic", marginLeft: "8px" }}>
							          (replaces: {item.attachment})
							        </span>
							      )}
							    </p>
							  ) : item.attachment ? (
							    <p style={{ fontSize: "0.9rem", color: "#475569", fontStyle: "italic", margin: 0 }}>
							      📄 Existing file:
							      <a href={`${API_BASE_URL}/STRUCTURE_FILES/${item.attachment}`}
							        target="_blank" rel="noopener noreferrer"
							        style={{ color: "#1e40af", marginLeft: "5px", textDecoration: "underline", cursor: "pointer" }}
							      >
							        {item.attachment}
							      </a>
							    </p>
							  ) : null}
                              </div>
                            </div>
                          </td>
                          <td className="text-center d-flex align-center justify-content-center">
                            <button
                              type="button"
                              className="btn btn-outline-danger"
                              onClick={() => handleRemoveDocument(index)}
                              disabled={isSubmitting}
                            >
                              <MdOutlineDeleteSweep size="26" />
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="4" className="text-center text-muted">
                          No documents added yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="d-flex align-center justify-content-center mt-1">
                <button
                  type="button"
                  className="btn-2 btn-green"
                  onClick={() =>
                    appendDocuments({
                      structure_file_types: "",
                      structureDocumentNames: "",
                      structureFiles: "",
                      attachment: "",
                    })
                  }
                  disabled={isSubmitting}
                >
                  <BiListPlus size="24" />
                </button>
              </div>
            </div>

            {/* Buttons */}
            <div className="form-post-buttons">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Updating..." : "Update"}
              </button>
              <button
                type="button"
                className="btn btn-white"
                onClick={() => navigate(-1)}
                disabled={isSubmitting}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}