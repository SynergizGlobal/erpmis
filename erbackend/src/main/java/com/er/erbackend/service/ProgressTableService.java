package com.er.erbackend.service;

import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;

import com.er.erbackend.repo.ProgressTableRepository;

@Service
public class ProgressTableService {

    private final ProgressTableRepository repository;

    public ProgressTableService(ProgressTableRepository repository) {
        this.repository = repository;
    }

    public List<Map<String, Object>> getRows(String projectId, String structureType, String structure,
                                             String component, String element) {
        if (structureType == null) {
            return repository.findStructureTypes(projectId);
        }
        if (structure == null) {
            return repository.findStructures(projectId, structureType);
        }
        if (component == null) {
            return repository.findComponents(projectId, structureType, structure);
        }
        if (element == null) {
            return repository.findElements(projectId, structureType, structure, component);
        }
        return repository.findActivities(projectId, structureType, structure, component, element);
    }
}
