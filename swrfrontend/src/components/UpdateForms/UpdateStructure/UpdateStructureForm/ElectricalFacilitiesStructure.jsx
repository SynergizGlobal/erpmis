import React from "react";
 
export default function ElectricalFacilitiesStructure({
  register,
  control,
  errors,
  isSubmitting,
}) {
  const facilityTypes = [
    "Relay Hut",
    "11 KV Substation",
    "33 KV Substation",
    "SP",
    "SSP",
    "TSS",
  ];
 
  return (
    <div className="row mt-1 mb-3">
      <h3 className="mb-1 d-flex align-center justify-content-center">
        Electrical Facilities Details
      </h3>
 
      <div className="table-responsive dataTable">
        <table className="table table-bordered">
          <thead>
            <tr>
              <th>Facility Type</th>
              <th>Number</th>
              <th>Chainage (km)</th>
              <th>Capacity</th>
            </tr>
          </thead>
          <tbody>
            {facilityTypes.map((item, index) => (
              <tr key={index}>
                <td className="fw-bold">{item}</td>
                <td>
                  <input
                    className="form-control"
                    type="number"
                    placeholder="0"
                    {...register(
                      `electricalFacilities.${index}.number`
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
                      `electricalFacilities.${index}.chainage`
                    )}
                  />
                </td>
                <td>
                  <input
                    className="form-control"
                    type="text"
                    placeholder="e.g., 1000 kVA"
                    {...register(
                      `electricalFacilities.${index}.capacity`
                    )}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
 
      {/* Additional Electrical Facilities Information */}
      <div className="form-row mt-3">
        <div className="form-field">
          <label>Transformer Capacity (kVA):</label>
          <input
            type="number"
            {...register("electrical_transformer_capacity")}
            className="form-control"
            placeholder="e.g., 2000"
          />
        </div>
 
        <div className="form-field">
          <label>Power Factor:</label>
          <input
            type="number"
            step="0.01"
            min="0"
            max="1"
            {...register("electrical_power_factor")}
            className="form-control"
            placeholder="e.g., 0.95"
          />
        </div>
 
        <div className="form-field">
          <label>Distribution Voltage:</label>
          <select
            className="form-control"
            {...register("electrical_distribution_voltage")}
          >
            <option value="">Select Voltage</option>
            <option value="11 kV">11 kV</option>
            <option value="33 kV">33 kV</option>
            <option value="66 kV">66 kV</option>
            <option value="132 kV">132 kV</option>
          </select>
        </div>
 
        <div className="form-field">
          <label>Cable Type:</label>
          <select
            className="form-control"
            {...register("electrical_cable_type")}
          >
            <option value="">Select Type</option>
            <option value="XLPE">XLPE</option>
            <option value="PVC">PVC</option>
            <option value="Paper">Paper</option>
          </select>
        </div>
      </div>
    </div>
  );
}
 