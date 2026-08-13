package com.swr.swrbackend.rdso.service;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import com.swr.swrbackend.rdso.entity.RdsoFile;

@Service
public class RdsoMailService {
    private final JavaMailSender mailSender;
    private final Path root;
    @Value("${spring.mail.username:}") private String sender;

    public RdsoMailService(JavaMailSender mailSender,
            @Value("${rdso.crawler.storage-root:${file.upload-dir}/rdso}") String storageRoot) {
        this.mailSender = mailSender;
        this.root = Paths.get(storageRoot).toAbsolutePath().normalize();
    }

    public void send(RdsoFile file, String recipient, String message) {
        try {
            Path path = root.resolve(file.getStoredRelativePath()).normalize();
            if (!path.startsWith(root) || !Files.isRegularFile(path)) {
                throw new IllegalArgumentException("RDSO file is not available");
            }
            var mail = mailSender.createMimeMessage();
            var helper = new MimeMessageHelper(mail, true);
            helper.setTo(recipient);
            if (sender != null && !sender.isBlank()) helper.setFrom(sender);
            helper.setSubject("RDSO Drawing: " + file.getOriginalFileName());
            helper.setText(message == null ? "RDSO drawing attached." : message);
            helper.addAttachment(file.getOriginalFileName(), new FileSystemResource(path));
            mailSender.send(mail);
        } catch (Exception e) {
            throw new IllegalStateException("Unable to send RDSO drawing", e);
        }
    }
}
