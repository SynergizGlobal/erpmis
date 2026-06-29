import React from "react";

export default function FormationStructure({
  register,
  control,
  errors,
  isSubmitting,
}) {
  const formationActivities = [
    "Earthwork Filling",
    "Earthwork Cutting",
    "Rock Cutting",
    "Railway Earth Filling",
  ];

  return (
    <div className="row mt-1 mb-3">
      <h3 className="mb-1 d-flex align-center justify-content-center">
        Formation Details
      </h3>

      <div className="table-responsive dataTable">
        <table className="table table-bordered">
          <thead>
            <tr>
              <th>From Chainage (km)</th>
              <th>To Chainage (km)</th>
              <th>Activity</th>
              <th>Side Slope</th>
              <th>Quantity</th>
            </tr>
          </thead>
          <tbody>
            {formationActivities.map((activity, index) => (
              <tr key={index}>
                <td>
                  <input
                    className="form-control"
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    {...register(
                      `formationDetails.${index}.fromChainage`
                    )}
                  />
                </td>
                <td>
                  <input
                    className="form-control"
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    {...register(`formationDetails.${index}.toChainage`)}
                  />
                </td>
                <td>
                  <input
                    className="form-control"
                    defaultValue={activity}
                    readOnly
                    disabled
                  />
                </td>
                <td>
                  <input
                    className="form-control"
                    type="number"
                    step="0.1"
                    placeholder="e.g., 1:1"
                    {...register(
                      `formationDetails.${index}.sideSlope`
                    )}
                  />
                </td>
                <td>
                  <input
                    className="form-control"
                    type="number"
                    step="0.01"
                    placeholder="Quantity"
                    {...register(
                      `formationDetails.${index}.quantity`
                    )}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Additional Formation Information */}
      <div className="form-row mt-3">
        <div className="form-field">
          <label>Formation Width (m):</label>
          <input
            type="number"
            step="0.01"
            {...register("formation_width")}
            className="form-control"
            placeholder="Enter width"
          />
        </div>

        <div className="form-field">
          <label>Formation Height (m):</label>
          <input
            type="number"
            step="0.01"
            {...register("formation_height")}
            className="form-control"
            placeholder="Enter height"
          />
        </div>

        <div className="form-field">
          <label>Soil Type:</label>
          <select
            className="form-control"
            {...register("formation_soil_type")}
          >
            <option value="">Select Soil Type</option>
            <option value="Clay">Clay</option>
            <option value="Sandy">Sandy</option>
            <option value="Loam">Loam</option>
            <option value="Rock">Rock</option>
            <option value="Mixed">Mixed</option>
          </select>
        </div>

        <div className="form-field">
          <label>Compaction Required:</label>
          <select
            className="form-control"
            {...register("formation_compaction_required")}
          >
            <option value="">Select</option>
            <option value="Yes">Yes</option>
            <option value="No">No</option>
          </select>
        </div>
      </div>

      {/* Drainage Information */}
      <div className="form-row mt-3">
        <div className="form-field">
          <label>Drainage Required:</label>
          <select
            className="form-control"
            {...register("formation_drainage_required")}
          >
            <option value="">Select</option>
            <option value="Yes">Yes</option>
            <option value="No">No</option>
          </select>
        </div>

        <div className="form-field">
          <label>Drainage Type:</label>
          <select
            className="form-control"
            {...register("formation_drainage_type")}
          >
            <option value="">Select Drainage Type</option>
            <option value="Pipe Drainage">Pipe Drainage</option>
            <option value="French Drain">French Drain</option>
            <option value="Open Ditch">Open Ditch</option>
            <option value="Sub-surface">Sub-surface</option>
          </select>
        </div>

        <div className="form-field">
          <label>Remarks:</label>
          <textarea
            className="form-control"
            rows="2"
            placeholder="Any additional remarks"
            {...register("formation_remarks")}
          />
        </div>
      </div>
    </div>
  );
}