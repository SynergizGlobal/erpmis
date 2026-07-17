package com.swr.swrbackend.rfi.serviceImpl;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.swr.swrbackend.rfi.entity.RFI;
import com.swr.swrbackend.rfi.entity.RfiValidation;
import com.swr.swrbackend.rfi.service.EmailSenderService;

@Service("rfiEmailService")
public class RFIEmailService {

    @Autowired
    private EmailSenderService emailSenderService;

    public void sendValidationMail(RFI rfi, RfiValidation validation) {

        String to = rfi.getEmailUser();

        if (to == null || to.isBlank()) {
            throw new RuntimeException("No contractor email for RFI ID: " + rfi.getId());
        }

        String contractorName = (rfi.getCreatedBy() != null && !rfi.getCreatedBy().isBlank())
                ? rfi.getCreatedBy()
                : "Contractor";

        String subject = "RFI Validation Update - RFI ID: " + rfi.getRfi_Id();

        String body = String.format(
                "Dear %s,<br><br>" +
                "Your RFI (ID: %s) has been validated.<br><br>" +
                "<b>Status :</b> %s<br>" +
                "<b>Remarks:</b> %s<br><br>" +
                "<b>Comment:</b> %s<br><br>" +
                "Regards,<br>SWR Team",
                contractorName,
                rfi.getRfi_Id(),
                validation.getEnumValidation(),
                validation.getRemarks(),
                validation.getComment()
        );

        emailSenderService.sendEmail(to, subject, body);
    }
}