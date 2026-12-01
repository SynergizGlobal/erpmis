import React, { useState, useMemo } from "react";
import axios from "axios";
import { API_BASE_URL } from "../../config";
import "./CustomReport.css";

const CustomReport = () => {
  const [query, setQuery] = useState("");
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);

  // NEW STATES
  const [search, setSearch] = useState("");
  const [selectedColumns, setSelectedColumns] = useState([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [groupBy, setGroupBy] = useState([]);
  const [orderBy, setOrderBy] = useState("");
  const [orderDir, setOrderDir] = useState("asc");

  // 🎤 Voice
  const startListening = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Voice not supported");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.start();
    setListening(true);

    recognition.onresult = (e) => {
      setQuery(e.results[0][0].transcript);
    };

    recognition.onend = () => setListening(false);
  };

  // 🔄 Generate Report
  const generateReport = async () => {
    if (!query.trim()) return alert("Enter query");

    setLoading(true);
    try {
      const res = await axios.post(
        `${API_BASE_URL}/api/ai/report`,
        { query },
        { withCredentials: true }
      );

      if (!res.data || res.data.length === 0) {
        alert("No data found");
        setData([]);
        return;
      }

      setData(res.data);
      setSelectedColumns(Object.keys(res.data[0])); // default all columns
      setPage(1);

    } catch (err) {
      alert(err?.response?.data || "Error");
    } finally {
      setLoading(false);
    }
  };

  // 🔍 FILTER FIRST
  const filteredData = useMemo(() => {
    return data.filter((row) =>
      Object.values(row).some((val) =>
        String(val).toLowerCase().includes(search.toLowerCase())
      )
    );
  }, [data, search]);
  const sortedData = useMemo(() => {
    if (!orderBy) return filteredData;

    const sorted = [...filteredData].sort((a, b) => {
      const valA = a?.[orderBy];
      const valB = b?.[orderBy];

      if (valA == null) return 1;
      if (valB == null) return -1;

      if (typeof valA === "number" && typeof valB === "number") {
        return orderDir === "asc" ? valA - valB : valB - valA;
      }

      return orderDir === "asc"
        ? String(valA).localeCompare(String(valB))
        : String(valB).localeCompare(String(valA));
    });

    return sorted;
  }, [filteredData, orderBy, orderDir]);

  // 🧠 GROUP NEXT
  const groupedData = useMemo(() => {
    if (groupBy.length === 0) return filteredData;

	const groupRecursive = (rows, groupCols, level = 0) => {
	  if (level >= groupCols.length) return rows;

	  const groups = {};

	  rows.forEach((row) => {
	    const key = row[groupCols[level]] ?? "Others";

	    if (!groups[key]) {
	      groups[key] = [];
	    }
	    groups[key].push(row);
	  });

	  return Object.entries(groups).map(([key, items]) => ({
	    key,
	    field: groupCols[level],
	    children: groupRecursive(items, groupCols, level + 1),
	  }));
	};

    return groupRecursive(sortedData, groupBy);

  }, [filteredData, groupBy]);

  // 📄 PAGINATION LAST
  const paginatedData = useMemo(() => {
    if (groupBy.length > 0) return groupedData;

    return sortedData.slice(
      (page - 1) * pageSize,
      page * pageSize
    );
  }, [sortedData, page, pageSize, groupBy, groupedData]);

  // 📊 Column Toggle
  const toggleColumn = (col) => {
    setSelectedColumns((prev) =>
      prev.includes(col)
        ? prev.filter((c) => c !== col)
        : [...prev, col]
    );
  };
  
  const renderGroupedRows = (nodes, level = 0) => {
    if (!Array.isArray(nodes)) return null;

    return nodes.map((node, i) => {
      
      // GROUP NODE
      if (node && Array.isArray(node.children)) {
        return (
          <React.Fragment key={`group-${level}-${i}`}>
            
            <tr className="table-primary">
              <td colSpan={selectedColumns.length}>
                <strong>
                  {node.field}: {node.key}
                </strong>
              </td>
            </tr>

            {renderGroupedRows(node.children, level + 1)}
          </React.Fragment>
        );
      }

      // LEAF NODE (ARRAY OF ROWS)
      if (Array.isArray(node)) {
        return node.map((row, j) => (
          <tr key={`row-${level}-${i}-${j}`}>
            {selectedColumns.map((col) => (
              <td key={col}>{row?.[col]}</td>
            ))}
          </tr>
        ));
      }

      // SINGLE ROW SAFETY (fallback)
      if (node && typeof node === "object") {
        return (
          <tr key={`row-${level}-${i}`}>
            {selectedColumns.map((col) => (
              <td key={col}>{node?.[col]}</td>
            ))}
          </tr>
        );
      }

      return null;
    });
  };


  // 📥 Excel Export (Selected Columns)
  const downloadExcel = () => {
    if (data.length === 0) return;

    const headers = selectedColumns;
    const rows = filteredData.map((row) =>
      headers.map((h) => row[h])
    );

    let csv =
      headers.join(",") + "\n" +
      rows.map((r) => r.join(",")).join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = "report.csv";
    a.click();
  };

  // 📄 PDF Export
  const downloadPDF = async () => {
    if (!query.trim()) return alert("Generate report first");

    try {
      const res = await axios.post(
        `${API_BASE_URL}/api/ai/report/pdf`,
        { query },   // ✅ ONLY THIS
        {
          responseType: "blob",
          withCredentials: true,
        }
      );

      const url = URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = "report.pdf";
      a.click();

    } catch (err) {
      console.error(err.response?.data || err.message);
      alert("PDF error");
    }
  };

  // 🧠 Header Format
  const formatHeader = (key) =>
    key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <div className="report-container">

      {/* HEADER */}
      <div className="report-card">
        <h2>AI Custom Report</h2>

        <textarea
          className="report-input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ask report..."
        />

        <div className="report-actions">
          <button onClick={generateReport}>
            {loading ? "Generating..." : "Generate"}
          </button>

          <button onClick={downloadExcel}>Excel</button>
          <button onClick={downloadPDF}>PDF</button>
          <button onClick={startListening}>
            {listening ? "🎤..." : "🎤"}
          </button>
        </div>
      </div>

      {/* CONTROLS */}
      {data.length > 0 && (
		<div className="report-controls">

		  {/* 🔍 Search */}
		  <input
		    type="text"
		    placeholder="Search..."
		    value={search}
		    onChange={(e) => setSearch(e.target.value)}
		  />

		  {/* 🧠 Group By */}
		  <label className="fw-bold mb-0" style={{ color: "red" }}>Group By:</label>

		  <div className="d-flex align-items-center gap-2">


		    <select
		      className="form-select form-select-sm w-auto"
		      multiple
		      value={groupBy}
		      onChange={(e) => {
		        const values = Array.from(
		          e.target.selectedOptions,
		          (opt) => opt.value
		        );
		        setGroupBy(values);
		      }}
		    >
		      {data.length > 0 &&
		        Object.keys(data[0]).map((col) => (
		          <option key={col} value={col}>
		            {col.replace(/_/g, " ")}
		          </option>
		        ))}
		    </select>

		  </div>

		  {/* 📊 Column Picker */}
		  <label className="fw-bold mt-1" style={{ color: "red" }}>Columns:</label>
		  <div className="column-picker">
		    {Object.keys(data[0]).map((col) => (
		      <label key={col}>
		        <input
		          type="checkbox"
		          checked={selectedColumns.includes(col)}
		          onChange={() => toggleColumn(col)}
		        />
		        {col.replace(/_/g, " ")}
		      </label>
		    ))}
		  </div>
		  
		  
		  {/* 📊 Order By */}
		  <label className="fw-bold mt-2" style={{ color: "blue" }}>
		    Order By:
		  </label>

		  <div className="d-flex gap-2 align-items-center">

		    <select
		      className="form-select form-select-sm w-auto"
		      value={orderBy}
		      onChange={(e) => setOrderBy(e.target.value)}
		    >
		      <option value="">None</option>
		      {data.length > 0 &&
		        Object.keys(data[0]).map((col) => (
		          <option key={col} value={col}>
		            {col.replace(/_/g, " ")}
		          </option>
		        ))}
		    </select>

		    <select
		      className="form-select form-select-sm w-auto"
		      value={orderDir}
		      onChange={(e) => setOrderDir(e.target.value)}
		    >
		      <option value="asc">Asc</option>
		      <option value="desc">Desc</option>
		    </select>

		  </div>	  

		</div>
      )}

      {/* TABLE */}
      {data.length > 0 && (
        <>
          <div className="report-table-container">
            <table className="report-table">
              <thead>
                <tr>
                  {selectedColumns.map((col) => (
                    <th key={col}>{formatHeader(col)}</th>
                  ))}
                </tr>
              </thead>

			  <tbody>
			    {groupBy.length === 0
			      ? paginatedData.map((row, i) => (
			          <tr key={i}>
			            {selectedColumns.map((col) => (
			              <td key={col}>{row[col]}</td>
			            ))}
			          </tr>
			        ))
			      : renderGroupedRows(groupedData)
			    }
			  </tbody>
            </table>
          </div>

          {/* PAGINATION */}
		  <div className="d-flex justify-content-between align-items-center mt-3">

		    {/* Rows per page */}
		    <div>
		      <label>Rows: </label>
		      <select
		        className="form-select d-inline w-auto ms-2"
		        onChange={(e) => setPageSize(Number(e.target.value))}
		        value={pageSize}
		      >
		        <option value={5}>5</option>
		        <option value={10}>10</option>
		        <option value={20}>20</option>
		        <option value={50}>50</option>
		      </select>
		    </div>

		    {/* Pagination */}
		    <nav>
		      <ul className="pagination mb-0">
		        <li className={`page-item ${page === 1 ? "disabled" : ""}`}>
		          <button className="page-link" onClick={() => setPage(p => p - 1)}>
		            Previous
		          </button>
		        </li>

		        <li className="page-item active">
		          <span className="page-link">
		            {page}
		          </span>
		        </li>

		        <li className={`page-item ${page * pageSize >= filteredData.length ? "disabled" : ""}`}>
		          <button className="page-link" onClick={() => setPage(p => p + 1)}>
		            Next
		          </button>
		        </li>
		      </ul>
		    </nav>

		  </div>
        </>
      )}
    </div>
  );
};

export default CustomReport;