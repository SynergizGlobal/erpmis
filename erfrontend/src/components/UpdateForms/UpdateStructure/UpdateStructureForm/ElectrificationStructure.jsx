import React, { useEffect, useRef } from "react";
import { useFieldArray, useWatch } from "react-hook-form";
import { BiListPlus, BiTrash } from "react-icons/bi";

export default function ElectrificationStructure({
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

  const prefilledForRef = useRef(undefined);

  const watchedRows =
    useWatch({
      control,
      name: "typeDetails",
    }) || [];

  useEffect(() => {
    if (prefilledForRef.current === initialTypeDetails) return;

    const rows = Array.isArray(initialTypeDetails)
      ? initialTypeDetails
      : [];

    const validRows = rows.filter(
      (r) => r && r.structure_id_fk
    );

    if (validRows.length > 0) {
      replace(
        validRows.map((row) => ({
          id: row.id,
          mastNumber: row.mast_number ?? "",
          chainage: row.chainage ?? "",
        }))
      );
    } else {
      replace([
        {
          mastNumber: "",
          chainage: "",
        },
      ]);
    }

    prefilledForRef.current = initialTypeDetails;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTypeDetails]);

  const handleAddRow = () => {
    replace([
      ...watchedRows,
      {
        mastNumber: "",
        chainage: "",
      },
    ]);
  };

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
              <th style={{ width: "80px" }}>Action</th>
            </tr>
          </thead>

          <tbody>
            {fields.map((field, index) => {
              const rowErrors =
                errors?.typeDetails?.[index] || {};

              return (
                <tr key={field.id}>
                  <td>
                    <input
                      className={`form-control${
                        rowErrors.mastNumber
                          ? " is-invalid"
                          : ""
                      }`}
                      type="text"
                      placeholder="Enter Text"
                      {...register(
                        `typeDetails.${index}.mastNumber`
                      )}
                    />

                    {rowErrors.mastNumber && (
                      <div className="invalid-feedback d-block">
                        {rowErrors.mastNumber.message}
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
          disabled={isSubmitting}
        >
          <BiListPlus size={24} />
        </button>
      </div>
    </div>
  );
}