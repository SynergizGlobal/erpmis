import React from 'react';
import StatusChip from './StatusChip';

/** Matches the "Status Key" panel at the bottom of the register screen. */
export default function StatusKeyLegend() {
  return (
    <div className="status-key">
      <div className="status-key-group">
        <h5>Contractor Status</h5>
        <StatusChip status="SUBMITTED" />
        <StatusChip status="PENDING" />
        <StatusChip status="NOT_STARTED" />
      </div>
      <div className="status-key-group">
        <h5>Engineer Status</h5>
        <StatusChip status="APPROVED" />
        <StatusChip status="PENDING" />
        <StatusChip status="RETURNED" />
        <StatusChip status="NCR_RAISED" />
      </div>
    </div>
  );
}
