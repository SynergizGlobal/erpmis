package com.swr.swrbackend.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/**
 * Delegates to the app's existing EmailSenderService (backed by the
 * syntrackpro.com mailing API, not SMTP) — no new dependency or
 * SMTP configuration needed, that's already wired and working elsewhere
 * in this app.
 */
@Service
@RequiredArgsConstructor
public class QualityNotificationServiceImpl implements QualityNotificationService {

    private final EmailSenderService emailSenderService;

    @Override
    public void notifyNcrRaised(String contractorEmail, String ncrCode, String description) {
        send(contractorEmail, "New Quality Action: " + ncrCode,
                "A new NCR/Observation (" + ncrCode + ") has been raised and requires your response.\n\n"
                        + "Description: " + description);
    }

    @Override
    public void notifyCorrectiveActionSubmitted(String engineerEmail, String ncrCode) {
        send(engineerEmail, "Corrective Action Awaiting Verification: " + ncrCode,
                "Corrective action has been submitted for " + ncrCode + " and is awaiting your verification.");
    }

    @Override
    public void notifyReturnedForFurtherAction(String contractorEmail, String ncrCode, String verificationRemarks) {
        send(contractorEmail, "Further Action Required: " + ncrCode,
                "The Engineer has requested additional correction/evidence for " + ncrCode + ".\n\n"
                        + "Remarks: " + verificationRemarks);
    }

    @Override
    public void notifyNcrClosed(String contractorEmail, String ncrCode) {
        send(contractorEmail, "Quality Action Closed: " + ncrCode,
                "NCR/Observation " + ncrCode + " has been verified and closed.");
    }

    private void send(String to, String subject, String body) {
        if (to == null || to.isBlank()) {
            // No email address resolved for this user — skip silently rather
            // than fail the actual business action. See the TODO at each
            // call site (QualityTestRegisterServiceImpl / NcrObservationServiceImpl's
            // resolveEmail) about resolving a business user code to an email.
            return;
        }
        try {
            emailSenderService.sendEmail(to, subject, body);
        } catch (Exception e) {
            // A failed notification should never break the underlying
            // workflow action (raising/closing an NCR, etc.) — log and move on.
            e.printStackTrace();
        }
    }
}
