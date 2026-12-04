package com.er.erbackend.rfi.service;

import com.er.erbackend.rfi.dto.RfiSummaryDTO;
import java.util.List;
import java.util.Map;
import java.time.LocalDate;

public interface RfiSummaryService {
    List<Map<String, String>> getProjects();
    List<Map<String, String>> getContracts(String projectId);
    List<Map<String, String>> getCategories(String projectId, String contractId);
    Map<String, String> getDateRange(String projectId, String contractId, String rfiCategory);
    List<RfiSummaryDTO> getRfiSummaryReport(String projectId, String contractId, String rfiCategory,
                                            LocalDate dateFrom, LocalDate dateTo);
    byte[] generateExcelReport(String projectId, String contractId, String rfiCategory,
                               LocalDate dateFrom, LocalDate dateTo);
}
