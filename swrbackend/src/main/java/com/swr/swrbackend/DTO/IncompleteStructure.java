package com.swr.swrbackend.DTO;

/**
 * One entry in p02.incomplete - a structure vw_execution_stripchart_overview
 * doesn't yet carry enough detail for (missing chainage or missing component
 * rows), so it's reported here instead of being built. Mirrors Python's
 * build_p02(): incomplete.append(dict(structure=st, type=ptype, cls=cls, reason=...)).
 */
public class IncompleteStructure {
    public String structure;
    public String type;
    public String cls;
    public String reason;

    public IncompleteStructure() {}

    public IncompleteStructure(String structure, String type, String cls, String reason) {
        this.structure = structure;
        this.type = type;
        this.cls = cls;
        this.reason = reason;
    }
}
