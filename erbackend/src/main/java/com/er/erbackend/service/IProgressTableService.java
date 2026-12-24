package com.er.erbackend.service;

import java.util.List;

import com.er.erbackend.DTO.ProgressTableDtos.ProgressRow;

public interface IProgressTableService {

    /** Rows of one level; the first null argument decides the level (structureType null = structure types). */
    List<ProgressRow> getRows(String projectId, String structureType, String structure, String component, String element);

    /** Forget every saved answer, so the next request reads the database again. */
    void refreshProgressTableCache();
}
