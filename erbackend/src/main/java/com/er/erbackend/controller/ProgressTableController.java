package com.er.erbackend.controller;

import java.util.List;
import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.er.erbackend.service.ProgressTableService;

@RestController
@RequestMapping("/api/progresstablev2")
public class ProgressTableController {

    private final ProgressTableService service;

    public ProgressTableController(ProgressTableService service) {
        this.service = service; 
    }

    @GetMapping
    public List<Map<String, Object>> rows(@RequestParam("projectId") String projectId,
                                          @RequestParam(name = "structureType", required = false) String structureType,
                                          @RequestParam(name = "structure", required = false) String structure,
                                          @RequestParam(name = "component", required = false) String component,
                                          @RequestParam(name = "element", required = false) String element) {
        return service.getRows(projectId, structureType, structure, component, element);
    }
}
