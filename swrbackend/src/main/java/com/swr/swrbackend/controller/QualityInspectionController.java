package com.swr.swrbackend.controller;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.swr.swrbackend.DTO.ApiResponseDTO;
import com.swr.swrbackend.DTO.ProjectDropdownDTO;
import com.swr.swrbackend.DTO.QualityInspection;
import com.swr.swrbackend.DTO.QualityInspectionFilterDTO;
import com.swr.swrbackend.DTO.QualityInspectionRequestDTO;
import com.swr.swrbackend.DTO.QualityInspectionViewDTO;
import com.swr.swrbackend.DTO.SectionDropdownDTO;
import com.swr.swrbackend.DTO.StructureDTO;
import com.swr.swrbackend.dms.dto.CategoryDTO;
import com.swr.swrbackend.dms.dto.ContractDTO;
import com.swr.swrbackend.dms.dto.InspectionTypeDTO;
import com.swr.swrbackend.dms.dto.ItemDTO;
import com.swr.swrbackend.dms.dto.StructureTypeDTO;
import com.swr.swrbackend.dms.dto.SubCategoryDTO;
import com.swr.swrbackend.dms.dto.TestParameterDTO;
import com.swr.swrbackend.entity.User;
import com.swr.swrbackend.service.IQualityInspectionService;
import com.swr.swrbackend.service.IUserService;

import jakarta.servlet.http.HttpSession;

@RestController
@RequestMapping("/quality-inspection")
public class QualityInspectionController {
	 private final ObjectMapper objectMapper;
    private static final Logger logger = LoggerFactory.getLogger(QualityInspectionController.class);
    
    
	@Autowired
	private IQualityInspectionService service;
	
	@Autowired
	private IUserService userService;
  	QualityInspectionController(ObjectMapper objectMapper) {
		this.objectMapper = objectMapper;
	}
	

	@PostMapping("/save-submit")
	public ResponseEntity<String> handleSaveAndSubmit(
	        @ModelAttribute QualityInspection obj,
	        HttpSession session) {

	    User uObj = (User) session.getAttribute("user");

	    if (uObj == null) {
	        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
	                .body("login Session expired");
	    }
	    if (obj.getCategory_id_fk() != null && obj.getCategory_id_fk().contains(",")) {
	        String firstCat = obj.getCategory_id_fk().split(",")[0].trim();
	        obj.setCategory_id_fk(firstCat);
	    }
	    if (obj.getSub_category_id_fk() != null && obj.getSub_category_id_fk().contains(",")) {
	        String firstSubCat = obj.getSub_category_id_fk().split(",")[0].trim();
	        obj.setSub_category_id_fk(firstSubCat);
	    }

        boolean isRectificationFlow =
                obj.getFailed_parameters() != null
                && obj.getFailed_parameters().length > 0;

        boolean isNcrFlow =
                obj.getNcr_requested_parameters() != null
                && obj.getNcr_requested_parameters().length > 0;

	    
	    
// Handling step-1 Draft saving...	    
	    
	    
        if ("Draft".equalsIgnoreCase(obj.getInspection_status())){
        	obj.setInspected_by_fk(String.valueOf(uObj.getUserId()) );
	        obj.setNcr_compliance("No");
	        obj.setInspection_date_time(
	                LocalDateTime.now()
	        );
        	
        }
	    
	    
	    
// handling step-1 direct inspection pass (Final Submission)		    
        else if (obj != null
	            && "Passed".equalsIgnoreCase(obj.getInspection_status())
	            && obj.getInspection_closed_on() == null
	            && uObj != null) {
	    	obj.setNcr_compliance("No");
	        obj.setInspection_closed_by(String.valueOf(uObj.getUserId()));
	        obj.setInspected_by_fk(String.valueOf(uObj.getUserId()));
	        obj.setInspection_date_time(LocalDateTime.now());
	        obj.setInspection_closed_on(LocalDate.now());
	    }
	    
// Hanlding the Step-2 when Ncr Raised	    
	    else if (obj != null && "NCR Raised".equalsIgnoreCase(obj.getInspection_status())) {
	        obj.setInspected_by_fk(String.valueOf(uObj.getUserId()) );
	        obj.setNcr_compliance("Yes");
	        obj.setInspection_date_time(
	                LocalDateTime.now()
	        );
	    }
	    
 // Hanlding the Step-2 when Ncr Raised	    
	    else if (obj != null && "Rectification Pending".equalsIgnoreCase(obj.getInspection_status())) {
        obj.setInspected_by_fk(String.valueOf(uObj.getUserId()) );
        obj.setNcr_compliance("No");
        obj.setInspection_date_time(
                LocalDateTime.now()
        );
    }

// Handling the Step-3 Contractor submission for NCR	    
	    else  if (obj != null &&  "NCR-Compliance Submitted".equalsIgnoreCase(obj.getInspection_status())) {

	        obj.setContractor_submitted_by_fk(String.valueOf(uObj.getUserId()));
	        obj.setNcr_compliance("Yes");
	        obj.setNcr_date(LocalDate.now());
	    }
	    
	 // Handling the Step-3 Contractor submission for NCR	    
	    else if (obj != null &&  "Rectification Submitted".equalsIgnoreCase(obj.getInspection_status())) {

	        obj.setContractor_submitted_by_fk(String.valueOf(uObj.getUserId()));
	        obj.setNcr_compliance("No");
	    }	    

        if (obj != null
                && ("Passed".equalsIgnoreCase(obj.getInspection_status())
                        || "Failed".equalsIgnoreCase(obj.getInspection_status()))
                && obj.getInspection_closed_on() != null
                && uObj != null
                && (isRectificationFlow || isNcrFlow)) {

            obj.setInspection_closed_by(
                    String.valueOf(uObj.getUserId()));

            if (isNcrFlow) {
                obj.setNcr_compliance("Yes");
            }
            else {
                obj.setNcr_compliance("No");

            }
        }

	    String response =  service.handleSaveAndSubmit(obj);


	    return ResponseEntity.ok(response);
	}
	
	
	
	@GetMapping("/dropdown-projects")
	public ResponseEntity<ApiResponseDTO<List<ProjectDropdownDTO>>> getProjectsList(
	        @RequestParam(value = "projectIdFk", required = false) String projectIdFk,
	        HttpSession session) {

	    try {
	        User user = (User) session.getAttribute("user");
	        if (user == null) {
	            return ResponseEntity
	                    .status(HttpStatus.UNAUTHORIZED)
	                    .body(ApiResponseDTO.error("Session expired. Please login again."));
	        }

	     
	        QualityInspectionRequestDTO requestDTO = new QualityInspectionRequestDTO();
	        requestDTO.setUserId(user.getUserId());
	        requestDTO.setUserType(user.getUserTypeFk());                             
	        requestDTO.setUserRoleCode(userService.getRoleCode(user.getUserRoleNameFk()));
	     
	        if (projectIdFk != null) {
	            requestDTO.setProjectIdFk(projectIdFk);
	        }

	        List<ProjectDropdownDTO> projectsList =
	                service.getProjectsListForQualityInspection(requestDTO);
                   if (projectsList != null) {
                projectsList.forEach(p -> p.setInspectedBy(user.getUserName()));
            }
	        return ResponseEntity.ok(ApiResponseDTO.success(projectsList));

	    } catch (Exception e) {
	 
	        return ResponseEntity
	                .status(HttpStatus.INTERNAL_SERVER_ERROR)
	                .body(ApiResponseDTO.error("Failed to load projects. Please try again."));
	    }
	}
	
	  @GetMapping("/dropdown-sections")
	    public ResponseEntity<ApiResponseDTO<List<SectionDropdownDTO>>> getSections(
	            @RequestParam(value = "projectIdFk", required = false) String projectId) {
	        try {
	            List<SectionDropdownDTO> sectionList =
	            		service.getSections(projectId);
	 
	            return ResponseEntity.ok(ApiResponseDTO.success(sectionList));
	 
	        } catch (Exception e) {
	          
	            return ResponseEntity
	                    .status(HttpStatus.INTERNAL_SERVER_ERROR)
	                    .body(ApiResponseDTO.error("Failed to load sections."));
	        }
	    }
	  
	  @GetMapping("/dropdown-contracts")
	    public ResponseEntity<ApiResponseDTO<List<ContractDTO>>> getContractsList(
	            @RequestParam(value = "projectIdFk", required = false) String projectIdFk,
	            HttpSession session) {
	        try {
	 
	          
	            User user = (User) session.getAttribute("user");
	            if (user == null) {
	                return ResponseEntity
	                        .status(HttpStatus.UNAUTHORIZED)
	                        .body(ApiResponseDTO.error("Session expired. Please login again."));
	            }
	 
	         
	            QualityInspectionRequestDTO requestDTO = new QualityInspectionRequestDTO();
	            requestDTO.setUserId(user.getUserId());
	            requestDTO.setUserType(user.getUserTypeFk());                                     // raw FK matches constant
	            requestDTO.setUserRoleCode(userService.getRoleCode(user.getUserRoleNameFk()));     // resolved "IT Admin" → "IT"
	 
	       
	            if (projectIdFk != null && !projectIdFk.trim().isEmpty()) {
	                requestDTO.setProjectIdFk(projectIdFk.trim());
	            }
	 
	  
	          
	            List<ContractDTO> contractsList =
	                    service.getContractsListForQualityInspection(requestDTO);
	 
	            return ResponseEntity.ok(ApiResponseDTO.success(contractsList));
	 
	        } catch (Exception e) {
	          
	            return ResponseEntity
	                    .status(HttpStatus.INTERNAL_SERVER_ERROR)
	                    .body(ApiResponseDTO.error("Failed to load contracts."));
	        }
	    }
	  
	  @GetMapping("/dropdown-structure-types")
	    public ResponseEntity<ApiResponseDTO<List<StructureTypeDTO>>> getStructureTypes(
	            @RequestParam(value = "projectIdFk",  required = false) String projectIdFk,
	            @RequestParam(value = "contractIdFk", required = false) String contractIdFk,
	            HttpSession session) {
	        try {
	 
	          
	            User user = (User) session.getAttribute("user");
	            if (user == null) {
	                return ResponseEntity
	                        .status(HttpStatus.UNAUTHORIZED)
	                        .body(ApiResponseDTO.error("Session expired. Please login again."));
	            }
	 
	            // ── Build request DTO ─────────────────────────────────────────────
	            QualityInspectionRequestDTO requestDTO = new QualityInspectionRequestDTO();
	            requestDTO.setUserId(user.getUserId());
	            requestDTO.setUserType(user.getUserTypeFk());
	            requestDTO.setUserRoleCode(userService.getRoleCode(user.getUserRoleNameFk()));
	 
	    
	            if (projectIdFk != null && !projectIdFk.trim().isEmpty()) {
	                requestDTO.setProjectIdFk(projectIdFk.trim());
	            }
	            if (contractIdFk != null && !contractIdFk.trim().isEmpty()) {
	                requestDTO.setContractIdFk(contractIdFk.trim());
	            }
	 
	            List<StructureTypeDTO> structureTypes =
	                  service.getStructureTypesForQualityInspection(requestDTO);
	 
	            return ResponseEntity.ok(ApiResponseDTO.success(structureTypes));
	 
	        } catch (Exception e) {
	            logger.error("getStructureTypes API failed: {}", e.getMessage(), e);
	            return ResponseEntity
	                    .status(HttpStatus.INTERNAL_SERVER_ERROR)
	                    .body(ApiResponseDTO.error("Failed to load structure types."));
	        }
	    }
	  
	  @GetMapping("/dropdown-structures")
	    public ResponseEntity<ApiResponseDTO<List<StructureDTO>>> getStructures(
	            @RequestParam(value = "structureTypeFk", required = false) String structureTypeFk,
	            @RequestParam(value = "projectIdFk",     required = false) String projectIdFk,
	            HttpSession session) {
	        try {
	 
	          
	            User user = (User) session.getAttribute("user");
	            if (user == null) {
	                return ResponseEntity
	                        .status(HttpStatus.UNAUTHORIZED)
	                        .body(ApiResponseDTO.error("Session expired. Please login again."));
	            }
	 
	            // ── Build request DTO ─────────────────────────────────────────────
	            QualityInspectionRequestDTO requestDTO = new QualityInspectionRequestDTO();
	            requestDTO.setUserId(user.getUserId());
	            requestDTO.setUserType(user.getUserTypeFk());
	            requestDTO.setUserRoleCode(userService.getRoleCode(user.getUserRoleNameFk()));
	 
	            // ── Optional filters ──────────────────────────────────────────────
	            if (structureTypeFk != null && !structureTypeFk.trim().isEmpty()) {
	                requestDTO.setStructureTypeFk(structureTypeFk.trim());
	            }
	            if (projectIdFk != null && !projectIdFk.trim().isEmpty()) {
	                requestDTO.setProjectIdFk(projectIdFk.trim());
	            }
	 
	            List<StructureDTO> structures =
	              service.getStructuresForQualityInspection(requestDTO);
	 
	            return ResponseEntity.ok(ApiResponseDTO.success(structures));
	 
	        } catch (Exception e) {
	            logger.error("getStructures API failed: {}", e.getMessage(), e);
	            return ResponseEntity
	                    .status(HttpStatus.INTERNAL_SERVER_ERROR)
	                    .body(ApiResponseDTO.error("Failed to load structures."));
	        }
	    }
	   @GetMapping("/dropdown-items")
	    public ResponseEntity<ApiResponseDTO<List<ItemDTO>>> getItems(
	            @RequestParam(value = "structureTypeFk", required = false) String structureTypeFk,
	            HttpSession session) {
	        try {
	 
	            // ── Session check ─────────────────────────────────────────────────
	            User user = (User) session.getAttribute("user");
	            if (user == null) {
	                return ResponseEntity
	                        .status(HttpStatus.UNAUTHORIZED)
	                        .body(ApiResponseDTO.error("Session expired. Please login again."));
	            }
	 
	           
	            List<ItemDTO> items =service.getItemsByStructureType(structureTypeFk);
	 
	            return ResponseEntity.ok(ApiResponseDTO.success(items));
	 
	        } catch (Exception e) {
	            logger.error("getItems API failed: {}", e.getMessage(), e);
	            return ResponseEntity
	                    .status(HttpStatus.INTERNAL_SERVER_ERROR)
	                    .body(ApiResponseDTO.error("Failed to load items."));
	        }
	    }
	   
	   @GetMapping("/dropdown-categories")
	    public ResponseEntity<ApiResponseDTO<List<CategoryDTO>>> getCategories(
	            @RequestParam(value = "itemIdFk", required = false) String itemIdFk,
	            HttpSession session) {
	        try {
	 
	          
	            User user = (User) session.getAttribute("user");
	            if (user == null) {
	                return ResponseEntity
	                        .status(HttpStatus.UNAUTHORIZED)
	                        .body(ApiResponseDTO.error("Session expired. Please login again."));
	            }
	 
	            List<CategoryDTO> categories =
	                   service.getCategoriesForQualityInspection(itemIdFk);
	 
	            return ResponseEntity.ok(ApiResponseDTO.success(categories));
	 
	        } catch (Exception e) {
	            logger.error("getCategories API failed: {}", e.getMessage(), e);
	            return ResponseEntity
	                    .status(HttpStatus.INTERNAL_SERVER_ERROR)
	                    .body(ApiResponseDTO.error("Failed to load categories."));
	        }
	    }
	   

	    @GetMapping("/dropdown-sub-categories")
	    public ResponseEntity<ApiResponseDTO<List<SubCategoryDTO>>> getSubCategories(
	            @RequestParam(value = "itemIdFk",     required = false) String itemIdFk,
	            @RequestParam(value = "categoryIdFk", required = false) String categoryIdFk,
	            HttpSession session) {
	        try {
	 
	            User user = (User) session.getAttribute("user");
	            if (user == null) {
	                return ResponseEntity
	                        .status(HttpStatus.UNAUTHORIZED)
	                        .body(ApiResponseDTO.error("Session expired. Please login again."));
	            }
	 
	              List<SubCategoryDTO> subCategories =
	                  service.getSubCategoriesForQualityInspection(
	                            itemIdFk, categoryIdFk);
	 
	            return ResponseEntity.ok(ApiResponseDTO.success(subCategories));
	 
	        } catch (Exception e) {
	            logger.error("getSubCategories API failed: {}", e.getMessage(), e);
	            return ResponseEntity
	                    .status(HttpStatus.INTERNAL_SERVER_ERROR)
	                    .body(ApiResponseDTO.error("Failed to load sub categories."));
	        }
	    }
	    
	    @GetMapping("/dropdown-inspection-types")
	    public ResponseEntity<ApiResponseDTO<List<InspectionTypeDTO>>> getAllInspectionTypes(
	            HttpSession session) {
	        try {
	 
	            User user = (User) session.getAttribute("user");
	            if (user == null) {
	                return ResponseEntity
	                        .status(HttpStatus.UNAUTHORIZED)
	                        .body(ApiResponseDTO.error("Session expired. Please login again."));
	            }
	 
	            List<InspectionTypeDTO> inspectionTypes =
	                  service.getAllInspectionTypes();
	 
	            return ResponseEntity.ok(ApiResponseDTO.success(inspectionTypes));
	 
	        } catch (Exception e) {
	            logger.error("getAllInspectionTypes API failed: {}", e.getMessage(), e);
	            return ResponseEntity
	                    .status(HttpStatus.INTERNAL_SERVER_ERROR)
	                    .body(ApiResponseDTO.error("Failed to load inspection types."));
	        }
	    }
	    
	    @GetMapping("/test-parameters")
	    public ResponseEntity<ApiResponseDTO<List<TestParameterDTO>>> getTestParameters(
	            @RequestParam(value = "itemIdFk",        required = false) String itemIdFk,
	            @RequestParam(value = "categoryIdFk",    required = false) String categoryIdFk,
	            @RequestParam(value = "subCategoryIdFk", required = false) String subCategoryIdFk,
	            HttpSession session) {
	        try {
	 
	            // ── Session check ─────────────────────────────────────────────────
	            User user = (User) session.getAttribute("user");
	            if (user == null) {
	                return ResponseEntity
	                        .status(HttpStatus.UNAUTHORIZED)
	                        .body(ApiResponseDTO.error("Session expired. Please login again."));
	            }
	 
	            // ── Mandatory field validation ────────────────────────────────────
	            if (itemIdFk == null || itemIdFk.trim().isEmpty()) {
	                return ResponseEntity
	                        .status(HttpStatus.BAD_REQUEST)
	                        .body(ApiResponseDTO.error("Item is required."));
	            }
	            if (categoryIdFk == null || categoryIdFk.trim().isEmpty()) {
	                return ResponseEntity
	                        .status(HttpStatus.BAD_REQUEST)
	                        .body(ApiResponseDTO.error("Category is required."));
	            }
	            if (subCategoryIdFk == null || subCategoryIdFk.trim().isEmpty()) {
	                return ResponseEntity
	                        .status(HttpStatus.BAD_REQUEST)
	                        .body(ApiResponseDTO.error("Sub Category is required."));
	            }
	 
	           
	            List<TestParameterDTO> parameters = service.getTestParameters(
	                    itemIdFk.trim(), categoryIdFk.trim(), subCategoryIdFk.trim());
	 
	            return ResponseEntity.ok(ApiResponseDTO.success(parameters));
	 
	        } catch (Exception e) {
	            logger.error("getTestParameters API failed: {}", e.getMessage(), e);
	            return ResponseEntity
	                    .status(HttpStatus.INTERNAL_SERVER_ERROR)
	                    .body(ApiResponseDTO.error("Failed to load test parameters."));
	        }
	    }
	    
	    
	    
	 // ======================================================
	 // CONTROLLER
	 // ======================================================


		@PostMapping("/get-inspection-list")
		public ResponseEntity<?> getQualityInspectionFilter(@RequestBody QualityInspectionFilterDTO obj) {

			try {

				List<Map<String, Object>> list = service.getQualityInspectionFilter(obj);

				return ResponseEntity.ok(list);

			} catch (Exception e) {

				e.printStackTrace();

				return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body("Failed to fetch records");
			}
		}
		
		
		// ======================================================
		// CONTROLLER METHODS
		// ======================================================

		@PostMapping("/get-project-filter")
		public ResponseEntity<?> getProjectFilter(
		        @RequestBody QualityInspectionFilterDTO obj) {

		    try {

		        return ResponseEntity.ok(
		                service.getProjectFilter(obj)
		        );

		    } catch (Exception e) {

		        e.printStackTrace();

		        return ResponseEntity
		                .status(HttpStatus.INTERNAL_SERVER_ERROR)
		                .body("Failed");
		    }
		}

		@PostMapping("/get-section-filter")
		public ResponseEntity<?> getSectionFilter(
		        @RequestBody QualityInspectionFilterDTO obj) {

		    try {

		        return ResponseEntity.ok(
		                service.getSectionFilter(obj)
		        );

		    } catch (Exception e) {

		        e.printStackTrace();

		        return ResponseEntity
		                .status(HttpStatus.INTERNAL_SERVER_ERROR)
		                .body("Failed");
		    }
		}

		@PostMapping("/get-contract-filter")
		public ResponseEntity<?> getContractFilter(
		        @RequestBody QualityInspectionFilterDTO obj) {

		    try {

		        return ResponseEntity.ok(
		                service.getContractFilter(obj)
		        );

		    } catch (Exception e) {

		        e.printStackTrace();

		        return ResponseEntity
		                .status(HttpStatus.INTERNAL_SERVER_ERROR)
		                .body("Failed");
		    }
		}

		@PostMapping("/get-structure-type-filter")
		public ResponseEntity<?> getStructureTypeFilter(
		        @RequestBody QualityInspectionFilterDTO obj) {

		    try {

		        return ResponseEntity.ok(
		                service.getStructureTypeFilter(obj)
		        );

		    } catch (Exception e) {

		        e.printStackTrace();

		        return ResponseEntity
		                .status(HttpStatus.INTERNAL_SERVER_ERROR)
		                .body("Failed");
		    }
		}

		@PostMapping("/get-structure-filter")
		public ResponseEntity<?> getStructureFilter(
		        @RequestBody QualityInspectionFilterDTO obj) {

		    try {

		        return ResponseEntity.ok(
		                service.getStructureFilter(obj)
		        );

		    } catch (Exception e) {

		        e.printStackTrace();

		        return ResponseEntity
		                .status(HttpStatus.INTERNAL_SERVER_ERROR)
		                .body("Failed");
		    }
		}
	    
	    
		 @GetMapping("/inspection-view/{inspectionId}")
		    public ResponseEntity<ApiResponseDTO<QualityInspectionViewDTO>> getInspectionById(
		            @PathVariable String inspectionId,
		            HttpSession session) {
		        try {
		 
		            // ── Session check ─────────────────────────────────────────────────
		            User user = (User) session.getAttribute("user");
		            if (user == null) {
		                return ResponseEntity
		                        .status(HttpStatus.UNAUTHORIZED)
		                        .body(ApiResponseDTO.error("Session expired. Please login again."));
		            }
		 
		            // ── Validate ──────────────────────────────────────────────────────
		            if (inspectionId == null || inspectionId.trim().isEmpty()) {
		                return ResponseEntity
		                        .status(HttpStatus.BAD_REQUEST)
		                        .body(ApiResponseDTO.error("Inspection ID is required."));
		            }
		 
		            System.out.println("=== getInspectionById === inspectionId: " + inspectionId);
		 
		            QualityInspectionViewDTO viewDTO =
		             service.getInspectionById(inspectionId.trim());
		 
		            return ResponseEntity.ok(ApiResponseDTO.success(viewDTO));
		 
		        } catch (Exception e) {
		            logger.error("getInspectionById API failed for id={} : {}", inspectionId, e.getMessage(), e);
		            return ResponseEntity
		                    .status(HttpStatus.INTERNAL_SERVER_ERROR)
		                    .body(ApiResponseDTO.error("Failed to load inspection data."));
		        }
		    }
}


