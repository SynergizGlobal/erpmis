package com.er.erbackend.DTO;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.List;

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
        private String srNo;
        private String title;
        private List<Row> rows;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Row {
        private String label;
        private String testName;
        private String unit;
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
