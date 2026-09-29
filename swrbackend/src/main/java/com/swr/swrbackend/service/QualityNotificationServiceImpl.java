package com.swr.swrbackend.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;


@Service
@RequiredArgsConstructor
public class QualityNotificationServiceImpl implements QualityNotificationService {

    private final EmailSenderService emailSenderService;

    private String detailsBlock(NotificationContext context) {
        if (context == null) return "";
        StringBuilder sb = new StringBuilder("\n\nDetails:\n");
        if (context.getTestName() != null) sb.append("Test: ").append(context.getTestName()).append("\n");
        if (context.getMaterialName() != null) sb.append("Material: ").append(context.getMaterialName()).append("\n");
        if (context.getProjectId() != null) sb.append("Project: ").append(context.getProjectId()).append("\n");
        if (context.getContractId() != null) sb.append("Contract: ").append(context.getContractId()).append("\n");
        if (context.getBatchLotNo() != null) sb.append("Batch/Lot No.: ").append(context.getBatchLotNo()).append("\n");
        return sb.toString();
    }

    @Override
    public void notifyNcrRaised(String contractorEmail, String ncrCode, String description, NotificationContext context) {
        send(contractorEmail, "New Quality Action: " + ncrCode,
                "A new NCR/Observation (" + ncrCode + ") has been raised and requires your response.\n\n"
                        + "Description: " + description + detailsBlock(context));
    }

    @Override
    public void notifyCorrectiveActionSubmitted(String engineerEmail, String ncrCode, NotificationContext context) {
        send(engineerEmail, "Corrective Action Awaiting Verification: " + ncrCode,
                "Corrective action has been submitted for " + ncrCode + " and is awaiting your verification."
                        + detailsBlock(context));
    }

    @Override
    public void notifyReturnedForFurtherAction(String contractorEmail, String ncrCode, String verificationRemarks, NotificationContext context) {
        send(contractorEmail, "Further Action Required: " + ncrCode,
                "The Engineer has requested additional correction/evidence for " + ncrCode + ".\n\n"
                        + "Remarks: " + verificationRemarks + detailsBlock(context));
    }

    @Override
    public void notifyNcrClosed(String contractorEmail, String ncrCode, NotificationContext context) {
        send(contractorEmail, "Quality Action Closed: " + ncrCode,
                "NCR/Observation " + ncrCode + " has been verified and closed." + detailsBlock(context));
    }

    @Override
    public void notifyTestApproved(String contractorEmail, String obligationCode, NotificationContext context) {
        send(contractorEmail, "Quality Test Approved: " + obligationCode,
                "Your submitted result for " + obligationCode + " has been approved." + detailsBlock(context));
    }

    @Override
    public void notifyTestReturned(String contractorEmail, String obligationCode, String reviewComments, NotificationContext context) {
        send(contractorEmail, "Quality Test Returned for Correction: " + obligationCode,
                "Your submitted result for " + obligationCode + " has been returned for correction.\n\n"
                        + "Remarks: " + reviewComments + detailsBlock(context));
    }

    @Override
    public void notifyTestSubmitted(String engineerEmail, String obligationCode, NotificationContext context) {
        send(engineerEmail, "Quality Test Result Submitted: " + obligationCode,
                "A test result for " + obligationCode + " has been submitted by the Contractor and is awaiting your review."
                        + detailsBlock(context));
    }

    @Override
    public void notifyNewTestObligation(String contractorEmail, String obligationCode, NotificationContext context) {
        send(contractorEmail, "New Quality Test Obligation: " + obligationCode,
                "A new quality test obligation (" + obligationCode + ") is available for submission."
                        + detailsBlock(context));
    }

    @Override
    public void notifyNcrRaisedToEngineer(String engineerEmail, String ncrCode, String description, NotificationContext context) {
        send(engineerEmail, "New Quality Action: " + ncrCode,
                "An NCR/Observation (" + ncrCode + ") has been raised on this contract.\n\n"
                        + "Description: " + description + detailsBlock(context));
    }

    @Override
    public void notifyReviewOverdue(List<String> recipientEmails, String obligationCode, NotificationContext context) {
        String subject = "Quality Test Review Overdue: " + obligationCode;
        String body = "The Engineer review for quality test " + obligationCode + " is overdue." + detailsBlock(context);
        sendAll(recipientEmails, subject, body);
    }

    @Override
    public void notifyNcrTargetDateApproaching(List<String> recipientEmails, String ncrCode, NotificationContext context) {
        String subject = "Quality Action Closure Date Approaching: " + ncrCode;
        String body = "The target closure date for " + ncrCode + " is approaching." + detailsBlock(context);
        sendAll(recipientEmails, subject, body);
    }

    @Override
    public void notifyNcrTargetDateExceeded(List<String> recipientEmails, String ncrCode, NotificationContext context) {
        String subject = "Quality Action Overdue: " + ncrCode;
        String body = "The target closure date for " + ncrCode + " has passed and it remains open." + detailsBlock(context);
        sendAll(recipientEmails, subject, body);
    }

    private void sendAll(List<String> recipients, String subject, String body) {
        if (recipients == null) return;
        for (String to : recipients) {
            send(to, subject, body);
        }
    }

    private void send(String to, String subject, String body) {
        if (to == null || to.isBlank()) {
            return;
        }
        try {
            emailSenderService.sendEmail(to, subject, body);
        } catch (Exception e) {
            e.printStackTrace();
        }
    }
}