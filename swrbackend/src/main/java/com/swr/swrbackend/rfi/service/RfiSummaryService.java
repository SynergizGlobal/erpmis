package com.swr.swrbackend.rfi.service;

import com.swr.swrbackend.rfi.dto.RfiSummaryDTO;
import java.util.List;
import java.util.Map;

public interface RfiSummaryService {
    List<Map<String, String>> getProjects();
    List<Map<String, String>> getContracts(String projectId);
    List<Map<String, String>> getCategories(String projectId, String contractId);
    List<RfiSummaryDTO> getRfiSummaryReport(String projectId, String contractId, String rfiCategory);
    byte[] generateExcelReport(String projectId, String contractId, String rfiCategory);
}
