import React, { useState } from "react";
import { Controller } from "react-hook-form";
import Select from "react-select";

export default function BridgeStructure({
  register,
  control,
  errors,
  watch,
  isSubmitting,
  structureType,
}) {
  const [noPiers, setNoPiers] = useState(0);
  const [pierRows, setPierRows] = useState([]);
  const [spanRows, setSpanRows] = useState([]);
  const [showPrerequisites, setShowPrerequisites] = useState(false);
  const [showGroundImprovements, setShowGroundImprovements] = useState(false);
  const [showRailwayBlock, setShowRailwayBlock] = useState(false);

  // Generate pier rows (includes 2 abutments + n piers)
  const generatePierRows = (count) => {
    const rows = [
      {
        name: "Abutment 1",
        foundation: "",
        piles: "",
        lifts: "",
      },
      {
        name: "Abutment 2",
        foundation: "",
        piles: "",
        lifts: "",
      },
    ];

    for (let i = 1; i <= count; i++) {
      rows.push({
        name: `Pier ${i}`,
        foundation: "",
        piles: "",
        lifts: "",
      });
    }

    setPierRows(rows);
  };

  // Generate span rows
  const generateSpanRows = (count) => {
    const spans = [];
    let previous = "A1";

    for (let i = 1; i <= count; i++) {
      spans.push({
        span: `${previous}-P${i}`,
        spanType: "",
        girders: "",
      });

      previous = `P${i}`;
    }

    spans.push({
      span: `${previous}-A2`,
      spanType: "",
      girders: "",
    });

    setSpanRows(spans);
  };

  // Handle pier count change
  const handlePierCountChange = (e) => {
    const count = Number(e.target.value);
    setNoPiers(count);
    generatePierRows(count);
    generateSpanRows(count);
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
                placeholder="Select Bridge Type"
                isSearchable
                isDisabled={isSubmitting}
                options={[
                  { value: "Steel", label: "Steel" },
                  { value: "Concrete", label: "Concrete" },
                  { value: "RCC", label: "RCC" },
                  { value: "PSC", label: "PSC" },
                  { value: "Composite", label: "Composite" },
                ]}
              />
            )}
          />
        </div>

        <div className="form-field">
          <label>Bridge Number:</label>
          <input
            type="text"
            {...register("bridge_number")}
            placeholder="e.g., BR-001"
            className="form-control"
          />
        </div>

        <div className="form-field">
          <label>Bridge Details:</label>
          <input
            type="text"
            {...register("bridge_details")}
            placeholder="Bridge description"
            className="form-control"
          />
        </div>

        <div className="form-field">
          <label>Cost:</label>
          <input
            type="number"
            {...register("bridge_cost")}
            placeholder="Enter cost"
            className="form-control"
          />
        </div>

        <div className="form-field">
          <label>Start Date:</label>
          <input
            type="date"
            {...register("bridge_start_date")}
            className="form-control"
          />
        </div>

        <div className="form-field">
          <label>End Date:</label>
          <input
            type="date"
            {...register("bridge_end_date")}
            className="form-control"
          />
        </div>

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
        </div>
      </div>

      {/* Pier Rows Table */}
      {pierRows.length > 0 && (
        <div className="table-responsive dataTable mt-3">
          <h5 className="mb-2 d-flex align-center justify-content-center">
            Pier Foundation Details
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
              {pierRows.map((row, index) => (
                <tr key={index}>
                  <td className="fw-bold">{row.name}</td>
                  <td>
                    <select
                      className="form-control"
                      {...register(`bridge_piers.${index}.foundation`)}
                    >
                      <option value="">Select</option>
                      <option value="Open Foundation">
                        Open Foundation
                      </option>
                      <option value="Pile Foundation">
                        Pile Foundation
                      </option>
                      <option value="Raft Foundation">
                        Raft Foundation
                      </option>
                      <option value="Well Foundation">
                        Well Foundation
                      </option>
                    </select>
                  </td>
                  <td>
                    <input
                      type="number"
                      {...register(`bridge_piers.${index}.piles`)}
                      className="form-control"
                      min="0"
                      placeholder="0"
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      {...register(`bridge_piers.${index}.lifts`)}
                      className="form-control"
                      min="0"
                      placeholder="0"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Span Rows Table */}
      {spanRows.length > 0 && (
        <div className="table-responsive dataTable mt-3">
          <h5 className="mb-2 d-flex align-center justify-content-center">
            Span Details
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
                  <td className="fw-bold">{row.span}</td>
                  <td>
                    <select
                      className="form-control"
                      {...register(`bridge_spans.${index}.type`)}
                    >
                      <option value="">Select</option>
                      <option value="Simply Supported">
                        Simply Supported
                      </option>
                      <option value="Continuous">Continuous</option>
                      <option value="Cantilever">Cantilever</option>
                      <option value="Arch">Arch</option>
                      <option value="Cable Stayed">Cable Stayed</option>
                      <option value="Suspension">Suspension</option>
                    </select>
                  </td>
                  <td>
                    <input
                      type="number"
                      {...register(`bridge_spans.${index}.girders`)}
                      className="form-control"
                      min="0"
                      placeholder="0"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Prerequisites Section */}
      <div className="form-check mt-3">
        <div className="d-flex align-center justify-content-center gap-3">
          <label className="fw-bold">
            Any Prerequisites for starting work?
          </label>
          &nbsp;
          <label>
            <input
              type="radio"
              checked={showPrerequisites === true}
              onChange={() => setShowPrerequisites(true)}
            />
            &nbsp;Yes
          </label>
          &nbsp;
          <label>
            <input
              type="radio"
              checked={showPrerequisites === false}
              onChange={() => setShowPrerequisites(false)}
            />
            &nbsp;No
          </label>
        </div>
      </div>

      {showPrerequisites && (
        <div className="table-responsive mt-3">
          <h5 className="mb-2 d-flex align-center justify-content-center">
            Prerequisites Activity Data
          </h5>

          <div className="table-responsive dataTable">
            <table className="table table-bordered">
              <thead>
                <tr>
                  <th>Component</th>
                  <th>Prerequisites Activity</th>
                </tr>
              </thead>
              <tbody>
                {pierRows.map((row, index) => (
                  <tr key={index}>
                    <td className="fw-bold">{row.name}</td>
                    <td>
                      <input
                        className="form-control"
                        placeholder="Enter prerequisites activity"
                        {...register(
                          `bridge_prerequisites.${index}.activity`
                        )}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Ground Improvements Section */}
      <div className="form-check mt-3">
        <div className="d-flex align-center justify-content-center gap-3">
          <label className="fw-bold">Any Ground Improvements?</label>
          &nbsp;
          <label>
            <input
              type="radio"
              checked={showGroundImprovements === true}
              onChange={() => setShowGroundImprovements(true)}
            />
            &nbsp;Yes
          </label>
          &nbsp;
          <label>
            <input
              type="radio"
              checked={showGroundImprovements === false}
              onChange={() => setShowGroundImprovements(false)}
            />
            &nbsp;No
          </label>
        </div>
      </div>

      {showGroundImprovements && (
        <div className="table-responsive dataTable mt-3">
          <h5 className="mb-2 d-flex align-center justify-content-center">
            Ground Improvements Data
          </h5>

          <table className="table table-bordered">
            <thead>
              <tr>
                <th>Component</th>
                <th>Ground Improvements Activity</th>
              </tr>
            </thead>
            <tbody>
              {pierRows.map((row, index) => (
                <tr key={index}>
                  <td className="fw-bold">{row.name}</td>
                  <td>
                    <input
                      className="form-control"
                      placeholder="Enter ground improvements activity"
                      {...register(
                        `bridge_ground_improvements.${index}.activity`
                      )}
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
            <input
              type="radio"
              checked={showRailwayBlock === true}
              onChange={() => setShowRailwayBlock(true)}
            />
            &nbsp;Yes
          </label>
          &nbsp;
          <label>
            <input
              type="radio"
              checked={showRailwayBlock === false}
              onChange={() => setShowRailwayBlock(false)}
            />
            &nbsp;No
          </label>
        </div>
      </div>

      {showRailwayBlock && (
        <div className="table-responsive dataTable mt-3">
          <h5 className="mb-2 d-flex align-center justify-content-center">
            Railway Block Activity Data
          </h5>

          <table className="table table-bordered">
            <thead>
              <tr>
                <th>Component</th>
                <th>Railway Block Activity</th>
              </tr>
            </thead>
            <tbody>
              {pierRows.map((row, index) => (
                <tr key={index}>
                  <td className="fw-bold">{row.name}</td>
                  <td>
                    <input
                      className="form-control"
                      placeholder="Enter railway block activity"
                      {...register(
                        `bridge_railway_block.${index}.activity`
                      )}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}