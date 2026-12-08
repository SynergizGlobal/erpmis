import { useEffect, useMemo } from "react";
import {
  AlertTriangle,
  Filter,
  Maximize2,
  Minimize2,
  Search,
} from "lucide-react";
import { getEffectiveValue } from "./boqReviewFixtures";
import styles from "./BOQReviewModal.module.css";

const LOW_CONFIDENCE_LIMIT = 0.8;

const formatReadOnlyValue = (column, value) => {
  if (value === "" || value === null || value === undefined) return "–";
  if (column.dataType === "currency") {
    return new Intl.NumberFormat("en-IN", {
      maximumFractionDigits: 2,
    }).format(Number(value));
  }
  return value;
};

const buildColumnGroups = (columns) =>
  columns.reduce((groups, column) => {
    // Fallback to "Details" if the group is somehow missing
    const groupLabel = column.group || "Details";
    const previousGroup = groups[groups.length - 1];
    
    if (previousGroup?.label === groupLabel) {
      previousGroup.span += 1;
    } else {
      groups.push({ label: groupLabel, span: 1 });
    }
    return groups;
  }, []);

const ExtractedBOQTable = ({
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
  activeFilter,
  onFilterChange,
  expanded,
  onToggleExpanded,
  focusTarget,
}) => {
  const groups = useMemo(() => buildColumnGroups(columns), [columns]);

  const visibleRows = useMemo(() => {
    const normalizedSearch = searchQuery.trim().toLowerCase();

    return rows.filter((row) => {
      const itemCode = String(
        getEffectiveValue(row, "itemCode", draftChanges),
      ).toLowerCase();
      const description = String(
        getEffectiveValue(row, "itemDescription", draftChanges),
      ).toLowerCase();
      const rowErrors = Object.keys(errors).some((key) =>
        key.startsWith(`${row.id}:`),
      );
      const rowModified = Boolean(
        draftChanges[row.id] && Object.keys(draftChanges[row.id]).length,
      );
      const rowLowConfidence = Object.values(row.confidence || {}).some(
        (confidence) => confidence < LOW_CONFIDENCE_LIMIT,
      );

      const matchesSearch =
        !normalizedSearch ||
        itemCode.includes(normalizedSearch) ||
        description.includes(normalizedSearch);

      const matchesFilter =
        activeFilter === "all" ||
        (activeFilter === "modified" && rowModified) ||
        (activeFilter === "low-confidence" && rowLowConfidence) ||
        (activeFilter === "errors" && rowErrors);

      return matchesSearch && matchesFilter;
    });
  }, [activeFilter, draftChanges, errors, rows, searchQuery]);

  useEffect(() => {
    if (!focusTarget) return;
    const cell = document.querySelector(
      `[data-review-cell="${focusTarget.rowId}:${focusTarget.columnKey}"]`,
    );
    if (!cell) return;
    cell.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" });
    cell.focus({ preventScroll: true });
  }, [focusTarget]);

  const renderEditor = (row, column) => {
    const value = getEffectiveValue(row, column.key, draftChanges);
    const errorKey = `${row.id}:${column.key}`;
    const error = errors[errorKey];
    const errorId = `boq-error-${row.id}-${column.key}`;
    const commonProps = {
      value,
      disabled,
      "aria-label": `${column.label}, row ${row.values.rowNumber}`,
      "aria-invalid": Boolean(error),
      "aria-describedby": error ? errorId : undefined,
      "data-review-cell": errorKey,
      onChange: (event) => onCellChange(row.id, column.key, event.target.value),
      onFocus: () => onSelectPage(row.sourcePage),
    };

    let editor;
    if (column.dataType === "select") {
      editor = (
        <select {...commonProps}>
          <option value="">Select</option>
          {column.options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      );
    } else if (column.dataType === "multiline-text") {
      editor = <textarea {...commonProps} rows="2" />;
    } else {
      const isNumber = ["decimal", "currency", "integer"].includes(
        column.dataType,
      );
      editor = (
        <input
          {...commonProps}
          type={isNumber ? "number" : "text"}
          step={column.dataType === "integer" ? "1" : "any"}
        />
      );
    }

    return (
      <>
        {editor}
        {error ? (
          <span className={styles.cellError} id={errorId}>
            {error}
          </span>
        ) : null}
      </>
    );
  };

  return (
    <section
      className={`${styles.dataPanel} ${expanded ? styles.dataPanelExpanded : ""}`}
      aria-labelledby="extracted-data-title"
    >
      <div className={styles.dataPanelHeader}>
        <h3 id="extracted-data-title">Extracted Data – Accepted LOA</h3>
        <div className={styles.dataTools}>
          <label className={styles.dataSearch}>
            <span className={styles.visuallyHidden}>Search extracted items</span>
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              placeholder="Search item code or description"
              value={searchQuery}
              onChange={(event) => onSearchChange(event.target.value)}
            />
          </label>

          <label className={styles.filterControl}>
            <Filter size={15} aria-hidden="true" />
            <span className={styles.visuallyHidden}>Filter extracted items</span>
            <select
              value={activeFilter}
              onChange={(event) => onFilterChange(event.target.value)}
            >
              <option value="all">All</option>
              <option value="modified">Modified</option>
              <option value="low-confidence">Low confidence</option>
              <option value="errors">Validation errors</option>
            </select>
          </label>

          <button
            type="button"
            className={styles.iconButton}
            onClick={onToggleExpanded}
            aria-label={expanded ? "Restore split view" : "Expand extracted data"}
            title={expanded ? "Restore split view" : "Expand extracted data"}
          >
            {expanded ? (
              <Minimize2 size={17} aria-hidden="true" />
            ) : (
              <Maximize2 size={17} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      <div className={styles.extractedTableWrapper}>
        <table className={styles.extractedTable}>
          <caption className={styles.visuallyHidden}>
            Extracted and editable BOQ line items
          </caption>
          <colgroup>
            {columns.map((column) => (
              <col key={column.id || column.key} style={{ width: column.width }} />
            ))}
          </colgroup>
          <thead>
            <tr className={styles.groupHeader}>
              {groups.map((group, index) => (
                <th key={`${group.label}-${index}`} colSpan={group.span} scope="colgroup">
                  {group.label}
                </th>
              ))}
            </tr>
            <tr>
              {columns.map((column) => (
                <th key={column.id || column.key} scope="col">
                  {column.label}
                  {column.required ? <span aria-hidden="true"> *</span> : null}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visibleRows.length ? (
              visibleRows.map((row) => (
                <tr key={row.id}>
                  {columns.map((column) => {
                    const confidence = row.confidence?.[column.key];
                    const modified = Object.prototype.hasOwnProperty.call(
                      draftChanges[row.id] ?? {},
                      column.key,
                    );
                    const value = getEffectiveValue(row, column.key, draftChanges);

                    return (
                      <td
                        key={column.id || column.key}
                        className={`${modified ? styles.modifiedCell : ""} ${
                          errors[`${row.id}:${column.key}`] ? styles.invalidCell : ""
                        }`}
                      >
                        <div className={styles.cellContent}>
                          {column.key === "rowNumber" ? (
                            <button
                              type="button"
                              className={styles.sourcePageButton}
                              onClick={() => onSelectPage(row.sourcePage)}
                              aria-label={`Show source page ${row.sourcePage} for row ${value}`}
                            >
                              {value}
                            </button>
                          ) : column.editable && !approved ? (
                            renderEditor(row, column)
                          ) : (
                            <span>{formatReadOnlyValue(column, value)}</span>
                          )}

                          {confidence !== undefined && confidence < LOW_CONFIDENCE_LIMIT ? (
                            <span
                              className={styles.confidenceWarning}
                              title={`Low extraction confidence: ${Math.round(
                                confidence * 100,
                              )}%`}
                              aria-label={`Low extraction confidence ${Math.round(
                                confidence * 100,
                              )} percent`}
                            >
                              <AlertTriangle size={14} aria-hidden="true" />
                            </span>
                          ) : null}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={columns.length} className={styles.noExtractedRows}>
                  No extracted rows match the current search and filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
};

export default ExtractedBOQTable;