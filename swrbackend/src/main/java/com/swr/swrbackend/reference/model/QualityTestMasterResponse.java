package com.swr.swrbackend.reference.model;

import java.util.Map;

import com.fasterxml.jackson.annotation.JsonInclude;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record QualityTestMasterResponse(
        boolean success, String message, QualityTestMasterAddResult data,
        Map<String, String> errors) {
}
