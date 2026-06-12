import React, { useEffect, useState } from "react";
import { useForm, Controller, useFieldArray } from "react-hook-form";
import Select from "react-select";
import { useNavigate, useLocation } from "react-router-dom";
import api from "../../../../api/axiosInstance";
import { Outlet } from 'react-router-dom';
import styles from './LandAcquisitionForm.module.css';
import { NavLink } from "react-router-dom";

import { API_BASE_URL } from "../../../../config";

import { MdOutlineDeleteSweep } from 'react-icons/md';
import { BiListPlus } from 'react-icons/bi';
import { RiAttachment2 } from 'react-icons/ri';

export default function LandAcquisitionForm() {

	const navigate = useNavigate();
	const { state } = useLocation(); // passed when editing
	const row = state?.data ?? null;
	const laId = state?.la_id ?? row?.la_id ?? null;
	const isEdit = Boolean((row && Object.keys(row).length > 0) || laId);

	const [projectOptions, setProjectOptions] = useState([]);
	const [statusOptions, setStatusOptions] = useState([]);
	const [typeOptions, setTypeOptions] = useState([]);
	const [allSubCategories, setAllSubCategories] = useState([]);
	const [subCategoryOptions, setSubCategoryOptions] = useState([]);
	const [subsReady, setSubsReady] = useState(false);
	const [fileTypeOptions, setfileTypeOptions] = useState([]);
	const [loading, setLoading] = useState(false);
	const [villageOptions, setVillageOptions] = useState([]);
	const [talukaOptions, setTalukaOptions] = useState([]);
	const [talukaVillageData, setTalukaVillageData] = useState([]);





	const {
		register,
		control,
		handleSubmit,
		setValue,
		getValues,
		watch,
		formState: { errors },
	} = useForm({
		defaultValues: {
			project_id_fk: null,
			la_land_status_fk: null,
			category_fk: null,
			sub_category_of_land: null,
			id:null,
			survey_number: "",
			special_feature: "",
			area_acquired: "",
			village: "",
			taluka: "",
			dy_slr: "",
			sdo: "",
			collector: "",
			area_to_be_acquired: "",
			area_of_plot: "",
			latitude: "",
			longitude: "",
			proposal_submission_date_to_collector: "",
			jm_fee_amount: "",
			chainage_from: "",
			chainage_to: "",
			jm_fee_letter_received_date: "",
			jm_fee_paid_date: "",
			jm_start_date: "",
			jm_completion_date: "",
			jm_sheet_date_to_sdo: "",
			jm_approval: "",
			jm_remarks: "",
			private_land_process: "",


			// private(indian railway act)

			private_ira_collector: "",
			submission_of_proposal_to_GM: "",
			approval_of_GM: "",
			draft_letter_to_con_for_approval_rp: "",
			date_of_approval_of_construction_rp: "",
			date_of_uploading_of_gazette_notification_rp: "",
			publication_in_gazette_rp: "",
			date_of_proposal_to_DC_for_nomination: "",
			date_of_nomination_of_competenta_authority: "",
			draft_letter_to_con_for_approval_ca: "",
			date_of_approval_of_construction_ca: "",
			date_of_uploading_of_gazette_notification_ca: "",
			publication_in_gazette_ca: "",
			date_of_submission_of_draft_notification_to_CALA: "",
			approval_of_CALA_20a: "",
			draft_letter_to_con_for_approval_20a: "",
			date_of_approval_of_construction_20a: "",
			date_of_uploading_of_gazette_notification_20a: "",
			publication_in_gazette_20a: "",
			publication_in_2_local_news_papers_20a: "",
			pasting_of_notification_in_villages_20a: "",
			receipt_of_grievances: "",
			disposal_of_grievances: "",
			date_of_submission_of_draft_notification_to_CALA_20e: "",
			approval_of_CALA_20e: "",
			draft_letter_to_con_for_approval_20e: "",
			date_of_approval_of_construction_20e: "",
			date_of_uploading_of_gazette_notification_20e: "",
			publication_in_gazette_20e: "",
			publication_of_notice_in_2_local_news_papers_20e: "",
			date_of_submission_of_draft_notification_to_CALA_20f: "",
			approval_of_CALA_20f: "",
			draft_letter_to_con_for_approval_20f: "",
			date_of_approval_of_construction_20f: "",
			date_of_uploading_of_gazette_notification_20f: "",
			publication_in_gazette_20f: "",
			publication_of_notice_in_2_local_news_papers_20f: "",

			// Private - IRA & DPM

			name_of_the_owner: "",
			basic_rate: "",
			agriculture_tree_nos: "",
			agriculture_tree_rate: "",
			forest_tree_nos: "",
			forest_tree_rate: "",
			consent_from_owner: "",
			legal_search_report: "",
			date_of_registration: "",
			date_of_possession: "",
			forest_tree_survey: "",
			forest_tree_valuation: "",
			horticulture_tree_survey: "",
			horticulture_tree_valuation: "",
			structure_survey: "",
			structure_valuation: "",
			borewell_survey: "",
			borewell_valuation: "",
			date_of_rfp_to_adtp: "",
			date_of_rate_fixation_of_land: "",
			sdo_demand_for_payment: "",
			date_of_approval_for_payment: "",
			payment_amount: "",
			private_payment_date: "",
			hundred_percent_Solatium: "",
			extra_25_percent: "",
			land_compensation: "",
			agriculture_tree_compensation: "",
			total_rate_divide_m2: "",
			forest_tree_compensation: "",
			structure_compensation: "",
			borewell_compensation: "",
			total_compensation: "",

			attachments: [{ la_file_typess: "", laDocumentNames: "", laFiles: "" }],

			remarks: "",
			issues: "",
		},
	});

	const selectedProject = watch("project_id_fk");
	const selectedTypeOfLand = watch("category_fk");

	const fetchTalukaVillageCollector = async (category) => {
		try {
			setLoading(true);

			const res = await api.get(
				`${API_BASE_URL}/land-acquisition/ajax/getTalukaVillageCollector`,
				{
					params: {
						project_id: selectedProject?.value,
						category_fk: category,
					},
					withCredentials: true,
				}
			);

			const data = res.data;

			if (!data || data.length === 0) {
				alert("Please fill relevant land type details in Land Acquisition Process form");
			}

			setTalukaVillageData(data);

			const uniqueTalukas = [...new Set(data.map(item => item.taluka).filter(Boolean))];

			setTalukaOptions(
				uniqueTalukas.map(t => ({ value: t, label: t }))
			);

			// reset
			setVillageOptions([]);
			setValue("collector", "");

			if (isEdit && row) {
				const talukaVal = row.taluka || row.la_taluka;
				const villageVal = row.village || row.la_village;

				if (talukaVal) {
					// ✅ set taluka
					setValue("taluka", talukaVal);

					// ✅ populate villages based on taluka
					const filteredVillages = data
						.filter(d => d.taluka === talukaVal)
						.map(d => ({
							value: d.village,
							label: d.village,
						}));

					setVillageOptions(filteredVillages);

					// ✅ NOW set village (after options exist)
					if (villageVal) {
						setValue("village", villageVal);

						const match = data.find(
							d => d.taluka === talukaVal && d.village === villageVal
						);

						if (match) {
							setValue("collector", match.collector || "");
						}
					}
				}
			}

		} catch (err) {
			console.error("❌ Taluka/Village API error:", err);
		} finally {
			setLoading(false);
		}
	};



	const fetchSubCategories = async (type_of_land) => {
		try {
			setLoading(true);

			setSubCategoryOptions([]);
			setValue("sub_category_of_land", null);

			const res = await api.post(
				`${API_BASE_URL}/land-acquisition/ajax/getSubCategorysList`,
				{
					type_of_land: type_of_land
				},
				{
					withCredentials: true
				}
			);

			const data = res.data;

			if (Array.isArray(data) && data.length > 0) {
				const options = data
					.filter(val => val?.sub_category_of_land)
					.map(val => ({
						value: val.id,
						label: val.sub_category_of_land,
					}));

				setSubCategoryOptions(options);
			} else {
				setSubCategoryOptions([]);
			}

		} catch (err) {
			console.error("❌ SubCategory API error:", err);
		} finally {
			setLoading(false);
		}
	};


	useEffect(() => {
		fetchSubCategories(selectedTypeOfLand?.value);
	}, [selectedTypeOfLand]);


	useEffect(() => {
		if (selectedProject?.value && selectedTypeOfLand?.value) {
			fetchTalukaVillageCollector(selectedTypeOfLand.value);
		}
	}, [selectedProject, selectedTypeOfLand]);

	useEffect(() => {
		const talukaVal = watch("taluka");

		if (!talukaVal || !talukaVillageData.length) return;

		const filteredVillages = talukaVillageData
			.filter(row =>
				row.taluka?.toString().trim().toLowerCase() ===
				talukaVal?.toString().trim().toLowerCase()
			)
			.map(row => ({
				value: row.village?.toString().trim(),
				label: row.village?.toString().trim(),
			}))
			.filter(v => v.value);

		setVillageOptions(filteredVillages);

	}, [watch("taluka"), talukaVillageData]);




	useEffect(() => {
		const talukaVal = watch("taluka");
		const villageVal = watch("village");

		if (!talukaVal || !villageVal) return;

		const match = talukaVillageData.find(
			row =>
				row.taluka?.toString().trim().toLowerCase() ===
				talukaVal?.toString().trim().toLowerCase() &&
				row.village?.toString().trim().toLowerCase() ===
				villageVal?.toString().trim().toLowerCase()
		);

		if (match?.collector) {
			setValue("collector", match.collector);
		}

	}, [watch("taluka"), watch("village"), talukaVillageData]);



	const jmApproval = watch("jm_approval");
	const privateLandProcess = watch("private_land_process")

	const formatOption = (value, label = value) => ({ value, label });

	const { fields: attachmentsFields, append: appendAttachments, remove: removeAttachments } = useFieldArray({
		control,
		name: "attachments",
	});



	// useEffect(() => {
	//     if (isEdit && state?.data) {
	//       Object.entries(state.data).forEach(([key, value]) => setValue(key, value));
	//     }
	//   }, [state, setValue, isEdit]);
	// =======================
	// ✅ DATE FORMAT HELPER
	// =======================
//	const formatDate = (dateStr) => {
//	  if (!dateStr) return "";
//	  const parts = dateStr.split("-");
//	  if (parts.length !== 3) return dateStr;
//	  return `${parts[2]}-${parts[1]}-${parts[0]}`;
//	};

const formatDate = (dateStr) => {
  if (!dateStr) return "";

  // If already in YYYY-MM-DD → return as is
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return dateStr;
  }

  // Handle DD-MM-YYYY
  const parts = dateStr.split("-");
  if (parts.length === 3) {
    const [dd, mm, yyyy] = parts;
    return `${yyyy}-${mm}-${dd}`;
  }

  return "";
};	


	// =======================
	// ✅ LOAD DROPDOWNS
	// =======================
	useEffect(() => {
	  const loadDropdowns = async () => {
	    try {
	      const [
	        projectsRes,
	        statusRes,
	        typesRes,
	        subCatsRes,
	        fileTypesRes
	      ] = await Promise.all([
	        api.post(`${API_BASE_URL}/land-acquisition/form/ajax/getProjectsList`, {}, { withCredentials: true }),
	        api.get(`${API_BASE_URL}/land-acquisition/form/ajax/getLaLandStatus`, { withCredentials: true }),
	        api.post(`${API_BASE_URL}/land-acquisition/form/ajax/getLandsListForLAForm`, {}, { withCredentials: true }),
	        api.post(`${API_BASE_URL}/land-acquisition/form/ajax/getSubCategorysListForLAForm`, {}, { withCredentials: true }),
	        api.get(`${API_BASE_URL}/land-acquisition/form/ajax/getLaFileType`, { withCredentials: true }),
	      ]);

	      const formatOption = (value, label = value) => ({ value, label });

	      const projects = (projectsRes.data || []).map(p => ({
	        value: p.project_id,
	        label: `${p.project_id} - ${p.project_name || ""}`,
	      }));

	      const statuses = (statusRes.data || []).map(s => formatOption(s.la_land_status));
	      const types = (typesRes.data || []).map(t => formatOption(t.type_of_land));
	      const allSubs = Array.isArray(subCatsRes.data) ? subCatsRes.data : [];

	      const fileTypes = (Array.isArray(fileTypesRes.data)
	        ? fileTypesRes.data
	        : fileTypesRes.data?.data || []
	      )
	        .filter(ft => ft.la_file_type)
	        .map(ft => formatOption(ft.la_file_type));

	      setProjectOptions(projects);
	      setStatusOptions(statuses);
	      setTypeOptions(types);
	      setAllSubCategories(allSubs);
	      setfileTypeOptions(fileTypes.length ? fileTypes : [
	        { value: "Land Document", label: "Land Document" }
	      ]);

	    } catch (err) {
	      console.error("❌ Dropdown loading failed:", err);
	    }
	  };

	  loadDropdowns();

	}, []);
	
	
	
	useEffect(() => {
	  const fetchAndPrefill = async () => {
	    try {
	      if (!isEdit || !laId) return;

	      const res = await api.post(
	        `${API_BASE_URL}/land-acquisition/form/ajax/getLandAcquisitionForm`,
	        { la_id: laId },
	        { withCredentials: true }
	      );

	      const record = res.data;

	      if (!record) return;

	      console.log("📦 API Record:", record);

	      // =======================
	      // ✅ SET VALUES (WITH DATE FIX)
	      // =======================
		  Object.entries(record).forEach(([key, value]) => {
		    if (value !== null && value !== undefined && value !== "") {

		      // 👉 detect date format dynamically
		      if (typeof value === "string" && value.match(/^\d{2}-\d{2}-\d{4}$/)) {
		        setValue(key, formatDate(value));   // ✅ will handle borewell_survey
		      } else {
		        setValue(key, value);
		      }

		    }
		  });
		  
		  

	      // =======================
	      // ✅ RADIO
	      // =======================
	      setValue("jm_approval", record.jm_approval);

	      // =======================
	      // ✅ DROPDOWNS
	      // =======================
	      const proj = projectOptions.find(p => p.value === record.project_id_fk);
	      if (proj) setValue("project_id_fk", proj);

	      const status = statusOptions.find(s => s.value === record.la_land_status_fk);
	      if (status) setValue("la_land_status_fk", status);


	      // =======================
	      // ✅ SUB CATEGORY
	      // =======================
		  // ✅ TYPE
		  const type = typeOptions.find(
		    t => t.value === record.type_of_land
		  );

		  if (type) {
		    setValue("category_fk", type);
		  }

		  // ✅ SUB CATEGORY
		  const normalize = (v) => v?.toString().trim().toLowerCase();

		  let filteredSubs = allSubCategories.filter(
		    sc => normalize(sc.sub_category_of_land) === normalize(record.sub_category_of_land)
		  );

		  const subOptions = filteredSubs.map(sc => ({
		    value: sc.id,
		    label: sc.sub_category_of_land,
		  }));

		  setSubCategoryOptions(subOptions);

		  const selectedSub =
		    subOptions.find(opt => opt.value === record.la_sub_category_fk) ||
		    subOptions.find(opt => normalize(opt.label) === normalize(record.sub_category_of_land));

		  if (selectedSub) {
		    setValue("id", selectedSub); // ✅ FIXED
		  }

	      // =======================
	      // ✅ ATTACHMENTS
	      // =======================
	      if (Array.isArray(record.laFilesList) && record.laFilesList.length > 0) {
	        removeAttachments();

	        record.laFilesList.forEach(f => {
	          appendAttachments({
	            la_file_typess: {
	              value: f.la_file_type_fk,
	              label: f.la_file_type_fk
	            },
	            laDocumentNames: f.name || "",
	            laDocumentFileNames: f.attachment || "",
	            laFiles: ""
	          });
	        });
	      }

	      console.log("✅ Prefill Done:", getValues());

	    } catch (err) {
	      console.error("❌ Fetch failed:", err);
	    }
	  };

	  // ✅ wait until dropdowns ready
	  if (
	    isEdit &&
	    laId &&
	    projectOptions.length &&
	    typeOptions.length
	  ) {
	    fetchAndPrefill();
	  }

	}, [isEdit, laId, projectOptions, typeOptions]);
	
	

	const filterSubCategories = (rawList, typeValue) => {
		if (!rawList || !Array.isArray(rawList) || rawList.length === 0) return [];

		try {
			return rawList
				.filter((sc) => {
					// skip null / malformed items
					if (!sc || typeof sc !== "object") return false;

					// check required keys
					if (!("type_of_land" in sc) && !("sub_category_of_land" in sc)) return false;

					// filter by type if selected
					if (typeValue && sc.type_of_land && sc.type_of_land !== typeValue) return false;

					return true;
				})
				.map((sc) => ({
					value: sc.id ?? sc.value ?? "",
					label: sc.sub_category_of_land ?? sc.label ?? "",
				}));
		} catch (err) {
			console.error("⚠️ filterSubCategories failed:", err, rawList);
			return [];
		}
	};



	const onSubmit = async (data) => {
		try {
			setLoading(true);

			const sanitizeDate = (val) => (val ? val : null);

			const sanitizeNumber = (val) => {
				if (val === null || val === undefined || val === "") return null;
				const num = Number(val);
				return isNaN(num) ? null : num;
			};

			const payload = {
				...data,
				id: data.id?.value,
				la_id: row?.la_id || data.la_id,
				project_id_fk: data.project_id_fk?.value || data.project_id_fk,
				la_land_status_fk: data.la_land_status_fk?.value || data.la_land_status_fk,
				category_fk: data.category_fk?.value || data.category_fk,
				la_sub_category_fk: data.la_sub_category_fk,
				type_of_land:  data.category_fk?.value || data.category_fk,
				sub_category_of_land: data.id?.value || data.id?.label  || data.id,

				// numeric/date cleaning
				area_acquired: sanitizeNumber(data.area_acquired),
				area_to_be_acquired: sanitizeNumber(data.area_to_be_acquired),
				area_of_plot: sanitizeNumber(data.area_of_plot),
				jm_fee_amount: sanitizeNumber(data.jm_fee_amount),
				chainage_from: sanitizeNumber(data.chainage_from),
				chainage_to: sanitizeNumber(data.chainage_to),
				latitude: sanitizeNumber(data.latitude),
				longitude: sanitizeNumber(data.longitude),

				proposal_submission_date_to_collector: sanitizeDate(data.proposal_submission_date_to_collector),
				jm_fee_letter_received_date: sanitizeDate(data.jm_fee_letter_received_date),
				jm_fee_paid_date: sanitizeDate(data.jm_fee_paid_date),
				jm_start_date: sanitizeDate(data.jm_start_date),
				jm_completion_date: sanitizeDate(data.jm_completion_date),
				jm_sheet_date_to_sdo: sanitizeDate(data.jm_sheet_date_to_sdo),
			};

			const formData = new FormData();

			// append simple fields
			Object.entries(payload).forEach(([key, val]) => {
				if (val !== undefined && val !== null && val !== "") {
					formData.append(key, val);
				}
			});

			// ✅ append attachments like old JSP names
			if (Array.isArray(data.attachments)) {
				data.attachments.forEach((att, index) => {
					const file = att.laFiles?.[0] || null;
					const fileType = att.la_file_typess?.value || att.la_file_typess || "";
					const docName = att.laDocumentNames || "";
					const existingFileName = att.laDocumentFileNames || "";

					if (file) {
						// new file selected
						formData.append("laFiles", file);
					} else {
						// no new file — preserve old one
						formData.append("laFiles", new File([], ""));
					}

					formData.append("la_file_typess", fileType);
					formData.append("laDocumentNames", docName);
					formData.append("laDocumentFileNames", existingFileName);
				});
			}

			console.log("📦 Final FormData being sent:");
			for (let [key, val] of formData.entries()) {
				if (key === "laFilesList") formData.delete(key);
				console.log(`➡️ ${key}:`, val);
			}

			const endpoint = isEdit
				? `${API_BASE_URL}/land-acquisition/update-land-acquisition`
				: `${API_BASE_URL}/land-acquisition/add-land-acquisition`;

			const res = await api.post(endpoint, formData, {
				withCredentials: true,
				headers: { "Content-Type": "multipart/form-data" },
			});

			console.log("📥 Response:", res.data);
			if (res.data === true) {
				alert(`✅ Land Acquisition ${isEdit ? "updated" : "added"} successfully!`);
				navigate("/updateforms/land-acquisition");
			} else {
				alert("⚠️ Save failed — backend returned false or error.");
			}
		} catch (err) {
			console.error("❌ Error during submission:", err);
			alert("❌ Save failed. Check console.");
		} finally {
			setLoading(false);
		}
	};

	console.log("🗂️ Editing Row Data:", row);
	console.log("🧾 laId:", laId, "isEdit:", isEdit);

	// safe logging (no crash)
	console.log("🏷️ SubCategory:", row?.sub_category_of_land ?? "(no subcategory)");
	console.log("📍 Coordinates:", row?.latitude ?? "(no lat)", row?.longitude ?? "(no lng)");
	// console.log("🏷️ SubCategory:", row?.sub_category_of_land ?? "(no row)");
	// console.log("📍 Coordinates:", row?.latitude ?? "(lat missing)", row?.longitude ?? "(lng missing)");


	useEffect(() => {
		console.log("📋 Current Form Mode:", isEdit ? "EDIT" : "ADD");
		if (isEdit) console.log("🗂️ Editing Existing Record:", row);
	}, [isEdit, row]);

	//useEffect(() => {
	//  getVillages().then(data => {
	//    const formatted = formatVillageOptions(data);
	//    setVillageOptions(formatted);
	//
	//    // If taluka comes inside village response
	//    const talukas = [...new Set(data.map(item => item.taluka))];
	//    setTalukaOptions(
	//      talukas.map(t => ({ value: t, label: t }))
	//    );
	//  });
	//}, []);

	if (!Array.isArray(allSubCategories)) {
		return <div>Loading subcategories...</div>;
	}

	const getVillages = async () => {
		try {
			const res = await api.post(
				`${API_BASE_URL}/land-acquisition/ajax/getVillagesFilterListInLandAcquisition`,
				{},
				{ withCredentials: true }
			);
			return res.data;
		} catch (err) {
			console.error("❌ Village API error:", err);
			return [];
		}
	};

	const getTalukas = async () => {
		const res = await api.post("/land-acquisition/ajax/getTalukasFilterListInLandAcquisition", {});
		return res.data;
	};

	//const formatVillageOptions = (data) =>
	//  data.map(item => ({
	//    value: item.village_id,
	//    label: item.village_name
	//  }));
	//
	//const formatTalukaOptions = (data) =>
	//  data.map(item => ({
	//    value: item.taluka,
	//    label: item.taluka
	//  }));

	const jmRemarks = watch("jm_remarks") || "";
	const remarks = watch("remarks" || "");
	const issues = watch("issues" || "");




	return (
		<div className={`${styles.container} container-padding`}>
			<div className="card">
				<div className="formHeading">
					<h2 className="center-align ps-relative">
					{isEdit  ? `Update Land Acquisition (${laId})` : "Add Land Acquisition "}	
					</h2>
				</div>
				<div className="innerPage">
					<form onSubmit={handleSubmit(onSubmit)} encType="multipart/form-data">
						<div className="form-row">
							<div className="form-field">
								<label>Project <span className="red">*</span></label>
								<Controller
									name="project_id_fk"
									control={control}
									rules={{ required: true }}
									render={({ field }) => (
										<Select
											{...field}
											classNamePrefix="react-select"
											options={projectOptions}
											placeholder="Select Project"
											isSearchable
											isClearable
											value={projectOptions.find(opt => opt.value === field.value?.value) || null}
											onChange={(opt) => {
												field.onChange(opt);
											}}
										/>
									)}
								/>

								{errors.project_id_fk && (
									<span className="red">Required</span>
								)}
							</div>
							<div className="form-field">
								<label>Land Status <span className="red">*</span></label>
								<Controller
									name="la_land_status_fk"
									control={control}
									rules={{ required: true }}
									render={({ field }) => (
										<Select
											{...field}
											classNamePrefix="react-select"
											options={statusOptions}
											placeholder="Select Status"
											isSearchable
											isClearable
											value={field.value}
											onChange={(opt) => field.onChange(opt)}
										/>
									)}
								/>
								{errors.la_land_status_fk && <span className="red">Required</span>}
							</div>
							<div className="form-field">
								<label>Survey Number</label>
								<input {...register("survey_number")} type="text" placeholder="Enter Value" />
							</div>
							<div className="form-field">
								<label>Special Feature</label>
								<input {...register("special_feature")} type="text" placeholder="Enter Value" />
							</div>
							<div className="form-field">
								<label>Type of Land <span className="red">*</span></label>
								<Controller
									name="category_fk"
									control={control}
									rules={{ required: true }}
									render={({ field }) => (
										<Select
											{...field}
											classNamePrefix="react-select"
											options={typeOptions}
											placeholder="Select Type"
											isSearchable
											isClearable
											value={field.value}
											onChange={(opt) => {
												field.onChange(opt);
											}}
										/>
									)}
								/>
								{errors.category_fk && (
									<span className="red">Required</span>
								)}
							</div>
							<div className="form-field">
								<label>Sub Category of Land <span className="red">*</span></label>
								<Controller
									name="id"
									control={control}
									rules={{ required: true }}
									render={({ field }) => (
										<Select
											{...field}
											classNamePrefix="react-select"
											options={subCategoryOptions}
											placeholder="Select Sub Category"
											isSearchable
											isClearable
											value={field.value}
											onChange={(opt) => field.onChange(opt)}
										/>
									)}
								/>
								{errors.id && (
									<span className="red">Required</span>
								)}
							</div>
							<div className="form-field">
								<label>Acquired Area (Ha) <span className="red">*</span></label>
								<input {...register("area_acquired", {required: true})} type="text" placeholder="Enter Value" />
								{errors.area_acquired && (
									<span className="red">Required</span>
								)}
							</div>
							<div className="form-field">
								<label>Taluka <span className="red">*</span></label>

								<Controller
									name="taluka"
									control={control}
									render={({ field }) => (
										<Select
											options={talukaOptions}
											classNamePrefix="react-select"
											isSearchable
											placeholder="Select Taluka"
											value={talukaOptions.find(t => t.value === field.value) || null}
											onChange={(selected) => {
												const newVal = selected?.value || "";
												const prevVal = getValues("taluka");

												field.onChange(newVal);

												// reset ONLY if user changed
												if (prevVal !== newVal) {
													setValue("village", "");
													setValue("collector", "");
												}
											}}
										/>
									)}
								/>
							</div>
							<div className="form-field">
								<label>Village <span className="red">*</span></label>

								<Controller
									name="village"
									control={control}
									render={({ field }) => (
										<Select
											options={villageOptions}
											classNamePrefix="react-select"
											isSearchable
											placeholder="Select Village"
											value={villageOptions.find(v => v.value === field.value) || null}
											onChange={(selected) => {
												field.onChange(selected?.value);

												const match = talukaVillageData.find(
													row =>
														row.taluka === getValues("taluka") &&
														row.village === selected?.value
												);

												if (match) {
													setValue("collector", match.collector || "");
												}
											}}
										/>
									)}
								/>
							</div>
							<div className="form-field">
								<label> Dy SLR </label>
								<input {...register("dy_slr")} type="text" placeholder="Enter Value" />
							</div>
							<div className="form-field">
								<label>SDO </label>
								<input {...register("sdo")} type="text" placeholder="Enter Value" />
							</div>
							<div className="form-field">
								<label>Collector </label>
								<input {...register("collector")} type="text" disabled placeholder="Enter Value" />
							</div>
							<div className="form-field">
							  <label>Total Area to be Acquired (Ha) <span className="red">*</span></label>

							  <input
							    type="number"
							    step="0.01"
							    min={watch("area_acquired") || 0}   
							    {...register("area_to_be_acquired", {
							      required: "Required",
							      validate: (value) => {
							        const acquired = watch("area_acquired");

							        if (!acquired || !value) return true;

							        return parseFloat(value) >= parseFloat(acquired)
							          || "Total area must be ≥ Acquired area";
							      }
							    })}
							    placeholder="Enter Value"
							  />

							  {errors?.area_to_be_acquired && (
							    <span className="red">
							      {errors.area_to_be_acquired.message}
							    </span>
							  )}
							</div>
							<div className="form-field">
								<label>Area of Plot (Ha) </label>
								<input {...register("area_of_plot")} type="number" placeholder="Enter Value" />
							</div>
							<div className="form-field">
								<label>Latitude </label>
								<input {...register("latitude")} type="text" placeholder="Enter Value" />
							</div>
							<div className="form-field">
								<label>Longitude </label>
								<input {...register("longitude")} type="text" placeholder="Enter Value" />
							</div>
							<div className="form-field">
								<label>Proposal submission Date to collector </label>
								<input {...register("proposal_submission_date_to_collector")} type="date" placeholder="Enter Value" />
							</div>
							<div className="form-field rupee-field">
								<label>JM Fee Amount </label>
								<input {...register("jm_fee_amount")} type="number" placeholder="Enter Value" />
							</div>
							<div className="form-field">
							  <label>Chainage From <span className="red">*</span></label>

							  <input
							    {...register("chainage_from", {
							      required: "Required",
							      pattern: {
							        value: /^[0-9]{1,10}(\.[0-9]+)?$/,   // ✅ FIXED
							        message: "Only numbers allowed (max 10 digits, decimals allowed)"
							      }
							    })}
							    type="text"
							    placeholder="Enter Value"
							  />

							  {errors.chainage_from && (
							    <span className="red">{errors.chainage_from.message}</span>
							  )}
							</div>

							<div className="form-field">
							  <label>Chainage To <span className="red">*</span></label>

							  <input
							    {...register("chainage_to", {
							      required: "Required",
							      pattern: {
							        value: /^[0-9]{1,10}(\.[0-9]+)?$/,   // ✅ FIXED
							        message: "Only numbers allowed (max 10 digits, decimals allowed)"
							      }
							    })}
							    type="text"
							    placeholder="Enter Value"
							  />

							  {errors.chainage_to && (
							    <span className="red">{errors.chainage_to.message}</span>
							  )}
							</div>
							<div className="form-field">
								<label>JM Fee Letter received Date </label>
								<input {...register("jm_fee_letter_received_date")} type="date" placeholder="Enter Value" />
							</div>
							<div className="form-field">
								<label>JM Fee Paid Date </label>
								<input {...register("jm_fee_paid_date")} type="date" placeholder="Enter Value" />
							</div>
							<div className="form-field">
								<label>JM Start Date </label>
								<input {...register("jm_start_date")} type="date" placeholder="Enter Value" />
							</div>
							<div className="form-field">
								<label>JM Completion Date </label>
								<input {...register("jm_completion_date")} type="date" placeholder="Enter Value" />
							</div>
							<div className="form-field">
								<label>JM Sheet Date to SDO </label>
								<input {...register("jm_sheet_date_to_sdo")} type="date" placeholder="Enter Value" />
							</div>
						</div>

						<div className="form-row d-flex justify-content-center align-items-center" style={{ gap: "150px" }}>

							<div>
								<h3>JM Approval</h3>
							</div>

							<div className="d-flex gap-3">
								<label>
									<input
										type="radio"
										value="accept"
										{...register("jm_approval")}
									/>
									Accept
								</label>

								<label>
									<input
										type="radio"
										value="reject"
										{...register("jm_approval")}
									/>
									Reject
								</label>
							</div>

						</div>

						<div className="form-row w-100">
							<div className="form-field flex-100">
								<label>JM Remarks</label>
								<textarea
									maxLength={500}
									{...register("jm_remarks")}
									className="form-control"
								/>

								<div style={{ fontSize: "12px", textAlign: "right", color: jmRemarks.length > 480 ? "red" : "#666" }}>
									{jmRemarks.length}/500
								</div>
							</div>
						</div>

						<div className="form-row">

							{jmApproval === "accept" && (
								<div className="jm-approved-section w-100">
									<h3 className="d-flex align-center justify-content-center mt-1 mb-1 w-100">Private Land Details</h3>

									<div className="form-row">
										<div className="d-flex w-100 align-center justify-content-center">
											<div className="w-100 mb-1">
												<div className="d-flex justify-content-center gap-20 w-100">
													<label>
														<input
															type="radio"
															value="Private IRA"
															{...register("private_land_process")}
														/>
														Private (Indian Railway Act)
													</label>

													<label>
														<input
															type="radio"
															value="Private DPM"
															{...register("private_land_process")}
														/>
														Private - IRA & DPM
													</label>
												</div>
											</div>
										</div>
									</div>

									{privateLandProcess === "Private IRA" && (
										<>
											<div className="form-row">
												<div className="form-field">
													<label>Collector</label>
													<input
														type="text"
														{...register("private_ira_collector")}
														placeholder="Enter Value"
													/>
												</div>
											</div>
											<h6 className="d-flex justify-content-center mt-1 mb-2">Declaration of Special Railway project</h6>

											<div className="form-row">
												<div className="form-field">
													<label>Submission of Proposal to GM.(date)</label>
													<input
														type="date"
														{...register("submission_of_proposal_to_GM")}
													/>
												</div>
												<div className="form-field">
													<label>Approval of GM</label>
													<input
														type="date"
														{...register("approval_of_GM")}
													/>
												</div>
												<div className="form-field">
													<label>Draft Letter to CE/Con for Approval</label>
													<input
														type="date"
														{...register("draft_letter_to_con_for_approval_rp")}
													/>
												</div>
												<div className="form-field">
													<label>Date of Approval of CE/Construction</label>
													<input
														type="date"
														{...register("draft_letter_to_con_for_approval_rp")}
													/>
												</div>
												<div className="form-field">
													<label>Date of Uploading of Gazette notification</label>
													<input
														type="date"
														{...register("date_of_uploading_of_gazette_notification_rp")}
													/>
												</div>
												<div className="form-field">
													<label>Publication in gazette</label>
													<input
														type="date"
														{...register("publication_in_gazette_rp")}
													/>
												</div>
											</div>

											<h6 className="d-flex justify-content-center mt-1 mb-2">Nomination of competent Authority</h6>

											<div className="form-row">
												<div className="form-field">
													<label>Date of Proposal to DC for nomination</label>
													<input
														type="date"
														{...register("date_of_proposal_to_DC_for_nomination")}
													/>
												</div>
												<div className="form-field">
													<label>Date of Nomination of competent Authority</label>
													<input
														type="date"
														{...register("date_of_nomination_of_competenta_authority")}
													/>
												</div>
												<div className="form-field">
													<label>Draft Letter to CE/Con for Approval</label>
													<input
														type="date"
														{...register("draft_letter_to_con_for_approval_ca")}
													/>
												</div>
												<div className="form-field">
													<label>Date of Approval of CE/Construction</label>
													<input
														type="date"
														{...register("date_of_approval_of_construction_ca")}
													/>
												</div>
												<div className="form-field">
													<label>Date of Uploading of Gazette notification</label>
													<input
														type="date"
														{...register("date_of_uploading_of_gazette_notification_ca")}
													/>
												</div>
												<div className="form-field">
													<label>Publication in gazette</label>
													<input
														type="date"
														{...register("publication_in_gazette_ca")}
													/>
												</div>

											</div>

											<h6 className="d-flex justify-content-center mt-1 mb-2">Publication of notification under 20 A</h6>

											<div className="form-row">
												<div className="form-field">
													<label>Date of Submission of draft notification to CALA</label>
													<input
														type="date"
														{...register("date_of_submission_of_draft_notification_to_CALA")}
													/>
												</div>
												<div className="form-field">
													<label>Approval of CALA</label>
													<input
														type="date"
														{...register("approval_of_CALA_20a")}
													/>
												</div>
												<div className="form-field">
													<label>Draft Letter to CE/Con for Approval</label>
													<input
														type="date"
														{...register("draft_letter_to_con_for_approval_20a")}
													/>
												</div>
												<div className="form-field">
													<label>Date of Approval of CE/Construction</label>
													<input
														type="date"
														{...register("date_of_approval_of_construction_20a")}
													/>
												</div>
												<div className="form-field">
													<label>Date of Uploading of Gazette notification</label>
													<input
														type="date"
														{...register("date_of_uploading_of_gazette_notification_20a")}
													/>
												</div>
												<div className="form-field">
													<label>Publication in gazette</label>
													<input
														type="date"
														{...register("publication_in_gazette_20a")}
													/>
												</div>
												<div className="form-field">
													<label>Publication in 2 Local Newspapers</label>
													<input
														type="date"
														{...register("publication_in_2_local_news_papers_20a")}
													/>
												</div>
												<div className="form-field">
													<label>Pasting of notification in villages</label>
													<input
														type="date"
														{...register("pasting_of_notification_in_villages_20a")}
													/>
												</div>

											</div>

											<h6 className="d-flex justify-content-center mt-1 mb-2">Grievances Redressal</h6>

											<div className="form-row">
												<div className="form-field">
													<label>Receipt of Grievances</label>
													<input
														type="date"
														{...register("receipt_of_grievances")}
													/>
												</div>
												<div className="form-field">
													<label>Disposal of Grievances</label>
													<input
														type="date"
														{...register("disposal_of_grievances")}
													/>
												</div>

											</div>

											<div className="d-flex align-center justify-content-center w-100 mb-1 mt-1">
												<NavLink
													to="/updateforms/issues/issuesform"
													className="btn btn-primary"
												>
													Raise An Issue
												</NavLink>
											</div>

											<h6 className="d-flex justify-content-center mt-1 mb-2">Acquisition notice under 20E</h6>

											<div className="form-row">
												<div className="form-field">
													<label>Date of Submission of draft notification to CALA</label>
													<input
														type="date"
														{...register("date_of_submission_of_draft_notification_to_CALA_20e")}
													/>
												</div>
												<div className="form-field">
													<label>Approval of CALA</label>
													<input
														type="date"
														{...register("approval_of_CALA_20e")}
													/>
												</div>
												<div className="form-field">
													<label>Draft Letter to CE/Con for Approval</label>
													<input
														type="date"
														{...register("draft_letter_to_con_for_approval_20e")}
													/>
												</div>
												<div className="form-field">
													<label>Date of Approval of CE/Construction</label>
													<input
														type="date"
														{...register("date_of_approval_of_construction_20e")}
													/>
												</div>
												<div className="form-field">
													<label>Date of Uploading of Gazette notification</label>
													<input
														type="date"
														{...register("date_of_uploading_of_gazette_notification_20e")}
													/>
												</div>
												<div className="form-field">
													<label>Publication in gazette</label>
													<input
														type="date"
														{...register("publication_in_gazette_20e")}
													/>
												</div>
												<div className="form-field">
													<label>Publication of notice in 2 Local News papers</label>
													<input
														type="date"
														{...register("publication_of_notice_in_2_local_news_papers_20e")}
													/>
												</div>

											</div>

											<h6 className="d-flex justify-content-center mt-1 mb-2">Acquisition notice under 20F</h6>

											<div className="form-row">
												<div className="form-field">
													<label>Date of Submission of draft notification to CALA</label>
													<input
														type="date"
														{...register("date_of_submission_of_draft_notification_to_CALA_20f")}
													/>
												</div>
												<div className="form-field">
													<label>Approval of CALA</label>
													<input
														type="date"
														{...register("approval_of_CALA_20f")}
													/>
												</div>
												<div className="form-field">
													<label>Draft Letter to CE/Con for Approval</label>
													<input
														type="date"
														{...register("draft_letter_to_con_for_approval_20f")}
													/>
												</div>
												<div className="form-field">
													<label>Date of Approval of CE/Construction</label>
													<input
														type="date"
														{...register("date_of_approval_of_construction_20f")}
													/>
												</div>
												<div className="form-field">
													<label>Date of Uploading of Gazette notification</label>
													<input
														type="date"
														{...register("date_of_uploading_of_gazette_notification_20f")}
													/>
												</div>
												<div className="form-field">
													<label>Publication in gazette</label>
													<input
														type="date"
														{...register("publication_in_gazette_20f")}
													/>
												</div>
												<div className="form-field">
													<label>Publication of notice in 2 Local News papers</label>
													<input
														type="date"
														{...register("publication_of_notice_in_2_local_news_papers_20f")}
													/>
												</div>

											</div>

										</>
									)}

									{privateLandProcess === "Private DPM" && (
									  <>
									    <div className="form-row">

									      <div className="form-field">
									        <label>Name of Owner</label>
									        <input type="text" {...register("name_of_the_owner")} />
									      </div>

									      <div className="form-field rupee-field">
									        <label>Basic Rate</label>
									        {/* ✅ FIXED */}
									        <input type="number" {...register("basic_rate")} />
									      </div>

									      <div className="form-field">
									        <label>Agriculture tree nos</label>
									        <input type="number" {...register("agriculture_tree_nos")} />
									      </div>

									      <div className="form-field rupee-field">
									        <label>Agriculture tree rate</label>
									        {/* ✅ FIXED */}
									        <input type="number" {...register("agriculture_tree_rate")} />
									      </div>

									      <div className="form-field">
									        <label>Forest tree nos</label>
									        <input type="number" {...register("forest_tree_nos")} />
									      </div>

									      <div className="form-field rupee-field">
									        <label>Forest tree rate</label>
									        <input type="number" {...register("forest_tree_rate")} />
									      </div>

									      <div className="form-field">
									        <label>Consent from Owner</label>
									        <input type="date" {...register("consent_from_owner")} />
									      </div>

									      <div className="form-field">
									        <label>Legal Search Report</label>
									        <input type="date" {...register("legal_search_report")} />
									      </div>

									      <div className="form-field">
									        <label>Date of Registration</label>
									        <input type="date" {...register("date_of_registration")} />
									      </div>

									      <div className="form-field">
									        <label>Date of Possession</label>
									        <input type="date" {...register("date_of_possession")} />
									      </div>

									      <div className="form-field">
									        <label>Forest Tree Survey</label>
									        <input type="date" {...register("forest_tree_survey")} />
									      </div>

									      <div className="form-field">
									        <label>Forest Tree Valuation</label>
									        <input type="date" {...register("forest_tree_valuation")} />
									      </div>

									      <div className="form-field">
									        <label>Horticulture Tree Survey</label>
									        <input type="date" {...register("horticulture_tree_survey")} />
									      </div>

									      <div className="form-field">
									        <label>Horticulture Tree Valuation</label>
									        <input type="date" {...register("horticulture_tree_valuation")} />
									      </div>

									      <div className="form-field">
									        <label>Structure Survey</label>
									        <input type="date" {...register("structure_survey")} />
									      </div>

									      <div className="form-field">
									        <label>Structure Valuation</label>
									        <input type="date" {...register("structure_valuation")} />
									      </div>

									      <div className="form-field">
									        <label>Borewell Survey</label>
									        <input type="date" {...register("borewell_survey")} />
									      </div>

									      <div className="form-field">
									        <label>Borewell Valuation</label>
									        <input type="date" {...register("borewell_valuation")} />
									      </div>

									      <div className="form-field">
									        <label>Date of RFP to ADTP</label>
									        <input type="date" {...register("date_of_rfp_to_adtp")} />
									      </div>

									      <div className="form-field">
									        <label>Date of Rate Fixation of Land</label>
									        <input type="date" {...register("date_of_rate_fixation_of_land")} />
									      </div>

									      <div className="form-field">
									        <label>SDO demand for payment</label>
									        <input type="date" {...register("sdo_demand_for_payment")} />
									      </div>

									      <div className="form-field">
									        <label>Date of Approval for Payment</label>
									        <input type="date" {...register("date_of_approval_for_payment")} />
									      </div>

									      <div className="form-field rupee-field">
									        <label>Payment Amount</label>
									        <input type="number" {...register("payment_amount")} />
									      </div>

									      <div className="form-field">
									        <label>Payment Date</label>
									        <input type="date" {...register("private_payment_date")} />
									      </div>

									      <div className="form-field">
									        <label>100 Percent Solatium</label>
									        <input type="number" {...register("hundred_percent_Solatium")} />
									      </div>

									      <div className="form-field">
									        <label>Extra 25 Percent</label>
									        <input type="number" {...register("extra_25_percent")} />
									      </div>

									      <div className="form-field">
									        <label>Land Compensation</label>
									        <input type="number" {...register("land_compensation")} />
									      </div>

									      <div className="form-field">
									        <label>Agriculture Tree Compensation</label>
									        <input type="number" {...register("agriculture_tree_compensation")} />
									      </div>

									      <div className="form-field">
									        <label>Total Rate Divide M2</label>
									        <input type="number" {...register("total_rate_divide_m2")} />
									      </div>

									      <div className="form-field">
									        <label>Forest Tree Compensation</label>
									        <input type="number" {...register("forest_tree_compensation")} />
									      </div>

									      <div className="form-field">
									        <label>Structure Compensation</label>
									        <input type="number" {...register("structure_compensation")} />
									      </div>

									      <div className="form-field">
									        <label>Borewell Compensation</label>
									        <input type="number" {...register("borewell_compensation")} />
									      </div>

									      <div className="form-field">
									        <label>Total Compensation</label>
									        <input type="number" {...register("total_compensation")} />
									      </div>

									    </div>
									  </>
									)}
								</div>
							)}
						</div>

						<div className="row mt-1 mb-2">
							<h3 className="mb-1 d-flex align-center justify-content-center">Attachments</h3>

							<div className="table-responsive dataTable ">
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
															name={`attachments.${index}.la_file_typess`}
															control={control}
															render={({ field }) => (
																<Select
																	{...field}
																	classNamePrefix="react-select"
																	options={fileTypeOptions}
																	placeholder="Select File Type"
																	isSearchable
																	isClearable
																	value={field.value}
																	onChange={(opt) => field.onChange(opt)}
																/>
															)}
														/>

													</td>
													<td>
														<input
															type="text"
															{...register(`attachments.${index}.laDocumentNames`)}
															className="form-control"
															placeholder="File Name"
														/>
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
																{...register(`attachments.${index}.laFiles`)}
																className={styles["file-upload-input"]}
															/>
															{(
																watch(`attachments.${index}.laFiles`)?.[0]?.name ||
																watch(`attachments.${index}.laDocumentFileNames`)
															) && (
																	<p style={{ marginTop: "6px", fontSize: "0.9rem", color: "#475569" }}>
																		{watch(`attachments.${index}.laFiles`)?.[0]?.name ||
																			watch(`attachments.${index}.laDocumentFileNames`)}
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
															<MdOutlineDeleteSweep
																size="26"
															/>
														</button>
													</td>
												</tr>
											))
										) : (
											<tr>
												<td colSpan="4" className="text-center text-muted">
													No completion cost rows added yet.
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
										appendAttachments({ la_file_typess: null, laDocumentNames: "", laFiles: "" })
									}
								>
									<BiListPlus
										size="24"
									/>
								</button>
							</div>
						</div>

						<div className="form-row w-100">
							<div className="form-field flex-100">
								<label>Remarks</label>
								<textarea
									maxLength={1000}
									type="text"
									{...register("remarks")}
									className="form-control"
								>
								</textarea>
								<div style={{ fontSize: "12px", textAlign: "right", color: remarks.length > 980 ? "red" : "#666" }}>
									{remarks.length}/1000
								</div>
							</div>
						</div>



						<div className="form-row w-100">
							<div className="form-field flex-100">
								<label>Issues</label>
								<textarea
									maxLength={1000}
									type="date"
									{...register("issues")}
									className="form-control"
								>
								</textarea>
								<div style={{ fontSize: "12px", textAlign: "right", color: issues.length > 980 ? "red" : "#666" }}>
									{issues.length}/1000
								</div>
							</div>
						</div>

						<div className="form-post-buttons">
							<button type="submit" className="btn btn-primary" disabled={loading}>
								{loading ? "Saving..." : isEdit ? "Update" : "Save"}
							</button>
							<button
								type="button"
								className="btn btn-white"
								onClick={() => navigate(-1)}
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