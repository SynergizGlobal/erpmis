package com.swr.swrbackend.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.client.RestTemplate;

@Configuration
public class ApsConfig {

    @Value("${aps.client.id}")
    private String clientId;

    @Value("${aps.client.secret}")
    private String clientSecret;

    @Value("${aps.bucket.key}")
    private String bucketKey;

    public String getClientId() {
        return clientId;
    }

    public String getClientSecret() {
        return clientSecret;
    }

    public String getBucketKey() {
        return bucketKey;
    }

    @Bean
    public RestTemplate restTemplate() {
        return new RestTemplate();
    }
}