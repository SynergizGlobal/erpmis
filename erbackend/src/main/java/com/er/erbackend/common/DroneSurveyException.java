package com.er.erbackend.common;

import org.springframework.http.HttpStatus;

public class DroneSurveyException extends RuntimeException {

    private static final long serialVersionUID = 1L;

    private final HttpStatus status;

    public DroneSurveyException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    public HttpStatus getStatus() { return status; }
}
