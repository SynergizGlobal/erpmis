package com.er.erbackend.DTO;



import java.util.List;

import com.fasterxml.jackson.annotation.JsonProperty;

/** Request / response bodies of the extraction API and of the Execution Overview page. */
public final class ExtractionDtos {
    private ExtractionDtos() {}

    /** NOT_STARTED, IN_PROGRESS, EXTRACTED, APPROVED, FAILED */
    public record StatusView(long documentId, String status, String error) {}

    /**
     * What the preview screen shows. kind = LOA or SCHEDULE_G. For LOA the header, schedules and items are
     * filled; for SCHEDULE_G only scheduleGRows. messages are document level validation findings.
     */
    public record ExtractionView(long documentId, String kind, String status, String error, String note,
                                 List<String> messages, AgreementHeader header, List<LoaSchedule> schedules,
                                 List<LoaItem> items, List<ScheduleGRow> scheduleGRows) {}

    /** Body of Approve & Save: the rows as shown (and possibly edited) in the preview. */
    public record ApproveRequest(List<LoaItem> items, List<ScheduleGRow> scheduleGRows) {}

    /* ---------- Execution Overview page (KPI cards, Construction Progress chart, Locationwise Progress map) ----------
     * The JSON names are the ones ExecutionOverview.jsx reads, so they are fixed with @JsonProperty. */

    /**
     * One KPI card. Completed_Nos filled = completed / in progress / total cards (bridges);
     * Scope filled = Formation progress bar; neither = Physical Progress donut (Completed is the %).
     */
    public record KpiCard(@JsonProperty("structure_type") String structureType,
                          @JsonProperty("Completed") Double completed,
                          @JsonProperty("Scope") Double scope,
                          @JsonProperty("Completed_Nos") Long completedNos,
                          @JsonProperty("In_Progress_Nos") Long inProgressNos,
                          @JsonProperty("Total_Nos") Long totalNos) {}

    /**
     * Construction Progress chart. labels = one label every 4 months ("Nov 25"); baseline / actual =
     * [x, cumulative %, "Mon YY"] per month, x = months since start / 4.
     */
    public record ScurveView(@JsonProperty("labels") List<String> labels,
                             @JsonProperty("baseline") List<List<Object>> baseline,
                             @JsonProperty("actual") List<List<Object>> actual) {}

    /**
     * One point of the map: Earthwork / Blanketing (unit, scope, completed in CuM) or a bridge
     * (unit, scope, completed empty). progress is in %.
     */
    public record MapPoint(@JsonProperty("structure_type") String structureType,
                           @JsonProperty("structure") String structure,
                           @JsonProperty("structure_id") String structureId,
                           @JsonProperty("chainage") Double chainage,
                           @JsonProperty("lat") Double lat,
                           @JsonProperty("lng") Double lng,
                           @JsonProperty("unit") String unit,
                           @JsonProperty("scope") Double scope,
                           @JsonProperty("completed") Double completed,
                           @JsonProperty("progress") Double progress) {}

    /** Map data of the page: { points: [...] }. */
    public record AlignmentView(@JsonProperty("points") List<MapPoint> points) {}
}