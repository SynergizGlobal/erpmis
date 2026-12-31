import { useEffect, useMemo } from "react";
import {
  Maximize2,
  Minimize2,
  Search,
} from "lucide-react";
import styles from "./BOQReviewModal.module.css";

const formatValue = (column, value) => {
  if (value === "" || value === null || value === undefined) return "–";
  if (column.type === "number" && value !== "" && !Number.isNaN(Number(value))) {
    const num = Number(value);
    if (num <= 1.0001) {
      return `${(num * 100).toFixed(3).replace(/\.?0+$/, "")}%`;
    }
    return value;
  }
  return value;
};

const getValue = (row, key, draftChanges) => {
  const edited = draftChanges?.[row.id];
  if (edited && Object.prototype.hasOwnProperty.call(edited, key)) return edited[key];
  return row.values?.[key];
};

const buildGroups = (columns) =>
  columns.reduce((groups, col) => {
    const label = col.group || "Details";
    const last = groups[groups.length - 1];
    if (last?.label === label) last.span += 1;
    else groups.push({ label, span: 1 });
    return groups;
  }, []);

const ScheduleGTable = ({
  columns,
  rows,
  draftChanges,
  errors,
  onCellChange,
  onSelectPage,
  disabled,
  approved,
  searchQuery,
  onSearchChange,
  expanded,
  onToggleExpanded,
  focusTarget,
}) => {
  const groups = useMemo(() => buildGroups(columns), [columns]);

  const visibleRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) => {
      const dept = String(getValue(row, "department", draftChanges) ?? "").toLowerCase();
      const cat = String(getValue(row, "itemCategory", draftChanges) ?? "").toLowerCase();
      const sub = String(getValue(row, "itemSubCategory", draftChanges) ?? "").toLowerCase();
      const stage = String(getValue(row, "paymentStage", draftChanges) ?? "").toLowerCase();
      return dept.includes(q) || cat.includes(q) || sub.includes(q) || stage.includes(q);
    });
  }, [rows, searchQuery, draftChanges]);

  useEffect(() => {
    if (!focusTarget) return;
    const cell = document.querySelector(
      `[data-review-cell="${focusTarget.rowId}:${focusTarget.columnKey}"]`
    );
    if (cell) {
      cell.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" });
      cell.focus({ preventScroll: true });
    }
  }, [focusTarget]);

  const renderEditor = (row, column) => {
    const value = getValue(row, column.key, draftChanges);
    const errorKey = `${row.id}:${column.key}`;
    const error = errors[errorKey];
    const errorId = `boq-error-${row.id}-${column.key}`;
    const common = {
      value: value ?? "",
      disabled,
      "aria-label": `${column.label}, row ${row.values.id ?? ""}`,
      "aria-invalid": Boolean(error),
      "aria-describedby": error ? errorId : undefined,
      "data-review-cell": errorKey,
      onChange: (e) => onCellChange(row.id, column.key, e.target.value),
      onFocus: () => onSelectPage(row.sourcePage),
    };

    if (column.multiline) {
      return (
        <>
          <textarea {...common} rows={2} />
          {error ? <span className={styles.cellError} id={errorId}>{error}</span> : null}
        </>
      );
    }
    return (
      <>
        <input {...common} type={column.type === "number" ? "number" : "text"} step="any" />
        {error ? <span className={styles.cellError} id={errorId}>{error}</span> : null}
      </>
    );
  };

  return (
    <section
      className={`${styles.dataPanel} ${expanded ? styles.dataPanelExpanded : ""}`}
      aria-labelledby="schedule-g-title"
    >
      <div className={styles.dataPanelHeader}>
        <h3 id="schedule-g-title">Extracted Data – Schedule G</h3>
        <div className={styles.dataTools}>
          <label className={styles.dataSearch}>
            <span className={styles.visuallyHidden}>Search Schedule G rows</span>
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              placeholder="Search department, category or stage"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </label>
          <button
            type="button"
            className={styles.iconButton}
            onClick={onToggleExpanded}
            aria-label={expanded ? "Restore split view" : "Expand Schedule G"}
            title={expanded ? "Restore split view" : "Expand Schedule G"}
          >
            {expanded ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
          </button>
        </div>
      </div>

      <div className={styles.extractedTableWrapper}>
        <table className={styles.extractedTable}>
          <caption className={styles.visuallyHidden}>Extracted Schedule G rows</caption>
          <colgroup>
            {columns.map((c) => (
              <col key={c.key} style={{ width: c.width }} />
            ))}
          </colgroup>
          <thead>
            <tr className={styles.groupHeader}>
              {groups.map((g, i) => (
                <th key={`${g.label}-${i}`} colSpan={g.span} scope="colgroup">
                  {g.label}
                </th>
              ))}
            </tr>
            <tr>
              {columns.map((c) => (
                <th key={c.key} scope="col">
                  {c.label}
                  {c.required ? <span aria-hidden="true"> *</span> : null}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visibleRows.length ? (
              visibleRows.map((row) => (
                <tr key={row.id}>
                  {columns.map((column) => {
                    const modified = Object.prototype.hasOwnProperty.call(
                      draftChanges[row.id] ?? {},
                      column.key
                    );
                    const value = getValue(row, column.key, draftChanges);
                    const error = errors[`${row.id}:${column.key}`];

                    return (
                      <td
                        key={column.key}
                        className={`${modified ? styles.modifiedCell : ""} ${
                          error ? styles.invalidCell : ""
                        }`}
                      >
                        <div className={styles.cellContent}>
                          {column.editable && !approved ? (
                            renderEditor(row, column)
                          ) : (
                            <span>{formatValue(column, value)}</span>
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={columns.length} className={styles.noExtractedRows}>
                  No Schedule G rows match the search.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
};

export default ScheduleGTable;