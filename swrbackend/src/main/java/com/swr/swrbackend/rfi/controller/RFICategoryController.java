package com.swr.swrbackend.rfi.controller;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import com.swr.swrbackend.rfi.constants.RfiCategory;
import com.swr.swrbackend.rfi.dto.InspectionSubCategoryProjection;
import com.swr.swrbackend.rfi.dto.RFI_DTO;
import com.swr.swrbackend.rfi.dto.UserDTO;
import com.swr.swrbackend.rfi.entity.RFI;
import com.swr.swrbackend.rfi.service.RFIService;

import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/rfi/api")
@RequiredArgsConstructor
public class RFICategoryController {

    private final RFIService rfiService;
    
    
    @GetMapping("/can-create")
    public ResponseEntity<Map<String, Object>> checkCanCreate(
            @RequestParam("rfiCategory") String rfiCategory,
            HttpSession session) {

        String userId = (String) session.getAttribute("userId");
        String userRole =
                (String) session.getAttribute("userRoleNameFk");

        if (userId == null || userId.isBlank()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        if (rfiCategory == null || rfiCategory.isBlank()) {
            return ResponseEntity.badRequest().build();
        }

        String category = rfiCategory.trim().toUpperCase();
        String role = userRole == null
                ? ""
                : userRole.trim().toUpperCase();

        if (!category.equals("MATERIAL")
                && !category.equals("WORK")
                && !category.equals("QUALITY_OR_SAFETY")) {
            return ResponseEntity.badRequest().build();
        }

        boolean canCreate;

        // IT Admin can create all three RFI categories.
        if (role.equals("IT ADMIN")) {
            canCreate = true;
        } else {
            canCreate = rfiService.canCreateRfi(userId, category);
        }

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("rfiCategory", category);
        response.put("canCreate", canCreate);

        return ResponseEntity.ok(response);
    }

    // ---------- Work RFI ----------
    @PostMapping("/workRfi/create")
    public ResponseEntity<?> createWork(@RequestBody RFI_DTO dto,HttpSession session) {
        try {
        	
       	    String userId = (String) session.getAttribute("userId");  
       	    dto.setCreatedByUserId(userId);
       	    
            return ResponseEntity.ok(rfiService.create(dto, RfiCategory.WORK));
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).body("Error while creating Work RFI: " + e.getMessage());
        }
    }

    @GetMapping("/workRfi/list")
    public ResponseEntity<?> listWork(
            HttpSession session) {

        try {

            String userId =
                    (String) session.getAttribute("userId");

            String userRole =
                    (String) session.getAttribute("userRoleNameFk");

            String userType =
                    (String) session.getAttribute("userTypeFk");

            String userDepartment =
                    (String) session.getAttribute("departmentFk");

            return ResponseEntity.ok(
                    rfiService.getRfiCategoryBasedList(
                            RfiCategory.WORK,
                            userId,
                            userRole,
                            userType,
                            userDepartment
                    )
            );

        } catch (Exception e) {

            e.printStackTrace();

            return ResponseEntity
                    .status(500)
                    .body(
                        "Error while fetching Work RFIs: "
                        + e.getMessage()
                    );
        }
    }
    
    @GetMapping("/inspectionItems")
    public ResponseEntity<?> getInspectionItems() {
        try {
            return ResponseEntity.ok(rfiService.getInspectionItems());
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).body("Error while fetching items: " + e.getMessage());
        }
    }
    
    
    @GetMapping("/all-materials")
    public ResponseEntity<List<InspectionSubCategoryProjection>> getAllMaterials() {
        return ResponseEntity.ok(
                rfiService.getAllMaterials()
        );
    }
    
    
    

    @GetMapping("/materialsByItem")
    public ResponseEntity<?> getMaterialsByItem(@RequestParam("itemId") Integer itemId) {
        try {
            return ResponseEntity.ok(rfiService.getMaterialsByItemId(itemId));
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).body("Error while fetching materials: " + e.getMessage());
        }
    }
    
    @GetMapping("/rfi-descriptions-by-category")
    public ResponseEntity<?> getRfiDescriptionsByCategory(
            @RequestParam("rfiCategory") String rfiCategory,
            @RequestParam(value = "materialId", required = false) Long materialId) {

        try {
            return ResponseEntity.ok(
                    rfiService.getRfiDescriptionsByCategory(
                            rfiCategory,
                            materialId
                    )
            );
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500)
                    .body("Error while fetching RFI descriptions: " + e.getMessage());
        }
    } 
    
    @GetMapping("/inspectionTypes")
    public ResponseEntity<?> getInspectionTypes() {
        try {
            return ResponseEntity.ok(rfiService.getInspectionTypes());
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).body("Error while fetching inspection types: " + e.getMessage());
        }
    } 
    
    @GetMapping("/ajax/getScopeForChainageActivity")
    public ResponseEntity<?> getScopeForChainageActivity(
            @RequestParam("structure_type") String structureType,
            @RequestParam("chainage_from") String chainageFrom,
            @RequestParam("chainage_to") String chainageTo,
            @RequestParam("layer") Integer layer) {
        try {
            return ResponseEntity.ok(rfiService.getScopeForChainageActivity(structureType, chainageFrom, chainageTo, layer));
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).body("Error while getting scope details: " + e.getMessage());
        }
    }   
    
    @GetMapping("/ajax/getLayerRangeForStructureType")
    public ResponseEntity<?> getLayerRangeForStructureType(@RequestParam("structure_type") String structureType) {
        try {
            return ResponseEntity.ok(rfiService.getLayerRangeForStructureType(structureType));
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).body("Error while getting layer range: " + e.getMessage());
        }
    }   

    @GetMapping("/workRfi/{id}")
    public ResponseEntity<?> getWorkById(@PathVariable Long id) {
        try {
            Optional<RFI> rfiOpt = rfiService.getByIdAndCategory(id, RfiCategory.WORK);
            if (rfiOpt.isPresent()) {
                return ResponseEntity.ok(rfiOpt.get());
            } else {
                return ResponseEntity.status(404).body("Work RFI not found with id: " + id);
            }
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).body("Error while fetching Work RFI: " + e.getMessage());
        }
    }

    @PutMapping("/workRfi/{id}")
    public ResponseEntity<?> updateWork(@PathVariable Long id, @RequestBody RFI_DTO dto) {
        try {
            return ResponseEntity.ok(rfiService.update(id, dto, RfiCategory.WORK));
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).body("Error while updating Work RFI: " + e.getMessage());
        }
    }

    // ---------- Material RFI ----------
    @PostMapping("/materialRfi/create")
    public ResponseEntity<?> createMaterial(@RequestBody RFI_DTO dto,HttpSession session) {
        try {
       	    String userId = (String) session.getAttribute("userId");  
       	    dto.setCreatedByUserId(userId);
            return ResponseEntity.ok(rfiService.create(dto, RfiCategory.MATERIAL));
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).body("Error while creating Material RFI: " + e.getMessage());
        }
    }

    @GetMapping("/materialRfi/list")
    public ResponseEntity<?> listMaterial(
            HttpSession session) {

        try {

            String userId =
                    (String) session.getAttribute("userId");

            String userRole =
                    (String) session.getAttribute("userRoleNameFk");

            String userType =
                    (String) session.getAttribute("userTypeFk");

            String userDepartment =
                    (String) session.getAttribute("departmentFk");

            return ResponseEntity.ok(
                    rfiService.getRfiCategoryBasedList(
                            RfiCategory.MATERIAL,
                            userId,
                            userRole,
                            userType,
                            userDepartment
                    )
            );

        } catch (Exception e) {

            e.printStackTrace();

            return ResponseEntity
                    .status(500)
                    .body(
                        "Error while fetching Material RFIs: "
                        + e.getMessage()
                    );
        }
    }

    @GetMapping("/materialRfi/{id}")
    public ResponseEntity<?> getMaterialById(@PathVariable Long id) {
        try {
            Optional<RFI> rfiOpt = rfiService.getByIdAndCategory(id, RfiCategory.MATERIAL);
            if (rfiOpt.isPresent()) {
                return ResponseEntity.ok(rfiOpt.get());
            } else {
                return ResponseEntity.status(404).body("Material RFI not found with id: " + id);
            }
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).body("Error while fetching Material RFI: " + e.getMessage());
        }
    }

    @PutMapping("/materialRfi/{id}")
    public ResponseEntity<?> updateMaterial(@PathVariable Long id, @RequestBody RFI_DTO dto) {
        try {
            return ResponseEntity.ok(rfiService.update(id, dto, RfiCategory.MATERIAL));
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).body("Error while updating Material RFI: " + e.getMessage());
        }
    }

    // ---------- Quality RFI ----------
    @PostMapping("/qualityRfi/create")
    public ResponseEntity<?> createQuality(@RequestBody RFI_DTO dto,HttpSession session) {
        try {
        	
       	    String userId = (String) session.getAttribute("userId");  
       	    dto.setCreatedByUserId(userId);
       	    
            return ResponseEntity.ok(rfiService.create(dto, RfiCategory.QUALITY_OR_SAFETY));
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).body("Error while creating Quality RFI: " + e.getMessage());
        }
    }

    @GetMapping("/quality-safety/list")
    public ResponseEntity<?> listQuality(
            HttpSession session) {

        try {

            String userId =
                    (String) session.getAttribute("userId");

            String userRole =
                    (String) session.getAttribute("userRoleNameFk");

            String userType =
                    (String) session.getAttribute("userTypeFk");

            String userDepartment =
                    (String) session.getAttribute("departmentFk");

            return ResponseEntity.ok(
                    rfiService.getRfiCategoryBasedList(
                            RfiCategory.QUALITY_OR_SAFETY,
                            userId,
                            userRole,
                            userType,
                            userDepartment
                    )
            );

        } catch (Exception e) {

            e.printStackTrace();

            return ResponseEntity
                    .status(500)
                    .body(
                        "Error while fetching Quality/Safety RFIs: "
                        + e.getMessage()
                    );
        }
    }
    
    @GetMapping("/materialsByIds")
    public ResponseEntity<?> getMaterialsByIds(@RequestParam("ids") List<Integer> ids) {
        try {
            return ResponseEntity.ok(rfiService.getMaterialsByIds(ids));
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).body("Error while fetching materials: " + e.getMessage());
        }
    }   

    @GetMapping("/qualityRfi/{id}")
    public ResponseEntity<?> getQualityById(@PathVariable Long id) {
        try {
            Optional<RFI> rfiOpt = rfiService.getByIdAndCategory(id, RfiCategory.QUALITY_OR_SAFETY);
            if (rfiOpt.isPresent()) {
                return ResponseEntity.ok(rfiOpt.get());
            } else {
                return ResponseEntity.status(404).body("Quality RFI not found with id: " + id);
            }
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).body("Error while fetching Quality RFI: " + e.getMessage());
        }
    }

    @PutMapping("/qualityRfi/{id}")
    public ResponseEntity<?> updateQuality(@PathVariable Long id, @RequestBody RFI_DTO dto) {
        try {
            return ResponseEntity.ok(rfiService.update(id, dto, RfiCategory.QUALITY_OR_SAFETY));
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).body("Error while updating Quality RFI: " + e.getMessage());
        }
    }
    

    

    @GetMapping("/work-representatives")
    public ResponseEntity<List<UserDTO>> getWorkRepresentatives(
            @RequestParam("contractId") String contractId) {

        return ResponseEntity.ok(
                rfiService.getWorkInspectionRepresentatives(contractId)
        );
    }

    @GetMapping("/material-representatives")
    public ResponseEntity<List<UserDTO>> getMaterialRepresentatives(
            @RequestParam("contractId") String contractId) {

        return ResponseEntity.ok(
                rfiService.getMaterialInspectionRepresentatives(contractId)
        );
    }

    @GetMapping("/quality-safety-representatives")
    public ResponseEntity<List<UserDTO>> getQualityOrSafetyRepresentatives(
            @RequestParam("contractId") String contractId) {

        return ResponseEntity.ok(
                rfiService.getQualityOrSafetyInspectionRepresentatives(contractId)
        );
    }
}