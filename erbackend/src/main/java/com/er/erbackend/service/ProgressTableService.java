package com.er.erbackend.service;

import java.util.Arrays;
import java.util.List;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.er.erbackend.DTO.ProgressTableDtos.ProgressRow;
import com.er.erbackend.repo.IProgressTableRepository;

/** Picks the level from the arguments and keeps each answer in memory for a few minutes, so drilling down and back up is instant. */
@Service
public class ProgressTableService implements IProgressTableService {

    private static final long TTL_MS = 3 * 60 * 1000L;
    private static final int MAX_ENTRIES = 1000;

    private record Entry(List<ProgressRow> rows, long at) { }

    @Autowired
    private IProgressTableRepository progressTableRepository;

    private final ConcurrentHashMap<String, Entry> cache = new ConcurrentHashMap<>();

    @Override
    public List<ProgressRow> getRows(String projectId, String structureType, String structure, String component, String element) {
        String key = Arrays.asList(projectId, structureType, structure, component, element).toString();
        long now = System.currentTimeMillis();
        Entry e = cache.get(key);
        if (e != null && now - e.at() < TTL_MS) {
            return e.rows();
        }
        List<ProgressRow> rows = load(projectId, structureType, structure, component, element);
        if (cache.size() >= MAX_ENTRIES) {
            cache.clear();
        }
        cache.put(key, new Entry(rows, now));
        return rows;
    }

    private List<ProgressRow> load(String projectId, String structureType, String structure, String component, String element) {
        if (structureType == null) {
            return progressTableRepository.findStructureTypes(projectId);
        }
        if (structure == null) {
            return progressTableRepository.findStructures(projectId, structureType);
        }
        if (component == null) {
            return progressTableRepository.findComponents(projectId, structureType, structure);
        }
        if (element == null) {
            return progressTableRepository.findElements(projectId, structureType, structure, component);
        }
        return progressTableRepository.findActivities(projectId, structureType, structure, component, element);
    }

    @Override
    public void refreshProgressTableCache() {
        cache.clear();
    }
}
