package com.swr.swrbackend.controller;

import java.io.File;
import java.nio.file.Files;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.swr.swrbackend.DTO.ApiResponseDTO;
import com.swr.swrbackend.DTO.FilterOptionsResponse;
import com.swr.swrbackend.DTO.MaterialDocumentDTO;
import com.swr.swrbackend.DTO.MaterialDocumentsRequestDTO;
import com.swr.swrbackend.DTO.MaterialDropdownDTO;
import com.swr.swrbackend.DTO.MaterialItemImportDTO;
import com.swr.swrbackend.DTO.MaterialReceipt;
import com.swr.swrbackend.DTO.MaterialReceiptDto;
import com.swr.swrbackend.DTO.MaterialReceiptListRequestDTO;
import com.swr.swrbackend.DTO.MaterialReceiptRequestDTO;
import com.swr.swrbackend.DTO.PagedResponse;
import com.swr.swrbackend.DTO.ProjectDropdownDTO;
import com.swr.swrbackend.DTO.QualityInspectionRequestDTO;
import com.swr.swrbackend.DTO.ReceiptDecisionDto;
import com.swr.swrbackend.DTO.ReceiptDecisionRequestDTO;
import com.swr.swrbackend.DTO.SectionDropdownDTO;
import com.swr.swrbackend.DTO.MaterialReceiptViewDTO;
import com.swr.swrbackend.dms.dto.ContractDTO;
import com.swr.swrbackend.entity.User;
import com.swr.swrbackend.service.IMaterialReceiptService;
import com.swr.swrbackend.service.IUserService;

import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import jakarta.xml.bind.ValidationException;

@RestController
@RequestMapping("/material-receipt")
public class MaterialReceiptController {
	    
        @Autowired
		private IMaterialReceiptService service;
		
	    
		@Autowired
		private IUserService userService;
	  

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
               // projectsList.forEach(p -> p.setInspectedBy(user.getUserName()));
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
	
	  @GetMapping("/dropdown-materials")
	    public ResponseEntity<ApiResponseDTO<List<MaterialDropdownDTO>>> getMaterialsList(
	            HttpSession session) {

	        try {
	            User user = (User) session.getAttribute("user");
	            if (user == null) {
	                return ResponseEntity
	                        .status(HttpStatus.UNAUTHORIZED)
	                        .body(ApiResponseDTO.error("Session expired. Please login again."));
	            }

	            List<MaterialDropdownDTO> materialsList = service.getMaterialsList();

	            return ResponseEntity.ok(ApiResponseDTO.success(materialsList));

	        } catch (Exception e) {

	            return ResponseEntity
	                    .status(HttpStatus.INTERNAL_SERVER_ERROR)
	                    .body(ApiResponseDTO.error("Failed to load materials. Please try again."));
	        }
	    }

	  
	  @PostMapping(
	          value = "/documents-by-material",
	          consumes = MediaType.APPLICATION_JSON_VALUE
	  )
	  public ResponseEntity<ApiResponseDTO<List<MaterialDocumentDTO>>> getDocumentsByMaterialNames(
	          @RequestBody(required = false) MaterialDocumentsRequestDTO request,
	          HttpSession session) {

	      try {
	          User user = (User) session.getAttribute("user");
	          if (user == null) {
	              return ResponseEntity
	                      .status(HttpStatus.UNAUTHORIZED)
	                      .body(ApiResponseDTO.error("Session expired. Please login again."));
	          }

	          List<String> materialNames =
	                  request == null ? null : request.getMaterialNames();

	          if (materialNames == null || materialNames.isEmpty()
	                  || materialNames.stream().allMatch(name -> name == null || name.trim().isEmpty())) {
	              return ResponseEntity
	                      .status(HttpStatus.BAD_REQUEST)
	                      .body(ApiResponseDTO.error("At least one material name is required."));
	          }

	          List<String> cleanedNames = materialNames.stream()
	                  .filter(name -> name != null && !name.trim().isEmpty())
	                  .map(String::trim)
	                  .collect(Collectors.toList());

	          List<MaterialDocumentDTO> documentsList =
	                  service.getDocumentsByMaterialNames(cleanedNames);

	          return ResponseEntity.ok(ApiResponseDTO.success(documentsList));

	      } catch (Exception e) {

	          return ResponseEntity
	                  .status(HttpStatus.INTERNAL_SERVER_ERROR)
	                  .body(ApiResponseDTO.error("Failed to load documents for the selected materials."));
	      }
	  }
	  
	  @GetMapping("/download-template")
	    public ResponseEntity<byte[]> downloadTemplate() {
	        try {
	            byte[] fileContent = service.generateTemplate();

	            HttpHeaders headers = new HttpHeaders();
	            headers.setContentType(MediaType.parseMediaType(
	                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"));
	            headers.setContentDispositionFormData(
	                "attachment", "Material_Items_Template.xlsx");

	            return ResponseEntity.ok()
	                    .headers(headers)
	                    .body(fileContent);

	        } catch (Exception e) {
	        	
	            return ResponseEntity
	            		
	                    .status(HttpStatus.INTERNAL_SERVER_ERROR)
	                    .body(null);
	        }
	    }

	    @PostMapping("/import-items")
	    public ResponseEntity<ApiResponseDTO<List<MaterialItemImportDTO>>> importItems(
	            @RequestParam("file") MultipartFile file,
	            HttpSession session) {

	        try {
	            User user = (User) session.getAttribute("user");
	            if (user == null) {
	                return ResponseEntity
	                        .status(HttpStatus.UNAUTHORIZED)
	                        .body(ApiResponseDTO.error("Session expired. Please login again."));
	            }

	            if (file == null || file.isEmpty()) {
	                return ResponseEntity
	                        .status(HttpStatus.BAD_REQUEST)
	                        .body(ApiResponseDTO.error("Please select a file to upload."));
	            }

	            String fileName = file.getOriginalFilename();
	            if (fileName == null || !(fileName.endsWith(".xlsx") || fileName.endsWith(".xls"))) {
	                return ResponseEntity
	                        .status(HttpStatus.BAD_REQUEST)
	                        .body(ApiResponseDTO.error("Only .xlsx or .xls files are supported."));
	            }

	            List<MaterialItemImportDTO> items = service.parseExcel(file);

	            if (items.isEmpty()) {
	                return ResponseEntity
	                        .status(HttpStatus.BAD_REQUEST)
	                        .body(ApiResponseDTO.error("No data rows found in the uploaded file."));
	            }

	            return ResponseEntity.ok(ApiResponseDTO.success(items));

	        } catch (Exception e) {
	            return ResponseEntity
	                    .status(HttpStatus.INTERNAL_SERVER_ERROR)
	                    .body(ApiResponseDTO.error("Failed to process the Excel file: " + e.getMessage()));
	        }
	    }


	    @PostMapping(value = "/save", consumes = {"multipart/form-data"})
	    public ResponseEntity<ApiResponseDTO<Map<String, Object>>> saveMaterialReceipt(
	            @RequestPart("payload") String receiptJson,
	            @RequestPart(value = "receiptDocumentFiles[]", required = false) MultipartFile[] receiptDocumentFiles,
	            HttpSession session) {

	        try {
	            User user = (User) session.getAttribute("user");
	            if (user == null) {
	                return ResponseEntity
	                        .status(HttpStatus.UNAUTHORIZED)
	                        .body(ApiResponseDTO.error("Session expired. Please login again."));
	            }

	            ObjectMapper objectMapper = new ObjectMapper();
	            objectMapper.registerModule(new JavaTimeModule());
	            MaterialReceiptDto dto = objectMapper.readValue(receiptJson, MaterialReceiptDto.class);

	            if (receiptDocumentFiles != null && receiptDocumentFiles.length > 0) {
	                dto.setReceiptDocumentFiles(receiptDocumentFiles);
	            }

	            MaterialReceiptRequestDTO requestDTO = new MaterialReceiptRequestDTO();
	            requestDTO.setUserId(user.getUserId());
	            requestDTO.setUserType(user.getUserTypeFk());
	            requestDTO.setUserRoleCode(userService.getRoleCode(user.getUserRoleNameFk()));
	            requestDTO.setUserName(user.getUserName());
	            requestDTO.setReceipt(dto);

	            String receiptId = service.saveMaterialReceipt(requestDTO);

	            Map<String, Object> result = new HashMap<>();
	            result.put("receiptId", receiptId);
	            result.put("status", dto.getStatus());

	            return ResponseEntity.ok(ApiResponseDTO.success(result));

	        } catch (ValidationException ve) {
	            return ResponseEntity
	                    .status(HttpStatus.BAD_REQUEST)
	                    .body(ApiResponseDTO.error(ve.getMessage()));

	        } catch (Exception e) {
	            e.printStackTrace();
	            return ResponseEntity
	                    .status(HttpStatus.INTERNAL_SERVER_ERROR)
	                    .body(ApiResponseDTO.error("Failed to save material receipt. Please try again."));
	        }
	    }
	    
	    @PostMapping("/decision")
	    public ResponseEntity<ApiResponseDTO<Map<String, Object>>> decideMaterialReceipt(
	            @RequestBody ReceiptDecisionDto dto,
	            HttpSession session) {

	        try {
	            User user = (User) session.getAttribute("user");
	            if (user == null) {
	                return ResponseEntity
	                        .status(HttpStatus.UNAUTHORIZED)
	                        .body(ApiResponseDTO.error("Session expired. Please login again."));
	            }

	            ReceiptDecisionRequestDTO requestDTO = new ReceiptDecisionRequestDTO();
	            requestDTO.setUserId(user.getUserId());
	            requestDTO.setUserType(user.getUserTypeFk());
	            requestDTO.setUserRoleCode(userService.getRoleCode(user.getUserRoleNameFk()));
	            requestDTO.setUserName(user.getUserName());
	            requestDTO.setDecision(dto);

	            service.decideMaterialReceipt(requestDTO);

	            Map<String, Object> result = new HashMap<>();
	            result.put("receiptId", dto.getReceiptId());
	            result.put("action", dto.getAction());

	            return ResponseEntity.ok(ApiResponseDTO.success(result));

	        } catch (ValidationException ve) {
	            return ResponseEntity
	                    .status(HttpStatus.BAD_REQUEST)
	                    .body(ApiResponseDTO.error(ve.getMessage()));

	        } catch (Exception e) {
	            return ResponseEntity
	                    .status(HttpStatus.INTERNAL_SERVER_ERROR)
	                    .body(ApiResponseDTO.error("Failed to record decision. Please try again."));
	        }
	    }
	    
	    
	    @RequestMapping(value = "/ajax/getMaterialReceipts", method = {RequestMethod.GET, RequestMethod.POST}, produces = MediaType.APPLICATION_JSON_VALUE)
	    public PagedResponse<MaterialReceipt> getMaterialReceiptList(@ModelAttribute MaterialReceipt obj, HttpSession session) {
	        PagedResponse<MaterialReceipt> response = null;
	        try {
	            User uObj = (User) session.getAttribute("user");
	            if (uObj == null) {
	                throw new RuntimeException("User session expired");
	            }
	            obj.setUser_type_fk(uObj.getUserTypeFk());
	            obj.setUser_role_code(userService.getRoleCode(uObj.getUserRoleNameFk()));
	            obj.setUser_id(uObj.getUserId());

	            response = service.materialReceiptList(obj);
	        } catch (Exception e) {
	            e.printStackTrace();
	        }
	        return response;
	    }
	    
	    @RequestMapping(value = "/ajax/getMaterialReceiptFilterOptions", method = {RequestMethod.GET, RequestMethod.POST}, produces = MediaType.APPLICATION_JSON_VALUE)
	    public FilterOptionsResponse getFilterOptions(@ModelAttribute MaterialReceipt obj, HttpSession session) {
	        FilterOptionsResponse response = null;
	        try {
	            User uObj = (User) session.getAttribute("user");
	            if (uObj == null) {
	                throw new RuntimeException("User session expired");
	            }
	            obj.setUser_type_fk(uObj.getUserTypeFk());
	            obj.setUser_role_code(userService.getRoleCode(uObj.getUserRoleNameFk()));
	            obj.setUser_id(uObj.getUserId());

	            response = service.getFilterOptions(obj);
	        } catch (Exception e) {
	            e.printStackTrace();
	        }
	        return response;
	    }
	    
	    @GetMapping("/view/{receiptId}")
	    public ResponseEntity<ApiResponseDTO<MaterialReceiptViewDTO>> viewMaterialReceipt(
	            @PathVariable String receiptId,
	            HttpSession session) {

	        try {
	            User user = (User) session.getAttribute("user");
	            if (user == null) {
	                return ResponseEntity
	                        .status(HttpStatus.UNAUTHORIZED)
	                        .body(ApiResponseDTO.error("Session expired. Please login again."));
	            }

	            MaterialReceiptListRequestDTO requestDTO = new MaterialReceiptListRequestDTO();
	            requestDTO.setUserId(user.getUserId());
	            requestDTO.setUserRoleCode(userService.getRoleCode(user.getUserRoleNameFk()));

	            MaterialReceiptViewDTO receipt = service.getMaterialReceiptDetail(receiptId, requestDTO);

	            if (receipt == null) {
	                return ResponseEntity
	                        .status(HttpStatus.NOT_FOUND)
	                        .body(ApiResponseDTO.error("Material receipt not found."));
	            }

	            return ResponseEntity.ok(ApiResponseDTO.success(receipt));

	        } catch (AccessDeniedException ae) {
	            return ResponseEntity
	                    .status(HttpStatus.FORBIDDEN)
	                    .body(ApiResponseDTO.error("You do not have access to this receipt."));

	        } catch (Exception e) {
	            return ResponseEntity
	                    .status(HttpStatus.INTERNAL_SERVER_ERROR)
	                    .body(ApiResponseDTO.error("DEBUG: " + e.getClass().getSimpleName() + " - " + e.getMessage()));
	        }
	        
	    } 
	        
	        
	        @GetMapping("/download-document/{docId}")
	        public void downloadDocument(@PathVariable Integer docId, HttpSession session, HttpServletResponse response) {
	            try {
	                User user = (User) session.getAttribute("user");
	                if (user == null) {
	                    response.setStatus(HttpStatus.UNAUTHORIZED.value());
	                    return;
	                }

	                String filePath = service.getDocumentFilePath(docId);
	                if (filePath == null) {
	                    response.setStatus(HttpStatus.NOT_FOUND.value());
	                    return;
	                }

	                File file = new File(filePath);
	                if (!file.exists()) {
	                    response.setStatus(HttpStatus.NOT_FOUND.value());
	                    return;
	                }

	                response.setContentType("application/octet-stream");
	                response.setHeader("Content-Disposition", "attachment; filename=\"" + file.getName() + "\"");
	                Files.copy(file.toPath(), response.getOutputStream());
	                response.getOutputStream().flush();

	            } catch (Exception e) {
	                e.printStackTrace();
	                response.setStatus(HttpStatus.INTERNAL_SERVER_ERROR.value());
	            }
	        }
	    
}
