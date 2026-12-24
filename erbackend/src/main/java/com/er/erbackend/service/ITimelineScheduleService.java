package com.er.erbackend.service;

import java.util.List;

import com.er.erbackend.DTO.TimelineScheduleDtos.TimelineLevel;

public interface ITimelineScheduleService {

    TimelineLevel getTimelineLevel(String projectId, List<String> path);

    /** Forget every saved answer, so the next request reads the database again. */
    void refreshTimelineCache();
}
