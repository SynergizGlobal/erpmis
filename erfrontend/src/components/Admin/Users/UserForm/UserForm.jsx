import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { useForm, Controller, useFieldArray } from "react-hook-form";
import Select from "react-select";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import api from "../../../../api/axiosInstance";
import styles from "./UserForm.module.css";
import { API_BASE_URL } from "../../../../config";

import { RiAttachment2 } from 'react-icons/ri';
import { MdOutlineDeleteSweep } from 'react-icons/md';
import { BiListPlus } from 'react-icons/bi';
import { FiEye, FiTrash2 } from 'react-icons/fi';

export default function UserForm() {
    
    const navigate = useNavigate();
    const { id: userId } = useParams();
    const { state } = useLocation();
    const isEdit = Boolean(state?.user) || Boolean(userId);
	const [rfiPermissions, setRfiPermissions] = useState([]);

	
	const validatorTypes = [
	  { value: "PM", label: "PM" },
	  { value: "DY_CE", label: "Dy. CE" },
	  { value: "TL", label: "TL" },
	  { value: "SSE", label: "SSE" },
	  { value: "AXEN", label: "AXEN" },
	];
    
    const [dropdownOptions, setDropdownOptions] = useState({
        roles: [],
        types: [],
        departments: [],
        reportingToList: [],
        pmisKeys: [],
        moduleList: [],
        contractsList: [],
        landList: [],
        utilityList: [],
        rrList: [],
        structuresList: [],
		organizations: [],
    });

    const [loading, setLoading] = useState(false);
    const [dropdownLoading, setDropdownLoading] = useState(false);
    const [userDataLoaded, setUserDataLoaded] = useState(false);
    const [userData, setUserData] = useState(null);
    const [dynamicReportingTo, setDynamicReportingTo] = useState([]);
    
    // PMIS Key states
    const [pmisKeyFlag, setPmisKeyFlag] = useState(isEdit);
    const [pmisKeyError, setPmisKeyError] = useState("");
    const [isCheckingPmisKey, setIsCheckingPmisKey] = useState(false);

    // Image states
    const [imagePreview, setImagePreview] = useState(null);
    const [imageError, setImageError] = useState("");
    const fileInputRef = useRef(null);
    const [existingImageUrl, setExistingImageUrl] = useState("");
	
	const validatorRefs = useRef({});

    const {
        register,
        control,
        handleSubmit,
        watch,
        setValue,
        getValues,
        trigger,
        formState: { errors, isValid },
      } = useForm({
        defaultValues: {
          user_name: "",
          designation: "",
          department_fk: "",
		  organization: "",
          user_type_fk: "",
          reporting_to_id_srfk: "",
          user_role_name_fk: "",
          email_id: "",
          mobile_number: "",
          personal_contact_number: "",
          landline: "",
          extension: "",
          pmis_key_fk: "",
          user_id: "",
          fileName: "",
          // Module permissions
          permissions_check: [],
          // Dynamic permissions
          contract_id: [], // for Contracts module
          land_work: [], // for Land Acquisition module
          us_work: [], // for Utility Shifting module
          rr_work: [], // for R&R module
		  rfiPermissions: {
		    material: {
		      create: false,
		      inspect: false,
		      verify: false,
		      validate: false,
		      validate_type: "",
		      view: false,
		    },
		    work: {
		      create: false,
		      inspect: false,
		      verify: false,
		      validate: false,
		      validate_type: "",
		      view: false,
		    },
		    quality: {
		      create: false,
		      inspect: false,
		      verify: false,
		      validate: false,
		      validate_type: "",
		      view: false,
		    }
		  },
          executionMonitoringRows: [{
            contract_id: null,
            structures: [],
            availableStructures: []
          }]
        },
        mode: "onChange"
      });

  // Watch department and user type for dynamic reporting to
  const watchDepartment = watch("department_fk");
  const watchUserType = watch("user_type_fk");
  const watchPmisKey = watch("pmis_key_fk");
  const watchFileName = watch("fileName");
  const watchRfi = watch("rfiPermissions");


  // UseFieldArray for dynamic rows
  const { fields: structureRows, append: appendStructureRow, remove: removeStructureRow } = useFieldArray({
    control,
    name: "executionMonitoringRows",
  });

  // Module states
  const [enabledModules, setEnabledModules] = useState([]);
  const [moduleAccess, setModuleAccess] = useState({});
  const [contractOptions, setContractOptions] = useState([]);
  const [landOptions, setLandOptions] = useState([]);
  const [utilityOptions, setUtilityOptions] = useState([]);
  const [rrOptions, setRrOptions] = useState([]);

  const [selectAllContracts, setSelectAllContracts] = useState(false);
  const [selectAllStructures, setSelectAllStructures] = useState({});

  const departmentOptions = useMemo(() => {
    return (dropdownOptions.departments || []).map(dept => ({
      value: dept.department,
      label: dept.department_name
    }));
  }, [dropdownOptions.departments]);
  
  const organizationOptions = useMemo(() => {
      return (dropdownOptions.organizations || []).map(org => ({
          value: org.id,
          label: org.name
      }));
  }, [dropdownOptions.organizations]);

  const userTypeOptions = useMemo(() => {
    return (dropdownOptions.types || []).map(type => ({
      value: type.user_type_fk,
      label: type.user_type_fk
    }));
  }, [dropdownOptions.types]);

  const reportingToOptions = useMemo(() => {
    return (dropdownOptions.reportingToList || []).map(rep => ({
      label: `${rep.designation} - ${rep.user_name}`,
      value: rep.user_id
    }));
  }, [dropdownOptions.reportingToList]);

  const userRoleOptions = useMemo(() => {
    return (dropdownOptions.roles || []).map(role => ({
      value: role.user_role_name,
      label: role.user_role_name,
      name: role.user_role_code
    }));
  }, [dropdownOptions.roles]);

  const moduleOptions = useMemo(() => {
    return dropdownOptions.moduleList || [];
  }, [dropdownOptions.moduleList]);


  // ===================== FIX: fetchUserData now returns { userData, moduleList } =====================
  const fetchUserData = async (userId) => {
    try {
      setLoading(true);
     
      const requestBody = {
        user_id: userId,
      };

	  const response = await api.post(
	      `${API_BASE_URL}/users/ajax/form/get-user/getUser`,
	      requestBody
	  );

	  console.log("Complete Response:", response.data);

	  if (response.data?.usrObj) {

	      const userData = response.data.usrObj;
	      const moduleList = response.data.moduleList || [];
	      const rfiPermissionsList = response.data.rfiPermissions || [];

	      console.log("usrObj =", userData);
	      console.log("moduleList =", moduleList);
	      console.log("rfiPermissionsList =", rfiPermissionsList);
		  
		  console.log(
		    "RFI Permissions JSON:",
		    JSON.stringify(response.data.rfiPermissions, null, 2)
		  );		  

	      userData.user_permissions = moduleList;
	      userData.rfiPermissionsList = rfiPermissionsList;

	      setUserData(userData);

	      return {
	          userData,
	          moduleList
	      };
	  } else {
        console.error("No user data found in response");
        alert("User data not found");
        navigate("/admin/users");
        return null;
      }
    } catch (err) {
      console.error("❌ Error fetching user data:", err);
      
      if (err.response) {
        console.error("Response error:", err.response.data);
        
        if (err.response.status === 404) {
          alert("User not found");
        } else if (err.response.status === 500) {
          alert("Server error while fetching user data");
        }
      } else {
        alert("Network error while fetching user data");
      }
      
      navigate("/admin/users");
      return null;
    } finally {
      setLoading(false);
    }
  };

  
  // Validate image file
  const validateImage = (file) => {
    if (!file) {
      return "User image is required";
    }

    // Check file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      return "Please upload a valid image file (JPEG, PNG, GIF, WebP)";
    }

    // Check file size (max 5MB)
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      return "Image size should be less than 5MB";
    }

    return "";
  };

  // Handle image selection
  const handleImageChange = (event) => {
    const file = event.target.files[0];
    setImageError("");

    if (file) {
      const validationError = validateImage(file);
      if (validationError) {
        setImageError(validationError);
        setImagePreview(null);
        setValue("fileName", null, { shouldValidate: true });
        return;
      }

      // Create preview URL
      const previewUrl = URL.createObjectURL(file);
      setImagePreview(previewUrl);
      setImageError("");
      
      // Clear existing image URL when new image is selected
      setExistingImageUrl("");
    } else {
      setImagePreview(null);
    }
  };

  // Handle image view
  const handleViewImage = () => {
    if (imagePreview) {
      window.open(imagePreview, '_blank');
    } else if (existingImageUrl) {
      window.open(existingImageUrl, '_blank');
    }
  };

  // Handle image removal
  const handleRemoveImage = () => {
    setImagePreview(null);
    setExistingImageUrl("");
    setImageError("");
    
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    
    setValue("fileName", null, { shouldValidate: true });
  };

  // Clean up object URLs on unmount
  useEffect(() => {
    return () => {
      if (imagePreview) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);
  
  useEffect(() => {

      if (!watchRfi || !userDataLoaded) return;

      const types = ["material", "work", "quality_or_safety"];

      types.forEach(type => {

          const permission = watchRfi?.[type];

          if (!permission) return;

          // -------------------------------
          // Create / Inspect selected
          // -------------------------------
          if (permission.create || permission.inspect) {

              if (permission.verify) {
                  setValue(
                      `rfiPermissions.${type}.verify`,
                      false,
                      { shouldDirty: false }
                  );
              }

              if (permission.validate) {
                  setValue(
                      `rfiPermissions.${type}.validate`,
                      false,
                      { shouldDirty: false }
                  );
              }
          }

          // -------------------------------
          // Verify selected
          // -------------------------------
          if (permission.verify) {

              if (permission.create) {
                  setValue(
                      `rfiPermissions.${type}.create`,
                      false,
                      { shouldDirty: false }
                  );
              }

              if (permission.inspect) {
                  setValue(
                      `rfiPermissions.${type}.inspect`,
                      false,
                      { shouldDirty: false }
                  );
              }

              if (permission.validate) {
                  setValue(
                      `rfiPermissions.${type}.validate`,
                      false,
                      { shouldDirty: false }
                  );
              }
          }

          // -------------------------------
          // Validate selected
          // -------------------------------
          if (permission.validate) {

              if (permission.create) {
                  setValue(
                      `rfiPermissions.${type}.create`,
                      false,
                      { shouldDirty: false }
                  );
              }

              if (permission.inspect) {
                  setValue(
                      `rfiPermissions.${type}.inspect`,
                      false,
                      { shouldDirty: false }
                  );
              }

              if (permission.verify) {
                  setValue(
                      `rfiPermissions.${type}.verify`,
                      false,
                      { shouldDirty: false }
                  );
              }
          }

      });

  }, [watchRfi, userDataLoaded, setValue]);
  

  // Watch for file changes to update preview
  useEffect(() => {
    if (watchFileName && watchFileName[0]) {
      const file = watchFileName[0];
      const validationError = validateImage(file);
      
      if (!validationError) {
        const previewUrl = URL.createObjectURL(file);
        setImagePreview(previewUrl);
      }
    }
  }, [watchFileName]);

  // Generate random PMIS key
  const generatePMISKey = useCallback(() => {
    const randomLetters = (length) => {
      const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
      let result = "";
      for (let i = 0; i < length; i++) {
        result += letters.charAt(Math.floor(Math.random() * letters.length));
      }
      return result;
    };

    const randomDigits = (length) => {
      const digits = "0123456789";
      let result = "";
      for (let i = 0; i < length; i++) {
        result += digits.charAt(Math.floor(Math.random() * digits.length));
      }
      return result;
    };

    return (
      randomLetters(2) + 
      randomDigits(2) + 
      randomLetters(2) + 
      randomDigits(2) + 
      randomLetters(2) + 
      randomDigits(2)
    );
  }, []);
  
  const isDisabled = (type, permission) => {

      const p = watchRfi?.[type];

      switch(permission){

          case "create":
          case "inspect":
              return p?.verify || p?.validate;

          case "verify":
              return p?.create || p?.inspect || p?.validate;

          case "validate":
              return p?.create || p?.inspect || p?.verify;

          case "view":
              return false;

          default:
              return false;
      }
  }

  const checkPMISKeyAvailability = async (pmisKey) => {
    try {
      setIsCheckingPmisKey(true);
      setPmisKeyError("");
      
      const response = await api.post(`${API_BASE_URL}/users/ajax/checkPMISKeyAvailability`, {
        pmis_key_fk: pmisKey
      });

      if (response.data?.keyAvailability === 'Taken') {
        setPmisKeyError("Sorry... Already taken");
        setPmisKeyFlag(false);
        return false;
      } else {
        setPmisKeyError("Key Available");
        setPmisKeyFlag(true);
        return true;
      }
      
    } catch (err) {
      console.error("Error checking PMIS key:", err);
      setPmisKeyError("Available (check failed)");
      setPmisKeyFlag(true);
      return true;
      
    } finally {
      setIsCheckingPmisKey(false);
    }
  };

  // Handle PMIS key blur
  const handlePmisKeyBlur = async () => {
    const pmisKey = getValues("pmis_key_fk");
    const existingUserKey = isEdit ? getValues("pmis_key_fk") : "";
    
    if (pmisKey && pmisKey.trim() !== "" && pmisKey !== existingUserKey) {
      await checkPMISKeyAvailability(pmisKey);
    } else if (pmisKey === existingUserKey) {
      setPmisKeyFlag(true);
      setPmisKeyError("");
    } else if (!pmisKey || pmisKey.trim() === "") {
      setPmisKeyError("PMIS key is required");
      setPmisKeyFlag(false);
    }
  };


  // Fetch contracts list
  const fetchContractsList = async () => {
    try {
      const requestBody = {
        user_id: getValues("user_id") || "",
        department_fk: getValues("department_fk")?.value || getValues("department_fk") || ""
      };
      
      const response = await api.post(
        `${API_BASE_URL}/users/ajax/form/add-user-form/getContractsList`,
        requestBody
      );

      if (response.data?.contractsList) {
        setDropdownOptions(prev => ({
          ...prev,
          contractsList: response.data.contractsList
        }));

        const options = response.data.contractsList.map(contract => ({
          value: contract.contract_id,
          label: contract.contract_short_name
        }));
        
        setContractOptions(options);
        return options;
      }
      return [];
    } catch (err) {
      console.error("❌ Error fetching contracts list:", err);
      setContractOptions([]);
      return [];
    }
  };

  // Fetch Land Acquisition list
  const fetchLandList = async () => {
    try {
      const requestBody = {
        user_id: getValues("user_id") || "",
        department_fk: getValues("department_fk")?.value || getValues("department_fk") || ""
      };
      
      const response = await api.post(
        `${API_BASE_URL}/users/ajax/form/add-user-form/getLandList`,
        requestBody
      );

      if (response.data?.landList) {
        setDropdownOptions(prev => ({
          ...prev,
          landList: response.data.landList
        }));

        const options = response.data.landList.map(land => ({
          value: land.project_id_fk,
          label: land.project_name
        }));
        
        setLandOptions(options);
        return options;
      }
      return [];
    } catch (err) {
      console.error("❌ Error fetching land list:", err);
      setLandOptions([]);
      return [];
    }
  };

  // Fetch Utility Shifting list
  const fetchUtilityList = async () => {
    try {
      const requestBody = {
        user_id: getValues("user_id") || "",
        department_fk: getValues("department_fk")?.value || getValues("department_fk") || ""
      };
      
      const response = await api.post(
        `${API_BASE_URL}/users/ajax/form/add-user-form/getUtilityList`,
        requestBody
      );

      if (response.data?.utilityList) {
        setDropdownOptions(prev => ({
          ...prev,
          utilityList: response.data.utilityList
        }));

        const options = response.data.utilityList.map(utility => ({
          value: utility.project_id_fk,
          label: utility.project_name
        }));
        
        setUtilityOptions(options);
        return options;
      }
      return [];
    } catch (err) {
      console.error("❌ Error fetching utility list:", err);
      setUtilityOptions([]);
      return [];
    }
  };

  // Fetch R&R list
  const fetchRRList = async () => {
    try {
      const requestBody = {
        user_id: getValues("user_id") || "",
        department_fk: getValues("department_fk")?.value || getValues("department_fk") || ""
      };
      
      const response = await api.post(
        `${API_BASE_URL}/users/ajax/form/add-user-form/getRRList`,
        requestBody
      );

      if (response.data?.rrList) {
        setDropdownOptions(prev => ({
          ...prev,
          rrList: response.data.rrList
        }));

        const options = response.data.rrList.map(rr => ({
          value: rr.project_id_fk,
          label: rr.project_name
        }));
        
        setRrOptions(options);
        return options;
      }
      return [];
    } catch (err) {
      console.error("❌ Error fetching R&R list:", err);
      setRrOptions([]);
      return [];
    }
  };

  // Fetch all dropdown data
  const fetchDropdownData = async () => {
    try {
      setDropdownLoading(true);
      const response = await api.post(`${API_BASE_URL}/users/ajax/form/add-user-form`, {});

      if (response.data) {
        const freshModuleList = response.data.moduleList || [];

        const updatedOptions = {
          roles: response.data.roles || [],
          types: response.data.types || [],
          departments: response.data.departments || [],
		  organizations: response.data.approvalAuthorityList || [],
          reportingToList: response.data.reportingToList || [],
          pmisKeys: response.data.pmisKeys || [],
          moduleList: freshModuleList,
          contractsList: [],
          landList: [],
          utilityList: [],
          rrList: [],
          structuresList: response.data.structuresList || [],
		  
        };

        setDropdownOptions(updatedOptions);

        const [freshContracts, freshLand, freshUtility, freshRR] = await Promise.all([
          fetchContractsList(),
          fetchLandList(),
          fetchUtilityList(),
          fetchRRList(),
        ]);

        // For add mode, enable all modules by default
        if (!isEdit && freshModuleList.length > 0) {
          const allModules = freshModuleList.map(m => m.module_name);
          setEnabledModules(allModules);
          setValue("permissions_check", allModules.map(m => ({ value: `${m}_Active`, moduleName: m })));
        }

        // ✅ FIX: Also return the raw dropdown arrays so populateFormData
        //         can do find() on fresh data instead of stale useMemo values.
		return {
		  moduleList: freshModuleList,
		  departments: response.data.departments || [],
		  organizations: response.data.approvalAuthorityList || [],
		  types: response.data.types || [],
          roles: response.data.roles || [],
          reportingToList: response.data.reportingToList || [],
          contractOptions: freshContracts,
          landOptions: freshLand,
          utilityOptions: freshUtility,
          rrOptions: freshRR,
        };
      }
      return null;
    } catch (err) {
      console.error("❌ Error fetching dropdown data:", err);
      alert("Error loading form data");
      return null;
    } finally {
      setDropdownLoading(false);
    }
  };

  const fetchReportingToPersonsList = async () => {
    try {
      const department_fk = watchDepartment?.value || watchDepartment;
      const user_type_fk = watchUserType?.value || watchUserType;
      
      if (!department_fk || !user_type_fk) return;

      const response = await api.post(`${API_BASE_URL}/users/ajax/getUserReportingToList`, {
        department_fk,
        user_type_fk
      });

      if (response.data) {
        setDynamicReportingTo(
          response.data.map(user => ({
            value: user.user_id,
            label: user.designation ? `${user.designation} - ${user.user_name}` : user.user_name
          }))
        );
      }
    } catch (err) {
      console.error("Error fetching reporting to list:", err);
    }
  };

  // Get structures by contract ID for a specific row
  const getStructuresByContractId = async (contractId, rowIndex) => {
    try {
      if (!contractId) {
        const currentRows = [...getValues("executionMonitoringRows")];
        currentRows[rowIndex].availableStructures = [];
        setValue("executionMonitoringRows", currentRows);
        return;
      }

      const response = await api.post(`${API_BASE_URL}/users/ajax/getStructuresByContractId`, {
        contract_id_fk: contractId
      });

      if (response.data) {
        const structureOptions = response.data.map(structure => ({
          value: structure.structure_id_fk ?? structure.structure_id ?? structure.id,
          label:
            structure.structure_name ??
            structure.structure ??
            structure.structureName ??
            structure.name ??
            String(structure.structure_id_fk ?? structure.structure_id ?? structure.id ?? "")
        }));

        const currentRows = [...(getValues("executionMonitoringRows") || [])];
        const currentRow = currentRows[rowIndex];
        if (currentRow) {
          currentRow.availableStructures = structureOptions;
          // In edit mode, selected values may initially have IDs as labels.
          // Replace them with the matching option objects returned by the API.
          currentRow.structures = (currentRow.structures || []).map(selected =>
            structureOptions.find(option => String(option.value) === String(selected.value)) || selected
          );
          setValue("executionMonitoringRows", currentRows, { shouldDirty: false });
        }
      } else {
        const currentRows = [...getValues("executionMonitoringRows")];
        currentRows[rowIndex].availableStructures = [];
        setValue("executionMonitoringRows", currentRows);
      }
    } catch (err) {
      console.error("Error fetching structures:", err);
      const currentRows = [...getValues("executionMonitoringRows")];
      currentRows[rowIndex].availableStructures = [];
      setValue("executionMonitoringRows", currentRows);
    }
  };

  // Handle contract change for a specific row
  const handleContractChange = async (selected, rowIndex) => {
    const currentRows = [...getValues("executionMonitoringRows")];
    currentRows[rowIndex].contract_id = selected;
    currentRows[rowIndex].structures = [];
    setValue("executionMonitoringRows", currentRows);
    
    if (selected && selected.value) {
      await getStructuresByContractId(selected.value, rowIndex);
    } else {
      currentRows[rowIndex].availableStructures = [];
      setValue("executionMonitoringRows", currentRows);
    }
  };

  // ===================== FORM POPULATION LOGIC =====================
  // ✅ FIX: Removed departmentOptions, userTypeOptions, reportingToOptions, userRoleOptions
  //         from useCallback deps. We now read raw arrays from freshDropdowns directly,
  //         so we no longer depend on (potentially stale) useMemo values derived from state.
  const populateFormData = useCallback(async (userData, freshDropdowns) => {
    console.log("Populating form with user data:", userData);
    console.log("Fresh dropdowns received:", freshDropdowns);

    const {
      moduleList: freshModuleList = [],
      contractOptions: freshContractOptions = [],
      landOptions: freshLandOptions = [],
      utilityOptions: freshUtilityOptions = [],
      rrOptions: freshRROptions = [],
      // ✅ FIX: Destructure raw arrays passed directly from fetchDropdownData
      departments: freshDepartments = [],
	  organizations: freshOrganizations = [],
      types: freshTypes = [],
      roles: freshRoles = [],
      reportingToList: freshReportingToList = [],
    } = freshDropdowns || {};

    // ✅ FIX: Build option arrays from the fresh raw data locally,
    //         bypassing the useMemo values that are still stale at this point.
    const freshDepartmentOptions = freshDepartments.map(dept => ({
      value: dept.department,
      label: dept.department_name
    }));
	const freshOrganizationOptions = freshOrganizations.map(org => ({
	    value: org.id,
	    label: org.name
	}));

    const freshUserTypeOptions = freshTypes.map(type => ({
      value: type.user_type_fk,
      label: type.user_type_fk
    }));

    const freshUserRoleOptions = freshRoles.map(role => ({
      value: role.user_role_name,
      label: role.user_role_name,
      name: role.user_role_code
    }));

    const freshReportingToOptions = freshReportingToList.map(rep => ({
      value: rep.user_id,
      label: rep.designation ? `${rep.designation} - ${rep.user_name}` : rep.user_name
    }));

    // ── Basic fields ──
    Object.entries(userData).forEach(([key, value]) => {
      if (value === null || value === undefined) return;

      if (key === 'department_fk') {
        // ✅ FIX: Use freshDepartmentOptions instead of departmentOptions (useMemo)
        const dept = freshDepartmentOptions.find(d => d.value === value)
                  || freshDepartmentOptions.find(d => d.label === value);
        setValue(key, dept || null);
      }		else if (key === "organization") {
		    const org = freshOrganizationOptions.find(
		        o => o.value === value
		    ) || freshOrganizationOptions.find(
		        o => o.label === value
		    );

		    setValue(key, org || null);
		} else if (key === 'user_type_fk') {
        // ✅ FIX: Use freshUserTypeOptions instead of userTypeOptions (useMemo)
        const type = freshUserTypeOptions.find(t => t.value === value)
                  || freshUserTypeOptions.find(t => t.label === value);
        setValue(key, type || null);
      } else if (key === 'reporting_to_id_srfk') {
        // ✅ FIX: Use freshReportingToOptions instead of dynamicReportingTo / reportingToOptions (useMemo)
        const rep = freshReportingToOptions.find(r => r.value === value);
        setValue(key, rep || null);
      } else if (key === 'user_role_name_fk') {
        // ✅ FIX: Use freshUserRoleOptions instead of userRoleOptions (useMemo)
        const role = freshUserRoleOptions.find(r => r.value === value)
                  || freshUserRoleOptions.find(r => r.label === value);
        setValue(key, role || null);
      } else if (key === 'pmis_key_fk') {
        setValue(key, value);
        setPmisKeyFlag(true);
      } else if (['user_id', 'user_name', 'designation', 'email_id', 'mobile_number',
        'personal_contact_number', 'landline', 'extension'].includes(key)) {
        setValue(key, value);
      }
    });

    if (userData.user_id) setValue("user_id", userData.user_id);

    if (userData.user_image && userData.user_image.trim() !== "") {
      setExistingImageUrl(`${API_BASE_URL}/${userData.user_image}`);
    }

    // ── Module permissions ──
    console.log("freshModuleList:", freshModuleList);
    console.log("userData.user_permissions:", userData.user_permissions);

    if (freshModuleList.length > 0) {
      let userEnabledModules = [];

      if (userData.user_permissions && userData.user_permissions.length > 0) {
        userEnabledModules = freshModuleList
          .filter(module => {
            const perm = userData.user_permissions.find(p => p.module_name === module.module_name);
            console.log(`Module "${module.module_name}" → permission:`, perm);
            return perm?.soft_delete_status === 'Active';
          })
          .map(module => module.module_name);
      }

      console.log("Resolved enabled modules:", userEnabledModules);
      setEnabledModules(userEnabledModules);

      const permissionsCheck = freshModuleList.map(module => ({
        value: `${module.module_name}_${userEnabledModules.includes(module.module_name) ? 'Active' : 'Inactive'}`,
        moduleName: module.module_name
      }));
      console.log("Setting permissions_check:", permissionsCheck);
      setValue("permissions_check", permissionsCheck);

      // ── Contract permissions ──
      if (userData.contractExecutivesList?.length > 0 && userEnabledModules.includes('Contracts')) {
        const contractValues = userData.contractExecutivesList.map(ce => ce.contract_id_fk);
        setValue("contract_id", freshContractOptions.filter(opt => contractValues.includes(opt.value)));
      }

      // ── Land permissions ──
      if (userData.landExecutivesList?.length > 0 && userEnabledModules.includes('Land Acquisition')) {
        const landValues = userData.landExecutivesList.map(le => le.project_id_fk);
        setValue("land_work", freshLandOptions.filter(opt => landValues.includes(opt.value)));
      }

      // ── Utility permissions ──
      if (userData.utilityExecutivesList?.length > 0 && userEnabledModules.includes('Utility Shifting')) {
        const utilityValues = userData.utilityExecutivesList.map(ue => ue.project_id_fk);
        setValue("us_work", freshUtilityOptions.filter(opt => utilityValues.includes(opt.value)));
      }

      // ── R&R permissions ──
      if (userData.rrExecutivesList?.length > 0 && userEnabledModules.includes('R&R')) {
        const rrValues = userData.rrExecutivesList.map(re => re.project_id_fk);
        setValue("rr_work", freshRROptions.filter(opt => rrValues.includes(opt.value)));
      }
	  
	  // ─────────────────────────────────────────────────────────────
	  // RFI Module
	  // If DB has any RFI permission rows,
	  // automatically enable the RFI checkbox.
	  // ─────────────────────────────────────────────────────────────

	  const rfiRows = userData.rfiPermissionsList || [];

	  if (rfiRows.length > 0) {

	      // Check RFI module checkbox
	      if (!enabledModules.includes("RFI")) {
	          setEnabledModules(prev => [...prev, "RFI"]);
	      }

	      // also update permissions_check
	      const currentPermissions = getValues("permissions_check") || [];

	      const alreadyExists = currentPermissions.some(
	          p => p.moduleName === "RFI"
	      );

	      if (!alreadyExists) {

	          currentPermissions.push({
	              moduleName: "RFI",
	              value: "RFI_Active"
	          });

	          setValue("permissions_check", currentPermissions);
	      }

	      const truthy = (v) =>
	          v === true ||
	          v === "true" ||
	          v === "Y" ||
	          v === "y" ||
	          v === 1 ||
	          v === "1";

	      rfiRows.forEach(row => {

	          const type = (
	              row.permission_type ??
	              row.permissionType ??
	              ""
	          ).toLowerCase();

	          if (!["material","work","quality_or_safety"].includes(type))
	              return;

	          setValue(
	              `rfiPermissions.${type}.create`,
	              truthy(row.can_create ?? row.canCreate)
	          );

	          setValue(
	              `rfiPermissions.${type}.inspect`,
	              truthy(row.can_inspect ?? row.canInspect)
	          );

	          setValue(
	              `rfiPermissions.${type}.verify`,
	              truthy(row.can_verify ?? row.canVerify)
	          );

	          setValue(
	              `rfiPermissions.${type}.validate`,
	              truthy(row.can_validate ?? row.canValidate)
	          );
	          setValue(
	              `rfiPermissions.${type}.validate_type`,
	              row.validate_type ?? row.validateType ?? ""
	          );

	          setValue(
	              `rfiPermissions.${type}.view`,
	              truthy(row.can_view ?? row.canView)
	          );

	      });

	  }	  

      // ── Execution & Monitoring structure permissions ──
      const execModuleName = freshModuleList.find(m => m.module_name.includes('Execution'))?.module_name || 'Execution & Monitoring';
      if (userData.executivesList && userEnabledModules.includes(execModuleName)) {
        if (userData.executivesList.length > 0) {
          const executiveRows = userData.executivesList.map(executive => ({
            contract_id: freshContractOptions.find(opt => opt.value === executive.contract_id_fk) || null,
            structures: (executive.structureExecutivesList || []).map(se => ({
              value: se.structure_id_fk ?? se.structure_id ?? se.id,
              label: se.structure_name || se.structure || se.structureName || se.name || String(se.structure_id_fk ?? se.structure_id ?? se.id ?? "")
            })),
            availableStructures: []
          }));
          setValue("executionMonitoringRows", executiveRows);
          executiveRows.forEach(async (row, index) => {
            if (row.contract_id?.value) await getStructuresByContractId(row.contract_id.value, index);
          });
        } else {
          const currentRows = getValues("executionMonitoringRows") || [];
          if (currentRows.length === 0) {
            setValue("executionMonitoringRows", [{ contract_id: null, structures: [], availableStructures: [] }]);
          }
        }
      }
    } else {
      console.warn("⚠️ freshModuleList is empty — module checkboxes will not populate!");
    }

    // ── RFI permissions ──────────────────────────────────────────────
    // userData.rfiPermissionsList is the raw array from
    // GET /ajax/form/get-user/getUser's "rfiPermissions" field - one row
    // per permission_type (material/work/quality), matching the CSV
    // columns can_create/can_inspect/can_verify/can_validate/can_view.
    // Checked against both snake_case (raw column name, if the DTO is
    // serialized as-is) and camelCase (Jackson's default for a
    // conventionally-named Java field) since I can't see RfiPermissionDTO's
    // actual field names from here - if neither matches your real JSON,
    // open Network tab on the getUser call and tell me the real key names.
    if (Array.isArray(userData.rfiPermissionsList) && userData.rfiPermissionsList.length > 0) {
      const rfiFieldMap = {
        create: ["can_create", "canCreate"],
        inspect: ["can_inspect", "canInspect"],
        verify: ["can_verify", "canVerify"],
        validate: ["can_validate", "canValidate"],
        view: ["can_view", "canView"],
      };
      const truthy = (v) => v === true || v === "true" || v === "Y" || v === "y" || v === 1 || v === "1";

      userData.rfiPermissionsList.forEach((row) => {
        const rawType = row.permission_type ?? row.permissionType ?? "";
        const type = String(rawType).toLowerCase();
        if (!["material", "work", "quality_or_safety"].includes(type)) return;

        Object.entries(rfiFieldMap).forEach(([formField, dbKeys]) => {
          const raw = dbKeys.map((k) => row[k]).find((v) => v !== undefined);
          setValue(`rfiPermissions.${type}.${formField}`, truthy(raw));
        });
        setValue(
          `rfiPermissions.${type}.validate_type`,
          row.validate_type ?? row.validateType ?? ""
        );
      });
    }

    setUserDataLoaded(true);
  }, []); // ✅ FIX: Empty deps — no longer depends on stale useMemo values

  // ===================== USE EFFECTS =====================

  useEffect(() => {
    const initializeForm = async () => {
      const freshDropdowns = await fetchDropdownData();

      if (isEdit) {
        let userDataToPopulate = null;

        if (state?.user) {
          const result = await fetchUserData(state.user.user_id);
          if (result) {
            userDataToPopulate = result.userData;
            // ✅ Override moduleList with user-specific permissions list
            freshDropdowns.moduleList = result.moduleList;
          }
        } else if (userId) {
          const result = await fetchUserData(userId);
          if (result) {
            userDataToPopulate = result.userData;
            // ✅ Override moduleList with user-specific permissions list
            freshDropdowns.moduleList = result.moduleList;
          }
        }

        if (userDataToPopulate && freshDropdowns) {
          await populateFormData(userDataToPopulate, freshDropdowns);
        }
      } else {
        const generatedKey = generatePMISKey();
        setValue("pmis_key_fk", generatedKey, { shouldValidate: true });
        
        setTimeout(() => {
          checkPMISKeyAvailability(generatedKey);
        }, 1000);
      }
    };

    initializeForm();
  }, []);


  // Fetch dynamic reporting to when department or user type changes
  useEffect(() => {
    if (watchDepartment && watchUserType) {
      fetchReportingToPersonsList();
    }
  }, [watchDepartment, watchUserType]);

  // Watch PMIS key changes
  useEffect(() => {
    if (watchPmisKey) {
      setPmisKeyError("");
    }
  }, [watchPmisKey]);

  // Select All Contracts logic
  useEffect(() => {
    const contractValues = getValues("contract_id") || [];
    const contractOptionCount = contractOptions.filter(opt => opt.value !== "").length;
    
    if (contractOptionCount > 0) {
      setSelectAllContracts(contractValues.length === contractOptionCount);
    }
  }, [watch("contract_id"), contractOptions]);

  // ===================== MODULE HANDLING =====================

  // Toggle module checkbox
  const toggleModule = (moduleName) => {
    const isEnabled = enabledModules.includes(moduleName);

    if (isEnabled) {
      setEnabledModules(prev => prev.filter(m => m !== moduleName));
      
      setModuleAccess(prev => {
        const newAccess = { ...prev };
        delete newAccess[moduleName];
        return newAccess;
      });

      if (moduleName === 'Contracts') {
        setValue("contract_id", []);
      } else if (moduleName === 'Land Acquisition') {
        setValue("land_work", []);
      } else if (moduleName === 'Utility Shifting') {
        setValue("us_work", []);
      } else if (moduleName === 'R&R') {
        setValue("rr_work", []);
      } else if (moduleName === 'Risk') {
        setValue("risk_work", []);
      } else if (moduleName === 'Execution & Monitoring') {
        setValue("executionMonitoringRows", [{
          contract_id: null,
          structures: [],
          availableStructures: []
        }]);
      }

      updatePermissionCheckValue(moduleName, false);
    } else {
      setEnabledModules(prev => [...prev, moduleName]);
      
      setModuleAccess(prev => ({
        ...prev,
        [moduleName]: []
      }));

      updatePermissionCheckValue(moduleName, true);

      if (moduleName === "Execution & Monitoring") {
        const currentRows = getValues("executionMonitoringRows") || [];
        if (currentRows.length === 0) {
          setValue("executionMonitoringRows", [{
            contract_id: null,
            structures: [],
            availableStructures: []
          }]);
        }
      }
    }
  };

  // Update permission value
  const updatePermissionCheckValue = (moduleName, isActive) => {
    const currentPermissions = getValues("permissions_check") || [];
    const newPermission = {
      value: `${moduleName}_${isActive ? 'Active' : 'Inactive'}`,
      moduleName
    };
    
    const filteredPermissions = currentPermissions.filter(p => 
      p && p.moduleName !== moduleName
    );
    
    setValue("permissions_check", [...filteredPermissions, newPermission], { 
      shouldValidate: true 
    });
  };

  const handleAddRow = () => {
    appendStructureRow({
      contract_id: null,
      structures: [],
      availableStructures: []
    });
  };

  const handleRemoveRow = (index) => {
    if (structureRows.length > 1) {
      removeStructureRow(index);
    } else {
      const currentRows = [...getValues("executionMonitoringRows")];
      currentRows[index] = {
        contract_id: null,
        structures: [],
        availableStructures: []
      };
      setValue("executionMonitoringRows", currentRows);
    }
  };

  // ===================== FORM VALIDATION & SUBMISSION =====================

  const validateForm = async () => {
    const isFormValid = await trigger();
    
    if (imageError) {
      return false;
    }
    
    return isFormValid;
  };

  const getAllPermissionsToSend = () => {
    const allModules = moduleOptions || [];
    const currentPermissions = getValues("permissions_check") || [];
    
    const permissionMap = {};
    currentPermissions.forEach(p => {
      if (p && p.value) {
        const [moduleName] = p.value.split('_');
        permissionMap[moduleName] = p.value;
      }
    });
    
    const permissionsToSend = allModules.map(module => {
      if (permissionMap[module.module_name]) {
        return permissionMap[module.module_name];
      } else {
        const isEnabled = enabledModules.includes(module.module_name);
        return `${module.module_name}_${isEnabled ? 'Active' : 'Inactive'}`;
      }
    });
    
    return permissionsToSend;
  };
  
  
  
  
  const validateRfiValidatorTypes = () => {
    const permissions = getValues("rfiPermissions");

    for (const key of ["material", "work", "quality_or_safety"]) {
      if (
        permissions?.[key]?.validate &&
        !permissions?.[key]?.validate_type
      ) {
        const validator = validatorRefs.current[key];

        if (validator) {
          validator.scrollIntoView({
            behavior: "smooth",
            block: "center",
          });

          setTimeout(() => {
            validator.focus();
          }, 100);
        }

        return false;
      }
    }

    return true;
  };

  const onSubmit = async (data) => {
    try {
		
	
      const isFormValid = await validateForm();
      
      if (!isFormValid) {
        alert("Please fill all required fields correctly.");
        return;
      }

      if (!pmisKeyFlag && !isEdit) {
        alert("Please fix PMIS key issues before submitting.");
        return;
      }
	  
	  if (!validateRfiValidatorTypes()) {
	    return;
	  }

      setLoading(true);

      const permissionsToSend = getAllPermissionsToSend();
      console.log("Permissions to send:", permissionsToSend);

      const formData = new FormData();
      
      console.log('Submitting form data:', data);
      
      Object.entries(data).forEach(([key, value]) => {
        if (key === 'fileName') {
          if (value && value[0] && value[0] instanceof File) {
            console.log("Appending new file:", value[0].name);
            formData.append('fileName', value[0]);
          } else {
            console.log("Skipping fileName - no new file selected");
          }
        } 
        else if (key === 'contract_id' && Array.isArray(value)) {
          formData.append('contract_id', value.map(v => v.value).join(','));
        }
		else if (key === 'organization' && Array.isArray(value)) {
		  formData.append('organization', value.map(v => v.value).join(','));
		}		
        else if (key === 'land_work' && Array.isArray(value)) {
          formData.append('land_work', value.map(v => v.value).join(','));
        }
        else if (key === 'us_work' && Array.isArray(value)) {
          formData.append('us_work', value.map(v => v.value).join(','));
        }
        else if (key === 'rr_work' && Array.isArray(value)) {
          formData.append('rr_work', value.map(v => v.value).join(','));
        }
		else if (key === "rfiPermissions") {

		    Object.entries(value).forEach(([rfiType, permission]) => {

		        formData.append(`rfiPermissions[${rfiType}][create]`, permission.create);
		        formData.append(`rfiPermissions[${rfiType}][inspect]`, permission.inspect);
		        formData.append(`rfiPermissions[${rfiType}][verify]`, permission.verify);
		        formData.append(`rfiPermissions[${rfiType}][validate]`, permission.validate);
		        formData.append(`rfiPermissions[${rfiType}][validate_type]`, permission.validate_type || "");
		        formData.append(`rfiPermissions[${rfiType}][view]`, permission.view);

		        const contracts =
		            permission.contractScope?.map(c => c.value).join(",") || "";

		        formData.append(
		            `rfiPermissions[${rfiType}][contractScope]`,
		            contracts
		        );

		    });

		}		
		else if (key === 'executionMonitoringRows' && Array.isArray(value)) {

		    value.forEach((row) => {

		        // Contract ID
		        formData.append(
		            'contract_ids',
		            row.contract_id?.value || ''
		        );

		        // Structures mapped to that contract
		        if (row.structures && Array.isArray(row.structures)) {

		            const structureValues = row.structures
		                .map(s => s.value)
		                .join(',');

		            formData.append(
		                'structures',
		                structureValues
		            );

		        } else {

		            formData.append('structures', '');

		        }
		    });
		}
		else if (typeof value === 'object' && value !== null) {
		    if (value.value !== undefined) {
		        formData.append(key, value.value);
		    }
		}
        else if (value !== null && value !== undefined && key !== 'fileName') {
          formData.append(key, value);
        }
      });

      if (isEdit) {
        const userIdValue = data.user_id || userId;
        if (userIdValue) {
          if (!formData.has('user_id')) {
            formData.append('user_id', userIdValue);
            console.log("Added user_id:", userIdValue);
          }
        }
      }

      permissionsToSend.forEach(permission => {
        formData.append('permissions_check', permission);
      });

      console.log("FormData contents:");
      for (let pair of formData.entries()) {
        console.log(pair[0] + ': ' + pair[1]);
      }

      const endpoint = isEdit 
        ? `${API_BASE_URL}/users/update-user`
        : `${API_BASE_URL}/users/add-user`;
		
		// -----------------------------
		// Append RFI Permissions
		// -----------------------------
		if (data.rfiPermissions) {

		    Object.keys(data.rfiPermissions).forEach(rfiType => {

		        const permission = data.rfiPermissions[rfiType];

		        formData.append("rfi_type", rfiType);

		        formData.append(
		            "rfi_create",
		            permission.create ? "Y" : "N"
		        );

		        formData.append(
		            "rfi_inspect",
		            permission.inspect ? "Y" : "N"
		        );

		        formData.append(
		            "rfi_verify",
		            permission.verify ? "Y" : "N"
		        );

		        formData.append(
		            "rfi_validate",
		            permission.validate ? "Y" : "N"
		        );
		        formData.append(
		            "rfi_validate_type",
		            permission.validate_type || ""
		        );

		        formData.append(
		            "rfi_view",
		            permission.view ? "Y" : "N"
		        );

		        const contracts =
		            (permission.contractScope || [])
		                .map(c => c.value)
		                .join(",");

		        formData.append(
		            "rfi_contract_scope",
		            contracts
		        );

		    });

		}		

      const response = await api.post(endpoint, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      setLoading(false);

      if (response.data.success === "User updated successfully" || 
          response.data.success === "User added successfully" ||
          response.data.success) {
        alert(isEdit ? "✅ User updated successfully!" : "✅ User added successfully!");
        navigate("/admin/users");
      } else if (response.data.error) {
        alert(response.data.error);
      } else {
        alert(response.data.message || "Error saving user");
      }
    } catch (err) {
      console.error("❌ Error saving user:", err);
      setLoading(false);
      
      if (err.response) {
        console.error("Server response error:", err.response);
        console.error("Error data:", err.response.data);
        console.error("Error status:", err.response.status);
        
        if (err.response.data && err.response.data.error) {
          alert(`Error: ${err.response.data.error}`);
        } else {
          alert("Error saving user. Check console for details.");
        }
      } else if (err.request) {
        console.error("No response received:", err.request);
        alert("No response from server. Please check your connection.");
      } else {
        console.error("Error setting up request:", err.message);
        alert("Error: " + err.message);
      }
    }
  };

  // ===================== RENDER LOGIC =====================

  if (loading || dropdownLoading) {
    return (
      <div className={styles.container}>
        <div className="card">
          <div className="formHeading">
            <h2 className="center-align ps-relative">
              {isEdit ? "Loading user data..." : "Loading form data..."}
            </h2>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className="card">
        <div className="formHeading">
          <h2 className="center-align ps-relative">
            {isEdit ? `Update User (${getValues("user_id") || userId || ""})` : "Add User"}
          </h2>
        </div>
        <div className="innerPage">
          <form onSubmit={handleSubmit(onSubmit)} encType="multipart/form-data">
            {/* Hidden user_id for edit */}
            <input type="hidden" {...register("user_id")} />
            
            <div className="form-row">
              {/* Basic User Info Fields */}
              <div className="form-field">
                <label>Name <span className="red">*</span></label>
                <input {...register("user_name", { required: true })} type="text" placeholder="Enter Value"/>
                {errors.user_name && <span className="text-danger">Required</span>}
              </div>
              
              <div className="form-field">
                <label>Designation <span className="red">*</span></label>
                <input {...register("designation", { required: true })} type="text" placeholder="Enter Value"/>
                {errors.designation && <span className="text-danger">Required</span>}
              </div>

              <div className="form-field">
                <label>Department <span className="red">*</span></label>
                <Controller
                  name="department_fk"
                  control={control}
                  rules={{ required: true }}
                  render={({ field }) => (
                    <Select
                      {...field}
                      classNamePrefix="react-select"
                      placeholder={dropdownLoading ? "Loading..." : "Select Department"}
                      isSearchable
                      options={departmentOptions}
                      isLoading={dropdownLoading}
                    />
                  )}
                />
                {errors.department_fk && <span className="text-danger">Required</span>}
              </div>
			  
			  <div className="form-field">
			    <label>Organization <span className="red">*</span></label>
			    <Controller
			      name="organization"
			      control={control}
			      rules={{ required: true }}
			      render={({ field }) => (
			        <Select
			          {...field}
			          classNamePrefix="react-select"
			          placeholder="Select Organization"
			          isSearchable
			          options={organizationOptions}
			          isLoading={dropdownLoading}
			        />
			      )}
			    />
			    {errors.organization && (
			      <span className="text-danger">Required</span>
			    )}
			  </div>			  

              <div className="form-field">
                <label>User Type <span className="red">*</span></label>
                <Controller
                  name="user_type_fk"
                  control={control}
                  rules={{ required: true }}
                  render={({ field }) => (
                    <Select
                      {...field}
                      classNamePrefix="react-select"
                      placeholder={dropdownLoading ? "Loading..." : "Select User Type"}
                      isSearchable
                      options={userTypeOptions}
                      isLoading={dropdownLoading}
                    />
                  )}
                />
                {errors.user_type_fk && <span className="text-danger">Required</span>}
              </div>

              <div className="form-field">
                <label>Reporting To <span className="red">*</span></label>
                <Controller
                  name="reporting_to_id_srfk"
                  control={control}
                  rules={{ required: true }}
                  render={({ field }) => (
                    <Select
                      {...field}
                      classNamePrefix="react-select"
                      placeholder="Select Reporting To"
                      isSearchable
                      options={dynamicReportingTo.length > 0 ? dynamicReportingTo : reportingToOptions}
                      isLoading={dropdownLoading}
                    />
                  )}
                />
                {errors.reporting_to_id_srfk && <span className="text-danger">Required</span>}
              </div>

              <div className="form-field">
                <label>User Role <span className="red">*</span></label>
                <Controller
                  name="user_role_name_fk"
                  control={control}
                  rules={{ required: true }}
                  render={({ field }) => (
                    <Select
                      {...field}
                      classNamePrefix="react-select"
                      placeholder={dropdownLoading ? "Loading..." : "Select User Role"}
                      isSearchable
                      options={userRoleOptions}
                      isLoading={dropdownLoading}
                      onChange={(selected) => {
                        field.onChange(selected);
                        if (selected?.name) {
                          setValue("user_role_code", selected.name);
                        }
                      }}
                    />
                  )}
                />
                {errors.user_role_name_fk && <span className="text-danger">Required</span>}
                <input type="hidden" {...register("user_role_code")} />
              </div>

              {/* Contact Info Fields */}
              <div className="form-field">
                <label>Email ID <span className="red">*</span></label>
                <input {...register("email_id", { 
                  required: true,
                  pattern: {
                    value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                    message: "Invalid email address"
                  }
                })} type="email" placeholder="Enter Value"/>
                {errors.email_id && <span className="text-danger">{errors.email_id.message || "Required"}</span>}
              </div>

              <div className="form-field">
                <label>Mobile Number</label>
                <input {...register("mobile_number")} type="number" placeholder="Enter Value"/>
              </div>

              <div className="form-field">
                <label>Personal Contact Number</label>
                <input {...register("personal_contact_number")} type="number" placeholder="Enter Value"/>
              </div>

              <div className="form-field">
                <label>Landline</label>
                <input {...register("landline")} type="number" placeholder="Enter Value"/>
              </div>

              <div className="form-field">
                <label>Extension</label>
                <input {...register("extension")} type="number" placeholder="Enter Value"/>
              </div>

              <div className="form-field">
                <label>PMIS KEY</label>
                <input 
                  {...register("pmis_key_fk")} 
                  type="text" 
                  placeholder="PMIS Key" 
                  onBlur={handlePmisKeyBlur}
                  readOnly={isEdit}
                />
                {pmisKeyError && (
                  <span className={pmisKeyError.includes("Available") ? styles.pmisKeySuccess : styles.pmisKeyError}>
                    {pmisKeyError}
                  </span>
                )}
              </div>

              {/* User Image Field */}
              <div className="form-field">
                <div className={styles.imageUploadContainer}>
                  <label className={styles.imageUploadLabel}>
                    User Image
                  </label>
                  
                  {(imagePreview || existingImageUrl) && (
                    <div className={styles.imagePreviewContainer}>
                      <div className={styles.imagePreviewWrapper}>
                        <img 
                          src={imagePreview || existingImageUrl} 
                          alt="User Preview" 
                          className={styles.imagePreview}
                          onClick={handleViewImage}
                          style={{ cursor: 'pointer' }}
                        />
                        <div className={styles.imagePreviewOverlay}>
                          <button 
                            type="button" 
                            className={styles.imageActionBtn}
                            onClick={handleViewImage}
                            title="View Image"
                          >
                            <FiEye size={16} />
                          </button>
                          <button 
                            type="button" 
                            className={styles.imageActionBtn}
                            onClick={handleRemoveImage}
                            title="Remove Image"
                          >
                            <FiTrash2 size={16} />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className={styles.fileUploadWrapper}>
                    <label 
                      htmlFor="file-user-image" 
                      className={styles.fileUploadLabel}
                      style={{
                        borderColor: imageError ? '#dc3545' : '#ced4da'
                      }}
                    >
                      <RiAttachment2 size={20} style={{ marginRight: "8px" }} />
                      {imagePreview || existingImageUrl ? "Change Image" : "Choose Image"}
                    </label>
                    <input
                      id="file-user-image"
                      type="file"
                      accept="image/*"
                      {...register("fileName", {
                        validate: {
                          fileType: (value) => {
                            if (value?.[0]) {
                              const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
                              if (!allowedTypes.includes(value[0].type)) {
                                return "Please upload a valid image file (JPEG, PNG, GIF, WebP)";
                              }
                            }
                            return true;
                          },
                          fileSize: (value) => {
                            if (value?.[0]) {
                              const maxSize = 5 * 1024 * 1024;
                              if (value[0].size > maxSize) {
                                return "Image size should be less than 5MB";
                              }
                            }
                            return true;
                          }
                        }
                      })}
                      ref={(e) => {
                        fileInputRef.current = e;
                        register("fileName").ref(e);
                      }}
                      onChange={(e) => {
                        register("fileName").onChange(e);
                        handleImageChange(e);
                      }}
                      className={styles.fileUploadInput}
                    />
                    
                    {watchFileName?.[0] && (
                      <p className={styles.selectedFileName}>
                        Selected: {watchFileName[0].name}
                      </p>
                    )}
                    
                    {imageError && (
                      <span className={styles.imageError}>
                        {imageError}
                      </span>
                    )}
                    
                    <p className={styles.fileInfo}>
                      Accepted formats: JPEG, PNG, GIF, WebP | Max size: 5MB
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* ============================ MODULE CHECKBOXES ============================ */}
			<div className={styles.moduleCheckboxRow}>
			  {moduleOptions.map((module) => {
			    const moduleKey = module.module_name.replace(/&/g, "").replace(/ /g, "_");

			    return (
			      <label key={module.module_name} className={styles.moduleCheckbox}>
			        <input
			          type="checkbox"
			          checked={enabledModules.includes(module.module_name)}
			          onChange={() => toggleModule(module.module_name)}
			          id={moduleKey}
			          className={`${moduleKey}-ch`}
			        />
			        {module.module_name}
			      </label>
			    );
			  })}

			  <label key="RFI" className={styles.moduleCheckbox}>
			    <input
			      type="checkbox"
			      checked={enabledModules.includes("RFI")}
			      onChange={() => toggleModule("RFI")}
			      id="RFI"
			      className="RFI-ch"
			    />
			    RFI
			  </label>
			</div>

			
			
			
			{/* ============================ RFI PERMISSIONS ============================ */}

			{enabledModules.includes("RFI") && (
			  <div className={styles.permissionCard}>
			    <h3>RFI Permissions</h3>

			    <table className="table table-bordered">
			      <thead>
			        <tr>
			          <th>RFI Item</th>
			          <th>Create</th>
			          <th>Inspect</th>
			          <th>Verify</th>
			          <th>Validate</th>
			          <th>View</th>
			        </tr>
			      </thead>

			      <tbody>
			        {[
			          { key: "material", label: "Material RFI" },
			          { key: "work", label: "Work RFI" },
			          { key: "quality_or_safety", label: "Quality / Safety RFI" },
			        ].map((item) => (
			          <tr key={item.key}>
			            <td>{item.label}</td>

			            {["create", "inspect", "verify", "validate", "view"].map(
			              (permission) => (
			                <td key={permission}>
			                  <Controller
			                    control={control}
			                    name={`rfiPermissions.${item.key}.${permission}`}
			                    render={({ field }) => (
			                      <div
			                        style={{
			                          display: "flex",
			                          flexDirection: permission === "validate" ? "row" : "column",
			                          alignItems: "center",
				                          justifyContent: "center",
				                          whiteSpace: "nowrap",
			                          gap: "8px",
			                        }}
			                      >
			                        <input
			                          type="checkbox"
			                          checked={!!field.value}
			                          onChange={(e) => {
			                            const checked = e.target.checked;

			                            field.onChange(checked);

			                            // Clear validator type when Validate is disabled
			                            if (
			                              permission === "validate" &&
			                              !checked
			                            ) {
			                              setValue(
			                                `rfiPermissions.${item.key}.validate_type`,
			                                "",
			                                { shouldDirty: true }
			                              );
			                            }
			                          }}
			                          disabled={isDisabled(item.key, permission)}
			                        />

			                        {permission === "validate" && field.value && (
			                          <Controller
			                            control={control}
			                            name={`rfiPermissions.${item.key}.validate_type`}
			                            rules={{
			                              validate: (value) =>
			                                !watch(
			                                  `rfiPermissions.${item.key}.validate`
			                                ) ||
			                                !!value ||
			                                "Please select a validator type",
			                            }}
			                            render={({ field: validatorField, fieldState }) => (
			                              <div style={{ width: "max-content", minWidth: "130px" }}>
										  <select
										    ref={(el) => {
										      validatorRefs.current[item.key] = el;
										      validatorField.ref(el);
										    }}
										    name={validatorField.name}
										    value={validatorField.value || ""}
										    onChange={validatorField.onChange}
										    onBlur={validatorField.onBlur}
										    disabled={isDisabled(item.key, permission)}
										    style={{
										      width: "max-content",
										      minWidth: "130px",
										      padding: "5px 24px 5px 8px",
										      border: fieldState.error
										        ? "1px solid red"
										        : "1px solid #ccc",
										      borderRadius: "4px",
										      whiteSpace: "nowrap",
										    }}
										    aria-label={`${item.label} validator type`}
										  >
										    <option value="">Select type</option>

										    {validatorTypes.map((type) => (
										      <option key={type.value} value={type.value}>
										        {type.label}
										      </option>
										    ))}
										  </select>
			                                {fieldState.error && (
			                                  <small style={{ color: "red" }}>
			                                    {fieldState.error.message}
			                                  </small>
			                                )}
			                              </div>
			                            )}
			                          />
			                        )}
			                      </div>
			                    )}
			                  />
			                </td>
			              )
			            )}
			          </tr>
			        ))}
			      </tbody>
			    </table>
			  </div>
			)}
			
			
			
			
			
            {/* ============================ MODULE PERMISSION SECTIONS ============================ */}
            <div className={styles.tablesContainer}>
              {/* Contracts Permission */}
              {enabledModules.includes('Contracts') && (
                <div className={styles.permissionCard}>
                  <h3>Contract Permission</h3>
                  <div className={styles.cardInput}>
                    <Controller
                      name="contract_id"
                      control={control}
                      render={({ field }) => (
                        <div>
                          <Select
                            {...field}
                            isMulti
                            classNamePrefix="react-select"
                            placeholder="Select Contracts"
                            options={contractOptions}
                            value={field.value || []}
                            isLoading={contractOptions.length === 0}
                            onChange={(selected) => {
                              field.onChange(selected);
                              const contractOptionCount = contractOptions.filter(opt => opt.value !== "").length;
                              setSelectAllContracts(selected.length === contractOptionCount);
                            }}
                          />
                          <label style={{ marginTop: '10px', display: 'block' }}>
                            <input 
                              type="checkbox" 
                              id="select-all-contracts"
                              className={styles.checkCss}
                              checked={selectAllContracts}
                              onChange={(e) => {
                                const isChecked = e.target.checked;
                                setSelectAllContracts(isChecked);
                                
                                if (isChecked) {
                                  const allContracts = contractOptions.filter(option => option.value !== "");
                                  field.onChange(allContracts);
                                } else {
                                  field.onChange([]);
                                }
                              }}
                            />
                            Select All
                          </label>
                        </div>
                      )}
                    />
                  </div>
                </div>
              )}

              {/* Land Acquisition Permission */}
              {enabledModules.includes('Land Acquisition') && (
                <div className={styles.permissionCard}>
                  <h3>Land Acquisition Permission</h3>
                  <div className={styles.cardInput}>
                    <Controller
                      name="land_work"
                      control={control}
                      render={({ field }) => (
                        <Select
                          {...field}
                          isMulti
                          classNamePrefix="react-select"
                          placeholder="Select Project"
                          options={landOptions}
                          value={field.value || []}
                          isLoading={landOptions.length === 0}
                        />
                      )}
                    />
                  </div>
                </div>
              )}

              {/* Utility Shifting Permission */}
              {enabledModules.includes('Utility Shifting') && (
                <div className={styles.permissionCard}>
                  <h3>Utility Shifting Permission</h3>
                  <div className={styles.cardInput}>
                    <Controller
                      name="us_work"
                      control={control}
                      render={({ field }) => (
                        <Select
                          {...field}
                          isMulti
                          classNamePrefix="react-select"
                          placeholder="Select Project"
                          options={utilityOptions}
                          value={field.value || []}
                          isLoading={utilityOptions.length === 0}
                        />
                      )}
                    />
                  </div>
                </div>
              )}

              {/* R&R Permission */}
              {enabledModules.includes('R&R') && (
                <div className={styles.permissionCard}>
                  <h3>R&R Permission</h3>
                  <div className={styles.cardInput}>
                    <Controller
                      name="rr_work"
                      control={control}
                      render={({ field }) => (
                        <Select
                          {...field}
                          isMulti
                          classNamePrefix="react-select"
                          placeholder="Select Project"
                          options={rrOptions}
                          value={field.value || []}
                        />
                      )}
                    />
                  </div>
                </div>
              )}

              {/* Execution & Monitoring - Multiple Row Structure Permission */}
              {(enabledModules.includes('Execution & Monitoring') || 
                enabledModules.some(m => m.includes('Execution'))) && (
                <div className="form-row">
                  <div className={styles.incrementTableWrapper}>
                    <h3>Structure Permission</h3>
                    <div className={`dataTable w-100 ${styles.tableWrapper}`}>
                      <table className={styles.incrementTable}>
                        <thead>
                          <tr>
                            <th>#</th>
                            <th>Select Contract</th>
                            <th>Structures (Multi Select)</th>
                            <th>Action</th>
                          </tr>
                        </thead>

                        <tbody>
                          {structureRows.map((row, index) => (
                            <tr key={row.id}>
                              <td>{index + 1}</td>

                              <td style={{ width: "550px" }}>
                                <Controller
                                  name={`executionMonitoringRows.${index}.contract_id`}
                                  control={control}
                                  render={({ field }) => (
									<Select
									  {...field}
									  classNamePrefix="react-select"
									  placeholder="Select Contract"
									  options={contractOptions.filter((option) => {

									    // Get all selected contracts except current row
									    const selectedContracts = structureRows
									      .map((_, rowIndex) => {
									        if (rowIndex !== index) {
									          return watch(
									            `executionMonitoringRows.${rowIndex}.contract_id`
									          )?.value;
									        }
									        return null;
									      })
									      .filter(Boolean);

									    // Show current selected value in current row
									    return (
									      option.value === field.value?.value ||
									      !selectedContracts.includes(option.value)
									    );
									  })}
									  value={field.value || null}
									  onChange={(selected) =>
									    handleContractChange(selected, index)
									  }
									/>
                                  )}
                                />
                              </td>

							  <td style={{ width: "550px" }}>
							    <Controller
							      name={`executionMonitoringRows.${index}.structures`}
							      control={control}
							      render={({ field }) => (
							        <>
							          <label style={{ marginBottom: "8px", display: "block" }}>
							            <input
							              type="checkbox"
							              className={styles.checkCss}
							              checked={selectAllStructures[index] || false}
							              onChange={(e) => {
							                const isChecked = e.target.checked;

							                setSelectAllStructures(prev => ({
							                  ...prev,
							                  [index]: isChecked,
							                }));

							                if (isChecked) {
							                  const allStructures = (row.availableStructures || []).filter(
							                    option => option.value !== ""
							                  );

							                  field.onChange(allStructures);
							                } else {
							                  field.onChange([]);
							                }
							              }}
							              disabled={!row.contract_id}
							            />
							            Select All
							          </label>

							          <Select
							            {...field}
							            isMulti
							            closeMenuOnSelect={false}
							            classNamePrefix="react-select"
							            placeholder="Select multiple structures"
							            options={row.availableStructures || []}
							            value={field.value || []}
							            isDisabled={!row.contract_id}
							          />
							        </>
							      )}
							    />
							  </td>

                              <td>
                                <button
                                  type="button"
                                  className="btn btn-outline-danger"
                                  onClick={() => handleRemoveRow(index)}
                                >
                                  <MdOutlineDeleteSweep size="26" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <br />

                    <button
                      type="button"
                      className="btn-2 btn-green"
                      onClick={handleAddRow}
                    >
                      <BiListPlus size="24" /> Add Row
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* ============================ SAVE BUTTONS ============================ */}
            <div className="form-post-buttons">
              <button 
                type="submit" 
                className="btn btn-primary"
                disabled={(!pmisKeyFlag && !isEdit) || loading}
              >
                {loading ? "Saving..." : (isEdit ? "UPDATE" : "ADD")}
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => navigate(-1)}>
                CANCEL
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
