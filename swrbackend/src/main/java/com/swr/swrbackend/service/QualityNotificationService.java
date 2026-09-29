package com.swr.swrbackend.service;

import java.util.List;

public interface QualityNotificationService {

    void notifyNcrRaised(String contractorEmail, String ncrCode, String description, NotificationContext context);

    void notifyCorrectiveActionSubmitted(String engineerEmail, String ncrCode, NotificationContext context);

    void notifyReturnedForFurtherAction(String contractorEmail, String ncrCode, String verificationRemarks, NotificationContext context);

    void notifyNcrClosed(String contractorEmail, String ncrCode, NotificationContext context);

    void notifyTestApproved(String contractorEmail, String obligationCode, NotificationContext context);

    void notifyTestReturned(String contractorEmail, String obligationCode, String reviewComments, NotificationContext context);

    void notifyTestSubmitted(String engineerEmail, String obligationCode, NotificationContext context);


    void notifyNewTestObligation(String contractorEmail, String obligationCode, NotificationContext context);


    void notifyNcrRaisedToEngineer(String engineerEmail, String ncrCode, String description, NotificationContext context);


    void notifyReviewOverdue(List<String> recipientEmails, String obligationCode, NotificationContext context);


    void notifyNcrTargetDateApproaching(List<String> recipientEmails, String ncrCode, NotificationContext context);


    void notifyNcrTargetDateExceeded(List<String> recipientEmails, String ncrCode, NotificationContext context);
}