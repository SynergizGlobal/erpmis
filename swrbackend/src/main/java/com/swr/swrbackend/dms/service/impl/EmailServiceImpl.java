package com.swr.swrbackend.dms.service.impl;




import java.io.IOException;
import java.io.UnsupportedEncodingException;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Objects;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import com.swr.swrbackend.dms.entity.CorrespondenceLetter;
import com.swr.swrbackend.dms.entity.SendCorrespondenceLetter;
import com.swr.swrbackend.dms.repository.SendCorrespondenceLetterRepository;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.extern.slf4j.Slf4j;


@Service
@Slf4j

public class EmailServiceImpl {
    @Autowired
    private SendCorrespondenceLetterRepository repository;

    @Autowired(required = false)
    private JavaMailSender javaMailSender;

    @Autowired
    private ApiEmailService apiEmailService;

    @Value("${spring.mail.username:}")
    private String fromEmail;

    @Value("${email.provider:api}")
    private String emailProvider;

    private final DateTimeFormatter fmt = DateTimeFormatter.ofPattern("dd-MM-yyyy");


    @Async
    public void sendCorrespondenceEmail(CorrespondenceLetter letter,
                                        String baseUrl, 
                                        String loggedUserName)
            throws IOException, MessagingException, UnsupportedEncodingException {

        // Get recipients
        List<SendCorrespondenceLetter> letters = repository.findBySendCorrespondenceLetter(letter.getCorrespondenceId());

        // Collect TO emails (isCC = false)
        List<String> toEmails = letters.stream()
                .filter(s -> !s.isCC())
                .map(SendCorrespondenceLetter::getToUserEmail)
                .filter(Objects::nonNull)
                .toList();

        log.info("TO emails: {}", toEmails);

        if (toEmails.isEmpty()) {
            throw new IllegalArgumentException("No TO recipients found for correspondence " + letter.getLetterNumber());
        }

        // Collect CC emails (isCC = true)
        List<String> ccEmails = letters.stream()
                .filter(SendCorrespondenceLetter::isCC)
                .map(SendCorrespondenceLetter::getToUserEmail)
                .filter(Objects::nonNull)
                .toList();

        log.info("CC emails: {}", ccEmails);

        // Subject
        String subject = "New Correspondence Notification - Related to Contract";

        // Body
        String body = buildEmailBody(letter, baseUrl, loggedUserName);

        // Send via configured provider
        if ("smtp".equalsIgnoreCase(emailProvider)) {
            sendViaSmtp(toEmails, ccEmails, subject, body, loggedUserName);
        } else {
            sendViaApi(toEmails, ccEmails, subject, body, loggedUserName);
        }
    }

    private String buildEmailBody(CorrespondenceLetter letter, String baseUrl, String loggedUserName) {

       String frontendBaseUrl;

        String host = baseUrl
                .replace("http://", "")
                .replace("https://", "");

        if (host.contains("localhost")) {

            frontendBaseUrl = "http://localhost:3000";

        } else {

            frontendBaseUrl = "https://" + host;
        }

        String openUrl =
                frontendBaseUrl +
                "/swrpmis/updateforms/dms/correspondence?letterId="
                + letter.getCorrespondenceId();

        return String.format("""
                        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #ddd;">
                            <div style="background-color: #004B87; color: white; padding: 15px; font-size: 20px; font-weight: bold;">
                                Correspondence Letter Details
                            </div>
                            <div style="padding: 20px; color: #333;">
                                <table style="width: 100%%; margin-top: 15px; font-size: 14px;">
                                    <tr><td><strong>Category:</strong></td><td>: %s</td></tr>
                                    <tr><td><strong>Letter Number:</strong></td><td>: %s</td></tr>
                                    <tr><td><strong>From:</strong></td><td>: %s</td></tr>
                                    <tr><td><strong>Subject: </strong></td><td>: %s</td></tr>
                                    <tr><td><strong>Due Date: </strong></td><td>: %s</td></tr>
                                    <tr><td><strong>Status: </strong></td><td>: %s</td></tr>
                                </table>
                            </div>
                            <div style="background-color: green; padding: 15px; text-align: center;">
                                <a href="%s" style="background-color: green; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px; margin-right: 10px;"> Open Correspondence Letter</a>
                            </div>
                        </div>
                        """,
                letter.getCategory(),
                letter.getLetterNumber(),
                loggedUserName,
                letter.getSubject(),
                (letter.getDueDate() != null ? letter.getDueDate().format(fmt) : "N/A"),
                letter.getCurrentStatus().getName(),
                // baseUrl + "/swrpmis/updateforms/dms/correspondence?letterId=" + letter.getCorrespondenceId()
                openUrl
        );
    }

    private void sendViaApi(List<String> toEmails, List<String> ccEmails, 
                            String subject, String body, String fromName) {
        try {
            boolean sent = apiEmailService.sendEmail(toEmails, ccEmails, subject, body, fromName);
            
            if (sent) {
                log.info("Email sent successfully via API to: {}", toEmails);
            } else {
                log.error("Email sending failed via API");
                throw new RuntimeException("Email API returned failure status");
            }
        } catch (Exception e) {
            log.error("Error while sending email via API", e);
            throw new RuntimeException("Email sending failed", e);
        }
    }

    private void sendViaSmtp(List<String> toEmails, List<String> ccEmails, 
                             String subject, String body, String fromName) 
            throws MessagingException, UnsupportedEncodingException {
        
        if (javaMailSender == null) {
            throw new IllegalStateException("SMTP is configured but JavaMailSender is not available");
        }

        MimeMessage message = javaMailSender.createMimeMessage();
        MimeMessageHelper helper = new MimeMessageHelper(message, true);

        helper.setTo(toEmails.toArray(new String[0]));

        if (!ccEmails.isEmpty()) {
            helper.setCc(ccEmails.toArray(new String[0]));
        }

        helper.setFrom(this.fromEmail, fromName);
        helper.setSubject(subject);
        helper.setText(body, true);

        try {
            javaMailSender.send(message);
            log.info("Email sent successfully via SMTP to: {}", toEmails);
        } catch (Exception e) {
            log.error("Error while sending email via SMTP", e);
            throw e;
        }
    }
}