import React from 'react';

/**
 * Shared status pill used across the register grid, obligations list and
 * NCR page. Colors mirror the "Status Key" legend on the SWR PMIS screen.
 */
const STATUS_COLORS = {
  // Contractor status
  NOT_STARTED: { fg: '#757575', bg: '#f0f0f0' },
  PENDING: { fg: '#8a6100', bg: '#fff3cd' },
  SUBMITTED: { fg: '#1b5e20', bg: '#e3f5e6' },
  // Engineer status
  APPROVED: { fg: '#1b5e20', bg: '#e3f5e6' },
  RETURNED: { fg: '#c62828', bg: '#fdecea' },
  NCR_RAISED: { fg: '#c62828', bg: '#fdecea' },
  // NCR / Observation status
  OPEN: { fg: '#c62828', bg: '#fdecea' },
  ACTION_SUBMITTED: { fg: '#8a6100', bg: '#fff3cd' },
  RETURNED: { fg: '#c62828', bg: '#fdecea' },
  CLOSED: { fg: '#1b5e20', bg: '#e3f5e6' },
};

export default function StatusChip({ status }) {
  if (!status) return <span className="status-chip status-chip--empty">—</span>;
  const colors = STATUS_COLORS[status] || { fg: '#333', bg: '#eee' };
  return (
    <span className="status-chip" style={{ color: colors.fg, background: colors.bg }}>
      {status.replace(/_/g, ' ')}
    </span>
  );
}
