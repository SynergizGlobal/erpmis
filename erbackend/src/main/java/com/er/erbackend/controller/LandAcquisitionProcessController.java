package com.er.erbackend.controller;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

import org.apache.log4j.Logger;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.web.multipart.MultipartHttpServletRequest;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.er.erbackend.DTO.ForestLand;
import com.er.erbackend.DTO.GovernmentLand;
import com.er.erbackend.DTO.LandAcquisition;
import com.er.erbackend.DTO.LandAcquisitionProcess;
import com.er.erbackend.DTO.LandAcquisitionRequestDTO;
import com.er.erbackend.DTO.PrivateLand;
import com.er.erbackend.entity.Project;
import com.er.erbackend.entity.User;
import com.er.erbackend.service.ILandAquisitionService;
import com.er.erbackend.service.IUserService;
import com.er.erbackend.service.LandAcquisitionProcessService;

import io.jsonwebtoken.io.IOException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;


@RestController
@RequestMapping("/land-acquisition")
public class LandAcquisitionProcessController {

   @Autowired
   LandAcquisitionProcessService landAcquisitionProcessService;
   
   @Autowired
	private ILandAquisitionService service;
   
   @Autowired
	private IUserService userService;
   
	Logger logger = Logger.getLogger(LandAquisitionController.class);

   // 1. Projects list for dropdown
   @GetMapping("/land-acquisition-process-grid")
   public Map<String, Object> getGridPage() throws Exception {
       LandAcquisition obj = new LandAcquisition();
       List<LandAcquisition> projectsList = service.getLandProcessProjectsList(obj);
       Map<String, Object> response = new HashMap<>();
       response.put("projectsList", projectsList);
       return response;
   }


   // 3. Grid data - already works, keep as is

   // 4. Check project exists - already works, keep as is

   // 5. Get LAP by id for edit
   @GetMapping("/get-land-acquisition-process/{id}")
   public Map<String, Object> getLAPById(@PathVariable Long id) throws Exception {
       LandAcquisitionProcess lapDetails = 
           landAcquisitionProcessService.getLandAcquisitionById(id);
       Map<String, Object> response = new HashMap<>();
       response.put("LADetails", lapDetails);
       return response;
   }

   // 6. Save (add + update)
   @PostMapping("/save-laProcess-details")
   public ResponseEntity<Map<String, Object>> saveLAProcess(
           @RequestParam(value = "projectId") String projectId,
           @RequestParam(value = "submissionOfProposalToGM", required = false) String submissionOfProposalToGM,
           @RequestParam(value = "approvalOfGM", required = false) String approvalOfGM,
           @RequestParam(value = "draftLetterToConForApprovalRP", required = false) String draftLetterRP,
           @RequestParam(value = "dateOfApprovalOfConstructionRP", required = false) String dateApprovalRP,
           @RequestParam(value = "dateOfUploadingOfGazetteNotificationRP", required = false) String dateUploadRP,
           @RequestParam(value = "publicationInGazetteRP", required = false) String publicationRP,
           @RequestParam(value = "privateLandsJson", required = false) String privateJson,
           @RequestParam(value = "governmentLandsJson", required = false) String govtJson,
           @RequestParam(value = "forestLandsJson", required = false) String forestJson,
           @RequestParam(value = "id", required = false) String idParam,
           @RequestParam(value = "laId", required = false) String lapId,
           @RequestParam(value = "deletedSectionsJson", required = false) String deletedSectionsJson,
           MultipartHttpServletRequest request
   ) {
       Map<String, Object> response = new HashMap<>();
       try {
           LandAcquisitionProcess landAcqProcess = new LandAcquisitionProcess();
           landAcqProcess.setProjectId(projectId);
           landAcqProcess.setSubmissionOfProposalToGM(submissionOfProposalToGM);
           landAcqProcess.setApprovalOfGM(approvalOfGM);
           landAcqProcess.setDraftLetterToConForApprovalRP(draftLetterRP);
           landAcqProcess.setDateOfApprovalOfConstructionRP(dateApprovalRP);
           landAcqProcess.setDateOfUploadingOfGazetteNotificationRP(dateUploadRP);
           landAcqProcess.setPublicationInGazetteRP(publicationRP);

           if (idParam != null && !idParam.trim().isEmpty()) {
               landAcqProcess.setId(Long.parseLong(idParam.trim()));
           }
           if (lapId != null && !lapId.trim().isEmpty()) {
               landAcqProcess.setLapId(lapId.trim());
           }

           ObjectMapper mapper = new ObjectMapper();
           if (deletedSectionsJson != null && !deletedSectionsJson.isBlank()) {
               landAcqProcess.setDeletedSections(
                   Arrays.asList(mapper.readValue(deletedSectionsJson, String[].class)));
           }
           if (privateJson != null && !privateJson.isBlank() && !privateJson.equals("[]")) {
               System.out.println("RAW privateJson = " + privateJson);   // ← add this
               landAcqProcess.setPrivateLands(
                   Arrays.asList(mapper.readValue(privateJson, PrivateLand[].class)));
               for (PrivateLand pl : landAcqProcess.getPrivateLands()) {
                   System.out.println("DEBUG actType=" + pl.getPrivateActType()
                       + " stage11Date=" + pl.getStage11Date());
               }
           }      
           if (govtJson != null && !govtJson.isBlank() && !govtJson.equals("[]")) {
               landAcqProcess.setGovernmentLands(
                   Arrays.asList(mapper.readValue(govtJson, GovernmentLand[].class)));
           }
           if (forestJson != null && !forestJson.isBlank() && !forestJson.equals("[]")) {
               landAcqProcess.setForestLands(
                   Arrays.asList(mapper.readValue(forestJson, ForestLand[].class)));
               
               // TEMP DEBUG — remove after diagnosing
               for (ForestLand fl : landAcqProcess.getForestLands()) {
                   System.out.println("DEBUG forest section=" + fl.getSection() 
                       + " tdc=" + fl.getSectionTdc() 
                       + " length=" + fl.getSectionLengthKm()
                       + " start=" + fl.getStationStart()
                       + " end=" + fl.getStationEnd()
                       + " district=" + fl.getDistrict());
               }
           }
           landAcqProcess.setUploadFiles(request.getFileMap());

           if (landAcqProcess.getId() == null) {
               landAcquisitionProcessService.insertLandAcquisitionProcess(landAcqProcess);
           } else {
               landAcquisitionProcessService.updateLandAcquisitionProcess(landAcqProcess);
           }

           response.put("status", "success");
           response.put("message", "Saved Successfully");
           return ResponseEntity.ok(response);

       } catch (Exception e) {
           e.printStackTrace();
           response.put("status", "error");
           response.put("message", e.getMessage());
           return ResponseEntity.status(500).body(response);
       }
   }
   
	
   @GetMapping("/land-acquisition-process")
   public Map<String, Object> showLandAcquisitionPage(HttpSession session) {
       Map<String, Object> res = new HashMap<>();
       try {
           LandAcquisition obj = new LandAcquisition();  // create here instead
           User uObj = (User) session.getAttribute("user");
           obj.setUser_type_fk(uObj.getUserTypeFk());
           obj.setUser_role_code(userService.getRoleCode(uObj.getUserRoleNameFk()));
           obj.setUser_id(uObj.getUserId());
           List<LandAcquisition> projectsList = service.getProjectsList(obj);
           res.put("projectsList", projectsList);
       } catch (Exception e) {
           logger.error("showLandAcquisitionPage : " + e.getMessage());
       }
       return res;
   }
   
   @Value("${land.process.files.path:${user.home}/git/swrpmis/Storage/LandProcess}")
   private String landProcessFilesPath;

   @GetMapping("/download-la-process-file")
   public ResponseEntity<Resource> downloadLaProcessFile(@RequestParam("filename") String filename) throws Exception {
       Path dir = Paths.get(landProcessFilesPath).toAbsolutePath().normalize();
       Path p = dir.resolve(filename).normalize();
       if (!p.startsWith(dir) || !Files.exists(p)) return ResponseEntity.notFound().build();
       return ResponseEntity.ok()
               .contentType(MediaType.APPLICATION_PDF)
               .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + p.getFileName() + "\"")
               .body(new UrlResource(p.toUri()));
   }
	
	
	
   
   @GetMapping("/ajax/get-land-acquisition-process")
   public Map<String, Object> getLandAcquisitionList(HttpServletRequest request) {
       
       int draw = request.getParameter("draw") != null ? Integer.parseInt(request.getParameter("draw")) : 0;
       int start = request.getParameter("start") != null ? Integer.parseInt(request.getParameter("start")) : 0;
       int length = request.getParameter("length") != null ? Integer.parseInt(request.getParameter("length")) : 10;
       String projectId = request.getParameter("project_id");
       String laFileType = request.getParameter("la_file_type");
       String searchValue = request.getParameter("searchValue");

       System.out.println("=== getLandAcquisitionList called ===");
       System.out.println("projectId: " + projectId);
       System.out.println("searchValue: " + searchValue);
       System.out.println("start: " + start + " length: " + length);

       Map<String, Object> jsonResponse = new HashMap<>();
       try {
           List<LandAcquisitionProcess> data =
                   landAcquisitionProcessService.getLandAcquisitionList(
                           projectId, laFileType, searchValue, start, length);

           long totalCount =
                   landAcquisitionProcessService.getLandAcquisitionCount(
                           projectId, laFileType, searchValue);

           System.out.println("totalCount: " + totalCount);
           System.out.println("data size: " + (data == null ? "null" : data.size()));

           jsonResponse.put("draw", draw);
           jsonResponse.put("recordsTotal", totalCount);
           jsonResponse.put("recordsFiltered", totalCount);
           jsonResponse.put("data", data == null ? new ArrayList<>() : data);

       } catch (Exception e) {
           e.printStackTrace();
           jsonResponse.put("draw", 0);
           jsonResponse.put("recordsTotal", 0);
           jsonResponse.put("recordsFiltered", 0);
           jsonResponse.put("data", new ArrayList<>());
           jsonResponse.put("error", e.getMessage());
       }

       return jsonResponse;
   }
   
   
   
	public int getTotalLARecords(LandAcquisition obj, String searchParameter,HttpSession session) {
		int totalRecords = 0;
		try {
			User uObj = (User) session.getAttribute("user");
			obj.setUser_type_fk(uObj.getUserTypeFk());
			obj.setUser_role_code(userService.getRoleCode(uObj.getUserRoleNameFk()));
			obj.setUser_id(uObj.getUserId());	
			totalRecords = service.getTotalLARecords(obj, searchParameter);
		} catch (Exception e) {
			logger.error("getTotalRecords : " + e.getMessage());
		}
		return totalRecords;
	}

	public List<LandAcquisition> createLAPaginationData(int startIndex, int offset, LandAcquisition obj, String searchParameter,HttpSession session) {
		List<LandAcquisition> earthWorkList = null;
		try {
			User uObj = (User) session.getAttribute("user");
			obj.setUser_type_fk(uObj.getUserTypeFk());
			obj.setUser_role_code(userService.getRoleCode(uObj.getUserRoleNameFk()));
			obj.setUser_id(uObj.getUserId());	
			earthWorkList = service.getLandAcquisitionProcessList(obj, startIndex, offset, searchParameter);
		} catch (Exception e) {
			logger.error("createPaginationData : " + e.getMessage());
		}
		return earthWorkList;
	}
	
	@GetMapping("/ajax/check-project-exists")
	public boolean checkProjectExists(
	        @RequestParam("projectId") String projectId) throws Exception {
	    return landAcquisitionProcessService.isProjectAlreadyExists(projectId);
	}
	
	/*
	 * @PostMapping("/ajax/get-land-acquisition-process")
	 * 
	 * @ResponseBody public Map<String, Object> getLandAcquisitionList(
	 * 
	 * @RequestBody LandAcquisitionRequestDTO req) {
	 * 
	 * Map<String, Object> jsonResponse = new HashMap<>();
	 * 
	 * try {
	 * 
	 * // DataTables parameters int draw = req.getDraw(); int start =
	 * req.getStart(); int length = req.getLength();
	 * 
	 * // Filter parameters String projectId = req.getProject_id(); String
	 * laFileType = req.getLa_file_type(); String searchValue =
	 * req.getSearchValue();
	 * 
	 * // Fetch data List<LandAcquisitionProcess> data =
	 * landAcquisitionProcessService.getLandAcquisitionList( projectId, laFileType,
	 * searchValue, start, length);
	 * 
	 * long totalCount = landAcquisitionProcessService.getLandAcquisitionCount(
	 * projectId, laFileType, searchValue);
	 * 
	 * // DataTables response jsonResponse.put("draw", draw);
	 * jsonResponse.put("recordsTotal", totalCount);
	 * jsonResponse.put("recordsFiltered", totalCount); jsonResponse.put("data",
	 * data != null ? data : new ArrayList<>());
	 * 
	 * } catch (Exception e) { e.printStackTrace();
	 * 
	 * jsonResponse.put("draw", 0); jsonResponse.put("recordsTotal", 0);
	 * jsonResponse.put("recordsFiltered", 0); jsonResponse.put("data", new
	 * ArrayList<>()); jsonResponse.put("error", "Server error while loading data");
	 * }
	 * 
	 * return jsonResponse; }
	 */
	
	@PostMapping("/ajax/get-land-acquisition-process")
	public ResponseEntity<Map<String, Object>> getLandAcquisitionList(
	        @RequestBody LandAcquisitionRequestDTO req) {

	    Map<String, Object> jsonResponse = new HashMap<>();

	    try {

	        // DataTables parameters
	        int draw = req.getDraw();
	        int start = req.getStart();
	        int length = req.getLength();

	        // Filter parameters
	        String projectId = req.getProject_id();
	        String laFileType = req.getLa_file_type();
	        String searchValue = req.getSearchValue();

	        // Fetch data
	        List<LandAcquisitionProcess> data =
	                landAcquisitionProcessService.getLandAcquisitionList(
	                        projectId,
	                        laFileType,
	                        searchValue,
	                        start,
	                        length);

	        long totalCount =
	                landAcquisitionProcessService.getLandAcquisitionCount(
	                        projectId,
	                        laFileType,
	                        searchValue);

	        // DataTables response
	        jsonResponse.put("draw", draw);
	        jsonResponse.put("recordsTotal", totalCount);
	        jsonResponse.put("recordsFiltered", totalCount);
	        jsonResponse.put("data", data != null ? data : new ArrayList<>());

	        return ResponseEntity.ok(jsonResponse);

	    } catch (Exception e) {
	        e.printStackTrace();

	        jsonResponse.put("draw", 0);
	        jsonResponse.put("recordsTotal", 0);
	        jsonResponse.put("recordsFiltered", 0);
	        jsonResponse.put("data", new ArrayList<>());
	        jsonResponse.put("error", "Server error while loading data");

	        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(jsonResponse);
	    }
	}
	
	
	@GetMapping("/get-block-sections/{projectId}")
	public ResponseEntity<?> getBlockSections(@PathVariable String projectId) {
	    Map<String, Object> response = new HashMap<>();
	    try {
	        List<Map<String, Object>> blockSections = landAcquisitionProcessService.getBlockSectionsByProject(projectId);
	        response.put("blockSections", blockSections);
	        return ResponseEntity.ok(response);
	    } catch (Exception e) {
	        e.printStackTrace();
	        response.put("error", "Failed to fetch block sections");
	        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
	    }
	}
	
	

}