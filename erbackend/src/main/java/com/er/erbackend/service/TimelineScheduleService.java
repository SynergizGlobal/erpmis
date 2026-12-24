package com.er.erbackend.service;

import java.util.List;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.er.erbackend.DTO.TimelineScheduleDtos.TimelineLevel;
import com.er.erbackend.repo.ITimelineScheduleRepository;

/** Keeps each answer in memory for a few minutes so drilling down and back up is instant. */
@Service
public class TimelineScheduleService implements ITimelineScheduleService {

    private static final long TTL_MS = 5 * 60 * 1000L;
    private static final int MAX_ENTRIES = 500;

    private record Entry(TimelineLevel level, long at) { }

    @Autowired
    private ITimelineScheduleRepository timelineRepository;

    private final ConcurrentHashMap<String, Entry> cache = new ConcurrentHashMap<>();

    @Override
    public TimelineLevel getTimelineLevel(String projectId, List<String> path) {
        String key = projectId + "|" + String.join(",", path);
        long now = System.currentTimeMillis();
        Entry e = cache.get(key);
        if (e != null && now - e.at() < TTL_MS) {
            return e.level();
        }
        TimelineLevel level = timelineRepository.getTimelineLevel(projectId, path);
        if (cache.size() >= MAX_ENTRIES) {
            cache.clear();
        }
        cache.put(key, new Entry(level, now));
        return level;
    }

    @Override
    public void refreshTimelineCache() {
        cache.clear();
    }
}
