package com.er.erbackend.activityregister.dto;

// One changed field inside a revision, e.g. Scope: 4800 -> 5000
public record ChangeDto(String field, String oldValue, String newValue) {}
