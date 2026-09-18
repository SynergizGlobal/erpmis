package com.swr.swrbackend.reference.model;

public record QualityTestMasterAddResult(
        Outcome outcome, Long id, String materialCode, String materialName,
        String materialGroup, String testName) {
    public enum Outcome {
        ADDED
    }
}
