package com.swr.swrbackend.DTO;

/**
 * One row from dbo.progress, grouped by structure name inside
 * FormationService.fetchProgress(). Internal only - never serialized
 * directly in an API response (FormationStructureDTO.parts / .elements are the
 * public shape derived from these).
 */
public class ProgressRow {
    public String structureType;
    public String element;
    public Double elementProgress;
    public Double structureProgress;
    public String component;

    public ProgressRow() {}

    public ProgressRow(String structureType, String element, Double elementProgress,
                        Double structureProgress, String component) {
        this.structureType = structureType;
        this.element = element;
        this.elementProgress = elementProgress;
        this.structureProgress = structureProgress;
        this.component = component;
    }
}
