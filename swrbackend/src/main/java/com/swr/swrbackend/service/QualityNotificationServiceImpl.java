package com.swr.swrbackend.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/**
 * Delegates to the app's existing EmailSenderService (backed by the
 * syntrackpro.com mailing API, not SMTP).
 */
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