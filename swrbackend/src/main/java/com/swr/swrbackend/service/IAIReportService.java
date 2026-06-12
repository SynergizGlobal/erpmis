package com.swr.swrbackend.service;

import java.util.List;
import java.util.Map;

public interface IAIReportService {

    List<Map<String, Object>> generateReport(String userInput) throws Exception;

}