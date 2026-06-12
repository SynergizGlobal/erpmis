import React, { useEffect, useState } from "react";
import Select from "react-select";
import { useForm, Controller, useFieldArray } from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";
import api from "../../../../api/axiosInstance";
import { API_BASE_URL } from "../../../../config";
import { BiListPlus } from 'react-icons/bi';
import styles from "./LandAcquisitionProcessForm.module.css";


export default function LandAcquisitionProcessForm() {
  const { id } = useParams();
  const isEditMode = !!id;
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    control,
    setValue,
    reset,
    formState: { errors, isSubmitting }
  } = useForm({
    defaultValues: {
      privateLands: [{}],
      governmentLands: [{}],
      forestLands: [{}],
    },
  });

  const privateArr = useFieldArray({ control, name: "privateLands" });
  const govtArr = useFieldArray({ control, name: "governmentLands" });
  const forestArr = useFieldArray({ control, name: "forestLands" });

  const [projects, setProjects] = useState([]);
  const [laId, setLaId] = useState("");
  

  const filterRows = (rows) =>
    rows.filter((r) => Object.values(r).some((v) => v));

  useEffect(() => {
    loadProjects();
  }, []);



  const loadProjects = async () => {
    const res = await api.get(`${API_BASE_URL}/land-acquisition/land-acquisition-process`);
    setProjects(
      res.data.projectsList.map((p) => ({
        value: p.project_id,
        label: `${p.project_id} - ${p.project_name}`,
      }))
    );
  };


  
  const loadEdit = async () => {
    if (!id) return;

    try {
      const res = await api.get(
        `${API_BASE_URL}/land-acquisition/get-land-acquisition-process/${id}`
      );

      const data = res.data.LADetails;
	  setLaId(data?.laId || "");
      reset({
        ...data,
        project: projects.find((p) => p.value === data.projectId),
        privateLands: data.privateLands?.length ? data.privateLands : [{}],
        governmentLands: data.governmentLands?.length ? data.governmentLands : [{}],
        forestLands: data.forestLands?.length ? data.forestLands : [{}],
      });

    } catch (err) {
      console.error("API Error:", err);
    }
  };
  
  const handleProjectChange = async (selected) => {
    if (!selected || !selected.value) return;

    try {
      const res = await api.get(
        `${API_BASE_URL}/land-acquisition/ajax/check-project-exists`,
        {
          params: { projectId: selected.value }
        }
      );

      const exists = res.data;

      if (exists === true || exists === "true") {
        alert("Record already exists for this project");

        // ❗ Reset field
        setValue("project", null);
      }

    } catch (err) {
      console.error("Error checking project:", err);
    }
  };
  
  useEffect(() => {
    if (projects.length && id) {
      loadEdit();
    }
  }, [projects, id]);
  
  
  const onSubmit = async (data) => {
    const privateLands = filterRows(data.privateLands);
    const governmentLands = filterRows(data.governmentLands);
    const forestLands = filterRows(data.forestLands);

    if (
      !privateLands.length &&
      !governmentLands.length &&
      !forestLands.length
    ) {
      alert("Enter at least one land record");
      return;
    }
    const formData = new FormData();

    // ===== BASIC FIELDS =====
    formData.append("projectId", data.project?.value);

    formData.append("submissionOfProposalToGM", data.submissionOfProposalToGM);
    formData.append("approvalOfGM", data.approvalOfGM);
    formData.append("draftLetterToConForApprovalRP", data.draftLetterToConForApprovalRP);
    formData.append("dateOfApprovalOfConstructionRP", data.dateOfApprovalOfConstructionRP);
    formData.append("dateOfUploadingOfGazetteNotificationRP", data.dateOfUploadingOfGazetteNotificationRP);
    formData.append("publicationInGazetteRP", data.publicationInGazetteRP);

    formData.append("dateOfProposalToDCForNomination", data.dateOfProposalToDCForNomination);
    formData.append("dateOfNominationOfCompetentAuthority", data.dateOfNominationOfCompetentAuthority);
    formData.append("draftLetterToConForApprovalCA", data.draftLetterToConForApprovalCA);
    formData.append("dateOfApprovalOfConstructionCA", data.dateOfApprovalOfConstructionCA);
    formData.append("dateOfUploadingOfGazetteNotificationCA", data.dateOfUploadingOfGazetteNotificationCA);
    formData.append("publicationInGazetteCA", data.publicationInGazetteCA);

    // ===== ARRAYS (IMPORTANT) =====
    formData.append("privateLandsJson", JSON.stringify(privateLands));
    formData.append("governmentLandsJson", JSON.stringify(governmentLands));
    formData.append("forestLandsJson", JSON.stringify(forestLands));

	try {
	  if (id) {
	    formData.append("id", id);
		formData.append("laId",laId);
	  }

	  const res = await api.post(
	    `${API_BASE_URL}/land-acquisition/save-laProcess-details`,
	    formData
	  );

	  if (res.status === 200) {
	    alert(id ? "Updated Successfully" : "Saved Successfully");
	    navigate("/updateforms/landacquisitionprocess");
	  }

	} catch (e) {
	  console.error(e);
	  alert("Error saving data");
	}
  };

  return (
	<div className={`${styles.container} container-padding`}>
    	<div className="card">  
	  <div className="formHeading">
	  	<h2 className="center-align ps-relative">
	  		{id ? "Update" : "Add"} Land Acquisition Process
	  	</h2>
	  </div>	

	  <div className="innerPage">
      <form onSubmit={handleSubmit(onSubmit)}>

	  <div style={{ width: "600px" }}>
	    <label>Project:</label>

	    <Controller
	      name="project"
	      control={control}
		  rules={{ required: "Project is required" }}
	      render={({ field }) => (
	        <Select
	          {...field}
	          options={projects}
	          placeholder="Select Project"
			  isDisabled={isEditMode}
	          isClearable
	          onChange={(selected) => {
	            field.onChange(selected);
	            handleProjectChange(selected);
	          }}
	        />
	      )}
	    />
		{errors.project && (
		  <span className="red">{errors.project.message}</span>
		)}
	  </div>

        {/* DECLARATION */}
        <h6 className="d-flex justify-content-center mt-1 mb-2">Declaration of Special Railway Project</h6>
        <div className="form-row">
          <div className="form-field"><label>Submission to GM</label><input type="date" {...register("submissionOfProposalToGM")} /></div>
          <div className="form-field"><label>Approval of GM</label><input type="date" {...register("approvalOfGM")} /></div>
          <div className="form-field"><label>Draft Letter</label><input type="date" {...register("draftLetterToConForApprovalRP")} /></div>
          <div className="form-field"><label>Approval Date</label><input type="date" {...register("dateOfApprovalOfConstructionRP")} /></div>
          <div className="form-field"><label>Gazette Upload</label><input type="date" {...register("dateOfUploadingOfGazetteNotificationRP")} /></div>
          <div className="form-field"><label>Publication</label><input type="date" {...register("publicationInGazetteRP")} /></div>
        </div>

        {/* NOMINATION */}
        <h6 className="d-flex justify-content-center mt-1 mb-2">Nomination of Competent Authority</h6>
        <div className="form-row">
          <div className="form-field"><label>Proposal DC</label><input type="date" {...register("dateOfProposalToDCForNomination")} /></div>
          <div className="form-field"><label>Nomination</label><input type="date" {...register("dateOfNominationOfCompetentAuthority")} /></div>
          <div className="form-field"><label>Draft Letter</label><input type="date" {...register("draftLetterToConForApprovalCA")} /></div>
          <div className="form-field"><label>Approval</label><input type="date" {...register("dateOfApprovalOfConstructionCA")} /></div>
          <div className="form-field"><label>Gazette Upload</label><input type="date" {...register("dateOfUploadingOfGazetteNotificationCA")} /></div>
          <div className="form-field"><label>Publication</label><input type="date" {...register("publicationInGazetteCA")} /></div>
        </div>
		
		
		
		
		{/* ================= PRIVATE ================= */}
		<div className="row mt-2 mb-2">
		  <div className="d-flex justify-content-center align-items-center gap-3">
		    <h6 className="mb-0">Private Land</h6>
		  </div>

		  {/* SCROLL WRAPPER */}
		  <div
		    className="table-responsive dataTable"
		    style={{ maxHeight: "400px", overflowY: "auto" }}
		  >
		    <table
		      className="table table-bordered align-middle"
		      style={{ minWidth: "1300px" }}
		    >
		      {/* STICKY HEADER */}
		      <thead
		        className="table-light"
		        style={{ position: "sticky", top: 0, zIndex: 1 }}
		      >
		        <tr>
		          <th>District</th>
		          <th>Taluka</th>
		          <th>Village</th>
		          <th>Collector</th>
		          <th>Area</th>
		          <th>From</th>
		          <th>To</th>
		          <th>Khasras</th>
		          <th>Submission of Proposal</th>
		          <th>Notification under 20A</th>
		          <th>Notification under 20E</th>
		          <th>JM Measurement</th>
		          <th>Acquisition under 20F</th>
		          <th>Grievance Survey Nos</th>
		          <th style={{ width: "80px" }}>Action</th>
		        </tr>
		      </thead>

		      <tbody>
		        {privateArr.fields.map((f, i) => (
		          <tr key={f.id}>
		            
		            {/* TEXT FIELDS */}
		            <td>
		              <input className="form-control" {...register(`privateLands.${i}.district`)} />
		            </td>

		            <td>
		              <input className="form-control" {...register(`privateLands.${i}.taluka`)} />
		            </td>

		            <td>
		              <input className="form-control" {...register(`privateLands.${i}.village`)} />
		            </td>

		            <td>
		              <input className="form-control" {...register(`privateLands.${i}.collector`)} />
		            </td>

		            {/* ✅ DECIMAL FIELD */}
		            <td>
		              <input
		                type="number"
		                step="0.01"
		                className="form-control"
		                {...register(`privateLands.${i}.areaRequired`, {
		                  valueAsNumber: true
		                })}
		              />
		            </td>

		            <td>
		              <input className="form-control" {...register(`privateLands.${i}.chainageFrom`)} />
		            </td>

		            <td>
		              <input className="form-control" {...register(`privateLands.${i}.chainageTo`)} />
		            </td>

		            <td>
		              <input className="form-control" {...register(`privateLands.${i}.surveyNumbers`)} />
		            </td>

		            {/* ✅ DATE FIELDS */}
		            <td>
		              <input
		                type="date"
		                className="form-control"
		                {...register(`privateLands.${i}.submissionOfProposal`)}
		              />
		            </td>

		            <td>
		              <input
		                type="date"
		                className="form-control"
		                {...register(`privateLands.${i}.notificationUnder20A`)}
		              />
		            </td>

		            <td>
		              <input
		                type="date"
		                className="form-control"
		                {...register(`privateLands.${i}.notificationUnder20E`)}
		              />
		            </td>
					
					
					<td>
					  <input className="form-control" {...register(`privateLands.${i}.jmMeasurement`)} />
					</td>

		            <td>
		              <input
		                type="date"
		                className="form-control"
		                {...register(`privateLands.${i}.acquisitionUnder20F`)}
		              />
		            </td>

		            <td>
		              <input
		                className="form-control"
		                {...register(`privateLands.${i}.grievanceSurveyNos`)}
		              />
		            </td>

		            {/* ACTION */}
		            <td className="text-center">
		              <button
		                type="button"
		                className="btn btn-outline-danger"
		                style={{ padding: "4px 8px" }}
		                onClick={() => privateArr.remove(i)}
		              >
		                X
		              </button>
		            </td>
		          </tr>
		        ))}
		      </tbody>
		    </table>
		  </div>

		  {/* ADD BUTTON */}
		  <div className="d-flex align-center justify-content-center mt-1">
		    <button
		      type="button"
		      className="btn-2 btn-green"
		      onClick={() =>
		        privateArr.append({
		          district: "",
		          taluka: "",
		          village: "",
		          collector: "",
		          areaRequired: null,
		          chainageFrom: "",
		          chainageTo: "",
		          surveyNumbers: "",
		          submissionOfProposal: "",
		          notificationUnder20A: "",
		          notificationUnder20E: "",
		          jmMeasurement: "",
		          acquisitionUnder20F: "",
		          grievanceSurveyNos: ""
		        })
		      }
		    >
		     <BiListPlus size={20} />
		    </button>
		  </div>
		</div>
		
		
		
		{/* ================= GOVERNMENT ================= */}
		<div className="row mt-2 mb-2">
		  <div className="d-flex justify-content-center align-items-center gap-3">
		    <h6 className="mb-0">Government Land</h6>
		  </div>

		  {/* ✅ SCROLL WRAPPER */}
		  <div
		    className="table-responsive dataTable"
		    style={{ maxHeight: "400px", overflowY: "auto" }}
		  >
		    <table className="table table-bordered align-middle">
		      <thead className="table-light" style={{ position: "sticky", top: 0, zIndex: 1 }}>
		        <tr>
		          <th>District</th>
		          <th>Taluka</th>
		          <th>Village</th>
		          <th>Collector</th>
		          <th>Agency</th>
		          <th>Area</th>
		          <th>From</th>
		          <th>To</th>
		          <th>No. of Khasras</th>
		          <th>Proposal Submission</th>
		          <th>Payment </th>
		          <th>Amount</th>
		          <th>NOC</th>
		          <th>Valuation</th>
		          <th>Paid</th>
		          <th>Date</th>
		          <th>Transfer</th>
		          <th style={{ width: "80px" }}>Action</th>
		        </tr>
		      </thead>

		      <tbody>
		        {govtArr.fields.map((f, i) => (
		          <tr key={f.id}>
		            <td><input className="form-control" {...register(`governmentLands.${i}.district`)} /></td>

		            <td><input className="form-control" {...register(`governmentLands.${i}.taluka`)} /></td>

		            <td><input className="form-control" {...register(`governmentLands.${i}.village`)} /></td>

		            <td><input className="form-control" {...register(`governmentLands.${i}.collector`)} /></td>

		            <td><input className="form-control" {...register(`governmentLands.${i}.agency`)} /></td>

					{/* AREA */}
					<td>
					<input
					  type="number"
					  step="0.01"
					  className="form-control"
					  {...register(`governmentLands.${i}.areaRequired`, {
					    valueAsNumber: true
					  })}
					/>
					</td>
		            <td><input className="form-control" {...register(`governmentLands.${i}.chainageFrom`)} /></td>

		            <td><input className="form-control" {...register(`governmentLands.${i}.chainageTo`)} /></td>

		            <td><input className="form-control" {...register(`governmentLands.${i}.surveyNo`)} /></td>

		            {/* DATE FIELDS */}
		            <td>
		              <input
		                type="date"
		                className="form-control"
		                {...register(`governmentLands.${i}.proposalSubmission`)}
		              />
		            </td>

		            <td>
		              <input
		                type="date"
		                className="form-control"
		                {...register(`governmentLands.${i}.letterOfPayment`)}
		              />
						</td>

						{/* AMOUNT DEMANDED */}
						<td>					<input
							type="number"
							step="0.01"
							className="form-control"
							{...register(`governmentLands.${i}.amountDemanded`, {
								valueAsNumber: true
							})}
						/></td>


						<td>
		              <input className="form-control" {...register(`governmentLands.${i}.noc`)} />
		            </td>

		            <td>
		              <input
		                type="date"
		                className="form-control"
		                {...register(`governmentLands.${i}.valuationDate`)}
		              />
		            </td>

					{/* PAYMENT */}
					<td>
					<input
					  type="number"
					  step="0.01"
					  className="form-control"
					  {...register(`governmentLands.${i}.payment`, {
					    valueAsNumber: true
					  })}
					/>
					</td>

		            <td>
		              <input
		                type="date"
		                className="form-control"
		                {...register(`governmentLands.${i}.paymentDate`)}
		              />
		            </td>

		            <td>
		              <input
		                type="date"
		                className="form-control"
		                {...register(`governmentLands.${i}.landTransfer`)}
		              />
		            </td>

		            <td className="text-center">
		              <button
		                type="button"
		                className="btn btn-outline-danger"
		                style={{ padding: "4px 8px" }}
		                onClick={() => govtArr.remove(i)}
		              >
		                X
		              </button>
		            </td>
		          </tr>
		        ))}
		      </tbody>
		    </table>
		  </div>

		  {/* ADD BUTTON */}
		  <div className="d-flex align-center justify-content-center mt-1">
		    <button
		      type="button"
		      className="btn-2 btn-green"
		      onClick={() =>
		        govtArr.append({
		          district: "",
		          taluka: "",
		          village: "",
		          collector: "",
		          agency: "",
		          areaRequired: "",
		          chainageFrom: "",
		          chainageTo: "",
		          surveyNo: "",
		          proposalSubmission: "",
		          letterOfPayment: "",
		          amountDemanded: "",
		          noc: "",
		          valuationDate: "",
		          payment: "",
		          paymentDate: "",
		          landTransfer: ""
		        })
		      }
		    >
		     <BiListPlus size={20} />
		    </button>
		  </div>
		</div>

		
		
		{/* ================= FOREST ================= */}
		<div className="row mt-2 mb-2">
		  <div className="d-flex justify-content-center align-items-center gap-3">
		    <h6 className="mb-0">Forest Land</h6>
		  </div>

		  <div
		    className="table-responsive dataTable"
		    style={{ maxHeight: "400px", overflowY: "auto" }}
		  >
		    <table
		      className="table table-bordered align-middle"
		      style={{ minWidth: "1200px" }}
		    >
		      <thead
		        className="table-light"
		        style={{ position: "sticky", top: 0, zIndex: 1 }}
		      >
		        <tr>
		          <th>District</th>
		          <th>Taluka</th>
		          <th>Village</th>
		          <th>Collector</th>
		          <th>Area</th>
		          <th>From</th>
		          <th>To</th>
		          <th>Proposal Submission</th>
		          <th>Verification</th>
		          <th>Clearance</th>
		          <th>Valuation</th>
		          <th>Payment</th>
		          <th>Date</th>
		          <th>Possession</th>
		          <th style={{ width: "80px" }}>Action</th>
		        </tr>
		      </thead>

		      <tbody>
		        {forestArr.fields.map((f, i) => (
		          <tr key={f.id}>
		            
		            {/* TEXT */}
		            <td><input className="form-control" {...register(`forestLands.${i}.district`)} /></td>
		            <td><input className="form-control" {...register(`forestLands.${i}.taluka`)} /></td>
		            <td><input className="form-control" {...register(`forestLands.${i}.village`)} /></td>
		            <td><input className="form-control" {...register(`forestLands.${i}.collector`)} /></td>

		            {/* ✅ DECIMAL */}
		            <td>
		              <input
		                type="number"
		                step="0.01"
		                className="form-control"
		                {...register(`forestLands.${i}.areaRequired`, {
		                  valueAsNumber: true
		                })}
		              />
		            </td>

		            <td><input className="form-control" {...register(`forestLands.${i}.chainageFrom`)} /></td>
		            <td><input className="form-control" {...register(`forestLands.${i}.chainageTo`)} /></td>

		            {/* ✅ DATE UI (stored as string) */}
		            <td>
		              <input
		                type="date"
		                className="form-control"
		                {...register(`forestLands.${i}.submissionOfProposal`)}
		              />
		            </td>

		            <td>
		              <input
		                type="date"
		                className="form-control"
		                {...register(`forestLands.${i}.physicalVerification`)}
		              />
		            </td>

		            <td>
		              <input
		                type="date"
		                className="form-control"
		                {...register(`forestLands.${i}.firstStageClearance`)}
		              />
		            </td>

		            {/* ✅ DECIMAL */}
		            <td>
		              <input
		                type="number"
		                step="0.01"
		                className="form-control"
		                {...register(`forestLands.${i}.valuation`, {
		                  valueAsNumber: true
		                })}
		              />
		            </td>

		            <td>
		              <input
		                type="number"
		                step="0.01"
		                className="form-control"
		                {...register(`forestLands.${i}.payment`, {
		                  valueAsNumber: true
		                })}
		              />
		            </td>

		            {/* DATE (stored as string) */}
		            <td>
		              <input
		                type="date"
		                className="form-control"
		                {...register(`forestLands.${i}.paymentDate`)}
		              />
		            </td>

		            <td>
		              <input
		                type="date"
		                className="form-control"
		                {...register(`forestLands.${i}.possession`)}
		              />
		            </td>

		            {/* ACTION */}
		            <td className="text-center">
		              <button
		                type="button"
		                className="btn btn-outline-danger"
		                style={{ padding: "4px 8px" }}
		                onClick={() => forestArr.remove(i)}
		              >
		                X
		              </button>
		            </td>
		          </tr>
		        ))}
		      </tbody>
		    </table>
		  </div>

		  <div className="d-flex align-center justify-content-center mt-1">
		    <button
		      type="button"
		      className="btn-2 btn-green"
		      onClick={() =>
		        forestArr.append({
		          district: "",
		          taluka: "",
		          village: "",
		          collector: "",
		          areaRequired: null,
		          chainageFrom: "",
		          chainageTo: "",
		          submissionOfProposal: "",
		          physicalVerification: "",
		          firstStageClearance: "",
		          valuation: null,
		          payment: null,
		          paymentDate: "",
		          possession: ""
		        })
		      }
		    >
		      <BiListPlus size={20} />
		    </button>
		  </div>
		</div>
		
		
		
        {/* ACTION */}
        <div className="form-post-buttons">
		<button
		  className="btn btn-primary"
		  type="submit"
		  disabled={isSubmitting}
		>
		  {isSubmitting
		    ? (id ? "Updating..." : "Submitting...")
		    : (id ? "Update" : "Submit")}
		</button>
		<button className="btn btn-white" type="button" onClick={() => navigate(-1)}>Cancel</button>
        </div>

      </form>
	  </div>
	  </div>
    </div>
  );
}