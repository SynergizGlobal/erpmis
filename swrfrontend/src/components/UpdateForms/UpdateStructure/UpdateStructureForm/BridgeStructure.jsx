import React, { useState, useEffect,useRef } from "react";
import { Controller } from "react-hook-form";
import Select from "react-select";
import api from "../../../../api/axiosInstance";
import { API_BASE_URL } from "../../../../config";

export default function BridgeStructure({
  register,
  control,
  errors,
  watch,
  isSubmitting,
  setValue, 
  structureType,
}) {
  const [noPiers, setNoPiers] = useState("");
  const [pierRows, setPierRows] = useState([]);
  const [spanRows, setSpanRows] = useState([]);
  const prefillSyncedRef = useRef(false);      
  const watchedNoOfPiers = watch("no_of_piers");

  // Bridge Type options now come from actual historical data, not a
  // hardcoded list — see BridgeTypeController /api/bridge-types.
  const [bridgeTypeOptions, setBridgeTypeOptions] = useState([]);
  const [bridgeTypesLoading, setBridgeTypesLoading] = useState(false);

  const bridgeType = watch("bridge_type")?.value || "";
  const isRCCBox = bridgeType === "RCC Box" || bridgeType === "RCC Twin Box";
  
  useEffect(() => {
    if (prefillSyncedRef.current) return;
    if (watchedNoOfPiers === null || watchedNoOfPiers === undefined || watchedNoOfPiers === "") return;

    const count = Number(watchedNoOfPiers);
    setNoPiers(count);
    generatePierRows(count);
    generateSpanRows(count);
    prefillSyncedRef.current = true;
  }, [watchedNoOfPiers]);
  // Fetch distinct bridge types for the current Structure Type whenever it
  // changes. Mirrors:
  //   SELECT DISTINCT <text inside parentheses in structure_name>
  //   FROM structure WHERE structure_type_fk = ? AND structure_name LIKE ...
  useEffect(() => {
    if (!structureType) {
      setBridgeTypeOptions([]);
      return;
    }

    const fetchBridgeTypes = async () => {
      setBridgeTypesLoading(true);
      try {
        const res = await api.get(`${API_BASE_URL}/api/bridge-types`, {
          params: { structure_type_fk: structureType },
        });
        const types = res.data?.data || [];
        setBridgeTypeOptions(
          types.map((t) => ({ value: t, label: t }))
        );
      } catch (err) {
        console.error("Failed to fetch bridge types:", err);
        setBridgeTypeOptions([]);
      } finally {
        setBridgeTypesLoading(false);
      }
    };

    fetchBridgeTypes();
  }, [structureType]);

  const generatePierRows = (count) => {
    const rows = [
      { name: "Abutment 1", foundation: "", piles: "", lifts: "" },
      { name: "Abutment 2", foundation: "", piles: "", lifts: "" },
    ];
    for (let i = 1; i <= count; i++) {
      rows.push({ name: `Pier ${i}`, foundation: "", piles: "", lifts: "" });
    }
    setPierRows(rows);
  };

  const generateSpanRows = (count) => {
    const spans = [];
    let previous = "A1";
    for (let i = 1; i <= count; i++) {
      spans.push({ span: `${previous}-P${i}`, spanType: "", girders: "" });
      previous = `P${i}`;
    }
    spans.push({ span: `${previous}-A2`, spanType: "", girders: "" });
    setSpanRows(spans);
  };

  const handlePierCountChange = (e) => {
    const count = Number(e.target.value);
    setNoPiers(count);
	setValue("no_of_piers", count);
    generatePierRows(count);
    generateSpanRows(count);
  };
  const handleDownloadExcel = async () => {
    try {
      const formData = watch(); // grabs current form state

      const payload = {
        project: formData.project,
        contract: formData.contract,
        structureType: structureType,
        bridgeType: formData.bridge_type?.value || "",
        bridgeNumber: formData.bridge_number,
        bridgeDetails: formData.bridge_details,
        cost: formData.cost,
        noOfPiers: noPiers,
        bridgePiers: formData.bridge_piers || [],
        bridgeSpans: (formData.bridge_spans || []).map((s) => ({
          span: s.span,
          type: s.type,
          girders: s.girders,
        })),
      };

      const response = await api.post(
        `${API_BASE_URL}/api/bridge-types/download`,
        payload,
        { responseType: "blob" }
      );

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        `Bridge_Data_${formData.bridge_number || "export"}.xlsx`
      );
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Failed to download Excel:", err);
      alert("Failed to download Excel file.");
    }
  };
  return (
    <div className="row mt-1 mb-3">
      <h3 className="mb-1 d-flex align-center justify-content-center">
        {structureType} Details
      </h3>

      {/* Bridge Basic Information */}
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
                placeholder={
                  bridgeTypesLoading
                    ? "Loading bridge types..."
                    : bridgeTypeOptions.length === 0
                    ? "No bridge types found for this Structure Type"
                    : "Select Bridge Type"
                }
                isSearchable
                isClearable
                isLoading={bridgeTypesLoading}
                isDisabled={isSubmitting || bridgeTypesLoading}
                options={bridgeTypeOptions}
              />
            )}
          />
        </div>

        {/* Hide pier count input for RCC Box */}
        {!isRCCBox && (
          <div className="form-field">
            <label>No Of Piers:</label>
            <input
              type="number"
              className="form-control"
              value={noPiers}
              onChange={handlePierCountChange}
              onWheel={(e) => e.target.blur()}
              min="0"
              placeholder="Enter number of piers"
            />
            {/* Register pier count in form data */}
          
          </div>
        )}
      </div>

      {/* Pier Rows Table — hidden for RCC Box */}
      {!isRCCBox && pierRows.length > 0 && (
        <div className="table-responsive dataTable mt-3">
          <h5 className="mb-2 d-flex align-center justify-content-center">
            Pier Data
          </h5>
          <table className="table table-bordered">
            <thead>
              <tr>
                <th>Pier</th>
                <th>Foundation Type</th>
                <th>No Of Piles</th>
                <th>No Of Lifts</th>
              </tr>
            </thead>
            <tbody>
              {pierRows.map((row, index) => {
                const selectedFoundation = watch(
                  `bridge_piers.${index}.foundation`
                );
                const isPileFoundation =
                  selectedFoundation === "Pile Foundation";

                return (
                  <tr key={index}>
                    <td className="fw-bold">
                      {row.name}
                      {/* Register pier name in form data */}
                      <input
                        type="hidden"
                        {...register(`bridge_piers.${index}.name`)}
                        value={row.name}
                      />
                    </td>
                    <td>
                      <select
                        className="form-control"
                        {...register(`bridge_piers.${index}.foundation`)}
                      >
                        <option value="">Select</option>
                        <option value="Open Foundation">Open Foundation</option>
                        <option value="Pile Foundation">Pile Foundation</option>
                        </select>
                    </td>
                    <td>
                      <input
                        type="number"
                        {...register(`bridge_piers.${index}.piles`)}
                        className="form-control"
                        min="0"
                        // Disabled unless Pile Foundation is selected
                        disabled={!isPileFoundation}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        {...register(`bridge_piers.${index}.lifts`)}
                        className="form-control"
                        min="0"
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Span Rows Table — hidden for RCC Box */}
      {!isRCCBox && spanRows.length > 0 && (
        <div className="table-responsive dataTable mt-3">
          <h5 className="mb-2 d-flex align-center justify-content-center">
            Span Data
          </h5>
          <table className="table table-bordered">
            <thead>
              <tr>
                <th>Span</th>
                <th>Type Of Span</th>
                <th>No Of Girders</th>
              </tr>
            </thead>
            <tbody>
              {spanRows.map((row, index) => (
                <tr key={index}>
                  <td className="fw-bold">
                    {row.span}
                    {/* Register span label in form data */}
                    <input
                      type="hidden"
                      {...register(`bridge_spans.${index}.span`)}
                      value={row.span}
                    />
                  </td>
                  <td>
                    <select
				   	key={`span-type-${index}-${bridgeTypeOptions.length}`} 
                      className="form-control"
                      {...register(`bridge_spans.${index}.type`)}
                      disabled={bridgeTypesLoading}
                    >
                      <option value="">
                        {bridgeTypesLoading
                          ? "Loading..."
                          : bridgeTypeOptions.length === 0
                          ? "No types found"
                          : "Select"}
                      </option>
                      {/* Reuses the same bridgeTypeOptions fetched for
                          Bridge Type above — not a separate API call */}
                      {bridgeTypeOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <input
                      type="number"
                      {...register(`bridge_spans.${index}.girders`)}
                      className="form-control"
                      min="0"        
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Railway Block Section */}
	  <div className="form-check mt-3">
	    <div className="d-flex align-center justify-content-center gap-3">
	      <label className="fw-bold">Railway Block Required?</label>
	      &nbsp;
	      <label>
	        <input type="radio" value="Yes" {...register("railway_block_required")} />
	        &nbsp;Yes
	      </label>
	      &nbsp;
	      <label>
	        <input type="radio" value="No" {...register("railway_block_required")} />
	        &nbsp;No
	      </label>
	    </div>
	  </div>
	  
	  <div className="d-flex justify-content-center mt-3">
	    <button
	      type="button"
	      className="btn btn-success"
	      onClick={handleDownloadExcel}
	    >
	      📋 Download Excel
	    </button>
	  </div>
    </div>
  );
}