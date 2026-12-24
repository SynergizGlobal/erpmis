package com.er.erbackend.controller;

import java.util.List;

import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.er.erbackend.DTO.UtilityShiftingDetailsDto;
import com.er.erbackend.service.IUtilityShiftingDetailsService;

@RestController
@RequestMapping("/api/utility-shifting-details")
public class UtilityShiftingDetailsController {

    private final IUtilityShiftingDetailsService service;

    public UtilityShiftingDetailsController(IUtilityShiftingDetailsService service) {
        this.service = service;
    }

    @GetMapping(produces = MediaType.APPLICATION_JSON_VALUE)
    public List<UtilityShiftingDetailsDto> details(@RequestParam("projectId") String projectId) {
        return service.getDetails(projectId);
    }
}
