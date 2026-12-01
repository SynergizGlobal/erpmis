import React, { useEffect, useMemo, useState } from "react";
import styles from "./DesignApprovalMatrix.module.css";

export default function DesignApprovalMatrix() {
    const approvalLevels = [
        { value: "", label: "-" },
        { value: "1", label: "1" },
        { value: "2", label: "2" },
        { value: "3", label: "3" },
        { value: "4", label: "4" },
        { value: "5", label: "5" },
        { value: "6", label: "6" }
    ];

    const [search, setSearch] = useState("");

    const [matrixRows, setMatrixRows] = useState([]);

    useEffect(() => {

        const drawingTypes = [
            "Architectural Drawings",
            "Bridge GAD",
            "ESP",
            "GAD",
            "OHE Drawing",
            "Reinforcement Drawing",
            "Shop Drawing",
            "Signal Layout"
        ];

        setMatrixRows(
            drawingTypes.map((name, index) => ({
                id: index + 1,
                drawing_type_name: name,
                crs: "",
                divisional: "",
                con_hq: "",
                proof_consultant: "",
                site_office: "",
                wr_hq: ""
            }))
        );

    }, []);

    const filteredRows = useMemo(() => {

        return matrixRows.filter(row =>
            row.drawing_type_name
                .toLowerCase()
                .includes(search.toLowerCase())
        );

    }, [matrixRows, search]);

    const handleChange = (rowIndex, field, value) => {

        const updated = [...matrixRows];

        updated[rowIndex][field] = value;

        setMatrixRows(updated);

    };

    const isDisabled = (row, currentField, value) => {

        if (value === "") return false;

        const cols = [
            "crs",
            "divisional",
            "con_hq",
            "proof_consultant",
            "site_office",
            "wr_hq"
        ];

        return cols.some(col =>
            col !== currentField &&
            row[col] === value
        );
    };

    const renderDropdown = (row, rowIndex, field) => {

      const cols = [
          "crs",
          "divisional",
          "con_hq",
          "proof_consultant",
          "site_office",
          "wr_hq"
      ];

      const selectedValues = cols
          .filter(col => col !== field)
          .map(col => row[col]);

      return (
          <select
              className={styles.matrixSelect}
              value={row[field]}
              onChange={(e) =>
                  handleChange(rowIndex, field, e.target.value)
              }
          >
              {approvalLevels
                  .filter(option => {

                      if (option.value === "") return true;

                      // Always keep currently selected value visible
                      if (option.value === row[field]) return true;

                      // Hide values already used in this row
                      return !selectedValues.includes(option.value);

                  })
                  .map(option => (
                      <option
                          key={option.value}
                          value={option.value}
                      >
                          {option.label}
                      </option>
                  ))}
          </select>
      );
  };

    const handleSave = () => {

        console.log(matrixRows);

        alert("Frontend Only");

    };

    return (

        <div className="card">

            <div className="formHeading">
                <h2 className="center-align">
                    Approval Matrix
                </h2>
            </div>

            <div className="innerPage">

                {/* SEARCH */}

                <div className={styles.searchBox}>

                    <input
                        type="text"
                        placeholder="Search Drawing Type"
                        value={search}
                        onChange={(e) =>
                            setSearch(e.target.value)
                        }
                    />

                    {search && (

                        <span
                            className={styles.clear}
                            onClick={() => setSearch("")}
                        >
                            ✕
                        </span>

                    )}

                </div>

                {/* TABLE */}

                <div className={`dataTable ${styles.tableWrapper}`}>

                    <table className={styles.table}>

                        <thead>

                            <tr>

                                <th style={{ width: "300px" }}>
                                    Drawing Type
                                </th>

                                <th style={{ width: "110px" }}>
                                    CRS
                                </th>

                                <th style={{ width: "170px" }}>
                                    Divisional Office
                                </th>

                                <th style={{ width: "120px" }}>
                                    Con. HQ
                                </th>

                                <th style={{ width: "170px" }}>
                                    Proof Consultant
                                </th>

                                <th style={{ width: "140px" }}>
                                    Site Office
                                </th>

                                <th style={{ width: "120px" }}>
                                    WR HQ
                                </th>

                            </tr>

                        </thead>

                        <tbody>

                            {filteredRows.length === 0 && (

                                <tr>

                                    <td
                                        colSpan="7"
                                        className={styles.noData}
                                    >
                                        No Drawing Types Found
                                    </td>

                                </tr>

                            )}

                            {filteredRows.map((row) => {

                                const actualIndex = matrixRows.findIndex(
                                    x => x.id === row.id
                                );

                                return (

                                    <tr key={row.id}>

                                        <td className={styles.typeColumn}>

                                            {row.drawing_type_name}

                                        </td>

                                        <td>

                                            {renderDropdown(
                                                row,
                                                actualIndex,
                                                "crs"
                                            )}

                                        </td>

                                        <td>

                                            {renderDropdown(
                                                row,
                                                actualIndex,
                                                "divisional"
                                            )}

                                        </td>

                                        <td>

                                            {renderDropdown(
                                                row,
                                                actualIndex,
                                                "con_hq"
                                            )}

                                        </td>

                                        <td>

                                            {renderDropdown(
                                                row,
                                                actualIndex,
                                                "proof_consultant"
                                            )}

                                        </td>

                                        <td>

                                            {renderDropdown(
                                                row,
                                                actualIndex,
                                                "site_office"
                                            )}

                                        </td>

                                        <td>

                                            {renderDropdown(
                                                row,
                                                actualIndex,
                                                "wr_hq"
                                            )}

                                        </td>

                                    </tr>

                                );

                            })}

                        </tbody>

                    </table>

                </div>

                <br />

                <div className={styles.topActions}>

                    <button
                        className="btn-2 btn-primary"
                        onClick={handleSave}
                    >
                        Save
                    </button>

                </div>

            </div>

        </div>

    );
}