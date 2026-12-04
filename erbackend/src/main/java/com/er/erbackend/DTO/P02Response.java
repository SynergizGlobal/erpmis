package com.er.erbackend.DTO;

import java.util.ArrayList;
import java.util.List;


public class P02Response {
    public Object project;
    public String source;
    public String progressError;
    public List<FormationStructureDTO> bridges = new ArrayList<>();

    public List<FormationStructureDTO> formation = new ArrayList<>();
    public List<FormationStructureDTO> other = new ArrayList<>();
    public List<EarthworkStretch> earthwork = new ArrayList<>();
    public List<IncompleteStructure> incomplete = new ArrayList<>();
    public int incompleteCount = 0;
    public List<String> sections = new ArrayList<>();
}
