package com.swr.swrbackend.reference.exception;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;

public class QualityTestMasterValidationException extends RuntimeException {
    private final Map<String, String> errors;

    public QualityTestMasterValidationException(Map<String, String> errors) {
        super("Please correct the submitted values.");
        this.errors = Collections.unmodifiableMap(new LinkedHashMap<>(errors));
    }

    public Map<String, String> getErrors() {
        return errors;
    }
}
