package com.swr.swrbackend.reference.exception;

public class QualityTestMasterDuplicateException extends RuntimeException {
    public QualityTestMasterDuplicateException(String testName, String materialName, String materialCode) {
        super("An active specification named '" + testName + "' already exists for material '"
                + materialName + "' (" + materialCode + ").");
    }
}
