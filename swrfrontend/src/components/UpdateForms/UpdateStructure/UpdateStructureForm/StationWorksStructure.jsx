import React, { useEffect, useState, useRef } from "react";
import { useFieldArray, useWatch, Controller } from "react-hook-form";
import { BiListPlus, BiTrash } from "react-icons/bi";
import { API_BASE_URL } from "../../../../config";

export default function StationWorksStructure({
  register,
  control,
  errors,
  isSubmitting,
  initialTypeDetails,
}) {
  const { fields, replace, remove } = useFieldArray({
    control,
    name: "typeDetails",
  });

  const [stationComponents, setStationComponents] = useState([]);
  const [loadingComponents, setLoadingComponents] = useState(false);

  const prefilledForRef = useRef(undefined);

  const watchedRows = useWatch({
    control,
    name: "typeDetails",
  }) || [];

  const loadStationComponents = async () => {
    try {
      setLoadingComponents(true);

      const response = await fetch(
        `${API_BASE_URL}/ajax/getStationComponents`,
        {
          method: "GET",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to load station components");
      }

      const data = await response.json();

      setStationComponents(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Station Components:", err);
      setStationComponents([]);
    } finally {
      setLoadingComponents(false);
    }
  };

  useEffect(() => {
    loadStationComponents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (loadingComponents) return;
    if (prefilledForRef.current === initialTypeDetails) return;

    const rows = Array.isArray(initialTypeDetails)
      ? initialTypeDetails
      : [];

    const validRows = rows.filter((r) => r && r.structure_id_fk);

    if (validRows.length > 0) {
      replace(
        validRows.map((row) => ({
          componentId:
            row.component_fk != null ? String(row.component_fk) : "",
          availableFlag: row.available_flag?.trim() ?? "",
          description: row.description ?? "",
        }))
      );
    } else {
      replace([
        {
          componentId: "",
          available: "",
          description: "",
        },
      ]);
    }

    prefilledForRef.current = initialTypeDetails;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTypeDetails, loadingComponents]);

  const selectedComponentIds = watchedRows
    .map((row) => row?.componentId)
    .filter(Boolean)
    .map(String);

  const allComponentsUsed =
    stationComponents.length > 0 &&
    fields.length >= stationComponents.length;

  const getOptionsForRow = (currentValue) =>
    stationComponents.filter(
      (component) =>
        !selectedComponentIds.includes(String(component.id)) ||
        String(component.id) === String(currentValue)
    );

  const handleAddRow = () => {
    const unused = stationComponents.find(
      (component) =>
        !selectedComponentIds.includes(String(component.id))
    );

    if (!unused) return;

    replace([
      ...watchedRows,
      {
        componentId: "",
        available: "",
        description: "",
      },
    ]);
  };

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
              <th>Description</th>
              <th style={{ width: "80px" }}>Action</th>
            </tr>
          </thead>

          <tbody>
            {loadingComponents && fields.length === 0 && (
              <tr>
                <td colSpan="5" className="text-center">
                  Loading components...
                </td>
              </tr>
            )}

            {!loadingComponents &&
              stationComponents.length === 0 && (
                <tr>
                  <td colSpan="5" className="text-center">
                    No components available.
                  </td>
                </tr>
              )}

            {fields.map((field, index) => {
              const rowErrors =
                errors?.typeDetails?.[index] || {};

              const currentValue =
                watchedRows[index]?.componentId || "";

              const options = getOptionsForRow(currentValue);

              return (
                <tr key={field.id}>
                  <td>
                    <Controller
                      name={`typeDetails.${index}.componentId`}
                      control={control}
                      render={({ field }) => (
                        <select
                          className={`form-control${
                            rowErrors.componentId
                              ? " is-invalid"
                              : ""
                          }`}
                          disabled={loadingComponents}
                          value={field.value ?? ""}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                          ref={field.ref}
                        >
                          <option value="">
                            {loadingComponents
                              ? "Loading..."
                              : "Select Component"}
                          </option>

                          {options.map((component) => (
                            <option
                              key={component.id}
                              value={component.id}
                            >
                              {component.componentName}
                            </option>
                          ))}
                        </select>
                      )}
                    />

                    {rowErrors.componentId && (
                      <div className="invalid-feedback d-block">
                        {rowErrors.componentId.message}
                      </div>
                    )}
                  </td>

                  <td>
                    <select
                      className={`form-control${
                        rowErrors.availableFlag
                          ? " is-invalid"
                          : ""
                      }`}
                      {...register(
                        `typeDetails.${index}.availableFlag`
                      )}
                    >
                      <option value="">Select</option>
                      <option value="Y">Yes</option>
                      <option value="N">No</option>
                    </select>

                    {rowErrors.availableFlag && (
                      <div className="invalid-feedback d-block">
                        {rowErrors.availableFlag.message}
                      </div>
                    )}
                  </td>


                  <td>
                    <input
                      type="text"
                      className={`form-control${
                        rowErrors.description
                          ? " is-invalid"
                          : ""
                      }`}
                      placeholder="Enter Text"
                      {...register(
                        `typeDetails.${index}.description`
                      )}
                    />

                    {rowErrors.description && (
                      <div className="invalid-feedback d-block">
                        {rowErrors.description.message}
                      </div>
                    )}
                  </td>

                  <td className="text-center">
                    <button
                      type="button"
                      className="btn-2 btn-red"
                      disabled={isSubmitting}
                      onClick={() => remove(index)}
                    >
                      <BiTrash size={20} />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="d-flex justify-content-center mt-2">
        <button
          type="button"
          className="btn-2 btn-green"
          onClick={handleAddRow}
          disabled={
            isSubmitting ||
            allComponentsUsed ||
            loadingComponents
          }
          title={
            allComponentsUsed
              ? "All components have been added"
              : "Add component row"
          }
        >
          <BiListPlus size={24} />
        </button>
      </div>
    </div>
  );
}