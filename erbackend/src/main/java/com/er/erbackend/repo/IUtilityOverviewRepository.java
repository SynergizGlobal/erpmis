package com.er.erbackend.repo;

import java.util.List;

import com.er.erbackend.DTO.UtilityOverviewDtos.LengthSummary;
import com.er.erbackend.DTO.UtilityOverviewDtos.UtilityRow;

public interface IUtilityOverviewRepository {

    LengthSummary findSummary(String projectId);

    /** Every utility of the project; the coordinates are null for utilities without any. */
    List<UtilityRow> findUtilities(String projectId);
}
