import React, { useEffect, useState, useRef } from "react";
import {
  useFieldArray,
  useWatch,
  Controller,
} from "react-hook-form";
import { BiListPlus, BiTrash } from "react-icons/bi";
import { API_BASE_URL } from "../../../../config";

export default function ElectricalFacilitiesStructure({
  register,
  control,
  errors,
  isSubmitting,
  initialTypeDetails,
}) {
  const {
    fields,
    replace,
    remove,
  } = useFieldArray({
    control,
    name: "typeDetails",
  });

  const [buildingTypes, setBuildingTypes] = useState([]);
  const [loadingBuildingTypes, setLoadingBuildingTypes] =
    useState(false);

  const prefilledForRef = useRef(undefined);

  const watchedRows =
    useWatch({
      control,
      name: "typeDetails",
    }) || [];

  const loadBuildingTypes = async () => {
    try {
      setLoadingBuildingTypes(true);

      const response = await fetch(
        `${API_BASE_URL}/ajax/getElectricalFacilitiesBuildingTypes`,
        {
          method: "GET",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to load Building Types");
      }

      const data = await response.json();
      const buildings = Array.isArray(data) ? data : [];

      setBuildingTypes(buildings);
    } catch (err) {
      console.error("Building Types:", err);
      setBuildingTypes([]);
    } finally {
      setLoadingBuildingTypes(false);
    }
  };

  useEffect(() => {
    loadBuildingTypes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (loadingBuildingTypes) return;

    if (prefilledForRef.current === initialTypeDetails) return;

    const rows = Array.isArray(initialTypeDetails)
      ? initialTypeDetails
      : [];

    const validRows = rows.filter((r) => r);

    if (validRows.length > 0) {
      replace(
        validRows.map((row) => ({
          buildingType:
            row.building_type_fk != null
              ? String(row.building_type_fk)
              : "",
          number: row.number ?? "",
          chainage: row.chainage ?? "",
        }))
      );
    } else {
      replace([
        {
          buildingType: "",
          number: "",
          chainage: "",
        },
      ]);
    }

    prefilledForRef.current = initialTypeDetails;

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTypeDetails, loadingBuildingTypes]);

  const selectedBuildingTypes = watchedRows
    .map((row) => row?.buildingType)
    .filter(Boolean)
    .map(String);

  const allBuildingTypesUsed =
    buildingTypes.length > 0 &&
    fields.length >= buildingTypes.length;

  const getOptionsForRow = (currentValue) =>
    buildingTypes.filter(
      (building) =>
        !selectedBuildingTypes.includes(String(building.id)) ||
        String(building.id) === String(currentValue)
    );

  const handleAddRow = () => {
    const unused = buildingTypes.find(
      (building) =>
        !selectedBuildingTypes.includes(String(building.id))
    );

    if (!unused) return;

    replace([
      ...watchedRows,
      {
        buildingType: "",
        number: "",
        chainage: "",
      },
    ]);
  };

  return (
    <div className="row mt-1 mb-3">
      <h3 className="mb-1 d-flex align-center justify-content-center">
        Electrical Facilities Details
      </h3>

      <div className="table-responsive dataTable">
        <table className="table table-bordered">
          <thead>
            <tr>
              <th>Building Type</th>
              <th>Number</th>
              <th>Chainage</th>
              <th style={{ width: "80px" }}>Action</th>
            </tr>
          </thead>

          <tbody>
            {loadingBuildingTypes && fields.length === 0 && (
              <tr>
                <td colSpan="4" className="text-center">
                  Loading Building Types...
                </td>
              </tr>
            )}

            {!loadingBuildingTypes &&
              buildingTypes.length === 0 && (
                <tr>
                  <td colSpan="4" className="text-center">
                    No Building Types Available.
                  </td>
                </tr>
              )}

            {fields.map((field, index) => {
              const rowErrors =
                errors?.typeDetails?.[index] || {};

              const currentValue =
                watchedRows[index]?.buildingType || "";

              const options =
                getOptionsForRow(currentValue);

              return (
                <tr key={field.id}>
                  <td>
                    <Controller
                      name={`typeDetails.${index}.buildingType`}
                      control={control}
                      render={({ field }) => (
                        <select
                          className={`form-control${
                            rowErrors.buildingType
                              ? " is-invalid"
                              : ""
                          }`}
                          disabled={loadingBuildingTypes}
                          value={field.value ?? ""}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                          ref={field.ref}
                        >
                          <option value="">
                            {loadingBuildingTypes
                              ? "Loading..."
                              : "Select Building Type"}
                          </option>

                          {options.map((building) => (
                            <option
                              key={building.id}
                              value={building.id}
                            >
                              {building.buildingType}
                            </option>
                          ))}
                        </select>
                      )}
                    />

                    {rowErrors.buildingType && (
                      <div className="invalid-feedback d-block">
                        {rowErrors.buildingType.message}
                      </div>
                    )}
                  </td>

                  <td>
                    <input
                      className={`form-control${
                        rowErrors.number ? " is-invalid" : ""
                      }`}
                      type="number"
                      placeholder="0"
                      {...register(
                        `typeDetails.${index}.number`,
                        {
                          valueAsNumber: true,
                        }
                      )}
                    />

                    {rowErrors.number && (
                      <div className="invalid-feedback d-block">
                        {rowErrors.number.message}
                      </div>
                    )}
                  </td>

                  <td>
                    <input
                      className={`form-control${
                        rowErrors.chainage
                          ? " is-invalid"
                          : ""
                      }`}
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      {...register(
                        `typeDetails.${index}.chainage`,
                        {
                          valueAsNumber: true,
                        }
                      )}
                    />

                    {rowErrors.chainage && (
                      <div className="invalid-feedback d-block">
                        {rowErrors.chainage.message}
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
            allBuildingTypesUsed ||
            loadingBuildingTypes
          }
          title={
            allBuildingTypesUsed
              ? "All Building Types have been added"
              : "Add Building Type"
          }
        >
          <BiListPlus size={24} />
        </button>
      </div>
    </div>
  );
}