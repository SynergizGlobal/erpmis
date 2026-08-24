package com.swr.swrbackend.DTO;

import java.util.ArrayList;
import java.util.List;

/**
 * The /api/p02 response. Field names match useFormation.js / FormationDashboard.jsx:
 * data.source, data.project, data.bridges, data.formation, data.earthwork.
 */
public class P02Response {
    public Object project; // native type from project_id_fk - String or Number, whatever the column is
    public String source;
    public String progressError; // null unless the fast-path progress query failed
    public List<FormationStructureDTO> bridges = new ArrayList<>();
    // view-only build_p02() no longer splits out formation/other - the view's
    // earthwork rows go straight into `earthwork` instead. Kept empty (not
    // removed) so any older React code reading data.formation doesn't break.
    public List<FormationStructureDTO> formation = new ArrayList<>();
    public List<FormationStructureDTO> other = new ArrayList<>();
    public List<EarthworkStretch> earthwork = new ArrayList<>();
    public List<IncompleteStructure> incomplete = new ArrayList<>();
    public int incompleteCount = 0;
    public List<String> sections = new ArrayList<>();
}
