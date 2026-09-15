package com.swr.swrbackend.rfi.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.ArrayList;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class BulkSubmissionResult {

    private String task;

    private int totalFound;

    private int success;

    private int skippedNoMeasurement;

    private int failed;

    private List<String> submittedRfiNumbers =
            new ArrayList<>();

    private List<String> failedRfiNumbers =
            new ArrayList<>();
}