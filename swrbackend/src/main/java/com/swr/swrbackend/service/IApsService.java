package com.swr.swrbackend.service;

import java.util.Map;

import org.springframework.web.multipart.MultipartFile;

public interface IApsService {

    Map<String, Object> getAccessToken();

    String uploadModel(MultipartFile file) throws Exception;

    void translateModel(String urn) throws Exception;

    Map<String, Object> getTranslationStatus(String urn)
            throws Exception;

}