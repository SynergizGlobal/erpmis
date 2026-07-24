import React, { useState } from "react";
import styles from './CreateMaterialRfi.module.css';

export default function CreateMaterialRfi() {
   const materialOptions = [
    {
      id: "1",
      name: "Concrete",
      items: [
        "Cement OPC 53",
        "River Sand",
        "20mm Aggregate",
        "Admixture"
      ]
    },
    {
      id: "2",
      name: "Steel",
      items: [
        "Fe500 8mm",
        "Fe500 10mm",
        "Fe500 12mm",
        "Fe500 16mm"
      ]
    },
    {
      id: "3",
      name: "Electrical",
      items: [
        "Copper Cable",
        "PVC Pipe",
        "Junction Box"
      ]
    }
  ];

  const [form, setForm] = useState({
    project: "",
    contract: "",
    item: "",
    material: "",
    batchNo: "",
    location: "",
    inspectionType: "",
    inspectionDate: "",
    inspectionTime: "",
    contractorRepresentative: "",
    description: ""
  });

  const [materialRows, setMaterialRows] = useState([]);

  const handleChange = e => {
    const { name, value } = e.target;

    setForm(prev => ({
      ...prev,
      [name]: value
    }));

    if (name === "material") {
      const selected = materialOptions.find(
        x => x.id === value
      );

      if (selected) {
        setMaterialRows(
          selected.items.map((item, index) => ({
            sno: index + 1,
            material: item,
            quantity: ""
          }))
        );
      } else {
        setMaterialRows([]);
      }
    }
  };

  const handleQtyChange = (index, value) => {
    const updated = [...materialRows];
    updated[index].quantity = value;
    setMaterialRows(updated);
  };

    const handleUnitChange = (index, value) => {
    const updated = [...materialRows];
    updated[index].unit = value;
    setMaterialRows(updated);
  };

  return (
    <div className="card">

      <div className="formHeading">
        <h2 className="center-align">
          Material RFI
        </h2>
      </div>

      <div className="innerPage">

        <div className="form-row">

          <div className="form-field">
            <label>Project</label>
            <select
              name="project"
              value={form.project}
              onChange={handleChange}
            >
              <option value="">Select</option>
              <option>P01</option>
              <option>P02</option>
            </select>
          </div>

          <div className="form-field">
            <label>Contract</label>
            <select
              name="contract"
              value={form.contract}
              onChange={handleChange}
            >
              <option value="">Select</option>
              <option>Contract A</option>
              <option>Contract B</option>
            </select>
          </div>

          <div className="form-field">
            <label>Item</label>
            <select
              name="item"
              value={form.item}
              onChange={handleChange}
            >
              <option value="">Select</option>
              <option>Bridge</option>
              <option>Station</option>
            </select>
          </div>

          <div className="form-field">
            <label>Material</label>
            <select
              name="material"
              value={form.material}
              onChange={handleChange}
            >
              <option value="">Select</option>

              {materialOptions.map(x => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label>Batch/Lot No.</label>
            <input
              name="batchNo"
              value={form.batchNo}
              onChange={handleChange}
            />
          </div>

          <div className="form-field">
            <label>Location</label>
            <input
              name="location"
              value={form.location}
              onChange={handleChange}
            />
          </div>

          <div className="form-field">
            <label>Inspection Type</label>
            <select
              name="inspectionType"
              value={form.inspectionType}
              onChange={handleChange}
            >
              <option value="">Select</option>
              <option>Visual</option>
              <option>Lab Test</option>
            </select>
          </div>

          <div className="form-field">
            <label>Date of Inspection</label>
            <input
              type="date"
              name="inspectionDate"
              value={form.inspectionDate}
              onChange={handleChange}
            />
          </div>

          <div className="form-field">
            <label>Time of Inspection</label>
            <input
              type="time"
              name="inspectionTime"
              value={form.inspectionTime}
              onChange={handleChange}
            />
          </div>

          <div className="form-field">
            <label>Contractor Representative</label>
            <input
              name="contractorRepresentative"
              value={form.contractorRepresentative}
              onChange={handleChange}
            />
          </div>

        </div>
        <div className="form-row">
          <div className="form-field">
            <label>Description</label>
            <textarea
              rows={3}
              name="description"
              value={form.description}
              onChange={handleChange}
            />
          </div>

        </div>

        <br />

        <div className={`dataTable table-responsive ${styles.tableWrapper}`}>

          <table className="table table-bordered align-middle">

            <thead>

              <tr>
                <th style={{ width: "80px" }}>S.No.</th>
                <th style={{ width: "600px" }}>Material</th>
                <th style={{ minWidth: "100px" }}>
                  Inspection Quantity
                </th>
                <th style={{ minWidth: "100px" }}>
                  Unit
                </th>
              </tr>

            </thead>

            <tbody>

              {materialRows.length === 0 && (

                <tr>
                  <td colSpan={3} className="center-align">
                    Select Material
                  </td>
                </tr>

              )}

              {materialRows.map((row, index) => (

                <tr key={index}>

                  <td>{row.sno}</td>

                  <td>{row.material}</td>

                  <td>

                    <input
                      type="number"
                      className={styles.qtyInput}
                      value={row.quantity}
                      onChange={e =>
                        handleQtyChange(index, e.target.value)
                      }
                    />

                  </td>

                  <td>

                    <input
                      type="text"
                      className={styles.unitInput}
                      value={row.unit}
                      onChange={e =>
                        handleUnitChange(index, e.target.value)
                      }
                    />

                  </td>

                </tr>

              ))}

            </tbody>

          </table>

        </div>

        <div className="form-post-buttons">

          <button className="btn btn-primary">
            Create
          </button>

          <button className="btn btn-white">
            Cancel
          </button>

        </div>

      </div>

    </div>
  );
}