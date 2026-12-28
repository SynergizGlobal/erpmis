import React, { useEffect, useState,  useRef } from "react";
import { useForm, Controller, useFieldArray } from "react-hook-form";
import Select from "react-select";
import { useNavigate, useLocation } from "react-router-dom";
import api from "../../../../api/axiosInstance";
import { Outlet } from 'react-router-dom';
import styles from './LandAcquisitionForm.module.css';

import { API_BASE_URL } from "../../../../config";

import { MdOutlineDeleteSweep } from 'react-icons/md';
import { BiListPlus } from 'react-icons/bi';
import { RiAttachment2 } from 'react-icons/ri';


// ─────────────────────────────────────────────
// FOREST STAGES TABLE
// ─────────────────────────────────────────────
function ForestAdditionalSection({ register, control, watch }) {
  const forestStages = [
    { label: "Proposal Submission", dateName: "proposal_submission_date", amountName: null, amountLabel: null },
    { label: "Submission to Dy. CFO",                   dateName: "STD_date",                   amountName: null,           amountLabel: null },
    { label: "Submission to CCF",   dateName: "stc_date", amountName: null, amountLabel: null },
    { label: "Submission to Nodal Officer",             dateName: "STN_date",                   amountName: null,           amountLabel: null },
    { label: "Submission to Revenue Secretary", dateName: "STR_date",               amountName: null,           amountLabel: null },
    { label: "Transfer",                                dateName: "TR_date",                    amountName: null,           amountLabel: null },
    { label: "Regional Office Submission",              dateName: "ROB_date",                   amountName: null,           amountLabel: null },
    { label: "Regional Office Approval",                dateName: "RO_date",                    amountName: null,           amountLabel: null },
	{ label: "Valuation by CFO",    dateName: "CFO_valuation_date", amountName: "valuation_amount_forest", amountLabel: "Valuation Amount" },
    { label: "Verification",                            dateName: "Verification_date",          amountName: "demanded_amount_forest", amountLabel: "Demanded Amount" },
    { label: "Clearance",                               dateName: "Clearance_date",             amountName: null,           amountLabel: null },
    { label: "Payment Approval",                        dateName: "payment_approval",            amountName: null,           amountLabel: null },
	{ label: "Payment",            dateName: "payment_date_forest", amountName: "payment_amount_forest", amountLabel: "Payment Amount" },
	{ label: "Possession",         dateName: "possession_date_forest", amountName: null, amountLabel: null },
  ];

  return (
    <div className="form-row w-100">
      <h3 className="d-flex align-center justify-content-center mt-1 mb-1 w-100"
          style={{ background: "var(--primary-color, #EA6A2A)", color: "#fff", padding: "8px" }}>
        Additional Information - Forest Land
      </h3>
      <div className="table-responsive dataTable w-100 mt-1">
        <table className="table table-bordered align-middle">
          <thead className="table-light">
            <tr>
              <th colSpan={2} style={{ background: "var(--primary-color, #EA6A2A)", color: "#fff" }}>STAGES DETAILS</th>
              <th colSpan={2} style={{ background: "var(--primary-color, #EA6A2A)", color: "#fff" }}>PAYMENT DETAILS</th>
            </tr>
            <tr>
              <th>Stage</th>
              <th>Date</th>
              <th>Category</th>
              <th>Amount (Rs.)</th>
            </tr>
          </thead>
          <tbody>
            {forestStages.map((stage) => (
              <tr key={stage.dateName}>
                <td>{stage.label}</td>
                <td>
                  <input {...register(stage.dateName)} type="date" className="form-control" />
                </td>
                <td>{stage.amountLabel || "\u00a0"}</td>
                <td>
                  {stage.amountName
                    ? <input {...register(stage.amountName)} type="number" className="form-control" placeholder="Amount" />
                    : "\u00a0"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// GOVERNMENT STAGES TABLE
// ─────────────────────────────────────────────
function GovernmentAdditionalSection({ register }) {
  const govtStages = [
    { label: "Proposal Submission", dateName: "ProposalSubmission_date", amountName: null,                   amountLabel: null },
    { label: "NOC",                 dateName: "NOC_date",                amountName: null,                   amountLabel: null },
    { label: "Valuation",           dateName: "valuation_date_govt",     amountName: "valuation_amount_govt", amountLabel: "Valuation Amount" },
    { label: "Payment Approval",    dateName: "Payment_Approval_date",   amountName: null,                   amountLabel: null },
    { label: "Payment",             dateName: "Payment_date_govt",       amountName: "Amount_Paid_govt",      amountLabel: "Amount Paid" },
    { label: "Transfer",            dateName: "Transfer_date",           amountName: null,                   amountLabel: null },
  ];

  return (
    <div className="form-row w-100">
      <h3 className="d-flex align-center justify-content-center mt-1 mb-1 w-100"
          style={{ background: "var(--primary-color, #EA6A2A)", color: "#fff", padding: "8px" }}>
        Additional Information - Government Land
      </h3>
      <div className="table-responsive dataTable w-100 mt-1">
        <table className="table table-bordered align-middle">
          <thead className="table-light">
            <tr>
              <th colSpan={2} style={{ background: "var(--primary-color, #EA6A2A)", color: "#fff" }}>STAGES DETAILS</th>
              <th colSpan={2} style={{ background: "var(--primary-color, #EA6A2A)", color: "#fff" }}>PAYMENT DETAILS</th>
            </tr>
            <tr>
              <th>Stage</th>
              <th>Date</th>
              <th>Item</th>
              <th>Amount (Rs.)</th>
            </tr>
          </thead>
          <tbody>
            {govtStages.map((stage) => (
              <tr key={stage.dateName}>
                <td>{stage.label}</td>
                <td>
                  <input {...register(stage.dateName)} type="date" className="form-control" />
                </td>
                <td>{stage.amountLabel || "\u00a0"}</td>
                <td>
                  {stage.amountName
                    ? <input {...register(stage.amountName)} type="number" className="form-control" placeholder="Amount" />
                    : "\u00a0"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// PRIVATE ADDITIONAL SECTION  (screenshot 4)
// ─────────────────────────────────────────────

// Stage definitions for both Acts
// Indian Railway Act  → 20A, 20B, 20C, 20D, 20E, 20F, 20H
// RFCTLARR Act, 2013  → 11, 15, 19, 21, 23, 25

const IRA_STAGES = [
  { label: "20A", dateName: "stage_20a_date", statusName: "stage_20a_status", remarksName: "stage_20a_remarks" },
  { label: "20B", dateName: "stage_20b_date", statusName: "stage_20b_status", remarksName: "stage_20b_remarks" },
  { label: "20C", dateName: "stage_20c_date", statusName: "stage_20c_status", remarksName: "stage_20c_remarks" },
  { label: "20D", dateName: "stage_20d_date", statusName: "stage_20d_status", remarksName: "stage_20d_remarks" },
  { label: "20E", dateName: "stage_20e_date", statusName: "stage_20e_status", remarksName: "stage_20e_remarks" },
  { label: "20F", dateName: "stage_20f_date", statusName: "stage_20f_status", remarksName: "stage_20f_remarks" },
  { label: "20H", dateName: "stage_20h_date", statusName: "stage_20h_status", remarksName: "stage_20h_remarks" },
];

const RFCTLARR_STAGES = [
  { label: "11",  dateName: "stage_11_date",  statusName: "stage_11_status",  remarksName: "stage_11_remarks"  },
  { label: "15",  dateName: "stage_15_date",  statusName: "stage_15_status",  remarksName: "stage_15_remarks"  },
  { label: "19",  dateName: "stage_19_date",  statusName: "stage_19_status",  remarksName: "stage_19_remarks"  },
  { label: "21",  dateName: "stage_21_date",  statusName: "stage_21_status",  remarksName: "stage_21_remarks"  },
  { label: "23",  dateName: "stage_23_date",  statusName: "stage_23_status",  remarksName: "stage_23_remarks"  },
  { label: "25",  dateName: "stage_25_date",  statusName: "stage_25_status",  remarksName: "stage_25_remarks"  },
];

const STAGE_STATUS_OPTIONS = [
  { value: "",           label: "Select"      },
  { value: "Pending",    label: "Pending"     },
  { value: "In Progress",label: "In Progress" },
  { value: "Issued",     label: "Issued"      },
];

function PrivateAdditionalSection({ register, control, watch, setValue, initialTreeRows, stageStatusOptions}) {
  const [addedTreeTypes, setAddedTreeTypes] = useState([]);
  const [treeRows,       setTreeRows]       = useState([]);
  const watchedActType = watch("private_act_type");
  const selectedAct = watchedActType === "RFCTLARR" ? "RFCTLARR" : "IRA";
  const activeStages = selectedAct === "RFCTLARR" ? RFCTLARR_STAGES : IRA_STAGES;
  const treeTypeOptions = ["Forest", "Horticultural", "Agricultural"];

  useEffect(() => {
    if (initialTreeRows && initialTreeRows.length > 0 && treeRows.length === 0) {
      setTreeRows(initialTreeRows);
      setAddedTreeTypes(initialTreeRows.map(r => r.tree_type));
    }
  }, [initialTreeRows]);

  // ✅ RESTORED — this is what actually gets tree data into the form
  useEffect(() => {
    setValue("tree_type", treeRows.map(r => r.tree_type));
    setValue("tree_survey_date", treeRows.map(r => r.tree_survey_date));
    setValue("tree_valuation_date", treeRows.map(r => r.tree_valuation_date));
    setValue("no_of_trees", treeRows.map(r => r.no_of_trees));
    setValue("tree_valuation_status", treeRows.map(r => r.tree_valuation_status));
    setValue("unit_rate_of_trees", treeRows.map(r => r.unit_rate_of_trees));
    setValue("trees_compensation", treeRows.map(r => r.trees_compensation));
  }, [treeRows, setValue]);

  const handleAddTreeType = (treeType) => {
    if (!treeType) return;
    if (addedTreeTypes.includes(treeType)) { alert(`${treeType} tree type is already added.`); return; }
    setAddedTreeTypes(prev => [...prev, treeType]);
    setTreeRows(prev => [...prev, { tree_type: treeType, tree_survey_date: "", tree_valuation_date: "", no_of_trees: "", tree_valuation_status: "", unit_rate_of_trees: "", trees_compensation: "" }]);
  };

  const handleRemoveTreeRow = (treeType) => {
    setAddedTreeTypes(prev => prev.filter(t => t !== treeType));
    setTreeRows(prev => prev.filter(r => r.tree_type !== treeType));
  };

  const handleTreeRowChange = (treeType, field, value) => {
    setTreeRows(prev => prev.map(r => r.tree_type === treeType ? { ...r, [field]: value } : r));
  };

  return (
    <div className="form-row w-100">
      <h3 className="d-flex align-center justify-content-center mt-1 mb-1 w-100"
          style={{ background: "var(--primary-color, #EA6A2A)", color: "#fff", padding: "8px" }}>
        Additional Information - Private Land
      </h3>

      {/* ── 4 date fields above act selector ── */}
      <div className="form-row w-100 mt-1">
        <div className="form-field">
          <label>Proposal Submission</label>
          <input {...register("proposal_submission_private")} type="date" />
        </div>
        <div className="form-field">
          <label>Date of Mutation</label>
          <input {...register("date_of_mutation")} type="date" />
        </div>
        <div className="form-field">
          <label>Date of Possession</label>
          <input {...register("date_of_possession_private")} type="date" />
        </div>
        <div className="form-field">
          <label>Final Handover Date</label>
          <input {...register("final_handover_date_private")} type="date" />
        </div>
		<div className="form-field" style={{ visibility: "hidden" }} aria-hidden="true" />
		<div className="form-field" style={{ visibility: "hidden" }} aria-hidden="true" />
      </div>

      {/* ── Act Selection — radio buttons ── */}
      <div className="form-row w-100 mt-1 mb-1 d-flex justify-content-center align-items-center" style={{ gap: "40px" }}>
        <label style={{ fontWeight: 600, marginRight: "12px" }}>Select Act:</label>
        <label style={{ cursor: "pointer", display: "flex", alignItems: "center", gap: "6px" }}>
		<input
		  type="radio"
		  name="private_act_type"
		  value="IRA"
		  checked={selectedAct === "IRA"}
		  onChange={() => setValue("private_act_type", "IRA")}
		/>
          Indian Railway Act
        </label>
        <label style={{ cursor: "pointer", display: "flex", alignItems: "center", gap: "6px" }}>
		<input
		  type="radio"
		  name="private_act_type"
		  value="RFCTLARR"
		  checked={selectedAct === "RFCTLARR"}
		  onChange={() => setValue("private_act_type", "RFCTLARR")}
		/>
          RFCTLARR Act, 2013
        </label>
        {/* hidden field so the value goes into form submission */}
        <input type="hidden" {...register("private_act_type")} value={selectedAct} />
      </div>

      {/* ── Stages Table — switches based on selected act ── */}
      <div className="table-responsive dataTable w-100 mt-1">
        <table className="table table-bordered align-middle">
          <thead className="table-light">
            <tr>
              <th style={{ background: "var(--primary-color, #EA6A2A)", color: "#fff" }}>Stage</th>
              <th style={{ background: "var(--primary-color, #EA6A2A)", color: "#fff" }}>Date</th>
              <th style={{ background: "var(--primary-color, #EA6A2A)", color: "#fff" }}>Status</th>
              <th style={{ background: "var(--primary-color, #EA6A2A)", color: "#fff" }}>Remarks</th>
            </tr>
          </thead>
          <tbody>
            {activeStages.map((stage) => (
              <tr key={stage.dateName}>
                <td><strong>{stage.label}</strong></td>
                <td><input {...register(stage.dateName)} type="date" className="form-control" /></td>
				<td>
				  <select {...register(stage.statusName)} className="form-select" style={{ width: "100%" }}>
				    <option value="">Select</option>
				    {stageStatusOptions.map(o => (
				      <option key={o.value} value={o.value}>{o.label}</option>
				    ))}
				  </select>
				</td>
                <td>
                  <input {...register(stage.remarksName)} type="text" className="form-control" placeholder="Remarks" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ── JM Details ── */}
      <h3 className="d-flex align-center justify-content-center mt-1 mb-1 w-100">JM Details</h3>
      <div className="form-row w-100">
        <div className="form-field">
          <label>JM Fee Letter Received Date</label>
          <input {...register("jm_fee_letter_received_date")} type="date" />
        </div>
        <div className="form-field">
          <label>JM Fee Paid Date</label>
          <input {...register("jm_fee_paid_date")} type="date" />
        </div>
        <div className="form-field">
          <label>JM Start Date</label>
          <input {...register("jm_start_date")} type="date" />
        </div>
        <div className="form-field">
          <label>JM Completion Date</label>
          <input {...register("jm_completion_date")} type="date" />
        </div>
        <div className="form-field">
          <label>JM Sheet Date To CALA</label>
          <input {...register("jm_sheet_date_to_sdo")} type="date" />
        </div>
        <div className="form-field">
          <label>JM Remarks</label>
          <input {...register("jm_remarks")} type="text" placeholder="Enter Remarks" />
        </div>
        <div className="form-field">
          <label>JM Approval</label>
          <input {...register("jm_approval")} type="text" placeholder="Enter Value" />
        </div>
		<div className="form-field" style={{ visibility: "hidden" }} aria-hidden="true" />
		<div className="form-field" style={{ visibility: "hidden" }} aria-hidden="true" />
      </div>

      {/* ── VALUATION ── */}
      <h3 className="d-flex align-center justify-content-center mt-1 mb-1 w-100">VALUATION</h3>
      <div className="form-row w-100">
        <div className="form-field">
          <label>Structure Survey (date)</label>
          <input {...register("structure_survey")} type="date" />
        </div>
        <div className="form-field">
          <label>Structure Valuation (date)</label>
          <input {...register("structure_valuation")} type="date" />
        </div>
        <div className="form-field">
          <label>Structure Valuation Status</label>
          <input {...register("Structure_Valuation_Status")} type="text" placeholder="Enter Value" />
        </div>
        <div className="form-field">
          <label>Borewell Survey (date)</label>
          <input {...register("borewell_survey")} type="date" />
        </div>
        <div className="form-field">
          <label>Borewell Valuation (date)</label>
          <input {...register("borewell_valuation")} type="date" />
        </div>
        <div className="form-field">
          <label>Borewell Valuation Status</label>
          <input {...register("Borewell_Valuation_Status")} type="text" placeholder="Enter Value" />
        </div>

        {/* Trees Type dropdown + dynamic table */}
        <div className="form-field w-100">
          <label>Trees (Forest/Horticultural/Agricultural) <span className="red">*</span></label>
          <select
            className="form-select"
            onChange={(e) => {
              handleAddTreeType(e.target.value);
              e.target.value = "";
            }}
          >
            <option value="">Select</option>
            {treeTypeOptions.map(t => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>

        {treeRows.length > 0 && (
          <div className="table-responsive dataTable w-100 mt-1">
            <table className="table table-bordered align-middle">
              <thead className="table-light">
                <tr>
                  <th style={{ background: "var(--primary-color, #EA6A2A)", color: "#fff" }}>Tree Type</th>
                  <th style={{ background: "var(--primary-color, #EA6A2A)", color: "#fff" }}>Tree Survey Date</th>
                  <th style={{ background: "var(--primary-color, #EA6A2A)", color: "#fff" }}>Tree Valuation Date</th>
                  <th style={{ background: "var(--primary-color, #EA6A2A)", color: "#fff" }}>No. of Trees</th>
                  <th style={{ background: "var(--primary-color, #EA6A2A)", color: "#fff" }}>Tree Valuation Status</th>
                  <th style={{ background: "var(--primary-color, #EA6A2A)", color: "#fff" }}>Unit Rate (Rs.)</th>
                  <th style={{ background: "var(--primary-color, #EA6A2A)", color: "#fff" }}>Trees Compensation (Rs.)</th>
                  <th style={{ background: "var(--primary-color, #EA6A2A)", color: "#fff" }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {treeRows.map((row) => (
                  <tr key={row.tree_type}>
                    <td>
                      <strong>{row.tree_type}</strong>
                      <input type="hidden" name="tree_type" value={row.tree_type} />
                    </td>
                    <td>
                      <input
                        type="date"
                        className="form-control"
                        value={row.tree_survey_date}
                        onChange={e => handleTreeRowChange(row.tree_type, "tree_survey_date", e.target.value)}
                        name="tree_survey_date"
                      />
                    </td>
                    <td>
                      <input
                        type="date"
                        className="form-control"
                        value={row.tree_valuation_date}
                        onChange={e => handleTreeRowChange(row.tree_type, "tree_valuation_date", e.target.value)}
                        name="tree_valuation_date"
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g. 25"
                        value={row.no_of_trees}
                        onChange={e => handleTreeRowChange(row.tree_type, "no_of_trees", e.target.value)}
                        name="no_of_trees"
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Status"
                        value={row.tree_valuation_status}
                        onChange={e => handleTreeRowChange(row.tree_type, "tree_valuation_status", e.target.value)}
                        name="tree_valuation_status"
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        className="form-control"
                        placeholder="Rate"
                        value={row.unit_rate_of_trees}
                        onChange={e => handleTreeRowChange(row.tree_type, "unit_rate_of_trees", e.target.value)}
                        name="unit_rate_of_trees"
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        className="form-control"
                        placeholder="Amount"
                        value={row.trees_compensation}
                        onChange={e => handleTreeRowChange(row.tree_type, "trees_compensation", e.target.value)}
                        name="trees_compensation"
                      />
                    </td>
                    <td className="text-center">
                      <button
                        type="button"
                        className="btn btn-outline-danger"
                        onClick={() => handleRemoveTreeRow(row.tree_type)}
                      >
                        <MdOutlineDeleteSweep size="22" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="form-field">
          <label>RFP to ADTP (date)</label>
          <input {...register("date_of_rfp_to_adtp")} type="date" />
        </div>
        <div className="form-field">
          <label>Date of Rate Fixation of Land</label>
          <input {...register("date_of_rate_fixation_of_land")} type="date" />
        </div>
        <div className="form-field">
          <label>CALA Demand For Payment (date)</label>
          <input {...register("CALA_Demand_For_Payment_date")} type="date" />
        </div>
        <div className="form-field">
          <label>Date of Payment Approval</label>
          <input {...register("date_of_approval_for_payment")} type="date" />
        </div>
        <div className="form-field">
          <label>Remarks</label>
          <input {...register("valuation_remarks")} type="text" placeholder="Enter Value" />
        </div>
        {/* Issues + spacers so it sits as 1-of-3 */}
        <div className="form-field">
          <label>Issues</label>
          <input {...register("valuation_issues")} type="text" placeholder="Enter Value" />
        </div>
        <div className="form-field" style={{ visibility: "hidden" }} aria-hidden="true" />
        <div className="form-field" style={{ visibility: "hidden" }} aria-hidden="true" />
      </div>

      {/* ── COMPENSATION ── */}
      <h3 className="d-flex align-center justify-content-center mt-1 mb-1 w-100">COMPENSATION</h3>
      <div className="form-row w-100">
        <div className="form-field">
          <label>Name of the Owner</label>
          <input {...register("name_of_the_owner")} type="text" placeholder="Enter Value" />
        </div>
        <div className="form-field">
          <label>Unit Land Rate</label>
          <input {...register("unit_land_rate")} type="text" placeholder="Enter Value" />
        </div>
        <div className="form-field">
          <label>Unit Rate of Trees (Rs.) (auto-sum)</label>
          <input {...register("total_unit_rate_of_trees")} type="number" readOnly
            style={{ backgroundColor: "#f5f5f5" }}
            value={treeRows.reduce((s, r) => s + (parseFloat(r.unit_rate_of_trees) || 0), 0).toFixed(2) || ""}
          />
        </div>
        <div className="form-field">
          <label>Consent from Owner (date)</label>
          <input {...register("co_valuation_date")} type="date" />
        </div>
        <div className="form-field">
          <label>Legal Search Report (date)</label>
          <input {...register("lg_valuation_date")} type="date" />
        </div>
        <div className="form-field">
          <label>Registration (date)</label>
          <input {...register("rt_valuation_date")} type="date" />
        </div>
        <div className="form-field">
          <label>Trees Compensation (Rs.) (auto-sum)</label>
          <input
            type="number" readOnly
            style={{ backgroundColor: "#f5f5f5" }}
            value={treeRows.reduce((s, r) => s + (parseFloat(r.trees_compensation) || 0), 0).toFixed(2) || ""}
          />
        </div>
        <div className="form-field">
          <label>Structures Compensation (Rs.)</label>
          <input {...register("structure_compensation")} type="number" placeholder="Enter Value"
            onChange={(e) => {
              // trigger recalculate via register onChange
            }}
          />
        </div>
        <div className="form-field">
          <label>Borewell Compensation (Rs.)</label>
          <input {...register("borewell_compensation")} type="number" placeholder="Enter Value" />
        </div>
        <div className="form-field">
          <label>Land Compensation (Rs.)</label>
          <input {...register("land_compensation")} type="number" placeholder="Enter Value" />
        </div>
        <div className="form-field">
          <label>Land Interest %</label>
          <input {...register("land_interest")} type="number" placeholder="Enter Value" />
        </div>
        <div className="form-field">
          <label>Interest (Rs.)</label>
          <input {...register("interest")} type="number" placeholder="Enter Value" />
        </div>
        <div className="form-field">
          <label>Multiplier (1 for urban; 2 for rural; or NA)</label>
          <input {...register("multiplier")} type="number" placeholder="Enter Value" />
        </div>
        <CompensationCalc register={register} watch={watch} treeRows={treeRows} />
        {/* Remarks + 2 spacers so it occupies 1-of-3, not full row */}
        <div className="form-field">
          <label>Remarks</label>
          <input {...register("compensation_remarks")} type="text" placeholder="Enter Value" />
        </div>
        <div className="form-field" style={{ visibility: "hidden" }} aria-hidden="true" />
        <div className="form-field" style={{ visibility: "hidden" }} aria-hidden="true" />
      </div>
    </div>
  );
}

// auto-calc combined + total compensation
function CompensationCalc({ register, watch, treeRows }) {
  const trees         = treeRows.reduce((s, r) => s + (parseFloat(r.trees_compensation) || 0), 0);
  const structures    = parseFloat(watch("structure_compensation")) || 0;
  const borewell      = parseFloat(watch("borewell_compensation")) || 0;
  const land          = parseFloat(watch("land_compensation")) || 0;
  const interest      = parseFloat(watch("interest")) || 0;
  const solatiumPct   = parseFloat(watch("solatium")) || 100;

  const combined      = trees + structures + borewell + land + interest;
  const solatiumAmt   = combined * (solatiumPct / 100);
  const total         = combined + solatiumAmt;

  return (
    <>
      <div className="form-field">
        <label>Combined Compensation (auto-calculated)</label>
        <input type="number" readOnly style={{ backgroundColor: "#f5f5f5" }}
          value={combined > 0 ? combined.toFixed(2) : ""} />
      </div>
      <div className="form-field">
        <label>Solatium (%)</label>
        <input {...register("solatium")} type="number" placeholder="100" />
      </div>
      <div className="form-field">
        <label>Total Compensation (auto-calculated)</label>
        <input type="number" readOnly style={{ backgroundColor: "#f5f5f5" }}
          value={total > 0 ? total.toFixed(2) : ""} />
      </div>
    </>
  );
}

// ─────────────────────────────────────────────
// ATTACHMENT FILE CELL — shows new file name, or download link for saved file
// ─────────────────────────────────────────────
function AttachmentFileDisplay({ newFileName, savedFileName }) {
  if (newFileName) {
    return (
      <p style={{ marginTop: "6px", fontSize: "0.9rem", color: "#475569" }}>
        {newFileName}
      </p>
    );
  }
  if (savedFileName) {
    const url = `${API_BASE_URL}/land-acquisition/download-la-file?filename=${encodeURIComponent(savedFileName)}`;
    return (
		<a    
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        title="Click to download"
        style={{ marginTop: "6px", fontSize: "0.9rem", color: "#2563eb", textDecoration: "underline", display: "block", wordBreak: "break-all" }}
      >
        {savedFileName}
      </a>
    );
  }
  return null;
}

// ─────────────────────────────────────────────
// MAIN FORM
// ─────────────────────────────────────────────
export default function LandAcquisitionForm() {

  const navigate = useNavigate();
  const { state } = useLocation();
  const row   = state?.data ?? null;
  const laId  = state?.la_id ?? row?.la_id ?? null;
  const isEdit = Boolean((row && Object.keys(row).length > 0) || laId);

  const [projectOptions,     setProjectOptions]     = useState([]);
  const [statusOptions,      setStatusOptions]      = useState([]);
  const [typeOptions,        setTypeOptions]        = useState([]);
  const [subCategoryOptions, setSubCategoryOptions] = useState([]);
  const [allSubCategories,   setAllSubCategories]   = useState([]);
  const [fileTypeOptions,    setFileTypeOptions]    = useState([]);
  const [loading,            setLoading]            = useState(false);

  const [sectionOptions,     setSectionOptions]     = useState([]);
  const [districtOptions,    setDistrictOptions]    = useState([]);
  const [subDivisionOptions, setSubDivisionOptions] = useState([]);
  const [talukaOptions,      setTalukaOptions]      = useState([]);
  const [villageOptions,     setVillageOptions]     = useState([]);
  const [landSectionData,    setLandSectionData]    = useState([]);
  const [initialTreeRows, setInitialTreeRows] = useState([]);
  const [categoryOptions, setCategoryOptions] = useState([]);
  const [stageStatusOptions, setStageStatusOptions] = useState([]);

  const isPrefillingRef = useRef(false);
  const {
    register, control, handleSubmit, setValue, getValues, watch,
    formState: { errors },
  } = useForm({
    defaultValues: {
      project_id_fk:           null,
      la_land_status_fk:       null,
      category_fk:             null,
      sub_category_of_land:    null,
      id:                      null,
      survey_number:           "",
      special_feature:         "",
      land_category:           "",
      section:                 "",
      district:                "",
      sub_division:            "",
	  taluka:                  "",
      village:                 "",
      collector:               "",
      dy_slr:                  "",
      sdo:                     "",
      chainage_from:           "",
      chainage_to:             "",
      area_of_plot:            "",
      area_to_be_acquired:     "",
      area_acquired:           "",
      length_to_be_acquired:   "",
      length_acquired:         "",
	  row_width:               "",
      width_to_be_acquired:    "",
      width_acquired:          "",
      final_handover_date:     "",
      issue_id:                "",
      latitude:                "",
      longitude:               "",

      // forest
	  proposal_submission_date: "", STD_date: "", stc_date: "", STN_date: "",
	  STR_date: "", TR_date: "", ROB_date: "", RO_date: "",
	  CFO_valuation_date: "", valuation_amount_forest: "",
	  Verification_date: "", demanded_amount_forest: "",
	  Clearance_date: "", payment_approval: "", payment_date_forest: "",
	  payment_amount_forest: "", possession_date_forest: "",

      // government
      ProposalSubmission_date: "", NOC_date: "",
      valuation_date_govt: "", valuation_amount_govt: "",
      Payment_Approval_date: "", Payment_date_govt: "", Amount_Paid_govt: "",
      Transfer_date: "",

      // private top dates
      proposal_submission_private: "", date_of_mutation: "",
      date_of_possession_private: "", final_handover_date_private: "",

      // private act type
      private_act_type: "IRA",

      // private stages — IRA
      stage_20a_date: "", stage_20a_status: "", stage_20a_remarks: "",
      stage_20b_date: "", stage_20b_status: "", stage_20b_remarks: "",
      stage_20c_date: "", stage_20c_status: "", stage_20c_remarks: "",
      stage_20d_date: "", stage_20d_status: "", stage_20d_remarks: "",
      stage_20e_date: "", stage_20e_status: "", stage_20e_remarks: "",
      stage_20f_date: "", stage_20f_status: "", stage_20f_remarks: "",
      stage_20h_date: "", stage_20h_status: "", stage_20h_remarks: "",

      // private stages — RFCTLARR Act, 2013
      stage_11_date: "", stage_11_status: "", stage_11_remarks: "",
      stage_15_date: "", stage_15_status: "", stage_15_remarks: "",
      stage_19_date: "", stage_19_status: "", stage_19_remarks: "",
      stage_21_date: "", stage_21_status: "", stage_21_remarks: "",
      stage_23_date: "", stage_23_status: "", stage_23_remarks: "",
      stage_25_date: "", stage_25_status: "", stage_25_remarks: "",

      // jm
      jm_fee_letter_received_date: "", jm_fee_paid_date: "",
      jm_start_date: "", jm_completion_date: "", jm_sheet_date_to_sdo: "",
      jm_remarks: "", jm_approval: "",

      // valuation
      structure_survey: "", structure_valuation: "", Structure_Valuation_Status: "",
      borewell_survey: "", borewell_valuation: "", Borewell_Valuation_Status: "",
      date_of_rfp_to_adtp: "", date_of_rate_fixation_of_land: "",
      CALA_Demand_For_Payment_date: "", date_of_approval_for_payment: "",
      valuation_remarks: "", valuation_issues: "",

      // compensation
      name_of_the_owner: "", unit_land_rate: "", total_unit_rate_of_trees: "",
      co_valuation_date: "", lg_valuation_date: "", rt_valuation_date: "",
      structure_compensation: "", borewell_compensation: "",
      land_compensation: "", land_interest: "", interest: "",
      multiplier: "", solatium: 100, compensation_remarks: "",

      // attachments
      attachments: [{ la_file_typess: "", laDocumentNames: "", laFiles: "" }],
      remarks: "",
      issues: "",
    },
  });

  const selectedProject    = watch("project_id_fk");
  const selectedTypeOfLand = watch("category_fk");
  const landTypeValue      = (selectedTypeOfLand?.value || "").toString().trim().toLowerCase();

  // ── fetch section / district / sub_division / taluka / village ──
  const fetchLandSectionDetails = async (typeOfLand) => {
    if (!selectedProject?.value || !typeOfLand) return;
    try {
      setLoading(true);
      const res = await api.get(
        `${API_BASE_URL}/land-acquisition/ajax/getLandSectionDetails`,
        { params: { project_id_fk: selectedProject.value, type_of_land: typeOfLand }, withCredentials: true }
      );
      const data = res.data || [];
      if (!data.length) {
        alert("Please fill relevant land type details in Land Acquisition Process form");
      }
      setLandSectionData(data);
      const unique = (key) => [...new Set(data.map(d => d[key]).filter(Boolean))];
      setSectionOptions(    unique("section").map(v => ({ value: v, label: v })));
      setDistrictOptions(   unique("district").map(v => ({ value: v, label: v })));
      setSubDivisionOptions(unique("sub_division").filter(v => v !== "NA").map(v => ({ value: v, label: v })));
      setTalukaOptions(     unique("taluka").map(v => ({ value: v, label: v })));
      setVillageOptions([]);
      setValue("collector", "");

	  // After setTalukaOptions line, replace setVillageOptions([]) with:
	  const allVillages = [...new Set(data.map(d => d.village).filter(Boolean))]
	    .map(v => ({ value: v, label: v }));
	  setVillageOptions(allVillages);  // show all by default
	  setValue("collector", "");

	  if (isEdit && row) {
	    const talukaVal  = row.taluka  || row.la_taluka;
	    const villageVal = row.village || row.la_village;
	    if (talukaVal) {
	      const filtered = data
	        .filter(d => d.taluka === talukaVal)
	        .map(d => ({ value: d.village, label: d.village }));
	      setVillageOptions(filtered);  // override with filtered — NO allVillages after this
	      if (villageVal) {
	        const match = data.find(d => d.taluka === talukaVal && d.village === villageVal);
	        if (match) setValue("collector", match.collector || "");
	      }
	    }
	  }
    } catch (err) {
      console.error("Land Section Details error:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchSubCategories = async (type_of_land) => {
    if (!type_of_land) return;
    try {
      setSubCategoryOptions([]);
      //setValue("id", null);
	  if (!isPrefillingRef.current) setValue("id", null);
      const res = await api.post(
        `${API_BASE_URL}/land-acquisition/ajax/getSubCategorysList`,
        { type_of_land },
        { withCredentials: true }
      );
      const data = res.data;
      if (Array.isArray(data) && data.length) {
        setSubCategoryOptions(data.filter(v => v?.sub_category_of_land).map(v => ({ value: v.id, label: v.sub_category_of_land })));
      }
    } catch (err) {
      console.error("SubCategory error:", err);
    }
  };
  
  useEffect(() => {
    const fetchStageStatusList = async () => {
      try {
        const res = await api.get(
          `${API_BASE_URL}/land-acquisition/form/ajax/getStatusList`,
          { withCredentials: true }
        );
        const options = (res.data || [])
          .filter(s => s.status)
          .map(s => ({ value: s.status, label: s.status }));
        setStageStatusOptions(options);
      } catch (err) {
        console.error("Stage status list error:", err);
      }
    };
    fetchStageStatusList();
  }, []);

  useEffect(() => { fetchSubCategories(selectedTypeOfLand?.value); }, [selectedTypeOfLand]);
  useEffect(() => {
    if (selectedProject?.value && selectedTypeOfLand?.value) {
      fetchLandSectionDetails(selectedTypeOfLand.value);
    }
  }, [selectedProject, selectedTypeOfLand]);

  const talukaWatch = watch("taluka");
  const villageWatch = watch("village");

  // taluka → village options
  useEffect(() => {
    if (!landSectionData.length) return;

    if (!talukaWatch) {
      const allVillages = [...new Set(
        landSectionData.map(r => r.village).filter(Boolean)
      )].map(v => ({ value: v, label: v }));
      setVillageOptions(allVillages);
    } else {
      const filtered = landSectionData
        .filter(r => r.taluka?.trim().toLowerCase() === talukaWatch?.trim().toLowerCase())
        .map(r => ({ value: r.village?.trim(), label: r.village?.trim() }))
        .filter(v => v.value);
      setVillageOptions(filtered);
    }
  }, [talukaWatch, landSectionData]);

  // taluka + village → collector
  useEffect(() => {
    if (!talukaWatch || !villageWatch) return;
    const match = landSectionData.find(
      r => r.taluka?.trim().toLowerCase()  === talukaWatch?.trim().toLowerCase() &&
           r.village?.trim().toLowerCase() === villageWatch?.trim().toLowerCase()
    );
    if (match?.collector) setValue("collector", match.collector);
  }, [talukaWatch, villageWatch, landSectionData]);

  const { fields: attachmentsFields, append: appendAttachments, remove: removeAttachments } = useFieldArray({ control, name: "attachments" });
  
  // Backend JSON keys don't always match this form's registered field names
  // (Jackson's default serializer collapses leading-capital runs to lowercase,
  // e.g. STD_date -> std_date; a few fields also have genuinely different names
  // between the two sides). This maps backend-key -> form-field-name explicitly
  // rather than relying on a global serialization change.
  const FIELD_KEY_REMAP = {
    // Forest
    std_date: "STD_date",
   
    stn_date: "STN_date",
    str_date: "STR_date",
    tr_date: "TR_date",
    rob_date: "ROB_date",
    ro_date: "RO_date",
    cfo_valuation_date: "CFO_valuation_date",
    
    verification_date: "Verification_date",
    clearance_date: "Clearance_date",
   

    // Government
    noc_date: "NOC_date",
    transfer_date: "Transfer_date",
    payment_date_govt: "Payment_date_govt",
    amount_Paid_govt: "Amount_Paid_govt",
    proposalSubmission_date: "ProposalSubmission_date",
    payment_Approval_date: "Payment_Approval_date",
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "";
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
    const parts = dateStr.split("-");
    if (parts.length === 3) { const [dd, mm, yyyy] = parts; return `${yyyy}-${mm}-${dd}`; }
    return "";
  };

  // ── load dropdowns on mount ──
  useEffect(() => {
    const load = async () => {
      try {
        const [projectsRes, statusRes, typesRes, subCatsRes, fileTypesRes, landCategoryRes] = await Promise.all([
          api.post(`${API_BASE_URL}/land-acquisition/form/ajax/getProjectsList`,            {}, { withCredentials: true }),
          api.get( `${API_BASE_URL}/land-acquisition/form/ajax/getLaLandStatus`,                { withCredentials: true }),
          api.post(`${API_BASE_URL}/land-acquisition/form/ajax/getLandsListForLAForm`,      {}, { withCredentials: true }),
          api.post(`${API_BASE_URL}/land-acquisition/form/ajax/getSubCategorysListForLAForm`, {}, { withCredentials: true }),
          api.get( `${API_BASE_URL}/land-acquisition/form/ajax/getLaFileType`,                  { withCredentials: true }),
          api.get( `${API_BASE_URL}/land-acquisition/form/ajax/getLandCategoryList`,            { withCredentials: true }),
        ]);
        setProjectOptions((projectsRes.data || []).map(p => ({ value: p.project_id, label: `${p.project_id} - ${p.project_name || ""}` })));
        setStatusOptions( (statusRes.data   || []).map(s => ({ value: s.la_land_status, label: s.la_land_status })));
        setTypeOptions(   (typesRes.data    || []).map(t => ({ value: t.type_of_land,   label: t.type_of_land })));
        setAllSubCategories(Array.isArray(subCatsRes.data) ? subCatsRes.data : []);
        const ft = (Array.isArray(fileTypesRes.data) ? fileTypesRes.data : fileTypesRes.data?.data || [])
          .filter(f => f.la_file_type).map(f => ({ value: f.la_file_type, label: f.la_file_type }));
        setFileTypeOptions(ft.length ? ft : [{ value: "Land Document", label: "Land Document" }]);

		setCategoryOptions(
		  (landCategoryRes.data || [])
		    .filter(c => c.category)
		    .map(c => ({ value: c.category, label: c.category }))
		);
      } catch (err) { console.error("Dropdown load error:", err); }
    };
    load();
  }, []);

  useEffect(() => {
    const loadStatus = async () => {
      try {
        const res = await api.get(
          `${API_BASE_URL}/land-acquisition/form/ajax/getLaLandStatus`,
          { withCredentials: true }
        );
        console.log("land status response:", res.data);
        const list = Array.isArray(res.data) ? res.data : (res.data?.data || []);
        setStatusOptions(
          list.filter(s => s.la_land_status)
              .map(s => ({ value: s.la_land_status, label: s.la_land_status }))
        );
      } catch (err) {
        console.error("Land status load error:", err);
      }
    };
    loadStatus();
  }, []);
  
  // ── prefill in edit mode ──
  useEffect(() => {
    if (!isEdit || !laId || !projectOptions.length || !typeOptions.length) return;
    const prefill = async () => {
		isPrefillingRef.current = true;
      try {
        const res = await api.post(
          `${API_BASE_URL}/land-acquisition/form/ajax/getLandAcquisitionForm`,
          { la_id: laId }, { withCredentials: true }
        );
		const record = res.data;
		if (!record) return;
		const NON_FORM_KEYS = new Set(["laFilesList", "treeList"]); // backend response arrays, not form inputs
		Object.entries(record).forEach(([key, value]) => {
		  if (NON_FORM_KEYS.has(key)) return;
		  if (value !== null && value !== undefined && value !== "" && typeof value !== "object") {
		    const formKey = FIELD_KEY_REMAP[key] || key;
		    setValue(formKey, typeof value === "string" && value.match(/^\d{2}-\d{2}-\d{4}$/) ? formatDate(value) : value);
		  }
		});
        const proj   = projectOptions.find(p => p.value === record.project_id_fk);
        if (proj)   setValue("project_id_fk",    proj);
        const status = statusOptions.find(s => s.value === record.la_land_status_fk);
        if (status) setValue("la_land_status_fk", status);
        const type   = typeOptions.find(t => t.value === record.type_of_land);
        if (type)   setValue("category_fk", type);

        const normalize = v => v?.toString().trim().toLowerCase();
        const subOpts = allSubCategories
          .filter(sc => normalize(sc.sub_category_of_land) === normalize(record.sub_category_of_land))
          .map(sc => ({ value: sc.id, label: sc.sub_category_of_land }));
        setSubCategoryOptions(subOpts);
		const selSub = subOpts.find(o => String(o.value) === String(record.sub_category))
		            || subOpts.find(o => normalize(o.label) === normalize(record.sub_category_of_land));
		if (selSub) setValue("id", selSub);
		
		if (Array.isArray(record.treeList) && record.treeList.length) {
		  setInitialTreeRows(record.treeList.map(t => ({
		    tree_type:             t.tree_type || "",
		    tree_survey_date:      formatDate(t.tree_survey) || "",
		    tree_valuation_date:   formatDate(t.tree_valuation) || "",
		    no_of_trees:           t.no_of_trees || "",
		    tree_valuation_status: t.tree_valuation_status || "",
		    unit_rate_of_trees:    t.unit_rate_of_trees ?? "",
		    trees_compensation:    t.trees_compensation ?? "",
		  })));
		}

        if (Array.isArray(record.laFilesList) && record.laFilesList.length) {
          removeAttachments();
          record.laFilesList.forEach(f => appendAttachments({
            la_file_typess:      { value: f.la_file_type_fk, label: f.la_file_type_fk },
            laDocumentNames:     f.name      || "",
            laDocumentFileNames: f.attachment || "",
            laFiles:             ""
          },
		  { shouldFocus: false }  
		  ));
        }
      } catch (err) { console.error("Prefill error:", err); }
	  finally {
	      setTimeout(() => { isPrefillingRef.current = false; }, 1000); }
    };
    prefill();
 }, [isEdit, laId, projectOptions, typeOptions, statusOptions]);
  

  const onSubmit = async (data) => {
    try {
      setLoading(true);
      const sanitizeDate   = val => val || null;
      const sanitizeNumber = val => { if (val === null || val === undefined || val === "") return null; const n = Number(val); return isNaN(n) ? null : n; };

      const payload = {
        ...data,
        id:               data.id?.value,
        la_id:            row?.la_id || data.la_id,
        project_id_fk:    data.project_id_fk?.value     || data.project_id_fk,
        la_land_status_fk: data.la_land_status_fk?.value || data.la_land_status_fk,
        category_fk:      data.category_fk?.value        || data.category_fk,
        type_of_land:     data.category_fk?.value        || data.category_fk,
        sub_category_of_land: data.id?.label || data.id,
		sub_category:      data.id?.value, 

        area_acquired:          sanitizeNumber(data.area_acquired),
        area_to_be_acquired:    sanitizeNumber(data.area_to_be_acquired),
        area_of_plot:           sanitizeNumber(data.area_of_plot),
        chainage_from:          sanitizeNumber(data.chainage_from),
        chainage_to:            sanitizeNumber(data.chainage_to),
        latitude:               sanitizeNumber(data.latitude),
        longitude:              sanitizeNumber(data.longitude),
        length_to_be_acquired:  sanitizeNumber(data.length_to_be_acquired),
        length_acquired:        sanitizeNumber(data.length_acquired),
		row_width:              sanitizeNumber(data.row_width),
        width_to_be_acquired:   sanitizeNumber(data.width_to_be_acquired),
        width_acquired:         sanitizeNumber(data.width_acquired),
        final_handover_date:    sanitizeDate(data.final_handover_date),
      };

	  const formData = new FormData();
	  Object.entries(payload).forEach(([key, val]) => {
	    if (val === undefined || val === null || val === "") return;
	    if (typeof val === "object") return; // arrays/objects handled explicitly below (attachments, trees)
	    formData.append(key, val);
	  });
	  
	  if (Array.isArray(data.tree_type) && data.tree_type.length > 0) {
	    data.tree_type.forEach(v => formData.append("tree_type", v ?? ""));
	    data.tree_survey_date.forEach(v => formData.append("tree_survey_date", v ?? ""));
	    data.tree_valuation_date.forEach(v => formData.append("tree_valuation_date", v ?? ""));
	    data.no_of_trees.forEach(v => formData.append("no_of_trees", v ?? ""));
	    data.tree_valuation_status.forEach(v => formData.append("tree_valuation_status", v ?? ""));
	    data.unit_rate_of_trees.forEach(v => formData.append("unit_rate_of_trees", v ?? ""));
	    data.trees_compensation.forEach(v => formData.append("trees_compensation", v ?? ""));
	  }

      if (Array.isArray(data.attachments)) {
        data.attachments.forEach((att) => {
          const file     = att.laFiles?.[0] || null;
          const fileType = att.la_file_typess?.value || att.la_file_typess || "";
          const docName  = att.laDocumentNames     || "";
          const existing = att.laDocumentFileNames || "";
          formData.append("laFiles",            file ? file : new File([], ""));
          formData.append("la_file_typess",     fileType);
          formData.append("laDocumentNames",    docName);
          formData.append("laDocumentFileNames", existing);
        });
      }

      const endpoint = isEdit
        ? `${API_BASE_URL}/land-acquisition/update-land-acquisition`
        : `${API_BASE_URL}/land-acquisition/add-land-acquisition`;

      const res = await api.post(endpoint, formData, { withCredentials: true, headers: { "Content-Type": "multipart/form-data" } });
      if (res.data === true) {
        alert(`✅ Land Acquisition ${isEdit ? "updated" : "added"} successfully!`);
        navigate("/updateforms/land-acquisition");
      } else {
        alert("⚠️ Save failed — backend returned false or error.");
      }
    } catch (err) {
      console.error("Submit error:", err);
      alert("❌ Save failed. Check console.");
    } finally {
      setLoading(false);
    }
  };

  const remarks = watch("remarks") || "";
  const issues  = watch("issues")  || "";

  return (
    <div className={`${styles.container} container-padding`}>
      <div className="card">
        <div className="formHeading">
          <h2 className="center-align ps-relative">
            {isEdit ? `Update Land Acquisition (${laId})` : "Add Land Details"}
          </h2>
        </div>
        <div className="innerPage">
          <form onSubmit={handleSubmit(onSubmit)} encType="multipart/form-data">

            {/* ══════════════════════════════════════════
                TOP SECTION — same for all land types
            ══════════════════════════════════════════ */}
            <div className="form-row">

              {/* Project */}
              <div className="form-field">
                <label>Project <span className="red">*</span></label>
                <Controller name="project_id_fk" control={control} rules={{ required: true }}
                  render={({ field }) => (
                    <Select {...field} classNamePrefix="react-select" options={projectOptions}
                      placeholder="Select Project" isSearchable isClearable
                      value={projectOptions.find(o => o.value === field.value?.value) || null}
                      onChange={opt => field.onChange(opt)} />
                  )} />
                {errors.project_id_fk && <span className="red">Required</span>}
              </div>

              {/* Survey Number */}
              <div className="form-field">
                <label>Survey Number</label>
                <input {...register("survey_number")} type="text" placeholder="Enter Value" />
              </div>

              {/* Special Feature */}
              <div className="form-field">
                <label>Special Feature</label>
                <input {...register("special_feature")} type="text" placeholder="Enter Value" />
              </div>

              {/* Type of Land */}
              <div className="form-field">
                <label>Type of Land <span className="red">*</span></label>
                <Controller name="category_fk" control={control} rules={{ required: true }}
                  render={({ field }) => (
                    <Select {...field} classNamePrefix="react-select" options={typeOptions}
                      placeholder="Select Type" isSearchable isClearable
                      value={field.value}
                      onChange={opt => field.onChange(opt)} />
                  )} />
                {errors.category_fk && <span className="red">Required</span>}
              </div>

              {/* Sub-Category */}
              <div className="form-field">
                <label>Sub-Category <span className="red">*</span></label>
                <Controller name="id" control={control} rules={{ required: true }}
                  render={({ field }) => (
                    <Select {...field} classNamePrefix="react-select" options={subCategoryOptions}
                      placeholder="Select Sub Category" isSearchable isClearable
                      value={field.value}
                      onChange={opt => field.onChange(opt)} />
                  )} />
                {errors.id && <span className="red">Required</span>}
              </div>

			  {/* Category */}
			  <div className="form-field">
			    <label>Category <span className="red">*</span></label>
			    <Controller name="land_category" control={control}
			      render={({ field }) => (
			        <Select classNamePrefix="react-select"
			          options={categoryOptions}
			          placeholder="Select Category" isSearchable isClearable
			          value={categoryOptions.find(c => c.value === field.value) || null}
			          onChange={opt => field.onChange(opt?.value || "")} />
			      )} />
			  </div>

              {/* Section */}
              <div className="form-field">
                <label>Section <span className="red">*</span></label>
                <Controller name="section" control={control}
                  render={({ field }) => (
                    <Select classNamePrefix="react-select" options={sectionOptions}
                      placeholder="Select Section" isSearchable isClearable
                      value={sectionOptions.find(s => s.value === field.value) || null}
                      onChange={opt => field.onChange(opt?.value || "")} />
                  )} />
              </div>

              {/* District */}
              <div className="form-field">
                <label>District <span className="red">*</span></label>
                <Controller name="district" control={control}
                  render={({ field }) => (
                    <Select classNamePrefix="react-select" options={districtOptions}
                      placeholder="Select District" isSearchable isClearable
                      value={districtOptions.find(d => d.value === field.value) || null}
                      onChange={opt => field.onChange(opt?.value || "")} />
                  )} />
              </div>

              {/* Sub-Division */}
              <div className="form-field">
                <label>Sub-Division</label>
                <Controller name="sub_division" control={control}
                  render={({ field }) => (
                    <Select classNamePrefix="react-select" options={subDivisionOptions}
                      placeholder="Select Sub-Division" isSearchable isClearable
                      value={subDivisionOptions.find(s => s.value === field.value) || null}
                      onChange={opt => field.onChange(opt?.value || "")} />
                  )} />
              </div>
			  
			  {/* Taluka */}
	             <div className="form-field">
	               <label>Taluka</label>
	  			<Controller name="taluka" control={control}
	  			  render={({ field }) => (
	  			    <Select options={talukaOptions} classNamePrefix="react-select" isSearchable
	  			      placeholder="Select Taluka"
	  			      value={talukaOptions.find(t => t.value === field.value) || null}
	  			      onChange={selected => {
	  			        const newVal = selected?.value || "";
	  			        field.onChange(newVal);
	  			        
	  			        // Only clear village if current village doesn't belong to new taluka
	  			        const currentVillage = getValues("village");
	  			        const villageBelongsToNewTaluka = landSectionData.some(
	  			          r => r.taluka === newVal && r.village === currentVillage
	  			        );
	  			        if (!villageBelongsToNewTaluka) {
	  			          setValue("village", "");
	  			          setValue("collector", "");
	  			        }
	  			      }} />
	  			  )} />
	             </div>

              {/* Village */}
              <div className="form-field">
                <label>Village <span className="red">*</span></label>
                <Controller name="village" control={control} rules={{ required: true }}
                  render={({ field }) => (
                    <Select options={villageOptions} classNamePrefix="react-select" isSearchable
                      placeholder="Select Village"
                      value={villageOptions.find(v => v.value === field.value) || null}
                      onChange={selected => {
                        field.onChange(selected?.value);
                        const match = landSectionData.find(
                          r => r.taluka === getValues("taluka") && r.village === selected?.value
                        );
                        if (match) setValue("collector", match.collector || "");
                      }} />
                  )} />
                {errors.village && <span className="red">Required</span>}
              </div>

              {/* Chainage From */}
              <div className="form-field">
                <label>Chainage From (m) <span className="red">*</span></label>
                <input {...register("chainage_from", { required: "Required" })} type="text" placeholder="Enter Value" />
                {errors.chainage_from && <span className="red">{errors.chainage_from.message}</span>}
              </div>

              {/* Chainage To */}
              <div className="form-field">
                <label>Chainage To (m) <span className="red">*</span></label>
                <input {...register("chainage_to", { required: "Required" })} type="text" placeholder="Enter Value" />
                {errors.chainage_to && <span className="red">{errors.chainage_to.message}</span>}
              </div>

              {/* Area of Plot */}
              <div className="form-field">
                <label>Area of Plot (ha) <span className="red">*</span></label>
                <input {...register("area_of_plot", { required: "Required" })} type="text" placeholder="Enter Value" />
                {errors.area_of_plot && <span className="red">{errors.area_of_plot.message}</span>}
              </div>

              {/* Area to be Acquired */}
              <div className="form-field">
                <label>Area to be Acquired (ha) <span className="red">*</span></label>
                <input {...register("area_to_be_acquired", {
                  required: "Required",
                  validate: v => {
                    const acquired = watch("area_acquired");
                    if (!acquired || !v) return true;
                    return parseFloat(v) >= parseFloat(acquired) || "Must be ≥ Acquired area";
                  }
                })} type="number" step="0.01" placeholder="Enter Value" />
                {errors.area_to_be_acquired && <span className="red">{errors.area_to_be_acquired.message}</span>}
              </div>

              {/* Area Acquired */}
              <div className="form-field">
                <label>Area Acquired (ha) <span className="red">*</span></label>
                <input {...register("area_acquired", { required: "Required" })} type="text" placeholder="Enter Value" />
                {errors.area_acquired && <span className="red">Required</span>}
              </div>

              {/* Length to be Acquired */}
              <div className="form-field">
                <label>Length To be Acquired (m) <span className="red">*</span></label>
                <input {...register("length_to_be_acquired", { required: "Required" })} type="text" placeholder="Enter Value" />
                {errors.length_to_be_acquired && <span className="red">{errors.length_to_be_acquired.message}</span>}
              </div>

              {/* Length Acquired */}
              <div className="form-field">
                <label>Length Acquired (m) <span className="red">*</span></label>
                <input {...register("length_acquired", { required: "Required" })} type="text" placeholder="Enter Value" />
                {errors.length_acquired && <span className="red">{errors.length_acquired.message}</span>}
              </div>

              {/* ROW Width — added after Length Acquired */}
              <div className="form-field">
                <label>ROW Width (m)</label>
                <input {...register("row_width")} type="text" placeholder="Enter Value" />
              </div>

              {/* Width to be Acquired */}
              <div className="form-field">
                <label>Width To be Acquired (m)</label>
                <input {...register("width_to_be_acquired")} type="text" placeholder="Enter Value" />
              </div>

              {/* Width Acquired */}
              <div className="form-field">
                <label>Width Acquired (m)</label>
                <input {...register("width_acquired")} type="text" placeholder="Enter Value" />
              </div>

              {/* Final Handover Date */}
              <div className="form-field">
                <label>Final Handover Date <span className="red">*</span></label>
                <input {...register("final_handover_date", { required: "Required" })} type="date" />
                {errors.final_handover_date && <span className="red">{errors.final_handover_date.message}</span>}
              </div>

              {/* Issue ID */}
              <div className="form-field">
                <label>Issue ID</label>
                <input {...register("issue_id")} type="text" maxLength={50} placeholder="Enter Value" />
              </div>

			  {/* Land Status */}
			  <div className="form-field">
			    <label>Land Status</label>
			    <Controller name="la_land_status_fk" control={control}
			      render={({ field }) => (
			        <Select classNamePrefix="react-select"
			          options={statusOptions}
			          placeholder="Select Land Status" isSearchable isClearable
			          value={statusOptions.find(s => s.value === (field.value?.value ?? field.value)) || null}
			          onChange={opt => field.onChange(opt?.value || "")} />
			      )} />
			  </div>

            </div>{/* end top form-row */}

            {/* ══════════════════════════════════════════
                ADDITIONAL INFORMATION — by land type
            ══════════════════════════════════════════ */}

            {landTypeValue === "forest" && (
              <ForestAdditionalSection register={register} control={control} watch={watch} />
            )}

            {landTypeValue === "government" && (
              <GovernmentAdditionalSection register={register} />
            )}

			{landTypeValue === "private" && (
			  <PrivateAdditionalSection register={register} control={control} watch={watch} setValue={setValue} initialTreeRows={initialTreeRows}  stageStatusOptions={stageStatusOptions} />
			)}

            {/* ══════════════════════════════════════════
                ATTACHMENTS
            ══════════════════════════════════════════ */}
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
                            <Controller name={`attachments.${index}.la_file_typess`} control={control}
                              render={({ field }) => (
                                <Select {...field} classNamePrefix="react-select" options={fileTypeOptions}
                                  placeholder="Select File Type" isSearchable isClearable
                                  value={field.value} onChange={opt => field.onChange(opt)} />
                              )} />
                          </td>
                          <td>
                            <input type="text" {...register(`attachments.${index}.laDocumentNames`)}
                              className="form-control" placeholder="File Name" />
                          </td>
                          <td>
                            <div className={styles["file-upload-wrapper"]}>
                              <label htmlFor={`file-${index}`} className={styles["file-upload-label-icon"]}>
                                <RiAttachment2 size={20} style={{ marginRight: "6px" }} />Upload File
                              </label>
                              <input id={`file-${index}`} type="file"
                                {...register(`attachments.${index}.laFiles`)}
                                className={styles["file-upload-input"]} />
								<AttachmentFileDisplay
	                                newFileName={watch(`attachments.${index}.laFiles`)?.[0]?.name}
	                                savedFileName={watch(`attachments.${index}.laDocumentFileNames`)}
	                              />
                            </div>
                          </td>
                          <td className="text-center d-flex align-center justify-content-center">
                            <button type="button" className="btn btn-outline-danger" onClick={() => removeAttachments(index)}>
                              <MdOutlineDeleteSweep size="26" />
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr><td colSpan="4" className="text-center text-muted">No attachments added yet.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
              <div className="d-flex align-center justify-content-center mt-1">
                <button type="button" className="btn-2 btn-green"
                  onClick={() => appendAttachments({ la_file_typess: null, laDocumentNames: "", laFiles: "" })}>
                  <BiListPlus size="24" />
                </button>
              </div>
            </div>

            {/* ── Remarks ── */}
            <div className="form-row w-100">
              <div className="form-field flex-100">
                <label>Remarks</label>
                <textarea maxLength={1000} {...register("remarks")} className="form-control" />
                <div style={{ fontSize: "12px", textAlign: "right", color: remarks.length > 980 ? "red" : "#666" }}>
                  {remarks.length}/1000
                </div>
              </div>
            </div>

            {/* ── Issues ── */}
            <div className="form-row w-100">
              <div className="form-field flex-100">
                <label>Issues</label>
                <textarea maxLength={1000} {...register("issues")} className="form-control" />
                <div style={{ fontSize: "12px", textAlign: "right", color: issues.length > 980 ? "red" : "#666" }}>
                  {issues.length}/1000
                </div>
              </div>
            </div>

            {/* ── Submit buttons ── */}
            <div className="form-post-buttons">
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? "Saving..." : isEdit ? "Update" : "Add"}
              </button>
              <button type="button" className="btn btn-white" onClick={() => navigate(-1)}>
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