package com.er.erbackend.DTO;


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
