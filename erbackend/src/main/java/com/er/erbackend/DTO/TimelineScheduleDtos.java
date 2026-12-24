package com.er.erbackend.DTO;

import java.util.List;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;

/**
 * Response body of the Timeline Schedule page: one level of the schedule
 * (Contract > Structure Type > Structure > Component > Element > Activity).
 * The JSON names are the ones TimelineSchedule.jsx reads, so they are fixed with @JsonProperty.
 */
public final class TimelineScheduleDtos {
    private TimelineScheduleDtos() {}

    /**
     * One bar of the schedule. id = md5 of the value (safe in an address); sub = contractor on the contract level;
     * start / end = yyyy-MM-dd (null when the row has no dates); pct = progress and planned = planned progress today, in %.
     */
    @JsonInclude(JsonInclude.Include.ALWAYS)
    public record TimelineRow(@JsonProperty("id") String id,
                              @JsonProperty("name") String name,
                              @JsonProperty("sub") String sub,
                              @JsonProperty("start") String start,
                              @JsonProperty("end") String end,
                              @JsonProperty("pct") Double pct,
                              @JsonProperty("planned") Double planned) {}

    /** A level already opened (shown as a chip); name is null when the id is not valid any more. */
    @JsonInclude(JsonInclude.Include.ALWAYS)
    public record TimelineAncestor(@JsonProperty("id") String id,
                                   @JsonProperty("name") String name) {}

    /** One level of the schedule: { projectName, ancestors, rows }. Always sent in full, even when a list is empty. */
    @JsonInclude(JsonInclude.Include.ALWAYS)
    public record TimelineLevel(@JsonProperty("projectName") String projectName,
                                @JsonProperty("ancestors") List<TimelineAncestor> ancestors,
                                @JsonProperty("rows") List<TimelineRow> rows) {}
}