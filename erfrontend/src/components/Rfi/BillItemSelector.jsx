import React, { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import styles from './WorkRFI.module.css';

const formatQty = (value) => {
    if (value === null || value === undefined || value === '') return '';
    const n = Number(String(value).replace(/,/g, ''));
    return Number.isNaN(n)
        ? String(value)
        : n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

export default function BillItemSelector({
    disabled = false,
    schedules = [],
    loading = false,
    selectedItems = [],
    onToggle,
}) {
    const [expandedScheduleIds, setExpandedScheduleIds] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const deferredSearchQuery = useDeferredValue(searchQuery);
    const normalizedSearchQuery = deferredSearchQuery.trim().toLowerCase();
    const isSearching = normalizedSearchQuery.length > 0;

    const selectedItemCodes = useMemo(
        () => new Set(selectedItems.map((item) => item.code)),
        [selectedItems]
    );

    const visibleSchedules = useMemo(() => {
        if (!isSearching) return schedules;

        return schedules.flatMap((schedule) => {
            const matchingItems = schedule.items.filter((item) => {
                const code = String(item.code ?? '').toLowerCase();
                const description = String(item.description ?? '').toLowerCase();

                return code.includes(normalizedSearchQuery)
                    || description.includes(normalizedSearchQuery);
            });

            return matchingItems.length
                ? [{ ...schedule, items: matchingItems }]
                : [];
        });
    }, [isSearching, normalizedSearchQuery, schedules]);

    // Open the first schedule when a new list arrives.
    // Open the schedule that holds the selected item; otherwise the first one.
    useEffect(() => {
        if (schedules.length === 0) return;

        const withSelection = schedules
            .filter((schedule) => schedule.items.some(
                (item) => selectedItemCodes.has(item.code)
            ))
            .map((s) => s.id);

        setExpandedScheduleIds(
            withSelection.length ? withSelection : [schedules[0].id]
        );
        // Selection changes should not overwrite the user's expansion choices.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [schedules]);

    const toggleSchedule = (scheduleId) => {
        setExpandedScheduleIds((prev) =>
            prev.includes(scheduleId)
                ? prev.filter((id) => id !== scheduleId)
                : [...prev, scheduleId]
        );
    };


    return (
        <div className={styles.boqSelector}>
            <div className={styles.boqSearchBar}>
                {searchQuery.length > 0 && <span
                    id="bill-item-search-status"
                    className={styles.boqSearchStatus}
                    role="status"
                    aria-live="polite"
                >
                    Matched <strong>{visibleSchedules.length}</strong> documents
                </span>}

                <div className={styles.boqSearchControl}>
                    <label
                        className={styles.srOnly}
                        htmlFor="bill-item-search"
                    >
                        Search bill items
                    </label>
                    <Search
                        className={styles.boqSearchIcon}
                        size={17}
                        aria-hidden="true"
                    />
                    <input
                        id="bill-item-search"
                        type="search"
                        name="bill-item-search"
                        value={searchQuery}
                        onChange={(event) => setSearchQuery(event.target.value)}
                        placeholder="Search item code or description"
                        disabled={loading || schedules.length === 0}
                        aria-describedby="bill-item-search-status"
                        autoComplete="off"
                    />
                    {searchQuery ? (
                        <button
                            type="button"
                            className={styles.boqSearchClear}
                            onClick={() => setSearchQuery('')}
                            aria-label="Clear bill item search"
                            title="Clear search"
                        >
                            <X size={16} aria-hidden="true" />
                        </button>
                    ) : null}
                </div>
            </div>
            <div className={styles.boqTableWrapper}>
                <table className={styles.boqTable}>
                    <colgroup>
                        <col className={styles.boqCheckboxColumn} />
                        <col className={styles.boqSerialColumn} />
                        <col />
                        <col className={styles.boqCodeColumn} />
                        <col className={styles.boqQuantityColumn} />
                        <col className={styles.boqUnitColumn} />
                    </colgroup>
                    <thead>
                        <tr>
                            <th scope="col">
                                <span className={styles.srOnly}>Select</span>
                            </th>
                            <th scope="col">S. No.</th>
                            <th scope="col">Item Description</th>
                            <th scope="col">Item Code</th>
                            <th scope="col">Item Qty</th>
                            <th scope="col">Item Unit</th>
                        </tr>
                    </thead>

                    {visibleSchedules.map((schedule) => {
                        const isExpanded = isSearching
                            || expandedScheduleIds.includes(schedule.id);
                        const itemRowsId = `boq-items-${schedule.id}`;

                        return (
                            <React.Fragment key={schedule.id}>
                                <tbody>
                                    <tr className={styles.boqScheduleRow}>
                                        <td colSpan={6}>
                                            <button
                                                type="button"
                                                className={
                                                    styles.boqScheduleButton
                                                }
                                                aria-expanded={isExpanded}
                                                aria-controls={itemRowsId}
                                                aria-disabled={isSearching}
                                                disabled={isSearching}
                                                title={
                                                    isSearching
                                                        ? 'Matching schedules stay open while searching'
                                                        : undefined
                                                }
                                                onClick={() =>
                                                    toggleSchedule(schedule.id)
                                                }
                                            >
                                                <span
                                                    className={`${styles.boqChevron} ${isExpanded ? styles.boqChevronExpanded : ''}`}
                                                    aria-hidden="true"
                                                >
                                                    &gt;
                                                </span>
                                                <span>{schedule.name}</span>
                                            </button>
                                        </td>
                                    </tr>
                                </tbody>

                                <tbody id={itemRowsId} hidden={!isExpanded}>
                                    {schedule.items.map((item) => {
                                        const isSelected = selectedItemCodes.has(
                                            item.code
                                        );
                                        const checkboxId = `boq-item-${item.id}`;

                                        return (
                                            <tr
                                                key={item.id}
                                                className={
                                                    isSelected
                                                        ? styles.boqItemSelected
                                                        : undefined
                                                }
                                            >
                                                <td
                                                    className={
                                                        styles.boqCheckboxCell
                                                    }
                                                >
                                                    <input
                                                        id={checkboxId}
                                                        name="bill-item"
                                                        type="checkbox"
                                                        checked={isSelected}
                                                        onChange={() => { }}
                                                        onClick={() => onToggle?.(item)}
                                                        disabled={disabled}
                                                        aria-label={`Select ${item.code} ${item.description}`}
                                                    />
                                                </td>
                                                <td>{item.serialNo}</td>
                                                <td>
                                                    <label
                                                        htmlFor={checkboxId}
                                                        className={
                                                            styles.boqItemDescription
                                                        }
                                                    >
                                                        {item.description}
                                                    </label>
                                                </td>
                                                <td>{item.code}</td>
                                                <td
                                                    className={
                                                        styles.boqNumericCell
                                                    }
                                                >
                                                    {formatQty(item.quantity)}
                                                </td>
                                                <td>{item.unit}</td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </React.Fragment>
                        );
                    })}
                </table>
                {schedules.length === 0 ? (
                    <div className={styles.emptyRow}>
                        {loading
                            ? 'Loading bill items...'
                            : 'No bill items found for the selected contract.'}
                    </div>
                ) : visibleSchedules.length === 0 ? (
                    <div className={styles.emptyRow}>
                        No bill items match “{deferredSearchQuery.trim()}”.
                    </div>
                ) : null}
            </div>
        </div>
    );
}
