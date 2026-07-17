package com.swr.swrbackend.controller;


import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.swr.swrbackend.DTO.BridgeExcelRequest;
import com.swr.swrbackend.service.BridgeTypeService;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/bridge-types")
public class BridgeTypeController {

    @Autowired
    private BridgeTypeService bridgeTypeService;

    /**
     * GET /api/bridge-types?structure_type_fk=Minor Bridge
     *
     * Returns the distinct bridge type labels seen historically for the
     * given Structure Type, so the React form's Bridge Type dropdown can
     * populate itself dynamically instead of using a hardcoded list.
     */
//    @GetMapping
//    public ResponseEntity<?> getBridgeTypes(@RequestParam("structure_type_fk") String structureTypeFk) {
//        try {
//            List<String> bridgeTypes = bridgeTypeService.getBridgeTypesForStructureType(structureTypeFk);
//            Map<String, Object> response = new HashMap<>();
//            response.put("success", true);
//            response.put("data", bridgeTypes);
//            response.put("total", bridgeTypes.size());
//            return ResponseEntity.ok(response);
//        } catch (IllegalArgumentException e) {
//            return createErrorResponse(HttpStatus.BAD_REQUEST, e.getMessage());
//        } catch (Exception e) {
//            return createErrorResponse(HttpStatus.INTERNAL_SERVER_ERROR, "An error occurred: " + e.getMessage());
//        }
//    }
    
    
    @GetMapping
    public ResponseEntity<?> getBridgeTypes() {
        try {
            List<Map<String, Object>> bridgeTypes = bridgeTypeService.getAllBridgeTypes();
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", bridgeTypes);
            response.put("total", bridgeTypes.size());
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return createErrorResponse(HttpStatus.INTERNAL_SERVER_ERROR, "An error occurred: " + e.getMessage());
        }
    }

    /**
     * GET /api/bridge-types/span-labels?structure_type_fk=Minor Bridge&structure_name_like=PSC SLAB
     *
     * Reference/migration lookup — distinct historical span labels for a
     * given structure naming pattern. Not used for live span-row generation
     * (that stays positional, driven by No. of Piers).
     */
    @GetMapping("/span-labels")
    public ResponseEntity<?> getSpanLabels(
            @RequestParam("structure_type_fk") String structureTypeFk,
            @RequestParam("structure_name_like") String structureNameLike) {
        try {
            List<String> spanLabels = bridgeTypeService.getSpanLabelsForStructure(structureTypeFk, structureNameLike);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", spanLabels);
            response.put("total", spanLabels.size());
            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException e) {
            return createErrorResponse(HttpStatus.BAD_REQUEST, e.getMessage());
        } catch (Exception e) {
            return createErrorResponse(HttpStatus.INTERNAL_SERVER_ERROR, "An error occurred: " + e.getMessage());
        }
    }

    private ResponseEntity<?> createErrorResponse(HttpStatus status, String message) {
        Map<String, Object> errorResponse = new HashMap<>();
        errorResponse.put("success", false);
        errorResponse.put("message", message);
        return ResponseEntity.status(status).body(errorResponse);
    }
    
    
    @PostMapping("/download")
    public ResponseEntity<ByteArrayResource> downloadExcel(
            @RequestBody BridgeExcelRequest request) {

        byte[] excelBytes = bridgeTypeService.generateExcel(request);

        ByteArrayResource resource = new ByteArrayResource(excelBytes);

        String fileName = "Bridge_Data_" +
                (request.getBridgeNumber() != null ? request.getBridgeNumber() : "export") +
                ".xlsx";

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + fileName + "\"")
                .contentType(MediaType.parseMediaType(
                        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .contentLength(excelBytes.length)
                .body(resource);
    }
    
}