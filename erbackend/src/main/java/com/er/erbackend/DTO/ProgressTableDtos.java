package com.er.erbackend.DTO;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;

/**
 * Response body of the Progress Table page. The JSON names are the ones ProgressTable.jsx reads,
 * so they are fixed with @JsonProperty.
 */
public final class ProgressTableDtos {
    private ProgressTableDtos() {}

    /**
     * One row of the table (Structure Type, Structure, Component, Element or Activity level).
     * id = the value used to open the next level; scope / done in the row's unit;
     * tdc = target date of completion, or the actual finish date once the row is complete (yyyy-MM-dd, null when unknown).
     */
    @JsonInclude(JsonInclude.Include.ALWAYS)
    public record ProgressRow(@JsonProperty("id") String id,
                              @JsonProperty("name") String name,
                              @JsonProperty("unit") String unit,
                              @JsonProperty("scope") Double scope,
                              @JsonProperty("done") Double done,
                              @JsonProperty("tdc") String tdc) {}
}
