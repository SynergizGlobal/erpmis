import React from "react";
 
export default function ElectrificationStructure({
  register,
  control,
  errors,
  isSubmitting,
}) {
  return (
    <div className="row mt-1 mb-3">
      <h3 className="mb-1 d-flex align-center justify-content-center">
        Electrification Details
      </h3>
 
      <div className="table-responsive dataTable">
        <table className="table table-bordered">
          <thead>
            <tr>
              <th>Mast Number</th>
              <th>Chainage (km)</th>
              <th>Mast Type</th>
              <th>Height (m)</th>
            </tr>
          </thead>
          <tbody>
            {[0, 1, 2, 3, 4].map((row) => (
              <tr key={row}>
                <td>
                  <input
                    className="form-control"
                    type="text"
                    placeholder="M-001"
                    {...register(
                      `electrification.${row}.mastNumber`
                    )}
                  />
                </td>
                <td>
                  <input
                    className="form-control"
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    {...register(
                      `electrification.${row}.chainage`
                    )}
                  />
                </td>
                <td>
                  <select
                    className="form-control"
                    {...register(
                      `electrification.${row}.mastType`
                    )}
                  >
                    <option value="">Select Type</option>
                    <option value="Steel">Steel</option>
                    <option value="RCC">RCC</option>
                    <option value="Composite">Composite</option>
                  </select>
                </td>
                <td>
                  <input
                    className="form-control"
                    type="number"
                    step="0.1"
                    placeholder="Height"
                    {...register(
                      `electrification.${row}.height`
                    )}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
 
      {/* Additional Electrification Information */}
      <div className="form-row mt-3">
        <div className="form-field">
          <label>Voltage (kV):</label>
          <select
            className="form-control"
            {...register("electrification_voltage")}
          >
            <option value="">Select Voltage</option>
            <option value="1500">1500 V DC</option>
            <option value="25">25 kV AC</option>
          </select>
        </div>
 
        <div className="form-field">
          <label>Traction Substation Count:</label>
          <input
            type="number"
            {...register("electrification_substation_count")}
            className="form-control"
            placeholder="Number of substations"
          />
        </div>
 
        <div className="form-field">
          <label>Feeder Cable Type:</label>
          <select
            className="form-control"
            {...register("electrification_feeder_type")}
          >
            <option value="">Select Type</option>
            <option value="Copper">Copper</option>
            <option value="Aluminum">Aluminum</option>
            <option value="ACSR">ACSR</option>
          </select>
        </div>
 
        <div className="form-field">
          <label>Sectioning Posts:</label>
          <input
            type="number"
            {...register("electrification_sectioning_posts")}
            className="form-control"
            placeholder="Number of posts"
          />
        </div>
      </div>
    </div>
  );
}
 