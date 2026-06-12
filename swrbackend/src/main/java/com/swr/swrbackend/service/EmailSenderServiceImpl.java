package com.swr.swrbackend.service;

import java.io.StringWriter;
import java.util.*;
import javax.net.ssl.SSLContext;
import org.apache.http.client.methods.CloseableHttpResponse;
import org.apache.http.client.methods.HttpPost;
import org.apache.http.conn.ssl.NoopHostnameVerifier;
import org.apache.http.entity.StringEntity;
import org.apache.http.impl.client.CloseableHttpClient;
import org.apache.http.impl.client.HttpClients;
import org.apache.http.util.EntityUtils;
import org.apache.http.ssl.SSLContexts;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.apache.velocity.Template;
import org.apache.velocity.VelocityContext;
import org.apache.velocity.app.VelocityEngine;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.swr.swrbackend.DTO.Issue;
import com.swr.swrbackend.DTO.Mail;
import org.springframework.util.StringUtils;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
public class EmailSenderServiceImpl implements EmailSenderService {

    @Value("${email.api.endpoint}")
    private String endpoint;

    @Value("${email.api.key}")
    private String apiKey;

    @Value("${email.api.sender}")
    private String sender;

    @Override
    public void sendEmail(String toEmail, String subject, String body) {

        log.info("📧 Sending email to: {}", toEmail);
        log.info("📌 Subject: {}", subject);

        try {
            sendMailViaApi(toEmail,null,null, subject, body);
        } catch (Exception e) {
            log.error("❌ Failed to send email to {}", toEmail, e);
        }
    }

    private void sendMailViaApi(String to, String cc,
            String bcc, String subject, String htmlBody) throws Exception {

        // 🔥 SSL BYPASS (TEMP FIX FOR PKIX ERROR)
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
            List<String> toList = new ArrayList<>();

            if (to != null && !to.isBlank()) {

                String[] emails = to.split(",");

                for (String email : emails) {

                    if (email != null && !email.trim().isEmpty()) {

                        toList.add(email.trim());
                    }
                }
            }
            
            List<String> ccList = new ArrayList<>();

            if (cc != null && !cc.isBlank()) {

                String[] emails = cc.split(",");

                for (String email : emails) {

                    if (email != null && !email.trim().isEmpty()) {

                        ccList.add(email.trim());
                    }
                }
            }
            
            List<String> bccList = new ArrayList<>();

            if (bcc != null && !bcc.isBlank()) {

                String[] emails = bcc.split(",");

                for (String email : emails) {

                    if (email != null && !email.trim().isEmpty()) {

                    	bccList.add(email.trim());
                    }
                }
            }

            Map<String, Object> mailMap = new HashMap<>();
            mailMap.put("sender", sender);
            mailMap.put("to", toList);
            mailMap.put("cc", ccList);
            mailMap.put("bcc", bccList);
            mailMap.put("subject", subject);

            // Clean HTML body
            htmlBody = htmlBody
                    .replace("\u00A0", " ")
                    .replaceAll("[\\p{Cntrl}&&[^\r\n\t]]", "");

            mailMap.put("body", htmlBody);
            mailMap.put("attachments", new ArrayList<>());

            ObjectMapper mapper = new ObjectMapper();
            String json = mapper.writeValueAsString(mailMap);

            log.info("➡️ Mail API Payload: {}", json);

            post.setEntity(new StringEntity(json, "UTF-8"));

            try (CloseableHttpResponse response = client.execute(post)) {

                int status = response.getStatusLine().getStatusCode();
                String responseBody = EntityUtils.toString(response.getEntity());

                log.info("✅ MAIL STATUS: {}", status);
                log.info("📩 MAIL RESPONSE: {}", responseBody);

                if (status != 200 && status != 202) {
                    throw new RuntimeException("Mail API failed: " + status + " - " + responseBody);
                }
            }
        }
    }
    
    @Override
    public void sendEmailWithIssueStatusAlert(
            Mail mail,
            Issue iObj,
            String today_date,
            String current_year
    ) throws Exception {

        try {

            VelocityEngine velocityEngine =
                    new VelocityEngine();

            Properties p = new Properties();

            p.setProperty("resource.loader", "class");

            p.setProperty(
                    "class.resource.loader.description",
                    "Velocity Classpath Resource Loader"
            );

            p.setProperty(
                    "class.resource.loader.class",
                    "org.apache.velocity.runtime.resource.loader.ClasspathResourceLoader"
            );

            p.setProperty(
                    "runtime.log.logsystem.class",
                    "org.apache.velocity.runtime.log.NullLogSystem"
            );

            velocityEngine.init(p);

            Template template =
                    velocityEngine.getTemplate(
                            "templates/"
                                    + mail.getTemplateName()
                    );

            VelocityContext velocityContext =
                    new VelocityContext();

            velocityContext.put("alert", iObj);

            velocityContext.put(
                    "today_date",
                    today_date
            );

            velocityContext.put(
                    "current_year",
                    current_year
            );

            StringWriter stringWriter =
                    new StringWriter();

            template.merge(
                    velocityContext,
                    stringWriter
            );

            String htmlBody =
                    stringWriter.toString();

            // CLEAN HTML
            htmlBody = htmlBody
                    .replace("\u00A0", " ")
                    .replaceAll(
                            "[\\p{Cntrl}&&[^\r\n\t]]",
                            ""
                    );
            sendMailViaApi(
            	    mail.getMailTo(),
            	    mail.getMailCc(),
            	    mail.getMailBcc(),
            	    mail.getMailSubject(),
            	    htmlBody
            	);

            log.info(
                    "✅ Issue status alert mail sent successfully"
            );

        } catch (Exception e) {

            log.error(
                    "❌ Failed to send issue status alert mail",
                    e
            );

            throw new Exception(e);
        }
    }
}