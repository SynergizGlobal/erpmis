package com.swr.swrbackend.rfi.serviceImpl;

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;

import javax.net.ssl.SSLContext;

import org.apache.http.client.methods.CloseableHttpResponse;
import org.apache.http.client.methods.HttpPost;
import org.apache.http.conn.ssl.NoopHostnameVerifier;
import org.apache.http.entity.StringEntity;
import org.apache.http.impl.client.CloseableHttpClient;
import org.apache.http.impl.client.HttpClients;
import org.apache.http.ssl.SSLContexts;
import org.apache.http.util.EntityUtils;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.swr.swrbackend.rfi.service.EmailSenderService;

import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
public class RfiEmailSenderServiceImpl implements EmailSenderService {

    
    
    @Value("${email.api.endpoint}")
    private String endpoint;

    @Value("${email.api.key}")
    private String apiKey;

    @Value("${email.api.sender}")
    private String sender;

    @Override
    public void sendEmail(String toEmail, String subject, String body) {

        log.info("?? Sending email to: {}", toEmail);
        log.info("?? Subject: {}", subject);

        try {
            sendMailViaApi(toEmail, subject, body);
        } catch (Exception e) {
            log.error("? Failed to send email to {}", toEmail, e);
        }
    }

    private void sendMailViaApi(String to, String subject, String htmlBody) throws Exception {

        // ?? SSL BYPASS (TEMP FIX FOR PKIX ERROR)
        SSLContext sslContext = SSLContexts.custom()
                .loadTrustMaterial(null, (chain, authType) -> true)
                .build();

        try (CloseableHttpClient client = HttpClients.custom()
                .setSSLContext(sslContext)
                .setSSLHostnameVerifier(NoopHostnameVerifier.INSTANCE)
                .build()) {

            HttpPost post = new HttpPost(endpoint);

            post.setHeader("Content-Type", "application/json");
            post.setHeader("X-API-Key", apiKey);

            Map<String, Object> mailMap = new HashMap<>();
            mailMap.put("sender", sender);
            mailMap.put("to", Collections.singletonList(to));
            mailMap.put("cc", new ArrayList<>());
            mailMap.put("bcc", new ArrayList<>());
            mailMap.put("subject", subject);

            // Clean HTML body
            htmlBody = htmlBody
                    .replace("\u00A0", " ")
                    .replaceAll("[\\p{Cntrl}&&[^\r\n\t]]", "");

            mailMap.put("body", htmlBody);
            mailMap.put("attachments", new ArrayList<>());

            ObjectMapper mapper = new ObjectMapper();
            String json = mapper.writeValueAsString(mailMap);

            log.info("?? Mail API Payload: {}", json);

            post.setEntity(new StringEntity(json, "UTF-8"));

            try (CloseableHttpResponse response = client.execute(post)) {

                int status = response.getStatusLine().getStatusCode();
                String responseBody = EntityUtils.toString(response.getEntity());

                log.info("? MAIL STATUS: {}", status);
                log.info("?? MAIL RESPONSE: {}", responseBody);

                if (status != 200 && status != 202) {
                    throw new RuntimeException("Mail API failed: " + status + " - " + responseBody);
                }
            }
        }
    }
}