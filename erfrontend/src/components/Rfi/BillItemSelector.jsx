import React, { useEffect, useState } from 'react';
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

    // Open the first schedule when a new list arrives.
	// Open the schedule that holds the selected item; otherwise the first one.
	useEffect(() => {
	    if (schedules.length === 0) return;

	    const selectedCodes = new Set(selectedItems.map((s) => s.code));
	    const withSelection = schedules
	        .filter((s) => s.items.some((i) => selectedCodes.has(i.code)))
	        .map((s) => s.id);

	    setExpandedScheduleIds(
	        withSelection.length ? withSelection : [schedules[0].id]
	    );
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

                       {schedules.map((schedule) => {
                    const isExpanded = expandedScheduleIds.includes(
                        schedule.id
                    );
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
                                    const isSelected = selectedItems.some(
                                        (selected) => selected.code === item.code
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
														onChange={() => {}}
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
			{schedules.length === 0 && (
			    <div className={styles.emptyRow}>
			        {loading
			            ? 'Loading bill items...'
			            : 'No bill items found for the selected contract.'}
			    </div>
			)}
        </div>
    );
}
