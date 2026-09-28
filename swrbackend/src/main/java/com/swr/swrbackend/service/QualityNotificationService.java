package com.swr.swrbackend.service;

public interface QualityNotificationService {

    /** Event: "NCR/Observation raised" → Contractor: "New quality action requires response." */
    void notifyNcrRaised(String contractorEmail, String ncrCode, String description, NotificationContext context);

    /** Event: "Corrective action submitted" → Engineer: "Action is awaiting verification." */
    void notifyCorrectiveActionSubmitted(String engineerEmail, String ncrCode, NotificationContext context);

    /** Event: "Returned for further action" → Contractor: "Engineer requested additional correction/evidence." */
    void notifyReturnedForFurtherAction(String contractorEmail, String ncrCode, String verificationRemarks, NotificationContext context);

    /** Event: "Closed" → Contractor: "Quality action has been verified and closed." */
    void notifyNcrClosed(String contractorEmail, String ncrCode, NotificationContext context);

    /** Event: "Test approved" → Contractor: "Quality test has been approved." */
    void notifyTestApproved(String contractorEmail, String obligationCode, NotificationContext context);

    /** Event: "Test returned" → Contractor: "Test returned for correction with remarks." */
    void notifyTestReturned(String contractorEmail, String obligationCode, String reviewComments, NotificationContext context);

    // NOTE: "New test obligation created" (→ Contractor) and "Test submitted"
    // (→ Engineer) are NOT implemented — TestObligation has no "assigned
    // contractor" / "assigned engineer" field at creation/submission time to
    // resolve a recipient from (submittedBy/reviewedBy are only populated
    // later, by those very actions). Needs a real contract→user assignment
    // lookup before these can be built.
    //
    // "Review overdue" and "Target date approaching/exceeded" also NOT
    // implemented — both need a recurring scheduled job, and the overdue
    // one additionally needs an "AXEN/XEN/DY.HOD" role-based recipient
    // lookup that doesn't exist yet either.
}