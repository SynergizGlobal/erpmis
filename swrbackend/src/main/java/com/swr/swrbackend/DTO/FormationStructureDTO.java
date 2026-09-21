package com.swr.swrbackend.DTO;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.ArrayList;

public class FormationStructureDTO {
    public String structure;
    public String cls;
    public String type;
    public String section;
    public Double length;
    public Double fromM;
    public Double toM;
    public double structPct = 0.0;
    public Map<String, Double> elements = new LinkedHashMap<>();
    public List<PartRow> parts = new ArrayList<>();
    public int spans;
    public int piers;
    public int supports;
    public int cells;
    public Double spanLen;
    public Double cellW;
    public Double cellH;
    public String details;
    // schedule dates rolled up per structure from dbo.activities_view (expected exist; actual null until work starts)
    public String expStart;
    public String expFinish;
    public String actStart;
    public String actFinish;
}