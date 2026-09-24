package com.swr.swrbackend.service;

public interface QualityNotificationService {

    /** Event: "NCR/Observation raised" → Contractor: "New quality action requires response." */
    void notifyNcrRaised(String contractorEmail, String ncrCode, String description);

    /** Event: "Corrective action submitted" → Engineer: "Action is awaiting verification." */
    void notifyCorrectiveActionSubmitted(String engineerEmail, String ncrCode);

    /** Event: "Returned for further action" → Contractor: "Engineer requested additional correction/evidence." */
    void notifyReturnedForFurtherAction(String contractorEmail, String ncrCode, String verificationRemarks);

    /** Event: "Closed" → Contractor: "Quality action has been verified and closed." */
    void notifyNcrClosed(String contractorEmail, String ncrCode);

    // NOTE: "Target date approaching" and "Target date exceeded" are NOT
    // triggered by any existing code path — both need a recurring scheduled
    // job (e.g. @Scheduled, once daily) that scans open NcrObservation rows
    // against targetClosureDate, since nothing else in the app currently
    // calls back into this service on a time basis. Not implemented here —
    // flagging as a separate, real piece of work.
}
