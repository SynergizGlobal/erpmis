import React from "react";

export default function TrackWorkStructure({
  register,
  control,
  errors,
  isSubmitting,
}) {
  return (
    <div className="row mt-1 mb-3">
      <h3 className="mb-1 d-flex align-center justify-content-center">
        Track Work Details
      </h3>

      <div className="table-responsive dataTable">
        <table className="table table-bordered">
          <thead>
            <tr>
              <th>From Chainage (km)</th>
              <th>To Chainage (km)</th>
              <th>Length (Km)</th>
              <th>Track Type</th>
              <th>Ballast Depth (mm)</th>
            </tr>
          </thead>
          <tbody>
            {[0, 1, 2, 3, 4].map((row) => (
              <tr key={row}>
                <td>
                  <input
                    className="form-control"
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    {...register(`trackWork.${row}.fromChainage`)}
                  />
                </td>
                <td>
                  <input
                    className="form-control"
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    {...register(`trackWork.${row}.toChainage`)}
                  />
                </td>
                <td>
                  <input
                    className="form-control"
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    {...register(`trackWork.${row}.lengthKm`)}
                  />
                </td>
                <td>
                  <select
                    className="form-control"
                    {...register(`trackWork.${row}.trackType`)}
                  >
                    <option value="">Select Type</option>
                    <option value="BG">Broad Gauge (BG)</option>
                    <option value="MG">Meter Gauge (MG)</option>
                    <option value="NG">Narrow Gauge (NG)</option>
                  </select>
                </td>
                <td>
                  <input
                    className="form-control"
                    type="number"
                    step="10"
                    placeholder="e.g., 300"
                    {...register(`trackWork.${row}.ballastDepth`)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Additional Track Information */}
      <div className="form-row mt-3">
        <div className="form-field">
          <label>Rail Type:</label>
          <select
            className="form-control"
            {...register("track_rail_type")}
          >
            <option value="">Select Rail Type</option>
            <option value="52 kg/m">52 kg/m</option>
            <option value="60 kg/m">60 kg/m</option>
            <option value="90R">90R</option>
            <option value="113A">113A</option>
            <option value="136">136</option>
          </select>
        </div>

        <div className="form-field">
          <label>Sleeper Type:</label>
          <select
            className="form-control"
            {...register("track_sleeper_type")}
          >
            <option value="">Select Sleeper Type</option>
            <option value="Wooden">Wooden</option>
            <option value="RCC">RCC</option>
            <option value="PSC">PSC</option>
            <option value="Steel">Steel</option>
          </select>
        </div>

        <div className="form-field">
          <label>Sleeper Density (per km):</label>
          <input
            type="number"
            {...register("track_sleeper_density")}
            className="form-control"
            placeholder="e.g., 1600"
          />
        </div>

        <div className="form-field">
          <label>Fish Plate Type:</label>
          <select
            className="form-control"
            {...register("track_fish_plate_type")}
          >
            <option value="">Select Type</option>
            <option value="Welded">Welded</option>
            <option value="Bolted">Bolted</option>
          </select>
        </div>
      </div>

      {/* Track Specifications */}
      <div className="form-row mt-3">
        <div className="form-field">
          <label>Curve Radius (m):</label>
          <input
            type="number"
            {...register("track_curve_radius")}
            className="form-control"
            placeholder="Enter curve radius"
          />
        </div>

        <div className="form-field">
          <label>Gradient (%):</label>
          <input
            type="number"
            step="0.01"
            {...register("track_gradient")}
            className="form-control"
            placeholder="e.g., 1.5"
          />
        </div>

        <div className="form-field">
          <label>Speed Limit (km/h):</label>
          <input
            type="number"
            {...register("track_speed_limit")}
            className="form-control"
            placeholder="e.g., 100"
          />
        </div>

        <div className="form-field">
          <label>Formation Width (m):</label>
          <input
            type="number"
            step="0.1"
            {...register("track_formation_width")}
            className="form-control"
            placeholder="Enter formation width"
          />
        </div>
      </div>

      {/* Quality and Testing */}
      <div className="form-row mt-3">
        <div className="form-field">
          <label>CBR Value:</label>
          <input
            type="number"
            step="0.1"
            {...register("track_cbr_value")}
            className="form-control"
            placeholder="Enter CBR value"
          />
        </div>

        <div className="form-field">
          <label>Track Defects Expected:</label>
          <select
            className="form-control"
            {...register("track_defects_expected")}
          >
            <option value="">Select</option>
            <option value="Nil">Nil</option>
            <option value="Minor">Minor</option>
            <option value="Major">Major</option>
          </select>
        </div>

        <div className="form-field">
          <label>Testing Required:</label>
          <select
            className="form-control"
            {...register("track_testing_required")}
          >
            <option value="">Select</option>
            <option value="Yes">Yes</option>
            <option value="No">No</option>
          </select>
        </div>

        <div className="form-field">
          <label>Remarks:</label>
          <textarea
            className="form-control"
            rows="2"
            placeholder="Any additional remarks"
            {...register("track_remarks")}
          />
        </div>
      </div>
    </div>
  );
}