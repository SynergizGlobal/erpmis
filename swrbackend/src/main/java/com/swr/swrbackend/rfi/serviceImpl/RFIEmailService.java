package com.swr.swrbackend.rfi.serviceImpl;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.swr.swrbackend.rfi.dto.UserNameEmailProjection;
import com.swr.swrbackend.rfi.entity.RFI;
import com.swr.swrbackend.rfi.entity.RfiValidation;
import com.swr.swrbackend.rfi.repository.RfiValidationRepository;
import com.swr.swrbackend.rfi.service.EmailSenderService;

@Service("rfiEmailService")
public class RFIEmailService {

    @Autowired
    private EmailSenderService emailSenderService;
    
    @Autowired
    private RfiValidationRepository validationRepo;
    
    
    public void sendValidationMail(RFI rfi, RfiValidation validation) {

        String creatorUserId = rfi.getCreatedByUserId();

        UserNameEmailProjection creator =
        		validationRepo.getCreatorNameAndEmailId(creatorUserId);

        // No user found
        if (creator == null) {
            return;
        }

        String to = creator.getEmailId();

        // No email -> don't send
        if (to == null || to.isBlank()) {
            return;
        }

        String creatorName = creator.getUserName();

        if (creatorName == null || creatorName.isBlank()) {
            creatorName = "User";
        }

        String subject =
                "RFI Validation Update - RFI ID: " + rfi.getRfi_Id();

        String body = String.format(
                "Dear %s,<br><br>" +
                "Your RFI (ID: %s) has been validated.<br><br>" +
                "<b>Status :</b> %s<br>" +
                "<b>Remarks:</b> %s<br><br>" +
                "<b>Comment:</b> %s<br><br>" +
                "Regards,<br>SWR Team",

                creatorName,
                rfi.getRfi_Id(),
                validation.getEnumValidation(),
                validation.getRemarks(),
                validation.getComment()
        );

        emailSenderService.sendEmail(to, subject, body);
    }
}