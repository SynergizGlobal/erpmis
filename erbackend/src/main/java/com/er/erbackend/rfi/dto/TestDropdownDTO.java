package com.er.erbackend.rfi.dto;

public class TestDropdownDTO {
    private final Long id;
    private final String testName;
    private final String testMethodStandard;

    public TestDropdownDTO(Long id, String testName, String testMethodStandard) {
        this.id = id;
        this.testName = testName;
        this.testMethodStandard = testMethodStandard;
    }

    public Long getId() { return id; }
    public String getTestName() { return testName; }
    public String getTestMethodStandard() { return testMethodStandard; }
}