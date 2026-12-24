package com.er.erbackend.service;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.TreeMap;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.er.erbackend.DTO.UtilityOverviewDtos.CategoryCount;
import com.er.erbackend.DTO.UtilityOverviewDtos.LengthSummary;
import com.er.erbackend.DTO.UtilityOverviewDtos.TypeGroup;
import com.er.erbackend.DTO.UtilityOverviewDtos.UtilityOverview;
import com.er.erbackend.DTO.UtilityOverviewDtos.UtilityRow;
import com.er.erbackend.repo.IUtilityOverviewRepository;

/**
 * Builds the page from the two queries: the type / category counts come from every utility, the map points only from
 * the utilities that have coordinates. Answers are kept in memory for a few minutes.
 */
@Service
public class UtilityOverviewService implements IUtilityOverviewService {

    private static final long TTL_MS = 5 * 60 * 1000L;
    private static final int MAX_ENTRIES = 200;

    private record Entry(UtilityOverview overview, long at) { }

    /** completed / in progress / not started counters of one category */
    private static final class Counter {
        int completed;
        int inProgress;
        int notStarted;
    }

    @Autowired
    private IUtilityOverviewRepository utilityOverviewRepository;

    private final ConcurrentHashMap<String, Entry> cache = new ConcurrentHashMap<>();

    @Override
    public UtilityOverview getUtilityOverview(String projectId) {
        long now = System.currentTimeMillis();
        Entry e = cache.get(projectId);
        if (e != null && now - e.at() < TTL_MS) {
            return e.overview();
        }
        UtilityOverview overview = build(projectId);
        if (cache.size() >= MAX_ENTRIES) {
            cache.clear();
        }
        cache.put(projectId, new Entry(overview, now));
        return overview;
    }

    private UtilityOverview build(String projectId) {
        LengthSummary summary = utilityOverviewRepository.findSummary(projectId);
        List<UtilityRow> rows = utilityOverviewRepository.findUtilities(projectId);

        Map<String, Map<String, Counter>> grouped = new TreeMap<>(String.CASE_INSENSITIVE_ORDER);
        List<UtilityRow> points = new ArrayList<>();
        for (UtilityRow r : rows) {
            Counter c = grouped
                    .computeIfAbsent(label(r.utilityType()), k -> new TreeMap<>(String.CASE_INSENSITIVE_ORDER))
                    .computeIfAbsent(label(r.utilityCategory()), k -> new Counter());
            switch (statusOf(r.status())) {
                case "completed" -> c.completed++;
                case "in progress" -> c.inProgress++;
                default -> c.notStarted++;
            }
            if (r.lat1() != null && r.lng1() != null && r.lat2() != null && r.lng2() != null) {
                points.add(r);
            }
        }

        List<TypeGroup> types = new ArrayList<>();
        grouped.forEach((type, categories) -> {
            List<CategoryCount> list = new ArrayList<>();
            categories.forEach((name, c) -> list.add(new CategoryCount(name, c.completed, c.inProgress, c.notStarted)));
            types.add(new TypeGroup(type, list));
        });
        return new UtilityOverview(summary, types, points);
    }

    private static String label(String v) {
        return v == null || v.isBlank() ? "Unspecified" : v.trim();
    }

    private static String statusOf(String v) {
        return v == null ? "" : v.trim().toLowerCase(Locale.ROOT);
    }

    @Override
    public void refreshUtilityOverviewCache() {
        cache.clear();
    }
}
