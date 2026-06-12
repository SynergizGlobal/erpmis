package com.swr.swrbackend.dms.service.impl;

import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.apache.http.client.methods.CloseableHttpResponse;
import org.apache.http.client.methods.HttpPost;
import org.apache.http.conn.ssl.NoopHostnameVerifier;
import org.apache.http.conn.ssl.SSLConnectionSocketFactory;
import org.apache.http.entity.StringEntity;
import org.apache.http.impl.client.CloseableHttpClient;
import org.apache.http.impl.client.HttpClients;
import org.apache.http.ssl.SSLContexts;
import org.apache.http.util.EntityUtils;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.net.ssl.SSLContext;
import java.nio.charset.StandardCharsets;
import java.util.*;

@Service
@Slf4j
public class ApiEmailService {

    @Value("${email.api.endpoint}")
    private String endpoint;

    @Value("${email.api.key}")
    private String apiKey;

    @Value("${email.api.sender}")
    private String sender;

    /**
     * Send email via API
     *
     * @param to           List of TO recipients
     * @param cc           List of CC recipients (can be null)
     * @param subject      Email subject
     * @param htmlBody     HTML email body
     * @param fromName     Display name for sender
     * @return true if successful, false otherwise
     */
    public boolean sendEmail(
            List<String> to,
            List<String> cc,
            String subject,
            String htmlBody,
            String fromName) {

        return sendEmailWithAttachment(to, cc, subject, htmlBody, fromName, null, null, null);
    }

    /**
     * Send email with optional attachment via API
     */
    public boolean sendEmailWithAttachment(
            List<String> to,
            List<String> cc,
            String subject,
            String htmlBody,
            String fromName,
            String attachmentFileName,
            byte[] attachmentBytes,
            String contentType) {

        try {
            // SSL Configuration (accepts all certificates - use cautiously)
            SSLContext sslContext = SSLContexts.custom()
                    .loadTrustMaterial(null, (certificate, authType) -> true)
                    .build();

            SSLConnectionSocketFactory sslSocketFactory =
                    new SSLConnectionSocketFactory(
                            sslContext,
                            NoopHostnameVerifier.INSTANCE);

            try (CloseableHttpClient client = HttpClients.custom()
                    .setSSLSocketFactory(sslSocketFactory)
                    .build()) {

                HttpPost post = new HttpPost(endpoint);
                post.setHeader("Content-Type", "application/json");
                post.setHeader("X-API-Key", apiKey);

                // Build attachments
                List<Map<String, Object>> attachments = new ArrayList<>();
                if (attachmentBytes != null && attachmentFileName != null) {
                    String base64 = Base64.getEncoder().encodeToString(attachmentBytes);

                    Map<String, Object> attachment = new HashMap<>();
                    attachment.put("filename", attachmentFileName);
                    attachment.put("contentType", contentType != null ? contentType : "application/octet-stream");
                    attachment.put("content", base64);

                    attachments.add(attachment);
                }

                // Sanitize HTML body
                String cleanBody = htmlBody
                        .replace("\u00A0", " ")
                        .replaceAll("[\\p{Cntrl}&&[^\r\n\t]]", "");

                // Build email payload
                Map<String, Object> mailMap = new HashMap<>();
                mailMap.put("sender", sender);
                mailMap.put("to", to != null ? to : Collections.emptyList());
                mailMap.put("cc", cc != null ? cc : Collections.emptyList());
                mailMap.put("bcc", Collections.emptyList());
                mailMap.put("subject", subject);
                mailMap.put("body", cleanBody);
                mailMap.put("attachments", attachments);

                ObjectMapper mapper = new ObjectMapper();
                String json = mapper.writeValueAsString(mailMap);

                log.info("Sending email via API - To: {}, Subject: {}", to, subject);
                log.debug("Email payload: {}", json);

                post.setEntity(new StringEntity(json, StandardCharsets.UTF_8));

                try (CloseableHttpResponse response = client.execute(post)) {
                    int status = response.getStatusLine().getStatusCode();
                    String responseBody = EntityUtils.toString(response.getEntity());

                    log.info("Email API Status: {}", status);
                    log.debug("Email API Response: {}", responseBody);

                    if (status == 200 || status == 202) {
                        log.info("Email enqueued successfully - Recipients: {}", to);
                        return true;
                    } else {
                        log.error("Email enqueue failed - Status: {}, Response: {}", status, responseBody);
                        return false;
                    }
                }
            }

        } catch (Exception e) {
            log.error("Email API service error - Recipients: {}", to, e);
            return false;
        }
    }
}
