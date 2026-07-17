package com.swr.swrbackend.rfi.controller;

import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import org.springframework.web.client.RestTemplate;

import java.util.Map;

@RestController
public class PmisController {

    @PostMapping("/pmis/saveRfiActivityProgress")
    public ResponseEntity<?> saveRfiActivityProgress(@RequestBody Map<String,Object> payload) {

        RestTemplate restTemplate = new RestTemplate();

        String url = "https://mrvc-dpms.com/pmis/mobileapp/saveRFIActivityProgress";

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        HttpEntity<Map<String,Object>> request = new HttpEntity<>(payload, headers);

        ResponseEntity<String> response =
                restTemplate.postForEntity(url, request, String.class);

        return ResponseEntity.ok(response.getBody());
    }
}
