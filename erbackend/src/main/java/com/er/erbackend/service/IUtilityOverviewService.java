package com.er.erbackend.service;

import com.er.erbackend.DTO.UtilityOverviewDtos.UtilityOverview;

public interface IUtilityOverviewService {

    UtilityOverview getUtilityOverview(String projectId);

    /** Forget every saved answer, so the next request reads the database again. */
    void refreshUtilityOverviewCache();
}
