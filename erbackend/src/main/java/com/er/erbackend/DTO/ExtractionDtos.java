package com.er.erbackend.DTO;



import java.util.List;

/** Request / response bodies of the extraction API. */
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
}
