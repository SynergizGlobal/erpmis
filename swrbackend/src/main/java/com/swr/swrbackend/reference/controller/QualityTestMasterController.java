package com.swr.swrbackend.reference.controller;

import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fasterxml.jackson.databind.JsonMappingException;
import com.swr.swrbackend.reference.Iservice.QualityTestMasterService;
import com.swr.swrbackend.reference.exception.QualityTestMasterDuplicateException;
import com.swr.swrbackend.reference.exception.QualityTestMasterValidationException;
import com.swr.swrbackend.reference.model.QualityTestMasterAddRequest;
import com.swr.swrbackend.reference.model.QualityTestMasterResponse;

@RestController
@RequestMapping("/api/quality-test-master")
public class QualityTestMasterController {
    private static final Logger log = LoggerFactory.getLogger(QualityTestMasterController.class);
    private final QualityTestMasterService service;

    public QualityTestMasterController(QualityTestMasterService service) {
        this.service = service;
    }

    @PostMapping("/add")
    public ResponseEntity<QualityTestMasterResponse> add(@RequestBody QualityTestMasterAddRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(new QualityTestMasterResponse(
                true, "Test specification added successfully.", service.add(request), null));
    }

    @ExceptionHandler(QualityTestMasterValidationException.class)
    public ResponseEntity<QualityTestMasterResponse> invalid(QualityTestMasterValidationException failure) {
        return error(HttpStatus.BAD_REQUEST, failure.getMessage(), failure.getErrors());
    }

    @ExceptionHandler(QualityTestMasterDuplicateException.class)
    public ResponseEntity<QualityTestMasterResponse> duplicate(QualityTestMasterDuplicateException failure) {
        return error(HttpStatus.CONFLICT, failure.getMessage(), Map.of("testName",
                "An active specification with this test name already exists for the selected material."));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<QualityTestMasterResponse> unreadable(HttpMessageNotReadableException failure) {
        String field = "_form";
        for (Throwable cause = failure; cause != null; cause = cause.getCause()) {
            if (cause instanceof JsonMappingException mapping) {
                for (JsonMappingException.Reference reference : mapping.getPath()) {
                    if (reference.getFieldName() != null)
                        field = reference.getFieldName();
                }
            }
        }
        return error(HttpStatus.BAD_REQUEST, "Please provide a valid JSON request with the expected field types.",
                Map.of(field, "Invalid value or JSON type."));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<QualityTestMasterResponse> unexpected(Exception failure) {
        log.error("Unable to add quality test specification", failure);
        return error(HttpStatus.INTERNAL_SERVER_ERROR, "Unable to add the test specification. Please try again.", null);
    }

    private ResponseEntity<QualityTestMasterResponse> error(HttpStatus status, String message,
            Map<String, String> errors) {
        return ResponseEntity.status(status).body(new QualityTestMasterResponse(false, message, null, errors));
    }
}
