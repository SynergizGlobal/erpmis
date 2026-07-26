package com.swr.swrbackend.controller;

import com.swr.swrbackend.DTO.DashboardMenuDTO;
import com.swr.swrbackend.DTO.DashboardSubMenuDTO;
import com.swr.swrbackend.DTO.ExecutionProgress;
import com.swr.swrbackend.DTO.Project;
import com.swr.swrbackend.service.IDashboardService;
import com.swr.swrbackend.service.IExecutionService;
import com.swr.swrbackend.DTO.StripChart;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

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
    public ResponseEntity<?> getDailyProgress(@RequestParam String date,String projectId) {
        try {
            List<Project> report =
                    dashboardService.getDailyProgressReport(date,projectId);

            return ResponseEntity.ok(report);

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
