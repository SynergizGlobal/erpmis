package com.swr.swrbackend.service;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.HashMap;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.multipart.MultipartFile;

@Service
public class ApsService {

    @Value("${aps.client.id}")
    private String clientId;

    @Value("${aps.client.secret}")
    private String clientSecret;

    private final RestTemplate restTemplate = new RestTemplate();

    /**
     * Generate APS Access Token
     */
    public Map<String, Object> getAccessToken() {

        String url =
                "https://developer.api.autodesk.com/authentication/v2/token";

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);

        MultiValueMap<String, String> body =
                new LinkedMultiValueMap<>();

        body.add("grant_type", "client_credentials");
        body.add("client_id", clientId);
        body.add("client_secret", clientSecret);
        body.add(
                "scope",
                "data:read data:write bucket:create bucket:read"
        );

        HttpEntity<MultiValueMap<String, String>> request =
                new HttpEntity<>(body, headers);

        ResponseEntity<Map> response =
                restTemplate.postForEntity(
                        url,
                        request,
                        Map.class
                );

        return response.getBody();
    }

    /**
     * Upload Model
     * (Implementation will be added later)
     */
    public String uploadModel(MultipartFile file) throws Exception {

        // Get Access Token
        Map<String, Object> tokenResponse = getAccessToken();
        String accessToken = (String) tokenResponse.get("access_token");

        // Your APS Bucket Key
        String bucketKey = "YOUR_BUCKET_KEY";

        // Upload URL
        String uploadUrl =
                "https://developer.api.autodesk.com/oss/v2/buckets/"
                + bucketKey
                + "/objects/"
                + file.getOriginalFilename();

        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(accessToken);
        headers.setContentType(MediaType.APPLICATION_OCTET_STREAM);

        HttpEntity<byte[]> request =
                new HttpEntity<>(file.getBytes(), headers);

        ResponseEntity<Map> response =
                restTemplate.exchange(
                        uploadUrl,
                        HttpMethod.PUT,
                        request,
                        Map.class);

        if (response.getStatusCode() != HttpStatus.OK
                && response.getStatusCode() != HttpStatus.CREATED) {
            throw new RuntimeException("File upload failed.");
        }

        Map<String, Object> body = response.getBody();

        if (body == null || body.get("objectId") == null) {
            throw new RuntimeException("APS did not return objectId.");
        }

        String objectId = body.get("objectId").toString();

        // Convert objectId to Base64 URN
        String urn = Base64.getEncoder()
                .withoutPadding()
                .encodeToString(objectId.getBytes(StandardCharsets.UTF_8));

        return urn;
    }
    /**
     * Translate Model
     */
    public void translateModel(String urn) throws Exception {

        // Get Access Token
        Map<String, Object> tokenResponse = getAccessToken();
        String accessToken = (String) tokenResponse.get("access_token");

        String url =
                "https://developer.api.autodesk.com/modelderivative/v2/designdata/job";

        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(accessToken);
        headers.setContentType(MediaType.APPLICATION_JSON);

        // Create JSON Request
        Map<String, Object> input = new HashMap<>();
        input.put("urn", urn);

        Map<String, Object> svf = new HashMap<>();
        svf.put("type", "svf");

        Map<String, Object> destination = new HashMap<>();
        destination.put("region", "us");

        Map<String, Object> output = new HashMap<>();
        output.put("formats", new Object[] { svf });

        Map<String, Object> requestBody = new HashMap<>();
        requestBody.put("input", input);
        requestBody.put("output", output);

        HttpEntity<Map<String, Object>> request =
                new HttpEntity<>(requestBody, headers);

        ResponseEntity<String> response =
                restTemplate.postForEntity(
                        url,
                        request,
                        String.class);

        if (!response.getStatusCode().is2xxSuccessful()) {
            throw new RuntimeException(
                    "Translation failed : " + response.getBody());
        }

        System.out.println("Translation Started Successfully");
    }

    /**
     * Translation Status
     */
    public Map<String, Object> getTranslationStatus(String urn)
            throws Exception {

        Map<String, Object> map = new HashMap<>();

        map.put("urn", urn);
        map.put("status", "IN_PROGRESS");

        return map;
    }

}