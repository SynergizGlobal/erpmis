import React from "react";
 
export default function StationWorksStructure({
  register,
  control,
  errors,
  isSubmitting,
}) {
  const stationComponents = [
    "Station Building",
    "FOB",
    "HL Platforms",
    "RL Platforms",
    "COP",
    "Tower Wagon Shed",
    "Cabin",
    "Goods Shed",
    "Goomties",
    "ALH",
    "Service Buildings ORH",
    "Service Buildings SRH",
    "Residential Quarters Tier II",
    "Residential Quarters Tier III",
    "Residential Quarters Tier IV",
    "Residential Quarters Tier V",
    "Officers Rest House",
    "Supervisors Rest House",
    "TMS Rest House",
  ];
 
  return (
    <div className="row mt-1 mb-3">
      <h3 className="mb-1 d-flex align-center justify-content-center">
        Station Works Details
      </h3>
 
      <div className="table-responsive dataTable">
        <table className="table table-bordered">
          <thead>
            <tr>
              <th>Component</th>
              <th>Available (Y/N)</th>
              <th>Condition</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            {stationComponents.map((item, index) => (
              <tr key={index}>
                <td className="fw-bold">{item}</td>
                <td>
                  <select
                    className="form-control"
                    {...register(
                      `stationWorks.${index}.available`
                    )}
                  >
                    <option value="">Select</option>
                    <option value="Y">Yes</option>
                    <option value="N">No</option>
                  </select>
                </td>
                <td>
                  <select
                    className="form-control"
                    {...register(
                      `stationWorks.${index}.condition`
                    )}
                  >
                    <option value="">Select</option>
                    <option value="Good">Good</option>
                    <option value="Fair">Fair</option>
                    <option value="Poor">Poor</option>
                    <option value="N/A">N/A</option>
                  </select>
                </td>
                <td>
                  <input
                    className="form-control"
                    type="text"
                    placeholder="Brief description"
                    {...register(
                      `stationWorks.${index}.description`
                    )}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
 
      {/* Additional Station Information */}
      <div className="form-row mt-3">
        <div className="form-field">
          <label>Station Category:</label>
          <select
            className="form-control"
            {...register("station_category")}
          >
            <option value="">Select Category</option>
            <option value="A">Category A</option>
            <option value="B">Category B</option>
            <option value="C">Category C</option>
            <option value="D">Category D</option>
            <option value="E">Category E</option>
          </select>
        </div>
 
        <div className="form-field">
          <label>Station Type:</label>
          <select
            className="form-control"
            {...register("station_type")}
          >
            <option value="">Select Type</option>
            <option value="Passenger">Passenger</option>
            <option value="Freight">Freight</option>
            <option value="Mixed">Mixed</option>
          </select>
        </div>
 
        <div className="form-field">
          <label>Platforms Count:</label>
          <input
            type="number"
            {...register("station_platforms_count")}
            className="form-control"
            placeholder="Number of platforms"
          />
        </div>
 
        <div className="form-field">
          <label>Platform Length (m):</label>
          <input
            type="number"
            step="0.1"
            {...register("station_platform_length")}
            className="form-control"
            placeholder="Enter platform length"
          />
        </div>
      </div>
    </div>
  );
}