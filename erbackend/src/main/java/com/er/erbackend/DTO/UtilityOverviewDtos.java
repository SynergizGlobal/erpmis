package com.er.erbackend.DTO;

import java.util.List;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;

/**
 * Response body of the Utility Shifting Overview page: { summary, types, points }.
 * The JSON names are the ones UtilityShifting.jsx reads, so they are fixed with @JsonProperty.
 */
public final class UtilityOverviewDtos {
    private UtilityOverviewDtos() {}

    /** Length of utilities shifted / not shifted, in metres (the two length cards). */
    @JsonInclude(JsonInclude.Include.ALWAYS)
    public record LengthSummary(@JsonProperty("lengthCompleted") Double lengthCompleted,
                                @JsonProperty("lengthNotCompleted") Double lengthNotCompleted) {}

    /** Number of utilities of one category by status (one bar of the Utility Type Status chart). */
    @JsonInclude(JsonInclude.Include.ALWAYS)
    public record CategoryCount(@JsonProperty("name") String name,
                                @JsonProperty("completed") int completed,
                                @JsonProperty("inProgress") int inProgress,
                                @JsonProperty("notStarted") int notStarted) {}

    /** One utility type with its categories. */
    @JsonInclude(JsonInclude.Include.ALWAYS)
    public record TypeGroup(@JsonProperty("type") String type,
                            @JsonProperty("categories") List<CategoryCount> categories) {}

    /**
     * One utility. lat1/lng1 = first and lat2/lng2 = last coordinate of its chainage range (null when it has no coordinates).
     * status = the shifting status text (Completed, In progress, ...).
     */
    @JsonInclude(JsonInclude.Include.ALWAYS)
    public record UtilityRow(@JsonProperty("id") String id,
                             @JsonProperty("lat1") Double lat1,
                             @JsonProperty("lng1") Double lng1,
                             @JsonProperty("lat2") Double lat2,
                             @JsonProperty("lng2") Double lng2,
                             @JsonProperty("utilityType") String utilityType,
                             @JsonProperty("utilityCategory") String utilityCategory,
                             @JsonProperty("utilityDescription") String utilityDescription,
                             @JsonProperty("impactedChainage") String impactedChainage,
                             @JsonProperty("locationName") String locationName,
                             @JsonProperty("affectedStructures") String affectedStructures,
                             @JsonProperty("status") String status) {}

    /** The whole page. points = only the utilities that have coordinates (they are drawn on the map). */
    @JsonInclude(JsonInclude.Include.ALWAYS)
    public record UtilityOverview(@JsonProperty("summary") LengthSummary summary,
                                  @JsonProperty("types") List<TypeGroup> types,
                                  @JsonProperty("points") List<UtilityRow> points) {}
}
