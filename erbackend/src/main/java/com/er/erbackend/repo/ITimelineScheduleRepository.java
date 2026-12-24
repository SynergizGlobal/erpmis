package com.er.erbackend.repo;

import java.util.List;

import com.er.erbackend.DTO.TimelineScheduleDtos.TimelineLevel;

public interface ITimelineScheduleRepository {

    /** One level of the schedule; path = md5 ids of the levels already opened (0 to 5 entries, outermost first). */
    TimelineLevel getTimelineLevel(String projectId, List<String> path);
}
