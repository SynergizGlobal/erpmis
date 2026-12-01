package com.er.erbackend.DTO;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.List;

/**
 * "Summary of Quality Control Tests during <From - To>" — one report per
 * contract and period. Mirrors the client's Word format:
 * Material (section) -> Test rows, each with Performed / Passed / Failed for
 * "up to previous period", "this period" and "cumulative".
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class QualityTestSummaryReportDTO {

    private String projectName;
    private String contractShortName;
    private String contractorName;
    private LocalDate periodFrom;
    private LocalDate periodTo;
    private List<Section> sections;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Section {
        /** 1, 2, 3 ... */
        private String srNo;
        /** Material description, e.g. "Cement", "Coarse Aggregate" */
        private String title;
        private List<Row> rows;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Row {
        /** a, b, c ... */
        private String label;
        private String testName;
        private String unit;
        /** e.g. "1 Test/300 m", "1 Test/Week", "As Required" */
        private String frequency;
        private Counts previous;
        private Counts current;
        private Counts cumulative;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Counts {
        private long performed;
        private long passed;
        private long failed;
    }
}
