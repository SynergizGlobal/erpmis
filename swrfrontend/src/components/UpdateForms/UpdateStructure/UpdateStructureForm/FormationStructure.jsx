import React, { useEffect, useState, useRef } from "react";
import { useFieldArray, useWatch, Controller } from "react-hook-form";
import { BiListPlus, BiTrash } from "react-icons/bi";
import { API_BASE_URL } from "../../../../config";

export default function FormationStructure({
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

  const [formationActivities, setFormationActivities] = useState([]);
  const [loadingActivities, setLoadingActivities] = useState(false);

  // Tracks the *reference* of the initialTypeDetails array we last applied,
  // so we only re-run prefill when the parent actually swaps in new data —
  // not on every render or every loadingActivities toggle.
  const prefilledForRef = useRef(undefined);

  const watchedRows = useWatch({ control, name: "typeDetails" }) || [];

  const loadFormationActivities = async () => {
    try {
      setLoadingActivities(true);

      const response = await fetch(
        `${API_BASE_URL}/ajax/getFormationActivities`,
        {
          method: "GET",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to load activities");
      }

      const data = await response.json();
      const activities = Array.isArray(data) ? data : [];
      setFormationActivities(activities);
    } catch (err) {
      console.error("Formation Activities:", err);
      setFormationActivities([]);
    } finally {
      setLoadingActivities(false);
    }
  };

  useEffect(() => {
    loadFormationActivities();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Prefill rows from initialTypeDetails once activities have finished
  // loading (so <select> options exist to match against). Re-runs only
  // when initialTypeDetails is a genuinely new reference (parent re-fetch),
  // or once loadingActivities flips to false after the initial mount.
  useEffect(() => {
    if (loadingActivities) return;
    if (prefilledForRef.current === initialTypeDetails) return;

    const rows = Array.isArray(initialTypeDetails) ? initialTypeDetails : [];
    const validRows = rows.filter((r) => r && r.structure_id_fk);

    if (validRows.length > 0) {
      replace(
        validRows.map((row) => ({
          fromChainage: row.from_chainage ?? "",
          toChainage: row.to_chainage ?? "",
          activityId: row.activity_fk != null ? String(row.activity_fk) : "",
          sideSlope: row.side_slope ?? "",
        }))
      );
    } else {
      replace([
        { fromChainage: "", toChainage: "", activityId: "", sideSlope: "" },
      ]);
    }

    prefilledForRef.current = initialTypeDetails;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTypeDetails, loadingActivities]);

  const selectedActivityIds = watchedRows
    .map((row) => row?.activityId)
    .filter(Boolean)
    .map(String);

  const allActivitiesUsed =
    formationActivities.length > 0 &&
    fields.length >= formationActivities.length;

  const getOptionsForRow = (currentValue) =>
    formationActivities.filter(
      (activity) =>
        !selectedActivityIds.includes(String(activity.id)) ||
        String(activity.id) === String(currentValue)
    );

  const handleAddRow = () => {
    const unused = formationActivities.find(
      (activity) => !selectedActivityIds.includes(String(activity.id))
    );
    if (!unused) return;

    replace([
      ...watchedRows,
      {
        fromChainage: "",
        toChainage: "",
        activityId: "",
        sideSlope: "",
      },
    ]);
  };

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
              <th style={{ width: "80px" }}>Action</th>
            </tr>
          </thead>

          <tbody>
            {loadingActivities && fields.length === 0 && (
              <tr>
                <td colSpan="5" className="text-center">
                  Loading activities...
                </td>
              </tr>
            )}

            {!loadingActivities && formationActivities.length === 0 && (
              <tr>
                <td colSpan="5" className="text-center">
                  No activities available.
                </td>
              </tr>
            )}

            {fields.map((field, index) => {
              const rowErrors = errors?.typeDetails?.[index] || {};
              const currentValue = watchedRows[index]?.activityId || "";
              const options = getOptionsForRow(currentValue);

              return (
                <tr key={field.id}>
                  <td>
                    <input
                      className={`form-control${
                        rowErrors.fromChainage ? " is-invalid" : ""
                      }`}
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      {...register(`typeDetails.${index}.fromChainage`, {
                        valueAsNumber: true,
                      })}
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
                        rowErrors.toChainage ? " is-invalid" : ""
                      }`}
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      {...register(`typeDetails.${index}.toChainage`, {
                        valueAsNumber: true,
                      })}
                    />
                    {rowErrors.toChainage && (
                      <div className="invalid-feedback d-block">
                        {rowErrors.toChainage.message}
                      </div>
                    )}
                  </td>

				  <td>
				    <Controller
				      name={`typeDetails.${index}.activityId`}
				      control={control}
				      render={({ field }) => (
				        <select
				          className={`form-control${
				            rowErrors.activityId ? " is-invalid" : ""
				          }`}
				          disabled={loadingActivities}
				          value={field.value ?? ""}
				          onChange={field.onChange}
				          onBlur={field.onBlur}
				          ref={field.ref}
				        >
				          <option value="">
				            {loadingActivities ? "Loading..." : "Select Activity"}
				          </option>
				          {options.map((activity) => (
				            <option key={activity.id} value={activity.id}>
				              {activity.activityName}
				            </option>
				          ))}
				        </select>
				      )}
				    />
				    {rowErrors.activityId && (
				      <div className="invalid-feedback d-block">
				        {rowErrors.activityId.message}
				      </div>
				    )}
				  </td>

                  <td>
                    <input
                      className={`form-control${
                        rowErrors.sideSlope ? " is-invalid" : ""
                      }`}
                      type="number"
                      step="0.1"
                      placeholder="0.00"
                      {...register(`typeDetails.${index}.sideSlope`, {
                        valueAsNumber: true,
                      })}
                    />
                    {rowErrors.sideSlope && (
                      <div className="invalid-feedback d-block">
                        {rowErrors.sideSlope.message}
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
          disabled={isSubmitting || allActivitiesUsed || loadingActivities}
          title={
            allActivitiesUsed
              ? "All activities have been added"
              : "Add activity row"
          }
        >
          <BiListPlus size="24" />
        </button>
      </div>
    </div>
  );
}