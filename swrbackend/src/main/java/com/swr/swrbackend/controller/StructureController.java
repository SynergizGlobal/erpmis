package com.swr.swrbackend.controller;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.swr.swrbackend.DTO.FullStructureResponse;
import com.swr.swrbackend.DTO.Project;
import com.swr.swrbackend.DTO.ProjectStructureSummaryDto;
import com.swr.swrbackend.DTO.SaveStructureRequest;
import com.swr.swrbackend.DTO.StructureSaveRequest;
import com.swr.swrbackend.DTO.StructureSummaryDto;
import com.swr.swrbackend.repo.ProjectRepository;
import com.swr.swrbackend.repo.StructureRepository;
import com.swr.swrbackend.service.ProjectService;
import com.swr.swrbackend.service.StructureService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/structures")
@RequiredArgsConstructor
public class StructureController {

    private final StructureService structureService;

    @GetMapping("/summary/{projectId}")
    public List<StructureSummaryDto> getStructureSummary(@PathVariable String projectId) {
        return structureService.getStructureTypeSummary(projectId);
    }
    
    @GetMapping("/full/{projectId}")
    public FullStructureResponse getFullStructure(@PathVariable String projectId) {
        return structureService.getFullStructureData(projectId);
    }
    
    @GetMapping("/types")
    public List<String> getAllTypes() {
        return structureService.getAllStructureTypes();
    }
    
    // Save or Update
    @PostMapping("/saveOrUpdate")
    public ResponseEntity<String> saveOrUpdate(@RequestBody StructureSaveRequest req) {
        structureService.saveOrUpdate(req);
        return ResponseEntity.ok("SUCCESS");
    }

    // DELETE
    @DeleteMapping("/{structureId}")
    public ResponseEntity<String> deleteStructure(@PathVariable String structureId) {
        structureService.delete(structureId);
        return ResponseEntity.ok("DELETED");
    }

    @DeleteMapping("/type")
    public ResponseEntity<String> deleteStructureType(
            @RequestParam String projectId,
            @RequestParam String type) {

        structureService.deleteStructureType(projectId, type);
        return ResponseEntity.ok("Structure Type deleted successfully");
    }
    
    @GetMapping("/allProjectSummaries")
    public List<ProjectStructureSummaryDto> getAllProjectSummaries() {
        return structureService.getAllProjectSummaries();
    }
    
    @GetMapping("/project-chainage/{projectId}")
    public ResponseEntity<Map<String, BigDecimal>> getProjectChainage(@PathVariable String projectId) {
        return ResponseEntity.ok(structureService.getProjectChainage(projectId));
    }


    
}

