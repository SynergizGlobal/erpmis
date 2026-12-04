import React, { useState } from 'react';
import styles from './WorkRFI.module.css';

const BILL_ITEM_SCHEDULES = [
    {
        id: 'schedule-g',
        name: 'Schedule G Project Lumpsum',
        items: [
            {
                id: 'g-01',
                serialNo: '01',
                description: 'Project establishment and general requirements',
                code: '021001',
                quantity: '1.00',
                unit: 'Lumpsum'
            },
            {
                id: 'g-02',
                serialNo: '02',
                description:
                    'Site facilities, temporary works and mobilization',
                code: '021002',
                quantity: '1.00',
                unit: 'Lumpsum'
            }
        ]
    },
    {
        id: 'schedule-g1a',
        name: 'Schedule G1(A) – Civil & Track Works',
        items: [
            {
                id: 'g1a-01',
                serialNo: '01',
                description: 'Construction of formation and track substructure',
                code: '022010',
                quantity: '12,500.00',
                unit: 'Cum'
            },
            {
                id: 'g1a-02',
                serialNo: '02',
                description: 'Supply and laying of track ballast',
                code: '022011',
                quantity: '6,750.00',
                unit: 'Cum'
            }
        ]
    },
    {
        id: 'schedule-g2a',
        name: 'Schedule G2(A) – Earthwork & Substructure',
        items: [
            {
                id: 'g2a-01',
                serialNo: '01',
                description: 'Construction of reinforced earth retaining wall',
                code: '022040',
                quantity: '10,237.50',
                unit: 'Cum'
            },
            {
                id: 'g2a-02',
                serialNo: '02',
                description:
                    'Earthwork in embankment, including cutting, filling and compaction',
                code: '022041',
                quantity: '25,000.00',
                unit: 'Cum'
            },
            {
                id: 'g2a-03',
                serialNo: '03',
                description: 'Providing and laying Granular Subbase (GSB)',
                code: '022042',
                quantity: '8,500.00',
                unit: 'Sqm'
            },
            {
                id: 'g2a-04',
                serialNo: '04',
                description: 'Providing and laying Wet Mix Macadam (WMM)',
                code: '022043',
                quantity: '8,500.00',
                unit: 'Sqm'
            }
        ]
    },
    {
        id: 'schedule-g3a',
        name: 'Schedule G3(A) – Major Bridges',
        items: [
            {
                id: 'g3a-01',
                serialNo: '01',
                description:
                    'Reinforced cement concrete for bridge substructure',
                code: '023001',
                quantity: '3,200.00',
                unit: 'Cum'
            },
            {
                id: 'g3a-02',
                serialNo: '02',
                description: 'Structural steel work for bridge superstructure',
                code: '023002',
                quantity: '1,450.00',
                unit: 'MT'
            }
        ]
    },
    {
        id: 'schedule-g4a',
        name: 'Schedule G4(A) – Other Works',
        items: [
            {
                id: 'g4a-01',
                serialNo: '01',
                description:
                    'Construction of side drains and catch water drains',
                code: '024001',
                quantity: '4,800.00',
                unit: 'Rm'
            },
            {
                id: 'g4a-02',
                serialNo: '02',
                description:
                    'Road signage, safety barriers and miscellaneous works',
                code: '024002',
                quantity: '125.00',
                unit: 'Nos'
            }
        ]
    }
];

export default function BillItemSelector({ disabled = false }) {
    const [expandedScheduleIds, setExpandedScheduleIds] = useState([
        'schedule-g2a'
    ]);
    const [selectedItemIds, setSelectedItemIds] = useState([]);

    const toggleSchedule = (scheduleId) => {
        setExpandedScheduleIds((prev) =>
            prev.includes(scheduleId)
                ? prev.filter((id) => id !== scheduleId)
                : [...prev, scheduleId]
        );
    };

    const toggleItem = (itemId) => {
        setSelectedItemIds((prev) =>
            prev.includes(itemId)
                ? prev.filter((id) => id !== itemId)
                : [...prev, itemId]
        );
    };

    return (
        <div className={styles.boqPicker}>
            <h3 className={styles.boqSectionTitle}>Select Bill Item</h3>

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

                    {BILL_ITEM_SCHEDULES.map((schedule) => {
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
                                        const isSelected =
                                            selectedItemIds.includes(item.id);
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
                                                        type="checkbox"
                                                        checked={isSelected}
                                                        onChange={() =>
                                                            toggleItem(item.id)
                                                        }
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
                                                    {item.quantity}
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
            </div>
        </div>
    );
}
