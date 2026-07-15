import React, { useEffect, useState, useRef } from "react";
import { useForm, Controller, useFieldArray } from "react-hook-form";
import Select from "react-select";
import { useNavigate, useLocation } from "react-router-dom";
import api from "../../../../api/axiosInstance";
import styles from "./ProjectForm.module.css";
import { API_BASE_URL } from "../../../../config";
import { MdOutlineDeleteSweep, MdRailwayAlert } from 'react-icons/md';
import { BiListPlus } from 'react-icons/bi';



function UploadChainageModal({ projectId, API_BASE_URL, isOpen, onClose }) {

	const [file, setFile] = useState(null);
	const [isUploading, setIsUploading] = useState(false);

	if (!isOpen) return null;

	const handleFileChange = (e) => {
		setFile(e.target.files[0]);
	};

	const handleUpload = async (e) => {
		e.preventDefault();

		if (!file) {
			alert("Please select a file");
			return;
		}

		setIsUploading(true); 

		const formData = new FormData();
		formData.append("ProjectChainagesFile", file);
		formData.append("project_id_fk", projectId);

		try {

			const res = await api.post(
				`${API_BASE_URL}/projects/upload-chainages`,
				formData,
				{
					headers: { "Content-Type": "multipart/form-data" },
					withCredentials: true
				}
			);

			const responseData = res.data;

			const msg = responseData.success || responseData.error || Object.values(responseData)[0];

			alert(msg);
			onClose();


		} catch (err) {
			console.error(err);
			alert("Upload failed");
		}
		finally {
			setIsUploading(false);

		}
	};

	return (
		<div className={styles.modalOverlay}>
			<div className={styles.modalBox}>

				<h3>Upload Chainages</h3>

				<form onSubmit={handleUpload}>

					<input
						type="file"
						onChange={handleFileChange}
						accept=".kmz,.xlsx"
						required
					/>

					<div className={styles.modalButtons}>

						<button type="submit"
						 className="btn btn-primary"
						 disabled={isUploading}>
							
							{isUploading ? "Uploading.." : "Upload"}
						</button>

						<button
							type="button"
							className="btn btn-white"
							onClick={onClose}
						>
							Cancel
						</button>

					</div>

				</form>

			</div>
		</div>
	);
}


export default function ProjectForm() {



	const navigate = useNavigate();
	const { state } = useLocation();
	const isEdit = Boolean(state?.project);

	const [projectTypes, setProjectTypes] = useState([]);
	const [railwayZones, setRailwayZones] = useState([]);
	const [yearList, setYearList] = useState([]);
	const [divisions, setDivisions] = useState([]);
	const [sections, setSections] = useState([]);

	const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
	
	const [checkingName, setCheckingName] = useState(false);


	const projectStatusOptions = [
		{ value: "Open", label: "Open" },
		{ value: "Closed", label: "Closed" }
	];

	const projectTypeOptions = projectTypes.map(pt => ({
		value: pt.project_type_id,
		label: pt.project_type_name
	}));

	const railwayZoneOptions = railwayZones.map(zone => ({
		value: zone.railway_id,
		label: zone.railway_id
	}));
	
	const validateProjectName = async (value) => {
	    if (!value || !value.trim()) return true;

	    setCheckingName(true);
	    try {
	        const res = await api.get(`${API_BASE_URL}/projects/api/checkProjectName`, {
	            params: {
	                project_name: value.trim(),
	                excludeId: isEdit ? state.project.project_id : undefined
	            },
	            withCredentials: true
	        });

	        const isDuplicate = typeof res.data === "boolean" ? res.data : res.data?.exists;

	        return isDuplicate ? "A project with this name already exists" : true;
	    } catch (err) {
	        console.error("Error checking project name:", err);
	        return true;
	    } finally {
	        setCheckingName(false);
	    }
	};

	// React Hook Form setup
	const {
		register,
		control,
		handleSubmit,
		setValue,
		getValues,
		formState: { errors },
		watch
	} = useForm({
		shouldFocusError: true,
		mode: "onBlur",
		defaultValues: {
			project_name: "",

			project_status: null,
			project_type_id: null,
			railway_zone: null,
			division_id: null,
			section_id: null,

			plan_head_number: "",
			sanctioned_amount: "",
			sanctioned_commissioning_date: "",

			pink_book_item_numbers: "",
			actual_completion_cost: "",
			actual_completion_date: "",
			benefits: "",
			remarks: "",
			proposed_length: "",


			// Completion Costs table
			completionCosts: [
				{ date: "", estimatedCost: "", revisedDate: "" }
			],

			// Commission Length Chainage table
			commissionedLength: [
				{ fromChainage: "", toChainage: "", commissionedLength: "" }
			],

			pinkBooks: [
				{ financial_year: "", railway: "", pb_item_no: "" }
			],
			
			blockSections: [
	            { section: "", from_chainage: "", to_chainage: "", commissioning_date: "" }
	        ]

		},
	});


	const benefitsValue = watch("benefits") || "";
	const remarksValue = watch("remarks") || "";
	const fromValue = watch("from_chainage");
	
	
//	useEffect(() => {
//		if (fromValue) {
//			setValue("to_chainage", (parseFloat(fromValue) + 0.01).toFixed(2));
//		}
//	}, [fromValue]);

	/*// pink book fiels	
		const { fields: pinkBookFields, append: appendPinkBook, remove: removePinkBook } =
			useFieldArray({
				control,
				name: "pinkBooks",
			});
			*/


	const { fields: costFields, append: appendCost, remove: removeCost, replace } =
		useFieldArray({
			control,
			name: "completionCosts",
		});
		
		const { 
		  fields: blockSectionFields, 
		  append: appendBlockSection, 
		  remove: removeBlockSection,
		  replace: replaceBlockSections 
		} = useFieldArray({ control, name: "blockSections" });

	// Fetch dropdown data from API
	useEffect(() => {
		const fetchDropdowns = async () => {
			try {
				const [
					typesRes,
					zonesRes,
					yearsRes,
					divisionsRes,
					sectionsRes
				] = await Promise.all([
					api.get(`${API_BASE_URL}/projects/api/projectTypes`, { withCredentials: true }),
					api.get(`${API_BASE_URL}/projects/api/railwayZones`, { withCredentials: true }),
					api.get(`${API_BASE_URL}/projects/api/yearList`, { withCredentials: true }),
					api.get(`${API_BASE_URL}/projects/api/divisions`, { withCredentials: true }),
					api.get(`${API_BASE_URL}/projects/api/sections`, { withCredentials: true }),
				]);

				setProjectTypes(typesRes.data);
				setRailwayZones(zonesRes.data);
				setYearList(yearsRes.data);
				setDivisions(divisionsRes.data);
				setSections(sectionsRes.data);

			} catch (err) {
				console.error("Error fetching dropdowns:", err);
				alert("Error fetching dropdowns: " + err.message);
			}
		};

		fetchDropdowns();
	}, []);

useEffect(() => {
  if (isEdit && state?.project) {
    const project = state.project;
	console.log("project.blockSections:", project.blockSections);

    setValue("project_name", project.project_name ?? "");
    setValue("plan_head_number", project.plan_head_number ?? "");
    setValue("sanctioned_amount", project.sanctioned_amount ?? "");
    setValue("sanctioned_commissioning_date", project.sanctioned_commissioning_date ?? "");
    setValue("actual_completion_cost", project.actual_completion_cost ?? "");
    setValue("actual_completion_date", project.actual_completion_date ?? "");
    setValue("benefits", project.benefits ?? "");
    setValue("remarks", project.remarks ?? "");
    setValue("project_status", project.project_status ?? null);
    setValue("project_type_id", project.project_type_id_fk ?? null);
    setValue("railway_zone", project.railway_zone ?? null);
    setValue("division_id", project.division_id ?? null);
    setValue("section_id", project.section_id ?? null);
    setValue("sanctioned_year", project.sanctioned_year ?? null);
    setValue("proposed_length", project.proposed_length ?? null);
    setValue("structure_details", project.structure_details ?? null);
    setValue("from_chainage", project.from_chainage ?? null);
    setValue("to_chainage", project.to_chainage ?? null);
    setValue("pb_item_number", project.pb_item_number ?? null);

    // Completion Costs
    const costs = project.completionCosts;
    if (Array.isArray(costs) && costs.length > 0) {
      replace(
        costs.map(c => ({
          date: c.completion_date ? c.completion_date.split("T")[0] : "",
          estimatedCost: c.estimated_completion_cost || "",
          revisedDate: c.revised_completion_date ? c.revised_completion_date.split("T")[0] : ""
        }))
      );
    }
	
	const sections = project.blockSections;
	   if (Array.isArray(sections) && sections.length > 0) {
	     replaceBlockSections(sections.map(b => ({
	       section: b.section || "",
	       from_chainage: b.from_chainage || "",
	       to_chainage: b.to_chainage || "",
	       commissioning_date: b.commissioning_date ? b.commissioning_date.split("T")[0] : ""
	     })));
	   } else {
	     // fallback: at least one empty row in edit mode too
	     replaceBlockSections([{ section: "", from_chainage: "", to_chainage: "", commissioning_date: "" }]);
	   }
	 }
}, [isEdit, state, setValue, replace]);


	const fetchDivisions = async (railwayZone) => {

		const res = await api.post(
			`${API_BASE_URL}/projects/api/get-divisions`,
			null,
			{
				params: { railwayZone },
				withCredentials: true
			}
		);
		setDivisions(res.data.divisionsList);
	};

	const selectedZone = watch("railway_zone");

	useEffect(() => {
		if (!selectedZone) return;

		fetchDivisions(selectedZone);

	}, [selectedZone]);







	const onSubmit = async (formData) => {
		try {

			const payload = {

				project_id: isEdit ? state.project.project_id : undefined,

				project_name: formData.project_name || null,
				plan_head_number: formData.plan_head_number || null,
				project_status: formData.project_status || null,
				project_type_id: formData.project_type_id || null,
				railway_zone: formData.railway_zone || null,
				pb_item_number: formData.pb_item_number || null,


				sanctioned_year: formData.sanctioned_year || null,

				sanctioned_amount: formData.sanctioned_amount
					? Number(formData.sanctioned_amount)
					: null,

				sanctioned_commissioning_date:
					formData.sanctioned_commissioning_date || null,

				actual_completion_cost: formData.actual_completion_cost
					? Number(formData.actual_completion_cost)
					: null,

				actual_completion_date:
					formData.actual_completion_date || null,

				benefits: formData.benefits || null,
				remarks: formData.remarks || null,

				division_id: formData.division_id || null,
				section_id: formData.section_id || null,
				from_chainage: formData.from_chainage ? Number(formData.from_chainage) : null,
				to_chainage: formData.to_chainage ? Number(formData.to_chainage) : null,
				proposed_length: formData.proposed_length || null,

				block_section_names: (formData.blockSections || []).map(b => b.section || null),
				block_from_chainages: (formData.blockSections || []).map(b => b.from_chainage?.toString() || null),
				block_to_chainages: (formData.blockSections || []).map(b => b.to_chainage?.toString() || null),
				block_commissioning_dates: (formData.blockSections || []).map(b => b.commissioning_date || null),

				completion_dates: (formData.completionCosts || []).map(
					c => c.date || null
				),

				estimated_completion_costs: (formData.completionCosts || []).map(
					c => c.estimatedCost ? Number(c.estimatedCost) : null
				),

				revised_completion_dates: (formData.completionCosts || []).map(
					c => c.revisedDate || null
				),

				/* ✅ Pink Book → Convert to ARRAYS */
				financial_years: (formData.pinkBooks || []).map(
					p => p.financial_year || null
				),

				railways: (formData.pinkBooks || []).map(
					p => p.railway || null
				),

				pink_book_item_numbers: (formData.pinkBooks || []).map(
					p => p.pb_item_no || null
				),
			};

			console.log("FINAL PAYLOAD:", payload);

			let response;

			if (isEdit) {
				response = await api.put(
					`${API_BASE_URL}/projects/api/updateProject/${state.project.project_id}`,
					payload,
					{ headers: { "Content-Type": "application/json" }, withCredentials: true }
				);
			} else {
				response = await api.post(
					`${API_BASE_URL}/projects/api/addProject`,
					payload,
					{ headers: { "Content-Type": "application/json" }, withCredentials: true }
				);
			}

			if (response.status === 200) {

				if (isEdit) {
					alert("Project updated Successfully.");
				}
				else {
					alert("Project Added Successfully.");
				}
				navigate("/updateforms/project");
			}
			else {
				alert("failed to add or update!");
			}


		} catch (err) {

			console.error(err);

			let errorMsg = "Error saving project.";

			if (err.response?.data?.message) {
				errorMsg = err.response.data.message;
			}

			alert(errorMsg);
		}
	};
	
	
	
	const handleSampleKMZDownload = () => {

		const fileUrl = `${API_BASE_URL}/files/Template-upload/Chainage_wise_Coordinates_Template.xlsx`;
		const fileName = "Chainage_wise_Coordinates_Template.xlsx";

		const link = document.createElement("a");
		link.href = fileUrl;
		link.setAttribute("download", fileName);
		document.body.appendChild(link);
		link.click();
		link.remove();

	};


	return (
		<div className={`${styles.container} container-padding`}>
			<div className="card">
				<div className="formHeading">
					<h2 className="center-align ps-relative">
						{isEdit ? "Edit Project" : "Add Project"}
					</h2>
				</div>
				<div className="innerPage">
					<form onSubmit={handleSubmit(onSubmit)} encType="multipart/form-data">

						<div className="form-row">
							{/* Project Name */}
							<div className="form-field">
								<label>Project Name <span className="red">*</span></label>
								<input
									{...register("project_name", {
										required: "Project Name is required",
										validate: validateProjectName
									})}
									type="text"
									placeholder="Enter Value"
								/>
								{checkingName && <span className={styles.checkingText}>Checking name…</span>}
								{errors.project_name && <span className="red">{errors.project_name.message}</span>}
							</div>

							{/* Project Status */}
							<div className="form-field">
								<label>Project Status <span className="red">*</span></label>
								<Controller
									name="project_status"
									control={control}
									rules={{ required: "Project Status is required" }}
									render={({ field }) => (
										<Select
											{...field}
											inputRef={field.ref}
											classNamePrefix="react-select"
											options={projectStatusOptions}
											placeholder="Select"
											isSearchable
											value={projectStatusOptions.find(o => o.value === field.value) || null}
											onChange={o => field.onChange(o?.value)}
										/>
									)}
								/>

								{errors.project_status && (
									<span className="red">{errors.project_status.message}</span>
								)}
							</div>

							{/* Project Type */}
							<div className="form-field">
								<label>Project Type <span className="red">*</span> </label>
								<Controller
									name="project_type_id"
									control={control}
									rules={{ required: "Project Type is required" }}
									render={({ field }) => (
										<Select
											{...field}
											inputRef={field.ref}
											classNamePrefix="react-select"
											options={projectTypeOptions}
											placeholder="Select"
											isSearchable
											value={projectTypeOptions.find(o => o.value === field.value) || null}
											onChange={o => field.onChange(o?.value)}
										/>
									)}
								/>
								{errors.project_type_id && (
									<span className="red">{errors.project_type_id.message}</span>
								)}
							</div>

							<div className="form-field">
								<label>Railway Zone <span className="red">*</span> </label>

								<Controller
									name="railway_zone"
									control={control}
									rules={{ required: "Railway Zone is required" }}
									render={({ field }) => (
										<Select
											{...field}
											inputRef={field.ref}
											classNamePrefix="react-select"
											options={railwayZoneOptions}
											placeholder="Select"
											isSearchable
											value={railwayZoneOptions.find(o => o.value === field.value) || null}
											onChange={o => field.onChange(o?.value)}
										/>
									)}
								/>

								{errors.railway_zone && (
									<span className="red">{errors.railway_zone.message}</span>
								)}
							</div>

							{/* Plan Head Number */}
							<div className="form-field">
								<label>Plan Head Number <span className="red">*</span> </label>
								<input
									{...register("plan_head_number", {
										required: "Plan Head Number is required"
									})}
									type="text"
								/>

								{errors.plan_head_number && (
									<span className="red">{errors.plan_head_number.message}</span>
								)}
							</div>

							<div className="form-field">
								<label>Sanctioned Year <span className="red">*</span></label>

								<Controller
									name="sanctioned_year"
									control={control}
									rules={{ required: "Sanctioned Year is required" }}
									render={({ field }) => {

										const options = yearList.map(y => ({
											value: y.financial_year,
											label: y.financial_year
										}));

										return (
											<Select
												{...field}
												inputRef={field.ref}
												classNamePrefix="react-select"
												options={options}
												placeholder="Select"
												isSearchable
												value={options.find(o => o.value === field.value) || null}
												onChange={o => field.onChange(o ? o.value : null)}
											/>
										);
									}}
								/>

								{errors.sanctioned_year && (
									<span className="red">{errors.sanctioned_year.message}</span>
								)}
							</div>

							<div className="form-field">
								<label>Sanctioned Amount <span className="red">*</span></label>

								<input
									type="number"
									placeholder="Enter Value"
									{...register("sanctioned_amount", {
										required: "Sanctioned Amount is required"
									})}
								/>

								{errors.sanctioned_amount && (
									<span className="red">{errors.sanctioned_amount.message}</span>
								)}
							</div>

							<div className="form-field">
								<label>Sanctioned Commissioning Date <span className="red">*</span></label>

								<input
									type="date"
									{...register("sanctioned_commissioning_date", {
										required: "Commissioning Date is required"
									})}
								/>

								{errors.sanctioned_commissioning_date && (
									<span className="red">
										{errors.sanctioned_commissioning_date.message}
									</span>
								)}
							</div>


							<div className="form-field">
							    <label>From Chainage</label>
							    <input
							        {...register("from_chainage")}
							        type="number"
							        step="0.01"
							        placeholder="Enter From Chainage"
							    />
							</div>

							<div className="form-field">
							    <label>To Chainage</label>
							    <input
							        {...register("to_chainage")}
							        type="number"
							        step="0.01"
							        placeholder="Enter To Chainage"
							    />
							</div>

							{/* PB Item No */}
							<div className="form-field">
								<label>PB Item No </label>
								<input {...register("pb_item_number")} type="text" placeholder="Enter Value" />
							</div>

							{/* Actual Completion Cost */}
							<div className="form-field">
								<label>Actual Completion Cost </label>
								<input {...register("actual_completion_cost")} type="text" placeholder="Enter Value" />
							</div>


							{/* Actual Completion Date */}
							<div className="form-field">
								<label>Actual Completion Date</label>
								<input
									{...register("actual_completion_date")}
									type="date"
									placeholder="Select Date"
								/>
							</div>

							{/* Proposed Length */}
							<div className="form-field">
								<label>Proposed Length (km)</label>
								<input
									{...register("proposed_length")}
									type="text"
									placeholder="Enter Proposed Length"
								/>
							</div>


						</div>

						<div>

							{/* Benefits */}
							<div className="form-field">
								<label>Benefits</label>
								<textarea
									{...register("benefits")}
									maxLength={1000}
									placeholder="Enter Benefits"
								/>
								<div className="char-counter"> {benefitsValue.length}/1000</div>
							</div>

							{/* Remarks */}
							<div className="form-field">
								<label>Remarks</label>
								<textarea
									{...register("remarks")}
									maxLength={1000}
									placeholder="Enter Remarks"
								/>
								<div className="char-counter"> {remarksValue.length}/1000</div>
							</div>
						</div>

						{/* Commissioned Length */}

						<div className="row mt-1 mb-2">
						  <h3 className="mb-1 d-flex align-center justify-content-center">Block Section Details</h3>
						  <div className="table-responsive dataTable">
						    <table className="table table-bordered align-middle">
						      <thead className="table-light">
						        <tr>
						          <th style={{ width: "40%" }}>Block Section Name</th>
						          <th style={{ width: "25%" }}>From Chainage (m)</th>
						          <th style={{ width: "25%" }}>To Chainage (m)</th>
						          <th style={{ width: "10%" }}>Action</th>
						        </tr>
						      </thead>
						      <tbody>
						        {blockSectionFields.length > 0 ? (
						          blockSectionFields.map((item, index) => (
						            <tr key={item.id}>
						              <td>
									  <Controller
									    name={`blockSections.${index}.section`}
									    control={control}
									    render={({ field }) => (
									      <Select
									        {...field}
									        classNamePrefix="react-select"
									        options={sections.map(s => ({ value: s.section_name, label: s.section_name }))}
									        placeholder="Select Section"
									        value={sections.map(s => ({ value: s.section_name, label: s.section_name }))
									          .find(o => o.value === field.value) || null}
									        onChange={o => field.onChange(o?.value)}
									        styles={{
									          container: base => ({ ...base, width: "100%" }),
									          control: base => ({
									            ...base,
									            background: "transparent",
									            border: "none",
									            borderBottom: "1px solid #ccc",
									            borderRadius: 0,
									            boxShadow: "none",
									            minHeight: "32px",
									          }),
									          valueContainer: base => ({ ...base, padding: "0" }),
									          indicatorSeparator: () => ({ display: "none" }),
									          menu: base => ({ ...base, zIndex: 9999 }),
									        }}
									      />
									    )}
									  />
						              </td>
									  <td>
									    <input
									      type="number"
									      step="0.01"
									      {...register(`blockSections.${index}.from_chainage`)}
									      placeholder="From"
									      style={{ width: "100%", border: "none", borderBottom: "1px solid #ccc", outline: "none", padding: "4px 0", background: "transparent" }}
									    />
									  </td>
									  <td>
									    <input
									      type="number"
									      step="0.01"
									      {...register(`blockSections.${index}.to_chainage`)}
									      placeholder="To"
									      style={{ width: "100%", border: "none", borderBottom: "1px solid #ccc", outline: "none", padding: "4px 0", background: "transparent" }}
									    />
									  </td>
						              <td className="text-center d-flex align-center justify-content-center">
						                <button
						                  type="button"
						                  className="btn btn-outline-danger"
						                  onClick={() => removeBlockSection(index)}
						                >
						                  <MdOutlineDeleteSweep size="26" />
						                </button>
						              </td>
						            </tr>
						          ))
						        ) : (
						          <tr>
						            <td colSpan="4" className="text-center text-muted">
						              No block section rows added yet.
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
						      onClick={() => appendBlockSection({ section: "", from_chainage: "", to_chainage: "", commissioning_date: "" })}
						    >
						      <BiListPlus size="24" />
						    </button>
						  </div>
						</div>

						{/* Completion Costs Table */}
						<div className="row mt-1 mb-2">
							<h3 className="mb-1 d-flex align-center justify-content-center">Completion Costs</h3>
							<div className="table-responsive dataTable">
								<table className="table table-bordered align-middle">
									<thead className="table-light">
										<tr>
											<th style={{ width: "25%" }}>Date</th>
											<th style={{ width: "35%" }}>Estimated Completion Cost</th>
											<th style={{ width: "25%" }}>Revised Completion Date</th>
											<th style={{ width: "15%" }}>Action</th>
										</tr>
									</thead>
									<tbody>
										{costFields.length > 0 ? (
											costFields.map((item, index) => (
												<tr key={item.id}>
													<td><input type="date" {...register(`completionCosts.${index}.date`)} className="form-control" /></td>
													<td><input type="text" {...register(`completionCosts.${index}.estimatedCost`)} className="form-control" placeholder="Estimated Cost" /></td>
													<td><input type="date" {...register(`completionCosts.${index}.revisedDate`)} className="form-control" /></td>
													<td className="text-center d-flex align-center justify-content-center">
														<button type="button" className="btn btn-outline-danger" onClick={() => removeCost(index)}>
															<MdOutlineDeleteSweep size="26" />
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
								<button type="button" className="btn-2 btn-green" onClick={() => appendCost({ date: "", estimatedCost: "", revisedDate: "" })}>
									<BiListPlus size="24" />
								</button>
							</div>
						</div>

						{/*isEdit && (
						    <div className="row mt-2">

						        <h3 className="d-flex justify-content-center">Pink Book Details</h3>

						        <div className={`dataTable ${styles.tableWrapper}`}>
						            <table className="table user-table">
						                <thead>
						                    <tr>
						                        <th>Financial Year</th>
						                        <th>Railway</th>
						                        <th>PB Item No</th>
						                        <th>Action</th>
						                    </tr>
						                </thead>

						                <tbody>

						                    {pinkBookFields.length > 0 ? (
						                        pinkBookFields.map((row, index) => (
						                            <tr key={row.id}>

						                                { Financial Year }
						                                <td>
						                                    <Controller
						                                        name={`pinkBooks.${index}.financial_year`}
						                                        control={control}
						                                        render={({ field }) => (
						                                            <Select
						                                                classNamePrefix="react-select"
						                                                options={yearList.map(y => ({
						                                                    value: y.financial_year,
						                                                    label: y.financial_year
						                                                }))}
						                                                placeholder="Select"
						                                                value={
						                                                    yearList
						                                                        .map(y => ({
						                                                            value: y.financial_year,
						                                                            label: y.financial_year
						                                                        }))
						                                                        .find(o => o.value === field.value) || null
						                                                }
						                                                onChange={o => field.onChange(o?.value)}
						                                                isSearchable
						                                            />
						                                        )}
						                                    />
						                                </td>

						                                { Railway }
						                                <td>
						                                    <select
						                                        {...register(`pinkBooks.${index}.railway`)}
						                                        className="form-control"
						                                    >
						                                        <option value="">Select</option>
						                                        <option value="WR">WR</option>
						                                        <option value="CR">CR</option>
						                                    </select>
						                                </td>

						                                { PB Item }
						                                <td>
						                                    <input
						                                        {...register(`pinkBooks.${index}.pb_item_no`)}
						                                        type="text"
						                                        placeholder="PB Item No"
						                                    />
						                                </td>

						                                { Remove }
						                                <td>
						                                    <button
						                                        type="button"
						                                        className="btn btn-outline-danger"
						                                        onClick={() => removePinkBook(index)}
						                                    >
						                                        Remove
						                                    </button>
						                                </td>

						                            </tr>
						                        ))
						                    ) : (
						                        <tr>
						                            <td colSpan="4" className="text-center text-muted">
						                                No Pink Book rows added.
						                            </td>
						                        </tr>
						                    )}

						                </tbody>
						            </table>
						        </div>

						        { Add Row Button }
						        <div className="d-flex justify-content-center mt-1">
						            <button
						                type="button"
						                className="btn-2 btn-green"
						                onClick={() =>
						                    appendPinkBook({
						                        financial_year: "",
						                        railway: "",
						                        pb_item_no: ""
						                    })
						                }
						            >
						                Add Row
						            </button>
						        </div>

						    </div>
						)*/}
						{/* Form Buttons */}
						<div className={styles.uploadSection}>

							<h5 className={styles.uploadTitle}>
								KMZ file / Chainage-wise Coordinates Upload
							</h5>

							<div className={styles.uploadButtons}>

							<button
								type="button"
								className="btn btn-secondary"
								onClick={handleSampleKMZDownload}
							>
								Download Template
							</button>

								<button
									type="button"
									className="btn btn-primary"
									onClick={() => {
										setIsUploadModalOpen(true);
									}}
								>
									Upload
								</button>

							</div>

						</div>
						<div className="form-post-buttons">
							<button type="submit" className="btn btn-primary">
								{isEdit ? "Update" : "Save"}
							</button>
							<button type="button" className="btn btn-white" onClick={() => navigate(-1)}>Cancel</button>
						</div>
					</form>
				</div>
			</div>

			<UploadChainageModal
				projectId={state?.project?.project_id}
				API_BASE_URL={API_BASE_URL}
				isOpen={isUploadModalOpen}
				onClose={() => setIsUploadModalOpen(false)}
			/>
		</div>


	);

}
