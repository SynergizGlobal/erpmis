package com.er.erbackend.controller;

import com.er.erbackend.DTO.DashboardMenuDTO;
import com.er.erbackend.DTO.DashboardSubMenuDTO;
import com.er.erbackend.DTO.ExecutionProgress;
import com.er.erbackend.DTO.Project;
import com.er.erbackend.service.IDashboardService;
import com.er.erbackend.service.IExecutionService;
import com.er.erbackend.DTO.StripChart;
import com.er.erbackend.DTO.ExtractionDtos.AlignmentView;
import com.er.erbackend.DTO.ExtractionDtos.KpiCard;
import com.er.erbackend.DTO.ExtractionDtos.ScurveView;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/execution")
public class ExecutionController {

    @Autowired
    private IExecutionService executionService;
    
    @Autowired
    private IDashboardService dashboardService;    

    @GetMapping("/progress")
    public ResponseEntity<List<ExecutionProgress>> getExecutionProgress(
            @RequestParam(name = "project_id", required = false) String projectId) { // <-- capture query param
        try {
            List<ExecutionProgress> progressList;

                progressList = executionService.getExecutionProgress(projectId);

            return ResponseEntity.ok(progressList);
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.internalServerError().build();
        }
    }
    
    @GetMapping("/contracts")
    public ResponseEntity<List<ExecutionProgress>> getContracts(
            @RequestParam(name = "project_id", required = false) String projectId) { // <-- capture query param
        try {
            List<ExecutionProgress> contractsList;

            contractsList = executionService.getContractsList(projectId);

            return ResponseEntity.ok(contractsList);
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.internalServerError().build();
        }
    }  
    
    
    @GetMapping("/project-contract-info")
    public Map<String, String> getProjectAndContractInfo(
            @RequestParam String projectId,
            @RequestParam String contractId) {

        String projectName = executionService.getProjectName(projectId);
        String contractName = executionService.getContractName(contractId);
        String contractorName = executionService.getContractorName(contractId);

        Map<String, String> map = new HashMap<>();
        map.put("projectName", projectName);
        map.put("contractName", contractName);
        map.put("contractorName", contractorName);

        return map;
    }
    
    @GetMapping("/project-info")
    public Map<String, String> getProjectInfo(
            @RequestParam String projectId) {

        String projectName = executionService.getProjectName(projectId);

        Map<String, String> map = new HashMap<>();
        map.put("projectName", projectName);

        return map;
    }  
    
    @GetMapping("/menu")
    public ResponseEntity<List<DashboardMenuDTO>> getMenuItems() {
        try {
            // Fetch all active menus along with their submenus
            List<DashboardMenuDTO> menuList = dashboardService.getActiveMenuItems();

            return ResponseEntity.ok(menuList);

        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.internalServerError().build();
        }
    }
    
    @GetMapping("/daily-progress")
    public ResponseEntity<?> getDailyProgress(
            @RequestParam(required = false) String fromDate,
            @RequestParam(required = false) String toDate,
            @RequestParam(required = false) String date,      
            @RequestParam String projectId) {
        try {
            String to = (toDate != null && !toDate.isBlank()) ? toDate : date;
            if (to == null || to.isBlank()) {
                return ResponseEntity.badRequest().body("toDate (or date) is required");
            }
            String from = (fromDate != null && !fromDate.isBlank()) ? fromDate : to;
     
            if (LocalDate.parse(from).isAfter(LocalDate.parse(to))) {
                return ResponseEntity.badRequest().body("fromDate cannot be after toDate");
            }
     
            List<Project> report =
                    dashboardService.getDailyProgressReport(from, to, projectId);
     
            return ResponseEntity.ok(report);
     
        } catch (DateTimeParseException e) {
            return ResponseEntity.badRequest().body("Dates must be in yyyy-MM-dd format");
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.internalServerError()
                    .body("Error fetching daily progress report");
        }
    }
    
    @GetMapping("/site-photos-display")
    public ResponseEntity<?> getSitePhotosDisplay(
            @RequestParam String projectId) {

        try {

            List<StripChart> photos =
                    executionService.getSitePhotosDisplay(projectId);

            return ResponseEntity.ok(photos);

        } catch (Exception e) {

            e.printStackTrace();

            return ResponseEntity.internalServerError()
                    .body("Error fetching site photos");
        }
    }
    
    /* ---------- Execution Overview page: KPI cards, Construction Progress chart, Locationwise Progress map ---------- */

    @GetMapping("/kpi")
    public ResponseEntity<?> getExecutionKpi(@RequestParam String projectId) {
        try {
            List<KpiCard> cards = executionService.getExecutionKpi(projectId);
            return ResponseEntity.ok(cards);
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.internalServerError().body(Map.of("error", String.valueOf(e.getMessage())));
        }
    }

    @GetMapping("/scurve")
    public ResponseEntity<?> getExecutionScurve(@RequestParam String projectId) {
        try {
            ScurveView scurve = executionService.getExecutionScurve(projectId);
            return ResponseEntity.ok(scurve);
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.internalServerError().body(Map.of("error", String.valueOf(e.getMessage())));
        }
    }

    @GetMapping("/alignment")
    public ResponseEntity<?> getExecutionAlignment(@RequestParam String projectId) {
        try {
            AlignmentView alignment = executionService.getExecutionAlignment(projectId);
            return ResponseEntity.ok(alignment);
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.internalServerError().body(Map.of("error", String.valueOf(e.getMessage())));
        }
    }

    @GetMapping("/link")
    public ResponseEntity<List<DashboardMenuDTO>> getDashboardLink(
            @RequestParam(value = "level_type", required = false) String levelType,
            @RequestParam(value = "menu_name", required = false) String menuName) {
        try {
            List<DashboardMenuDTO> menuList = dashboardService.getDashboardLink(levelType, menuName);
            return ResponseEntity.ok(menuList);
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.internalServerError().build();
        }
    }  

   

}