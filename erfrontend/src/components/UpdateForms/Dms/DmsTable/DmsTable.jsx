import React, { useMemo } from "react";
import { useTable, usePagination, useGlobalFilter, useSortBy } from "react-table";
import styles from './DmsTable.module.css';

export default function DmsTable({ 
  columns = [], 
  mockData = [], 
  loading, 
  onRowClick, 
  renderActions,
  pagination,           
  onFilterChange,     
  serverSideSearch = false, 
}) {

  
  const isServerSidePagination = !!pagination;
  const isServerSideSearch = serverSideSearch;

  const data = useMemo(() => Array.isArray(mockData) ? mockData : [], [mockData]);
  const cols = useMemo(() => {
    return columns.map((col) => {
      if (typeof col === "string") {
        return { Header: col, accessor: col, id: col };
      }
      return { ...col, id: col.id || col.accessor };
    });
  }, [columns]);

  const {
    getTableProps,
    getTableBodyProps,
    headerGroups,
    page,
    prepareRow,
    state: { pageIndex, pageSize, globalFilter },
    setGlobalFilter,
    setPageSize,
    pageCount,
    gotoPage,
    nextPage,
    previousPage,
    canNextPage,
    canPreviousPage,
  } = useTable(
    { 
      columns: cols, 
      data, 
      initialState: { pageSize: pagination?.pageSize || 10 },
      // Only set manual pagination when pagination prop exists
      ...(isServerSidePagination && { 
        manualPagination: true,
        pageCount: pagination.totalPages || 0,
      }),
      // Note: we do NOT set manualGlobalFilter – React Table will still handle client‑side filtering
    },
    useGlobalFilter,
    useSortBy,
    usePagination
  );


  const activePage      = isServerSidePagination ? pagination.currentPage  : pageIndex;
  const activePageSize  = isServerSidePagination ? pagination.pageSize     : pageSize;
  const activeTotalRows = isServerSidePagination ? pagination.totalRecords : data.length;
  const activePageCount = isServerSidePagination ? pagination.totalPages   : pageCount;

  const startEntry = activeTotalRows === 0 ? 0 : activePage * activePageSize + 1;
  const endEntry   = Math.min((activePage + 1) * activePageSize, activeTotalRows);

  const handlePageChange = (p) => {
    if (isServerSidePagination) {
      pagination.onPageChange(p);
    } else {
      gotoPage(p);
    }
  };

  const handlePrev = () => {
    if (isServerSidePagination) pagination.onPageChange(pagination.currentPage - 1);
    else previousPage();
  };

  const handleNext = () => {
    if (isServerSidePagination) pagination.onPageChange(pagination.currentPage + 1);
    else nextPage();
  };

  const canPrev = isServerSidePagination ? pagination.currentPage > 0 : canPreviousPage;
  const canNext = isServerSidePagination ? pagination.currentPage < pagination.totalPages - 1 : canNextPage;

  const renderPageNumbers = () => {
    const pages = [];
    const maxVisible = 5;

    let start = Math.max(0, activePage - Math.floor(maxVisible / 2));
    let end   = Math.min(activePageCount - 1, start + maxVisible - 1);

    if (start > 0) {
      pages.push(<button key="start" onClick={() => handlePageChange(0)}>1</button>);
      if (start > 1) pages.push(<span key="dots1">…</span>);
    }

    for (let i = start; i <= end; i++) {
      pages.push(
        <button
          key={i}
          onClick={() => handlePageChange(i)}
          className={i === activePage ? styles.activePage : ""}
        >
          {i + 1}
        </button>
      );
    }

    if (end < activePageCount - 1) {
      if (end < activePageCount - 2) pages.push(<span key="dots2">…</span>);
      pages.push(
        <button key="end" onClick={() => handlePageChange(activePageCount - 1)}>
          {activePageCount}
        </button>
      );
    }

    return pages;
  };

  return (
    <>
      <div className={styles.controls}>
        <select
          value={activePageSize}
          onChange={e => {
            const val = Number(e.target.value);
            if (isServerSidePagination) pagination.onPageSizeChange(val);
            else setPageSize(val);
          }}
        >
          {[10, 25, 50, 100].map(n => <option key={n} value={n}>{n}</option>)}
        </select>

        <input
          placeholder="Search..."
          value={globalFilter || ""}
          onChange={e => {
            if (isServerSideSearch) {
            
              onFilterChange && onFilterChange(e.target.value);
            } else {
           
              setGlobalFilter(e.target.value);
            }
          }}
        />
      </div>

      <table {...getTableProps()} className={styles.table}>
        <thead>
          {headerGroups.map((hg) => (
            <tr {...hg.getHeaderGroupProps()}>
              {hg.headers.map((col) => {
                const { key, ...rest } = col.getHeaderProps();
                return (
                  <th key={key} {...col.getHeaderProps(col.getSortByToggleProps())} style={{ cursor: "pointer" }}>
                    <div className="d-flex align-center justify-content-center">
                      {col.render("Header")}
                      <span style={{ marginLeft: 6, display: "inline-flex", flexDirection: "column", lineHeight: "8px", fontSize: "10px" }}>
                        <span style={{ color: col.isSorted && !col.isSortedDesc ? "#000" : "#ccc" }}>▲</span>
                        <span style={{ color: col.isSorted && col.isSortedDesc  ? "#000" : "#ccc" }}>▼</span>
                      </span>
                    </div>
                  </th>
                );
              })}
            </tr>
          ))}
        </thead>

        <tbody {...getTableBodyProps()}>
          {loading ? (
            <tr><td colSpan={columns.length}>Loading...</td></tr>
          ) : page.length === 0 ? (
            <tr><td colSpan={columns.length}>No data available</td></tr>
          ) : (
            page.map((row) => {
              prepareRow(row);
              const { key, ...restRow } = row.getRowProps();
              return (
                <tr
                  key={key}
                  {...restRow}
                  onClick={() => onRowClick && onRowClick(row.original)}
                  style={{ cursor: onRowClick ? "pointer" : "default" }}
                >
                  {row.cells.map((cell) => {
                    const { key, ...restCell } = cell.getCellProps();
                    if (cell.column.id === "Actions" && renderActions) {
                      return <td key={key} {...restCell}>{renderActions(row.original)}</td>;
                    }
                    return <td key={key} {...restCell}>{cell.render("Cell")}</td>;
                  })}
                </tr>
              );
            })
          )}
        </tbody>
      </table>

      <div className={styles.footer}>
        <span>Showing {startEntry} to {endEntry} of {activeTotalRows} entries</span>
        <div className={styles.pagination}>
          <button onClick={handlePrev} disabled={!canPrev}>Prev</button>
          {renderPageNumbers()}
          <button onClick={handleNext} disabled={!canNext}>Next</button>
        </div>
      </div>
    </>
  );
}