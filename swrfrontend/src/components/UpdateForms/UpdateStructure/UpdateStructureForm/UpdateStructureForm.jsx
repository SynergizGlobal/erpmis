import React, { useEffect, useState, useRef } from "react";
import { useForm, Controller, useFieldArray } from "react-hook-form";
import Select from "react-select";
import { useNavigate, useLocation } from "react-router-dom";
import api from "../../../../api/axiosInstance";
import styles from "./UpdateStructureForm.module.css";
import { API_BASE_URL } from "../../../../config";
import DateInput from "../../../DateInput";

// Import structure components
import BridgeStructure from "./BridgeStructure";
import FormationStructure from "./FormationStructure";
import TrackWorkStructure from "./TrackWorkStructure";
import StationWorksStructure from "./StationWorksStructure";
import ElectrificationStructure from "./ElectrificationStructure";
import ElectricalFacilitiesStructure from "./ElectricalFacilitiesStructure";

import { MdOutlineDeleteSweep } from "react-icons/md";
import { BiListPlus } from "react-icons/bi";
import { RiAttachment2 } from "react-icons/ri";

// Structure Types that render BridgeStructure and need bridge fields serialized
const BRIDGE_STRUCTURE_TYPES = [
  "Important Bridge",
  "Major Bridge",
  "Minor Bridge",
  "ROB",
  "RUB",
  "Flyovers",
];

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

  const [contractsList, setContractsList] = useState([]);
  const [contractsLoading, setContractsLoading] = useState(false);
  const [structureApiData, setStructureApiData] = useState(null);
  const [structureDataLoading, setStructureDataLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fileNames, setFileNames] = useState({});
  const [fileSources, setFileSources] = useState({});

  const isInitialPrefill = useRef(true);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    watch,
    reset,
	getValues,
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
      // Bridge defaults
	  railway_block_required: "",
      bridge_type: null,
      no_of_piers: null,
      bridge_piers: [],
      bridge_spans: [],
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

  const selectedProject = watch("project_id_fk");
  const selectedStructureType = watch("structure_type_fk")?.label || "";

  // Fetch contracts when project changes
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
		setStructureDataLoading(true);
        setDropdownData((prev) => ({ ...prev, loading: true, error: null }));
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
	  finally{
		setStructureDataLoading(false);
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
    .map((status) => ({ value: status, label: status }));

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

      // Contract Executives prefill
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
          structureDetailsUI = [
            { structure_details: "", structure_values: "" },
          ];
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

      // ============================================================
      // BRIDGE DETAILS PREFILL
      // Reads bridgeDetail (header), bridgePiersList, bridgeSpansList
      // from the structuresListDetails response object — populated by
      // the updated getStructuresFormDetails backend method.
      // ============================================================
      const bridgeDetailSrc =
        d.bridgeDetail || structureApiData.bridgeDetail || null;

      const bridgePiersSrc =
        d.bridgePiersList || structureApiData.bridgePiersList || [];

      const bridgeSpansSrc =
        d.bridgeSpansList || structureApiData.bridgeSpansList || [];

      // Bridge Type — rebuilt as a react-select {value, label} object
      // so the Select in BridgeStructure.jsx correctly shows the saved value.
      const bridgeTypeOption =
        bridgeDetailSrc?.bridge_type
          ? {
              value: bridgeDetailSrc.bridge_type,
              label: bridgeDetailSrc.bridge_type,
            }
          : null;

      // Pier rows — maps pier_name/foundation_type/piles/lifts DB columns
      // to the name/foundation/piles/lifts field names that register() uses
      // inside BridgeStructure.jsx (bridge_piers.${index}.name etc.)
      const bridgePiersUI = (
        Array.isArray(bridgePiersSrc) ? bridgePiersSrc : []
      ).map((p) => ({
        name: p.pier_name || "",
        foundation: p.foundation_type || "",
        piles: p.piles != null ? String(p.piles) : "",
        lifts: p.lifts != null ? String(p.lifts) : "",
      }));

      // Span rows — maps span_label/span_type/girders DB columns to the
      // span/type/girders field names used by register() inside BridgeStructure.jsx
      const bridgeSpansUI = (
        Array.isArray(bridgeSpansSrc) ? bridgeSpansSrc : []
      ).map((s) => ({
        span: s.span_label || "",
        type: s.span_type || "",
        girders: s.girders != null ? String(s.girders) : "",
      }));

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
        // Bridge fields — stay empty/null for non-bridge structure types
        bridge_type: bridgeTypeOption,
        no_of_piers: bridgeDetailSrc?.bridge_no_of_piers || 0,
        bridge_piers: bridgePiersUI,
        bridge_spans: bridgeSpansUI,
		railway_block_required: bridgeDetailSrc?.railway_block_required || "",
		typeDetails: getValues("typeDetails"),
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

  // Render structure-specific section based on selected Structure Type
  const renderStructureSpecificSection = () => {
    const props = {
      register,
      control,
      errors,
		  watch,
		  isSubmitting,
		  setValue,
		  initialTypeDetails: structureApiData?.typeDetailsList,
		  typeDetailsLoading: structureDataLoading,       
		  structureId: structureApiData?.structuresListDetails?.structure_id,

	  };

    if (selectedStructureType === "Formation") {
      return <FormationStructure {...props} />;
    } else if (selectedStructureType === "Track Work") {
      return <TrackWorkStructure {...props} />;
    } else if (selectedStructureType === "Station Works") {
      return <StationWorksStructure {...props} />;
    } else if (selectedStructureType === "Electrification") {
      return <ElectrificationStructure {...props} />;
    } else if (selectedStructureType === "Electrical Facilities") {
      return <ElectricalFacilitiesStructure {...props} />;
    } else if (BRIDGE_STRUCTURE_TYPES.includes(selectedStructureType)) {
      return (
        <BridgeStructure {...props} structureType={selectedStructureType} />
      );
    }
    return null;
  };


  
  
  
  
  // pseudo-code, adapt to your stack (Node/PHP/etc.)

  const TYPE_TABLE_MAP = {
    formation: {
      table: "structure_formation_detail",
      idCol: "formation_detail_id",
      columns: {
        activityId: "activity_fk",
        fromChainage: "from_chainage",
        toChainage: "to_chainage",
        sideSlope: "side_slope",
      },
    },
    trackwork: {
      table: "structure_trackwork_detail",
      idCol: "trackwork_detail_id",
      columns: {
        fromChainage: "from_chainage",
        toChainage: "to_chainage",
        lengthTkm: "length_tkm",
      },
    },
    station_work: {
      table: "structure_station_work_detail",
      idCol: "station_detail_id",
      columns: {
        componentId: "component_fk",
        availableFlag: "available_flag",
        description: "description",
      },
    },
    electrification: {
      table: "structure_electrification_detail",
      idCol: "electrification_detail_id",
      columns: {
        mastNumber: "mast_number",
        chainage: "chainage",
      },
    },
    electrical_facility: {
      table: "structure_electrical_facility_detail",
      idCol: "facility_detail_id",
      columns: {
        buildingTypeId: "building_type_fk",
        number: "number",
        chainage: "chainage",
      },
    },
  };
  
  
  
  
  
  
  async function saveTypeDetails(trx, structureId, structureType, rows) {
    const config = TYPE_TABLE_MAP[structureType];
    if (!config) return; // unknown type, skip or throw

    const incomingIds = rows.filter(r => r.id).map(r => r.id);

    // 1. Delete rows removed on the frontend
    let deleteQuery = trx(config.table).where({ structure_id_fk: structureId });
    if (incomingIds.length > 0) {
      deleteQuery = deleteQuery.whereNotIn(config.idCol, incomingIds);
    }
    await deleteQuery.del();

    // 2. Upsert each row
    for (const row of rows) {
      const mapped = { structure_id_fk: structureId };
      for (const [feKey, dbCol] of Object.entries(config.columns)) {
        mapped[dbCol] = row[feKey] ?? null;
      }

      if (row.id) {
        await trx(config.table).where({ [config.idCol]: row.id }).update(mapped);
      } else {
        await trx(config.table).insert(mapped);
      }
    }
  }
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

      // ============================================================
      // BRIDGE DETAILS — serialized only for bridge Structure Types.
      // Reads data.bridge_type / data.no_of_piers / data.bridge_piers
      // / data.bridge_spans — all registered inside BridgeStructure.jsx.
      // ============================================================
      const isBridgeType = BRIDGE_STRUCTURE_TYPES.includes(
        selectedStructureType
      );

      const bridge_type_val =
        data.bridge_type?.value || data.bridge_type || "";
		const bridge_no_of_piers_val =
		  data.no_of_piers === null || data.no_of_piers === undefined || data.no_of_piers === ""
		    ? null
		    : data.no_of_piers;
      const bridge_pier_names_arr = [];
      const bridge_pier_foundations_arr = [];
      const bridge_pier_piles_arr = [];
      const bridge_pier_lifts_arr = [];

      const bridge_span_labels_arr = [];
      const bridge_span_types_arr = [];
      const bridge_span_girders_arr = [];

      if (isBridgeType) {
        (data.bridge_piers || []).forEach((row) => {
          const hasAnyValue = row?.foundation || row?.piles || row?.lifts;
          if (row?.name && hasAnyValue) {
            bridge_pier_names_arr.push(row.name);
            bridge_pier_foundations_arr.push(row.foundation || "");
            bridge_pier_piles_arr.push(row.piles || "");
            bridge_pier_lifts_arr.push(row.lifts || "");
          }
        });

        (data.bridge_spans || []).forEach((row) => {
          const hasAnyValue = row?.type || row?.girders;
          if (row?.span && hasAnyValue) {
            bridge_span_labels_arr.push(row.span);
            bridge_span_types_arr.push(row.type || "");
            bridge_span_girders_arr.push(row.girders || "");
          }
        });
      }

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

      addField(
        "project_id_fk",
        data.project_id_fk?.value || data.project_id_fk
      );
      addField(
        "structure_type_fk",
        data.structure_type_fk?.value || data.structure_type_fk
      );
      addField("structure_name", data.structure_name);
      addField("structure", data.structure);
      addField(
        "work_status_fk",
        data.work_status_fk?.value || data.work_status_fk
      );
      addField("estimated_cost", data.estimated_cost);
      addField(
        "estimated_cost_unit",
        data.estimated_cost_unit?.value || data.estimated_cost_unit
      );
      addField(
        "estimated_cost_units",
        data.estimated_cost_unit?.value || data.estimated_cost_unit
      );
      addField("remarks", data.remarks);
      addField("latitude", data.latitude);
      addField("longitude", data.longitude);
      addField("target_date", formatDateForBackend(data.target_date));
      addField(
        "construction_start_date",
        formatDateForBackend(data.construction_start_date)
      );
      addField(
        "revised_completion",
        formatDateForBackend(data.revised_completion)
      );
      if (structureId) addField("structure_id", structureId);

      addArrayField("contracts_id_fk", contracts_id_fk_arr);
      addArrayField("responsible_people_id_fks", responsible_people_id_fks_arr);
      addField("contract_id_fk", contracts_id_fk_arr[0] || "");

      if (hasAnyStructureDetail)
        addArrayField("structure_details", structure_details_arr);
      if (hasAnyStructureValue)
        addArrayField("structure_values", structure_values_arr);

      // Bridge fields appended to FormData
      if (isBridgeType) {
        addField("bridge_type", bridge_type_val);
        addField("bridge_no_of_piers", bridge_no_of_piers_val);
		addField("railway_block_required", data.railway_block_required);

        if (bridge_pier_names_arr.length > 0) {
          addArrayField("bridge_pier_names", bridge_pier_names_arr);
          addArrayField("bridge_pier_foundations", bridge_pier_foundations_arr);
          addArrayField("bridge_pier_piles", bridge_pier_piles_arr);
          addArrayField("bridge_pier_lifts", bridge_pier_lifts_arr);
        }

        if (bridge_span_labels_arr.length > 0) {
          addArrayField("bridge_span_labels", bridge_span_labels_arr);
          addArrayField("bridge_span_types", bridge_span_types_arr);
          addArrayField("bridge_span_girders", bridge_span_girders_arr);
        }
      }

      // Documents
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
	  
	  
	  const STRUCTURE_TYPE_KEY_MAP = {
	    "Formation": "formation",
	    "Track Work": "trackwork",
	    "Station Works": "station_work",
	    "Electrification": "electrification",
	    "Electrical Facilities": "electrical_facility",
	  };

	  const structureTypeKey = STRUCTURE_TYPE_KEY_MAP[selectedStructureType];
	  const typeDetailRows = data.typeDetails || [];

	  const detailIds = typeDetailRows.map((row) => row.id || "");
	  addArrayField("detail_ids", detailIds);

	  addField("structure_type", structureTypeKey);

	  if (structureTypeKey === "formation") {
	    addArrayField("from_chainages", typeDetailRows.map((r) => r.fromChainage ?? ""));
	    addArrayField("to_chainages", typeDetailRows.map((r) => r.toChainage ?? ""));
	    addArrayField("activity_fks", typeDetailRows.map((r) => normalizeSingle(r.activityId) ?? ""));
	    addArrayField("side_slopes", typeDetailRows.map((r) => r.sideSlope ?? ""));
	  } else if (structureTypeKey === "trackwork") {
	    addArrayField("from_chainages", typeDetailRows.map((r) => r.fromChainage ?? ""));
	    addArrayField("to_chainages", typeDetailRows.map((r) => r.toChainage ?? ""));
	    addArrayField("length_tkms", typeDetailRows.map((r) => r.lengthTkm ?? ""));
	  } else if (structureTypeKey === "station_work") {
	    addArrayField("component_fks", typeDetailRows.map((r) => normalizeSingle(r.componentId) ?? ""));
	    addArrayField("available_flags", typeDetailRows.map((r) => r.availableFlag ?? ""));
	    addArrayField("station_descriptions", typeDetailRows.map((r) => r.description ?? ""));
	  } else if (structureTypeKey === "electrification") {
	    addArrayField("mast_numbers", typeDetailRows.map((r) => r.mastNumber ?? ""));
	    addArrayField("chainages", typeDetailRows.map((r) => r.chainage ?? ""));
	  } else if (structureTypeKey === "electrical_facility") {
	    addArrayField("building_type_fks", typeDetailRows.map((r) => normalizeSingle(r.buildingType) ?? ""));
	    addArrayField("facility_numbers", typeDetailRows.map((r) => r.number ?? ""));
	    addArrayField("chainages", typeDetailRows.map((r) => r.chainage ?? ""));
	  }
	  // Bridge types (selectedStructureType in bridgeTypes) fall through without
	  // touching detail_ids/structure_type/type-specific arrays — they continue
	  // to use whatever existing mechanism (structure_details/structure_values) was already handling them.
	  
	  
	  
	  
	  
	  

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
          `❌ ${
            res.data?.message ||
            "Failed to update structure. Please try again."
          }`
        );
      }
    } catch (err) {
      console.error(
        "Error updating structure:",
        err,
        err?.response?.data ?? ""
      );
      alert(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Error updating structure"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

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
            {/* Row 1 - Basic Fields */}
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
                <label>Work Status</label>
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

            {/* Dynamic Structure Details - Rendered from separate components */}
            {renderStructureSpecificSection()}

            {/* Structure Details generic table */}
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
                                {fileSources[index] === "new" &&
                                fileNames[index] ? (
                                  <p
                                    style={{
                                      fontSize: "0.9rem",
                                      color: "#1e40af",
                                      fontWeight: "bold",
                                      margin: 0,
                                    }}
                                  >
                                    📎 New file: {fileNames[index]}
                                    {item.attachment && (
                                      <span
                                        style={{
                                          fontSize: "0.8rem",
                                          color: "#666",
                                          fontStyle: "italic",
                                          marginLeft: "8px",
                                        }}
                                      >
                                        (replaces: {item.attachment})
                                      </span>
                                    )}
                                  </p>
                                ) : item.attachment ? (
                                  <p
                                    style={{
                                      fontSize: "0.9rem",
                                      color: "#475569",
                                      fontStyle: "italic",
                                      margin: 0,
                                    }}
                                  >
                                    📄 Existing file:
                                    <a
                                      href={`${API_BASE_URL}/STRUCTURE_FILES/${item.attachment}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      style={{
                                        color: "#1e40af",
                                        marginLeft: "5px",
                                        textDecoration: "underline",
                                        cursor: "pointer",
                                      }}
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

            {/* Form Buttons */}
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