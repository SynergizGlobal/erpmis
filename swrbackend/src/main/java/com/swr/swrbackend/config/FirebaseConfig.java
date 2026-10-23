package com.swr.swrbackend.config;

import com.google.auth.oauth2.GoogleCredentials;
import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;
import jakarta.annotation.PostConstruct;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;

import java.io.FileInputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

@Configuration
public class FirebaseConfig {

    @Value("${firebase.service-account-path}")
    private String serviceAccountPath;

    @PostConstruct
    public void init() {
        if (!FirebaseApp.getApps().isEmpty()) {
            return;
        }

        Path credentialsPath = Path.of(serviceAccountPath);

        if (!Files.isRegularFile(credentialsPath)) {
            throw new IllegalStateException(
                    "Firebase service-account file not found: "
                            + credentialsPath.toAbsolutePath()
            );
        }

        try (FileInputStream serviceAccount =
                     new FileInputStream(credentialsPath.toFile())) {

            FirebaseOptions options = FirebaseOptions.builder()
                    .setCredentials(
                            GoogleCredentials.fromStream(serviceAccount)
                    )
                    .build();

            FirebaseApp.initializeApp(options);

        } catch (IOException e) {
            throw new RuntimeException(
                    "Failed to initialize Firebase using: "
                            + credentialsPath.toAbsolutePath(),
                    e
            );
        }
    }
}
