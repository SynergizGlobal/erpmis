package com.swr.swrbackend.DTO;

/** One row in FormationStructureDTO.parts - mirrors Python's parts.append(dict(el=el, comp=cp, pct=ev)). */
public class PartRow {
    public String el;
    public String comp;
    public double pct;

    public PartRow() {}

    public PartRow(String el, String comp, double pct) {
        this.el = el;
        this.comp = comp;
        this.pct = pct;
    }
}
