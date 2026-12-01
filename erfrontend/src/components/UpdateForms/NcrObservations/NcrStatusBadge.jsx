import React from "react";
import styles from "./NcrStatusBadge.module.css";

const STATUS_CLASS_NAMES = Object.freeze({
  Open: styles.statusOpen,
  "Action Submitted": styles.statusActionSubmitted,
  Returned: styles.statusReturned,
  Closed: styles.statusClosed,
  Overdue: styles.statusOverdue
});

export default function NcrStatusBadge({ status }) {
  return (
    <span
      className={`${styles.statusTag} ${
        STATUS_CLASS_NAMES[status] || styles.statusUnknown
      }`}
    >
      {status}
    </span>
  );
}
