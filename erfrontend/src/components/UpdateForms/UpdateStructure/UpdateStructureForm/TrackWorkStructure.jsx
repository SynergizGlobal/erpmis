import React, { useEffect, useRef } from "react";
import { useFieldArray, useWatch } from "react-hook-form";
import { BiListPlus, BiTrash } from "react-icons/bi";

export default function TrackWorkStructure({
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
          fromChainage: row.from_chainage ?? "",
          toChainage: row.to_chainage ?? "",
          lengthTkm: row.length_tkm ?? "",
        }))
      );
    } else {
      replace([
        {
          fromChainage: "",
          toChainage: "",
          lengthTkm: "",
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
        fromChainage: "",
        toChainage: "",
        lengthTkm: "",
      },
    ]);
  };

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
              <th>Length (TKM)</th>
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
                        rowErrors.fromChainage
                          ? " is-invalid"
                          : ""
                      }`}
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      {...register(
                        `typeDetails.${index}.fromChainage`,
                        {
                          valueAsNumber: true,
                        }
                      )}
                    />

                    {rowErrors.fromChainage && (
                      <div className="invalid-feedback d-block">
                        {rowErrors.fromChainage.message}
                      </div>
                    )}
                  </td>

                  <td>
                    <input
                      className={`form-control${
                        rowErrors.toChainage
                          ? " is-invalid"
                          : ""
                      }`}
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      {...register(
                        `typeDetails.${index}.toChainage`,
                        {
                          valueAsNumber: true,
                        }
                      )}
                    />

                    {rowErrors.toChainage && (
                      <div className="invalid-feedback d-block">
                        {rowErrors.toChainage.message}
                      </div>
                    )}
                  </td>

                  <td>
                    <input
                      className={`form-control${
                        rowErrors.lengthTkm
                          ? " is-invalid"
                          : ""
                      }`}
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      {...register(
                        `typeDetails.${index}.lengthTkm`,
                        {
                          valueAsNumber: true,
                        }
                      )}
                    />

                    {rowErrors.lengthTkm && (
                      <div className="invalid-feedback d-block">
                        {rowErrors.lengthTkm.message}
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