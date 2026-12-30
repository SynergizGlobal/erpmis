import React, { useEffect, useState, useCallback, useContext } from "react";
import { useForm, Controller, useFieldArray } from "react-hook-form";
import Select from "react-select";
import { useNavigate, useLocation, Outlet } from "react-router-dom";
import api from "../../../../api/axiosInstance";
import styles from './UtilityShiftingForm.module.css';

import { API_BASE_URL } from "../../../../config";
import { MdOutlineDeleteSweep } from "react-icons/md";
import { BiListPlus } from "react-icons/bi";
import { RiAttachment2 } from "react-icons/ri";
import { RefreshContext } from "../../../../context/RefreshContext";
import Swal from "sweetalert2";

export default function UtilityShiftingForm() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const { refresh, setRefresh } = useContext(RefreshContext);
  const isEdit = Boolean(state?.design);
  const [isPrefilled, setIsPrefilled] = useState(false);


  const [dropdownData, setDropdownData] = useState({
    projectsList: [],
    contractsList: [],
    utilityTypeList: [],
    utilityCategoryList: [],
    utilityExecutionAgencyList: [],
    impactedContractList: [],
    requirementStageList: [],
    unitList: [],
    utilityshiftingfiletypeList: [],
    statusList: [],
    utilityHODList: [],
    impactedContractsList: [],
    reqStageList: [],
    impactedElementList: []
  });


  const [reqStageList, setReqStageList] = useState([]);
  const [impactedElementList, setImpactedElementList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [editData, setEditData] = useState(null);
  const [projectOptions, setProjectOptions] = useState([]);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { isSubmitSuccessful, errors },
  } = useForm({
    defaultValues: {
      project_id_fk: "",
      execution_agency_fk: "",
      hod_user_id_fk: "",
      utility_type_fk: "",
      utility_category_fk: "",
      utility_description: "",
      location_name: "",
      custodian: "",
      identification: "",
      reference_number: "",
      executed_by: "",
      chainage: "",
      latitude: "",
      longitude: "",
      impacted_contract_id_fk: "",
      requirement_stage_fk: "",
      impacted_element: "",
      affected_structures: "",
      planned_completion_date: "",
      scope: "",
      completed: "",
      unit_fk: "",
      start_date: "",
      shifting_status_fk: "",
      shifting_completion_date: "",
      progressDetails: [],
      attachments: [],
      remarks: ""
    },
  });

  const { fields: progressDetailsFields, append: appendProgressDetails, remove: removeProgressDetails } = useFieldArray({
    control,
    name: "progressDetails",
  });

  const { fields: attachmentsFields, append: appendAttachments, remove: removeAttachments } = useFieldArray({
    control,
    name: "attachments",
  });

  useEffect(() => {
    if (isSubmitSuccessful) {
      navigate("/updateforms/utilityshifting");
    }
  }, [isSubmitSuccessful, refresh]);

  // Helper function to convert dd-MM-yyyy to yyyy-MM-dd
  const convertToHTMLDate = useCallback((dateString) => {
    if (!dateString) return "";
    const parts = dateString.split('-');
    if (parts.length === 3) {
      return `${parts[2]}-${parts[1]}-${parts[0]}`;
    }
    return dateString;
  }, []);

  // ✅ NEW: Fetch Requirement Stage list based on Impacted Contract
  const getRequirementStageList = useCallback(async (impacted_contract_id_fk) => {
    if (!impacted_contract_id_fk) {
      setReqStageList([]);
      setImpactedElementList([]);
      setValue('requirement_stage_fk', '');
      setValue('impacted_element', '');
      return;
    }
    try {
      const response = await api.post(
        `${API_BASE_URL}/utility-shifting/ajax/getReqStageListForUSForm`,
        { impacted_contract_id_fk }
      );
      setReqStageList(response.data || []);
      setImpactedElementList([]);
    } catch (err) {
      console.error('Error fetching requirement stage list:', err);
    }
  }, [setValue]);


  const getImpactedElementList = useCallback(async (requirement_stage_fk) => {
    const impacted_contract_id_fk = watch('impacted_contract_id_fk')?.value;
    if (!requirement_stage_fk || !impacted_contract_id_fk) {
      setImpactedElementList([]);
      setValue('impacted_element', '');
      return;
    }
    try {
      const response = await api.post(
        `${API_BASE_URL}/utility-shifting/ajax/getImpactedElementListForUSForm`,
        { impacted_contract_id_fk, requirement_stage_fk }
      );
      setImpactedElementList(response.data || []);
    } catch (err) {
      console.error('Error fetching impacted element list:', err);
    }
  }, [watch, setValue]);
  // Fetch dropdown data
  useEffect(() => {
    const fetchDropdownData = async () => {
      try {
        setLoading(true);
        const response = await api.post(
          `${API_BASE_URL}/utility-shifting/ajax/form/add-utility-shifting`,
          {}
        );
        const data = response.data || {};

        setDropdownData(data);

        setProjectOptions(
          data.projectsList?.map(p => ({
            value: p.project_id_fk,   // use the field returned by your API
            label: `${p.project_id_fk}${p.project_name ? " - " + p.project_name : ""}`,
            work_code: p.work_code
          })) || []
        );
      } catch (err) {
        console.error("❌ Error fetching dropdown data:", err);
        alert("Error loading form data");
      } finally {
        setLoading(false);
      }
    };

    fetchDropdownData();
  }, []);

  // Fetch edit data when in edit mode
  useEffect(() => {
    const fetchEditData = async () => {
      if (isEdit && state?.design?.utility_shifting_id && !editData) {
        try {
          setLoading(true);
          const response = await api.post(
            `${API_BASE_URL}/utility-shifting/ajax/form/get-utility-shifting/get-utility-shifting`,
            {
              utility_shifting_id: state.design.utility_shifting_id
            }
          );
          setEditData(response.data);
          console.log("Edit data structure:", response.data);
        } catch (err) {
          console.error("❌ Error fetching edit data:", err);
          alert("Error loading edit data");
        } finally {
          setLoading(false);
        }
      }
    };

    fetchEditData();
  }, [isEdit, state, editData]);

  // Prefill form with edit data - ONLY ONCE when both editData and dropdownData are available
  useEffect(() => {
    if (isEdit && editData && Object.keys(dropdownData).length > 0 && !isPrefilled) {
      prefillFormData(editData);
      setIsPrefilled(true);
    }
  }, [editData, dropdownData, isEdit, isPrefilled]);


  useEffect(() => {
    if (dropdownData.reqStageList && dropdownData.reqStageList.length > 0) {
      setReqStageList(dropdownData.reqStageList);
    }
    if (dropdownData.impactedElementList && dropdownData.impactedElementList.length > 0) {
      setImpactedElementList(dropdownData.impactedElementList);
    }
  }, [dropdownData]);

  const prefillSelectField = useCallback((fieldName, config, design) => {
    if (!config || !config.data || design === undefined || design === null) return;

    const { data, valueKey, labelKey, formatLabel, getDesignLabel } = config;

    let designValue = design[fieldName] ?? design[valueKey];

    if (fieldName === 'project_id_fk' && !designValue) {
      designValue = design.project_id || design.projectId || design.project_id_fk;
    }

    if (designValue === undefined || designValue === null) return;

    const option = data?.find(item => {
      const itemVal = item?.[valueKey];
      try {
        if (itemVal !== undefined && designValue !== undefined &&
          itemVal?.toString() === designValue?.toString()) {
          return true;
        }
      } catch (e) { }
      return false;
    });

    if (option) {
      const labelCandidate = getDesignLabel ? getDesignLabel(design)
        : (formatLabel ? formatLabel(option)
          : (option[labelKey] ?? String(option[valueKey])));

      const label = (labelCandidate && typeof labelCandidate === 'object')
        ? String(labelCandidate[labelKey] ?? labelCandidate.value ?? '')
        : String(labelCandidate ?? '');

      const value = option[valueKey];
      setValue(fieldName, { value, label });
    } else {
      let fallbackLabel = null;
      if (getDesignLabel) {
        try { fallbackLabel = getDesignLabel(design); } catch (e) { fallbackLabel = null; }
      }
      if (!fallbackLabel && labelKey && design && design[labelKey]) fallbackLabel = design[labelKey];
      if (!fallbackLabel && designValue !== undefined) fallbackLabel = designValue;

      const safeLabel = (fallbackLabel && typeof fallbackLabel === 'object')
        ? String(fallbackLabel[labelKey] ?? fallbackLabel.value ?? '')
        : String(fallbackLabel ?? '');

      const safeValue = (designValue !== undefined && typeof designValue !== 'object')
        ? designValue
        : (design && design[valueKey] ? design[valueKey] : '');

      if (safeValue && safeLabel) {
        setValue(fieldName, { value: safeValue, label: safeLabel });
      }
    }
  }, [setValue]);

  const prefillFormData = useCallback((design) => {
    if (!design) return;

    const selectFieldMappings = {
      'project_id_fk': {
        data: dropdownData.projectsList,
        valueKey: 'project_id_fk',
        labelKey: 'project_name',
        formatLabel: (item) => `${item.project_id_fk} - ${item.project_name}`,
        getDesignLabel: (d) => {
          const projectName = d.project_name || d.projectName || d.project_name_fk;
          const projectId = d.project_id_fk || d.project_id || d.projectId;
          if (projectName && projectId) return `${projectId} - ${projectName}`;
          else if (projectName) return projectName;
          else if (projectId) return String(projectId);
          return '';
        }
      },
      'execution_agency_fk': {
        data: dropdownData.utilityExecutionAgencyList,
        valueKey: 'execution_agency_fk',
        labelKey: 'execution_agency_fk'
      },
      'hod_user_id_fk': {
        data: dropdownData.utilityHODList || [],
        valueKey: 'hod_user_id_fk',
        labelKey: 'user_name',
        getDesignLabel: (d) => d.user_name || d.hod_user_id_fk
      },
      'utility_type_fk': {
        data: dropdownData.utilityTypeList,
        valueKey: 'utility_type_fk',
        labelKey: 'utility_type_fk'
      },
      'utility_category_fk': {
        data: dropdownData.utilityCategoryList,
        valueKey: 'utility_category_fk',
        labelKey: 'utility_category_fk',
        getDesignLabel: (d) => d.utility_category_fk || d.utility_category
      },
      'impacted_contract_id_fk': {
        data: dropdownData.impactedContractsList,
        valueKey: 'contract_id_fk',
        labelKey: 'contract_short_name',
        formatLabel: (item) => `${item.contract_id_fk} - ${item.contract_short_name}`
      },
      'unit_fk': {
        data: dropdownData.unitList,
        valueKey: 'unit_fk',
        labelKey: 'unit_fk'
      },
      'shifting_status_fk': {
        data: dropdownData.statusList,
        valueKey: 'shifting_status_fk',
        labelKey: 'shifting_status_fk'
      },
    };

    Object.entries(selectFieldMappings).forEach(([field, config]) => {
      const designValue = design[field] ?? design[config.valueKey];
      if (designValue !== undefined && designValue !== null) {
        prefillSelectField(field, config, design);
      }
    });

    // Manual project prefill as a fallback
    if (design.project_id_fk || design.project_id) {
      const projectId = design.project_id_fk || design.project_id;
      const projectName = design.project_name || '';
      const projectOption = dropdownData.projectsList?.find(
        project => project.project_id_fk?.toString() === projectId?.toString()
      );
      if (projectOption) {
        setValue('project_id_fk', {
          value: projectOption.project_id_fk,
          label: `${projectOption.project_id_fk} - ${projectOption.project_name}`
        });
      } else if (projectId) {
        setValue('project_id_fk', {
          value: projectId,
          label: projectName ? `${projectId} - ${projectName}` : String(projectId)
        });
      }
    }

    // Prefill simple fields
    const simpleFields = [
      'utility_description', 'location_name', 'custodian', 'identification',
      'reference_number', 'executed_by', 'chainage', 'latitude', 'longitude',
      'affected_structures', 'planned_completion_date', 'scope', 'completed',
      'start_date', 'shifting_completion_date', 'remarks'
    ];

    simpleFields.forEach(field => {
      if (design[field] !== undefined && design[field] !== null) {
        if (field.includes('date') || field === 'identification') {
          setValue(field, convertToHTMLDate(design[field]));
        } else {
          setValue(field, design[field]);
        }
      }
    });

    // ✅ NEW: Load cascaded dropdowns for edit mode then prefill
    if (design.impacted_contract_id_fk) {
      getRequirementStageList(design.impacted_contract_id_fk).then(() => {
        // Prefill requirement_stage_fk from loaded list
        if (design.requirement_stage_fk) {
          setReqStageList(prev => {
            const option = prev.find(
              item => item.requirement_stage_fk?.toString() === design.requirement_stage_fk?.toString()
            );
            if (option) {
              setValue('requirement_stage_fk', {
                value: option.requirement_stage_fk,
                label: option.requirement_stage_name || String(option.requirement_stage_fk)
              });
            } else {
              setValue('requirement_stage_fk', {
                value: design.requirement_stage_fk,
                label: design.requirement_stage_name || String(design.requirement_stage_fk)
              });
            }
            return prev;
          });

          // Then load impacted elements
          getImpactedElementList(design.requirement_stage_fk).then(() => {
            if (design.impacted_element) {
              setImpactedElementList(prev => {
                const option = prev.find(
                  item => item.impacted_element?.toString() === design.impacted_element?.toString()
                );
                if (option) {
                  setValue('impacted_element', {
                    value: option.impacted_element,
                    label: option.impacted_element
                  });
                } else {
                  setValue('impacted_element', {
                    value: design.impacted_element,
                    label: design.impacted_element
                  });
                }
                return prev;
              });
            }
          });
        }
      });
    }

    // Prefill progress details
    if (design.utilityShiftingProgressDetailsList && Array.isArray(design.utilityShiftingProgressDetailsList)) {
      setTimeout(() => {
        progressDetailsFields.forEach((_, index) => removeProgressDetails(index));
        design.utilityShiftingProgressDetailsList.forEach((progress) => {
          appendProgressDetails({
            progress_dates: convertToHTMLDate(progress.progress_date),
            progress_of_works: progress.progress_of_work
          });
        });
      }, 100);
    }

    // Prefill attachments
    if (design.utilityShiftingFilesList && Array.isArray(design.utilityShiftingFilesList)) {
      setTimeout(() => {
        attachmentsFields.forEach((_, index) => removeAttachments(index));
        design.utilityShiftingFilesList.forEach((attachment) => {
          const apiFileType = attachment.utility_shifting_file_type;
          const fileTypeOption = dropdownData.utilityshiftingfiletypeList?.find(
            (item) => item.utility_shifting_file_type?.toString() === apiFileType?.toString()
          );
          const selectOption = fileTypeOption
            ? { value: fileTypeOption.utility_shifting_file_type, label: fileTypeOption.utility_shifting_file_type }
            : apiFileType ? { value: apiFileType, label: apiFileType } : "";

          appendAttachments({
            attachment_file_types: selectOption,
            attachmentNames: attachment.name || "",
            attachmentFileNames: attachment.attachment || attachment.uploaded_file || "",
            utilityShiftingFiles: "",
          });
        });
      }, 100);
    }
  }, [
    dropdownData,
    setValue,
    convertToHTMLDate,
    removeProgressDetails,
    appendProgressDetails,
    progressDetailsFields,
    removeAttachments,
    appendAttachments,
    attachmentsFields,
    prefillSelectField,
    getRequirementStageList,
    getImpactedElementList
  ]);

  const convertToOptions = useCallback((dataArray = [], valueKey = "id", labelKey = "name", formatLabel = null) => {
    if (!Array.isArray(dataArray)) return [];
    return dataArray.map(item => ({
      value: item[valueKey],
      label: formatLabel ? formatLabel(item) : `${item[valueKey]} - ${item[labelKey] || String(item[valueKey])}`
    }));
  }, []);



  const onSubmit = async (data) => {
    try {
      setFormLoading(true);
      const formData = new FormData();

      const simpleFields = [
        'utility_description', 'location_name', 'custodian', 'identification',
        'reference_number', 'executed_by', 'chainage', 'latitude', 'longitude',
        'affected_structures', 'planned_completion_date', 'scope', 'completed',
        'start_date', 'shifting_completion_date', 'remarks'
      ];

      simpleFields.forEach(field => {
        if (data[field] !== undefined && data[field] !== null && data[field] !== '') {
          formData.append(field, data[field]);
        }
      });

      const selectFields = {
        'project_id_fk': data.project_id_fk,
        'execution_agency_fk': data.execution_agency_fk,
        'hod_user_id_fk': data.hod_user_id_fk,
        'utility_type_fk': data.utility_type_fk,
        'utility_category_fk': data.utility_category_fk,
        'impacted_contract_id_fk': data.impacted_contract_id_fk,
        'requirement_stage_fk': data.requirement_stage_fk,
        'unit_fk': data.unit_fk,
        'shifting_status_fk': data.shifting_status_fk,
        'impacted_element': data.impacted_element
      };

      Object.entries(selectFields).forEach(([key, value]) => {
        if (value && value.value !== undefined && value.value !== null && value.value !== '') {
          formData.append(key, value.value);
        } else if (key === 'shifting_status_fk') {
          console.log('Skipping empty shifting_status_fk');
        } else if (value !== undefined && value !== null && value !== '') {
          formData.append(key, value);
        }
      });

      if (data.progressDetails && Array.isArray(data.progressDetails)) {
        data.progressDetails.forEach((item) => {
          if (item.progress_dates) formData.append(`progress_dates`, item.progress_dates);
          if (item.progress_of_works) formData.append(`progress_of_works`, item.progress_of_works);
        });
      }

      // ✅ Always send attachment arrays to prevent backend NPE
      const attachmentFileTypes = [];
      const attachmentNames = [];
      const attachmentFileNames = [];

      if (data.attachments && Array.isArray(data.attachments) && data.attachments.length > 0) {
        data.attachments.forEach((item) => {
          attachmentFileTypes.push(item.attachment_file_types?.value || '');
          attachmentNames.push(item.attachmentNames || '');

          if (item.utilityShiftingFiles && item.utilityShiftingFiles.length > 0) {
            attachmentFileNames.push(item.utilityShiftingFiles[0].name);
            formData.append(`utilityShiftingFiles`, item.utilityShiftingFiles[0]);
          } else if (item.attachmentNames) {
            attachmentFileNames.push(item.attachmentNames);
          } else {
            attachmentFileNames.push('');
          }
        });
      } else {
        attachmentFileTypes.push('');
        attachmentNames.push('');
        attachmentFileNames.push('');
      }

      attachmentFileTypes.forEach((type) => formData.append('attachment_file_types', type || ''));
      attachmentNames.forEach((name) => formData.append('attachmentNames', name || ''));
      attachmentFileNames.forEach((fileName) => formData.append('attachmentFileNames', fileName || ''));

      if (data.project_id_fk && data.project_id_fk.value) {
        const workCode = data.project_id_fk.value.split('-')[0];
        formData.append('work_code', workCode);
      }

      if (isEdit && editData) {
        formData.append('id', editData.id);
        formData.append('utility_shifting_id', editData.utility_shifting_id);
      }

      const endpoint = isEdit
        ? `${API_BASE_URL}/utility-shifting/updateUtilityShifting`
        : `${API_BASE_URL}/utility-shifting/addUtilityShifting`;

      const response = await api.post(endpoint, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        withCredentials: true
      });

      if (response.data) {
        if (setRefresh) setRefresh(prev => !prev);
        void Swal.fire({
          toast: true,
          position: "top-end",
          title: `✅ Utility Shifting ${isEdit ? 'updated' : 'saved'} successfully!`,
          icon: "success",
          showConfirmButton: false,
          timer: 2200,
          timerProgressBar: true,
        });
      } else {
        alert(`❌ Failed to ${isEdit ? 'update' : 'save'} Utility Shifting`);
      }
    } catch (err) {
      console.error(`❌ Error:`, err);
      alert(`Error: ${err.response?.data?.message || err.message}`);
    } finally {
      setFormLoading(false);
    }
  };




  if (loading) {
    return <div className={styles.container}>Loading form data...</div>;
  }

  return (
    <div className={styles.container}>
      <div className="card">
        <div className="formHeading">
          <h2 className="center-align ps-relative">
            {isEdit ? "Edit Utility Shifting" : "Add Utility Shifting"}
          </h2>
        </div>
        <div className="innerPage">
          <form onSubmit={handleSubmit(onSubmit)} encType="multipart/form-data">
            <div className="form-row">
              <div className="form-field">
                <label>Project</label>
                <Controller
                  name="project_id_fk"
                  control={control}
                  render={({ field }) => (
                    <Select
                      {...field}
                      options={projectOptions}
                      classNamePrefix="react-select"
                      placeholder="Select Project"
                      isSearchable
                      isLoading={loading}
                    />
                  )}
                />
              </div>

              <div className="form-field">
                <label>Execution Agency <span className="red">*</span></label>
                <Controller
                  name="execution_agency_fk"
                  control={control}
                  rules={{ required: true }}
                  render={({ field }) => (
                    <Select
                      {...field}
                      options={dropdownData.utilityExecutionAgencyList?.map(item => ({
                        value: item.execution_agency_fk,
                        label: item.execution_agency_fk
                      })) || []}
                      classNamePrefix="react-select"
                      placeholder="Select Execution Agency"
                      isSearchable
                      isLoading={loading}
                    />
                  )}
                />
                {errors.execution_agency_fk && <span className="red">Required</span>}
              </div>

              <div className="form-field">
                <label>HOD <span className="red">*</span></label>
                <Controller
                  name="hod_user_id_fk"
                  control={control}
                  rules={{ required: true }}
                  render={({ field }) => (
                    <Select
                      {...field}
                      options={dropdownData.utilityHODList?.map(item => ({
                        value: item.hod_user_id_fk,
                        label: item.user_name || `User ${item.hod_user_id_fk}`
                      })) || []}
                      classNamePrefix="react-select"
                      placeholder="Select HOD"
                      isSearchable
                      isLoading={loading}
                    />
                  )}
                />
                {errors.hod_user_id_fk && <span className="red">Required</span>}
              </div>

              <div className="form-field">
                <label>Utility Type <span className="red">*</span></label>
                <Controller
                  name="utility_type_fk"
                  control={control}
                  rules={{ required: true }}
                  render={({ field }) => (
                    <Select
                      {...field}
                      options={dropdownData.utilityTypeList?.map(item => ({
                        value: item.utility_type_fk,
                        label: item.utility_type_fk
                      })) || []}
                      classNamePrefix="react-select"
                      placeholder="Select Utility Type"
                      isSearchable
                      isLoading={loading}
                    />
                  )}
                />
                {errors.utility_type_fk && <span className="red">Required</span>}
              </div>

              <div className="form-field">
                <label>Utility Category</label>
                <Controller
                  name="utility_category_fk"
                  control={control}
                  render={({ field }) => (
                    <Select
                      {...field}
                      options={dropdownData.utilityCategoryList?.map(item => ({
                        value: item.utility_category_fk,
                        label: item.utility_category_fk
                      })) || []}
                      classNamePrefix="react-select"
                      placeholder="Select Utility Category"
                      isSearchable
                      isLoading={loading}
                    />
                  )}
                />
              </div>

              <div className="form-field">
                <label>Utility Description <span className="red">*</span></label>
                <input
                  {...register("utility_description", { required: true })}
                  type="text"
                  placeholder="Enter Utility Description"
                />
                {errors.utility_description && <span className="red">Required</span>}
              </div>

              <div className="form-field">
                <label>Location Name</label>
                <input {...register("location_name")} type="text" maxLength={50} placeholder="Enter Location Name" />
                <div style={{ fontSize: "12px", color: "#555", textAlign: "right" }}>
                  {watch("location_name")?.length || 0}/50
                </div>
              </div>

              <div className="form-field">
                <label>Custodian</label>
                <input {...register("custodian")} type="text" placeholder="Enter Custodian" />
              </div>

              <div className="form-field">
                <label>Identification Date</label>
                <input {...register("identification")} type="date" placeholder="Select Date" />
              </div>

              <div className="form-field">
                <label>Reference Number</label>
                <input {...register("reference_number")} type="text" placeholder="Enter Reference Number" />
              </div>

              <div className="form-field">
                <label>Executed by</label>
                <input {...register("executed_by")} type="text" placeholder="Enter Executed By" />
              </div>

              <div className="form-field">
                <label>Chainage</label>
                <input {...register("chainage")} type="text" placeholder="Enter Chainage" />
              </div>

              <div className="form-field">
                <label>Latitude</label>
                <input {...register("latitude")} type="number" placeholder="Enter Latitude" step="0.0000000001" />
              </div>

              <div className="form-field">
                <label>Longitude</label>
                <input {...register("longitude")} type="number" placeholder="Enter Longitude" step="0.0000000001" />
              </div>

              {/* ✅ UPDATED: Impacted Contract - triggers cascade */}
              <div className="form-field">
                <label>Impacted Contract <span className="red">*</span></label>
                <Controller
                  name="impacted_contract_id_fk"
                  control={control}
                  rules={{ required: true }}
                  render={({ field }) => (
                    <Select
                      {...field}
                      options={convertToOptions(
                        dropdownData.impactedContractsList,
                        "contract_id_fk",
                        "contract_short_name",
                        (item) => `${item.contract_id_fk} - ${item.contract_short_name}`
                      )}
                      classNamePrefix="react-select"
                      placeholder="Select Impacted Contract"
                      isSearchable
                      isLoading={loading}
                      onChange={(selected) => {
                        field.onChange(selected);
                        // ✅ Trigger cascade: reset stage and element
                        setValue('requirement_stage_fk', '');
                        setValue('impacted_element', '');
                        getRequirementStageList(selected?.value);
                      }}
                    />
                  )}
                />
                {errors.impacted_contract_id_fk && <span className="red">Required</span>}
              </div>

              {/* ✅ UPDATED: Requirement Stage - uses local reqStageList, triggers cascade */}
              <div className="form-field">
                <label>Requirement Stage <span className="red">*</span></label>
                <Controller
                  name="requirement_stage_fk"
                  rules={{ required: true }}
                  control={control}
                  render={({ field }) => (
                    <Select
                      {...field}
                      options={reqStageList.map(item => ({
                        value: item.requirement_stage_fk || item.id,
                        label: item.requirement_stage_name || item.name || String(item.requirement_stage_fk || item.id)
                      }))}
                      classNamePrefix="react-select"
                      placeholder="Select Requirement Stage"
                      isSearchable
                      isLoading={loading}
                      onChange={(selected) => {
                        field.onChange(selected);
                        // ✅ Trigger cascade: reset element
                        setValue('impacted_element', '');
                        getImpactedElementList(selected?.value);
                      }}
                    />
                  )}
                />
                {errors.requirement_stage_fk && <span className="red">Required</span>}
              </div>

              {/* ✅ UPDATED: Impacted Element - uses local impactedElementList */}
              <div className="form-field">
                <label>Impacted Element</label>
                <Controller
                  name="impacted_element"
                  control={control}
                  render={({ field }) => (
                    <Select
                      {...field}
                      options={impactedElementList.map(item => ({
                        value: item.impacted_element,
                        label: item.impacted_element
                      }))}
                      classNamePrefix="react-select"
                      placeholder="Select Impacted Element"
                      isSearchable
                      isLoading={loading}
                    />
                  )}
                />
              </div>

              <div className="form-field">
                <label>Affected Structures</label>
                <input {...register("affected_structures")} type="text" placeholder="Enter Affected Structures" />
              </div>

              <div className="form-field">
                <label>Target Date</label>
                <input {...register("planned_completion_date")} type="date" placeholder="Select Date" />
              </div>

              <div className="form-field">
                <label>Scope</label>
                <input {...register("scope")} maxLength={25} type="number" placeholder="Enter Scope" />
                <div style={{ fontSize: "12px", color: "#555", textAlign: "right" }}>
                  {(watch("scope") && String(watch("scope")).length) || 0}/25
                </div>
              </div>

              <div className="form-field">
                <label>Completed</label>
                <input {...register("completed")} maxLength={25} type="number" placeholder="Enter Completed" />
                <div style={{ fontSize: "12px", color: "#555", textAlign: "right" }}>
                  {(watch("completed") && String(watch("completed")).length) || 0}/25
                </div>
              </div>

              <div className="form-field">
                <label>Unit</label>
                <Controller
                  name="unit_fk"
                  control={control}
                  render={({ field }) => (
                    <Select
                      {...field}
                      options={dropdownData.unitList?.map(unit => ({
                        value: unit.unit_fk,
                        label: unit.unit_fk
                      })) || []}
                      classNamePrefix="react-select"
                      placeholder="Select Unit"
                      isSearchable
                      isLoading={loading}
                    />
                  )}
                />
              </div>

              <div className="form-field">
                <label>Start Date</label>
                <input {...register("start_date")} type="date" placeholder="Select Start Date" />
              </div>
            </div>

            <div className="form-row">
              <div className="form-field">
                <label>Status</label>
                <Controller
                  name="shifting_status_fk"
                  control={control}
                  render={({ field }) => (
                    <Select
                      {...field}
                      options={dropdownData.statusList?.map(status => ({
                        value: status.shifting_status_fk,
                        label: status.shifting_status_fk
                      })) || []}
                      classNamePrefix="react-select"
                      placeholder="Select Status"
                      isSearchable
                      isLoading={loading}
                    />
                  )}
                />
              </div>

              <div className="form-field">
                <label>Completion Date</label>
                <input {...register("shifting_completion_date")} type="date" placeholder="Select Completion Date" />
              </div>
            </div>

            {/* Progress Details Section */}
            <div className="row mt-1 mb-2">
              <h6 className="d-flex justify-content-center mt-1 mb-2">Progress Details</h6>
              <div className="table-responsive dataTable">
                <table className="table table-bordered align-middle">
                  <thead className="table-light">
                    <tr>
                      <th style={{ width: "150px" }}>Progress Date</th>
                      <th style={{ width: "150px" }}>Progress of Work</th>
                      <th style={{ width: "100px" }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {progressDetailsFields.length > 0 ? (
                      progressDetailsFields.map((item, index) => (
                        <tr key={item.id}>
                          <td>
                            <input
                              type="date"
                              {...register(`progressDetails.${index}.progress_dates`)}
                              className="form-control"
                            />
                          </td>
                          <td>
                            <textarea
                              {...register(`progressDetails.${index}.progress_of_works`)}
                              style={{ width: "100%" }}
                              maxLength={1000}
                              rows="3"
                              placeholder="Enter progress details"
                            ></textarea>
                            <div style={{ fontSize: "12px", color: "#555", textAlign: "right" }}>
                              {watch(`progressDetails.${index}.progress_of_works`)?.length || 0}/1000
                            </div>
                          </td>
                          <td className="text-center d-flex align-center justify-content-center">
                            <button
                              type="button"
                              className="btn btn-outline-danger"
                              onClick={() => removeProgressDetails(index)}
                            >
                              <MdOutlineDeleteSweep size="26" />
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="3" className="text-center text-muted">No progress details added yet.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <div className="d-flex align-center justify-content-center mt-1">
                <button
                  type="button"
                  className="btn-2 btn-green"
                  onClick={() => appendProgressDetails({ progress_dates: "", progress_of_works: "" })}
                >
                  <BiListPlus size="24" />
                </button>
              </div>
            </div>

            {/* Attachments Section */}
            <div className="row mt-1 mb-2">
              <h3 className="mb-1 d-flex align-center justify-content-center">Attachments</h3>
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
                    {attachmentsFields.length > 0 ? (
                      attachmentsFields.map((item, index) => (
                        <tr key={item.id}>
                          <td>
                            <Controller
                              name={`attachments.${index}.attachment_file_types`}
                              control={control}
                              render={({ field }) => {
                                const normalizedValue = field.value && typeof field.value === 'object'
                                  ? field.value
                                  : (field.value ? { value: field.value, label: String(field.value) } : null);
                                return (
                                  <Select
                                    {...field}
                                    value={normalizedValue}
                                    options={dropdownData.utilityshiftingfiletypeList?.map(item => ({
                                      value: item.utility_shifting_file_type,
                                      label: item.utility_shifting_file_type
                                    })) || []}
                                    classNamePrefix="react-select"
                                    placeholder="Select File Type"
                                    isSearchable
                                    isClearable
                                    onChange={(selectedOption) => field.onChange(selectedOption)}
                                  />
                                );
                              }}
                            />
                          </td>
                          <td>
                            <input
                              type="text"
                              {...register(`attachments.${index}.attachmentNames`)}
                              className="form-control"
                              placeholder="Enter File Name (optional)"
                            />
                            <input type="hidden" {...register(`attachments.${index}.attachmentFileNames`)} />
                          </td>
                          <td>
                            <div className={styles["file-upload-wrapper"]}>
                              <label htmlFor={`file-${index}`} className={styles["file-upload-label-icon"]}>
                                <RiAttachment2 size={20} style={{ marginRight: "6px" }} />
                                Upload File
                              </label>
                              <input
                                id={`file-${index}`}
                                type="file"
                                {...register(`attachments.${index}.utilityShiftingFiles`)}
                                className={styles["file-upload-input"]}
                              />
                              {watch(`attachments.${index}.utilityShiftingFiles`)?.[0]?.name && (
                                <p style={{ marginTop: "6px", fontSize: "0.9rem", color: "#475569" }}>
                                  Selected: {watch(`attachments.${index}.utilityShiftingFiles`)[0].name}
                                </p>
                              )}
                              {isEdit && !watch(`attachments.${index}.utilityShiftingFiles`)?.[0] && editData?.utilityShiftingFilesList?.[index] && (
                                <p style={{ marginTop: "6px", fontSize: "0.9rem", color: "#475569", fontStyle: "italic" }}>
                                  File already uploaded: {editData.utilityShiftingFilesList[index].attachment || editData.utilityShiftingFilesList[index].uploaded_file || ''}
                                </p>
                              )}
                            </div>
                          </td>
                          <td className="text-center d-flex align-center justify-content-center">
                            <button
                              type="button"
                              className="btn btn-outline-danger"
                              onClick={() => removeAttachments(index)}
                            >
                              <MdOutlineDeleteSweep size="26" />
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="4" className="text-center text-muted">No attachments added yet.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <div className="d-flex align-center justify-content-center mt-1">
                <button
                  type="button"
                  className="btn-2 btn-green"
                  onClick={() => appendAttachments({
                    attachment_file_types: "",
                    attachmentNames: "",
                    utilityShiftingFiles: "",
                    attachmentFileNames: ""
                  })}
                >
                  <BiListPlus size="24" />
                </button>
              </div>
            </div>

            <div className="form-row">
              <div className="form-field">
                <label>Remarks</label>
                <textarea
                  {...register("remarks")}
                  maxLength={1000}
                  rows="3"
                  placeholder="Enter remarks"
                ></textarea>
                <div style={{ fontSize: "12px", color: "#555", textAlign: "right" }}>
                  {watch("remarks")?.length || 0}/1000
                </div>
              </div>
            </div>

            <div className="form-post-buttons">
              <button type="submit" className="btn btn-primary" disabled={formLoading}>
                {formLoading ? "Saving..." : (isEdit ? "Update" : "Save")}
              </button>
              <button
                type="button"
                className="btn btn-white"
                onClick={() => navigate(-1)}
                disabled={formLoading}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
      <Outlet />
    </div>
  );
}