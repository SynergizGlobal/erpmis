import React from "react";
import styles from "./QualityTestRegister.module.css";

const TEST_DETAILS = [
  ["Material", "Borrow Soil"],
  ["Batch / Lot No.", "BS-07082026-01"],
  ["Material Receipt", "MR-2026-00045"],
  ["Test Name", "Grain Size Analysis"],
  ["Test Method / Standard", "IS 2720 (Part 4)"],
  ["Acceptance Criteria", "As per Specification"]
];

export default function TestDetailsSummary() {
  return (
    <div className={styles.testDetailsGrid}>
      {TEST_DETAILS.map(([label, value]) => (
        <div className={styles.testDetailItem} key={label}>
          <span>{label}</span>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  );
}
