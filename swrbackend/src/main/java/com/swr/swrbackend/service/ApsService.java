package com.swr.swrbackend.service;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.HashMap;
import java.util.List;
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

    @Value("${aps.bucket.key}")
    private String bucketKey;

    private final RestTemplate restTemplate = new RestTemplate();

    /**
     * Generate APS Access Token
     */
    public Map<String, Object> getAccessToken() {

        String url = "https://developer.api.autodesk.com/authentication/v2/token";

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);

        MultiValueMap<String, String> body = new LinkedMultiValueMap<>();
        body.add("grant_type", "client_credentials");
        body.add("client_id", clientId);
        body.add("client_secret", clientSecret);
        body.add("scope", "data:read data:write bucket:create bucket:read");

        HttpEntity<MultiValueMap<String, String>> request = new HttpEntity<>(body, headers);

        ResponseEntity<Map> response = restTemplate.postForEntity(url, request, Map.class);
        return response.getBody();
    }

    private void createBucketIfNotExists(String accessToken) {

        String url = "https://developer.api.autodesk.com/oss/v2/buckets";

        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(accessToken);
        headers.setContentType(MediaType.APPLICATION_JSON);

        Map<String, Object> body = new HashMap<>();
        body.put("bucketKey", bucketKey);
        body.put("policyKey", "persistent");

        try {
            restTemplate.postForEntity(url, new HttpEntity<>(body, headers), String.class);
            System.out.println("Bucket created: " + bucketKey);
        } catch (Exception ex) {
            System.out.println("Bucket already exists or creation skipped: " + ex.getMessage());
        }
    }

    /**
     * Upload Model
     */
    public String uploadModel(MultipartFile file) throws Exception {

        // Get Access Token
        Map<String, Object> tokenResponse = getAccessToken();
        String accessToken = (String) tokenResponse.get("access_token");

        createBucketIfNotExists(accessToken);

        String fileName = file.getOriginalFilename()
                .replaceAll("[^a-zA-Z0-9\\.\\-_]", "_");

        byte[] fileBytes = file.getBytes();
        long fileSize = fileBytes.length;

        System.out.println("Uploading file: " + fileName + " | Size: " + fileSize + " bytes");

        // ================================
        // STEP 1: GET SIGNED UPLOAD URL  ← GET request, not POST
        // ================================
        System.out.println("=== STEP 1: Getting signed URL...");

        String signedUrlEndpoint =
                "https://developer.api.autodesk.com/oss/v2/buckets/"
                + bucketKey
                + "/objects/"
                + fileName
                + "/signeds3upload?minutesExpiration=60";

        HttpHeaders signedHeaders = new HttpHeaders();
        signedHeaders.setBearerAuth(accessToken);
        signedHeaders.setContentType(MediaType.APPLICATION_JSON);

        // FIX: Must be GET — no body needed
        ResponseEntity<Map> signedResponse = restTemplate.exchange(
                signedUrlEndpoint,
                HttpMethod.GET,          // ← was POST, must be GET
                new HttpEntity<>(signedHeaders),
                Map.class
        );

        Map<String, Object> signedBody = signedResponse.getBody();
        System.out.println("=== SIGNED RESPONSE: " + signedBody);

        if (signedBody == null || signedBody.get("uploadKey") == null) {
            throw new RuntimeException(
                "uploadKey missing. Response was: " + signedBody);
        }

        String uploadUrl = ((java.util.List<String>) signedBody.get("urls")).get(0);
        String uploadKey = signedBody.get("uploadKey").toString();

        System.out.println("Got uploadKey: " + uploadKey);
        System.out.println("Got uploadUrl: " + uploadUrl);

        // ================================
        // STEP 2: UPLOAD FILE TO S3 SIGNED URL  ← PUT (unchanged, correct)
        // ================================
     // ================================
     // STEP 2: UPLOAD FILE TO S3 SIGNED URL
     // Use HttpURLConnection — RestTemplate double-encodes the pre-signed URL
     // and corrupts the X-Amz-Credential parameter
     // ================================
     System.out.println("=== STEP 2: Uploading to S3 via HttpURLConnection...");

     java.net.URL s3Url = new java.net.URL(uploadUrl);
     java.net.HttpURLConnection s3Connection =
             (java.net.HttpURLConnection) s3Url.openConnection();

     s3Connection.setRequestMethod("PUT");
     s3Connection.setDoOutput(true);
     s3Connection.setFixedLengthStreamingMode(fileBytes.length);
     // No Authorization header — the signed URL itself carries all auth

     try (java.io.OutputStream os = s3Connection.getOutputStream()) {
         os.write(fileBytes);
         os.flush();
     }

     int s3StatusCode = s3Connection.getResponseCode();
     System.out.println("S3 Upload response code: " + s3StatusCode);

     if (s3StatusCode < 200 || s3StatusCode >= 300) {
         // Read error body for diagnosis
         java.io.InputStream errorStream = s3Connection.getErrorStream();
         String errorBody = errorStream != null
                 ? new String(errorStream.readAllBytes(), StandardCharsets.UTF_8)
                 : "no error body";
         throw new RuntimeException(
                 "S3 file upload failed: " + s3StatusCode + " | " + errorBody);
     }

     System.out.println("S3 Upload successful: " + s3StatusCode);

        // ================================
        // STEP 3: FINALIZE/COMPLETE UPLOAD  ← POST with uploadKey in body
        // ================================
        System.out.println("=== STEP 3: Finalizing with uploadKey: " + uploadKey);

        String finalizeUrl =
                "https://developer.api.autodesk.com/oss/v2/buckets/"
                + bucketKey
                + "/objects/"
                + fileName
                + "/signeds3upload";

        HttpHeaders finalizeHeaders = new HttpHeaders();
        finalizeHeaders.setBearerAuth(accessToken);
        finalizeHeaders.setContentType(MediaType.APPLICATION_JSON);
        finalizeHeaders.set("x-ads-meta-Content-Type", "application/octet-stream");

        String finalizeBodyJson = "{\"uploadKey\":\"" + uploadKey + "\"}";

        HttpEntity<String> finalizeRequest =
                new HttpEntity<>(finalizeBodyJson, finalizeHeaders);

        ResponseEntity<Map> finalizeResponse = restTemplate.exchange(
                finalizeUrl,
                HttpMethod.POST,         // ← POST is correct here for finalize
                finalizeRequest,
                Map.class
        );

        System.out.println("Finalize Response: " + finalizeResponse.getBody());

        if (!finalizeResponse.getStatusCode().is2xxSuccessful()) {
            throw new RuntimeException(
                "APS finalize upload failed: " + finalizeResponse.getStatusCode()
                + " | Body: " + finalizeResponse.getBody());
        }

        // ================================
        // STEP 4: BUILD OBJECT ID AND URN
        // ================================
        String objectId = "urn:adsk.objects:os.object:" + bucketKey + "/" + fileName;

        String urn = Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(objectId.getBytes(StandardCharsets.UTF_8));

        System.out.println("Upload complete. URN: " + urn);

        return urn;
    }

    /**
     * Translate Model
     */
    public void translateModel(String urn) throws Exception {

        Map<String, Object> tokenResponse = getAccessToken();
        String accessToken = (String) tokenResponse.get("access_token");

        String url = "https://developer.api.autodesk.com/modelderivative/v2/designdata/job";

        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(accessToken);
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set("x-ads-region", "US");

        // INPUT
        Map<String, Object> input = new HashMap<>();
        input.put("urn", urn);

        // FORMAT — svf2 with required views array
        Map<String, Object> svf2 = new HashMap<>();
        svf2.put("type", "svf2");
        svf2.put("views", new String[]{ "2d", "3d" });  // FIX: views is required

        // OUTPUT
        Map<String, Object> output = new HashMap<>();
        output.put("formats", new Object[]{ svf2 });

        // REQUEST BODY
        Map<String, Object> requestBody = new HashMap<>();
        requestBody.put("input", input);
        requestBody.put("output", output);

        HttpEntity<Map<String, Object>> request =
                new HttpEntity<>(requestBody, headers);

        ResponseEntity<String> response = restTemplate.postForEntity(
                url, request, String.class);

        System.out.println("Translation Response: " + response.getBody());

        if (!response.getStatusCode().is2xxSuccessful()) {
            throw new RuntimeException(
                "Translation failed: " + response.getBody());
        }

        System.out.println("Translation Started Successfully");
    }

    /**
     * Translation Status
     */
    /**
     * Translation Status - Real Implementation
     */
    public Map<String, Object> getTranslationStatus(String urn) throws Exception {

        Map<String, Object> tokenResponse = getAccessToken();
        String accessToken = (String) tokenResponse.get("access_token");

        String url = "https://developer.api.autodesk.com/modelderivative/v2/designdata/"
                + urn + "/manifest";

        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(accessToken);
        headers.set("x-ads-region", "US");

        ResponseEntity<Map> response = restTemplate.exchange(
                url,
                HttpMethod.GET,
                new HttpEntity<>(headers),
                Map.class
        );

        Map<String, Object> manifest = response.getBody();
        System.out.println("=== MANIFEST RESPONSE: " + manifest);

        if (manifest == null) {
            throw new RuntimeException("Empty manifest response for URN: " + urn);
        }

        // Extract status and progress cleanly for frontend
        String status   = (String) manifest.getOrDefault("status",   "unknown");
        String progress = (String) manifest.getOrDefault("progress", "0%");

        Map<String, Object> result = new HashMap<>();
        result.put("urn",      urn);
        result.put("status",   status);    // "pending" | "inprogress" | "success" | "failed" | "timeout"
        result.put("progress", progress);  // "0%" ... "100%"
        result.put("region",   manifest.getOrDefault("region", "US"));

        // If complete, extract the viewable GUID for the viewer
        if ("success".equals(status)) {
            String guid = extractViewableGuid(manifest);
            if (guid != null) {
                result.put("viewableGuid", guid);
            }
            result.put("ready", true);
        } else if ("failed".equals(status)) {
            result.put("ready", false);
            // Extract failure reason from derivatives
            result.put("reason", extractFailureReason(manifest));
        } else {
            result.put("ready", false);
        }

        return result;
    }

    /**
     * Extract the first 3D viewable GUID from manifest derivatives
     */
    @SuppressWarnings("unchecked")
    private String extractViewableGuid(Map<String, Object> manifest) {
        try {
            java.util.List<Map<String, Object>> derivatives =
                    (java.util.List<Map<String, Object>>) manifest.get("derivatives");

            if (derivatives == null) return null;

            for (Map<String, Object> derivative : derivatives) {
                java.util.List<Map<String, Object>> children =
                        (java.util.List<Map<String, Object>>) derivative.get("children");

                if (children == null) continue;

                for (Map<String, Object> child : children) {
                    String role = (String) child.get("role");
                    if ("3d".equals(role) || "2d".equals(role)) {
                        return (String) child.get("guid");
                    }
                }
            }
        } catch (Exception e) {
            System.out.println("Could not extract viewable GUID: " + e.getMessage());
        }
        return null;
    }

    /**
     * Extract failure reason from manifest derivatives
     */
    @SuppressWarnings("unchecked")
    private String extractFailureReason(Map<String, Object> manifest) {
        try {
            java.util.List<Map<String, Object>> derivatives =
                    (java.util.List<Map<String, Object>>) manifest.get("derivatives");

            if (derivatives == null) return "Unknown failure";

            for (Map<String, Object> derivative : derivatives) {
                if ("failed".equals(derivative.get("status"))) {
                    java.util.List<Map<String, Object>> messages =
                            (java.util.List<Map<String, Object>>) derivative.get("messages");
                    if (messages != null && !messages.isEmpty()) {
                        return (String) messages.get(0).get("message");
                    }
                }
            }
        } catch (Exception e) {
            System.out.println("Could not extract failure reason: " + e.getMessage());
        }
        return "Unknown failure";
    }
}