package com.er.erbackend.rfi.constants;

public enum EnumRfiStatus {
	
// initial level status	when contractor creates RFI.
	    CREATED,

// 	(Optional) Contractor can update RFI, reschedule and re-assign.
	    UPDATED,
	    RESCHEDULED,
	    REASSIGNED,
	    
// Secondary level status from contractor side.  
	    CON_INSP_ONGOING,
	    UNDER_CON_RECTIFICATION,
	    INSPECTED_BY_CON,

// Tertiary level inspection status from Engineer side.
	    AE_INSP_ONGOING,
	    AE_INSP_PENDING,
	    UNDER_ENGG_RECTIFICATION,
	    INSPECTED_BY_AE,

// (Optional) Enginner Can send for validaton after inspection
	    VALIDATION_PENDING,

// Final Status of the RFI	    
	    INSPECTION_DONE,

// Cancelled When Contractor unable to inspect within the scheduled data and time.	    
	    CANCELLED,
	    
//  Contractor Can delete the RFI on reasonable cases	    
	    DELETED,

// Activity Register > Clear Actuals: the RFI's quantity was cleared from the activity.
// Final status - it cannot be reopened. Reason / by / date are in rejection_reason, rejected_by, rejected_at.
	    REJECTED


}
