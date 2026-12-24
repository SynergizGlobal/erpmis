package com.er.erbackend.repo;

import java.util.List;

import com.er.erbackend.DTO.ProgressTableDtos.ProgressRow;

public interface IProgressTableRepository {

    List<ProgressRow> findStructureTypes(String projectId);

    List<ProgressRow> findStructures(String projectId, String structureType);

    List<ProgressRow> findComponents(String projectId, String structureType, String structure);

    List<ProgressRow> findElements(String projectId, String structureType, String structure, String component);

    List<ProgressRow> findActivities(String projectId, String structureType, String structure, String component, String element);
}
