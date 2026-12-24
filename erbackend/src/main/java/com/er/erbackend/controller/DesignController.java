package com.er.erbackend.controller;

import java.io.File;
import java.io.FileNotFoundException;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.Writer;
	import java.text.DateFormat;
import java.text.ParseException;
import java.text.SimpleDateFormat;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Date;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

import org.apache.poi.ss.util.CellReference;
import org.apache.poi.ss.usermodel.CellType;
import org.apache.poi.ss.usermodel.BorderStyle;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.FillPatternType;
import org.apache.poi.ss.usermodel.Font;
import org.apache.poi.ss.usermodel.HorizontalAlignment;
import org.apache.poi.ss.usermodel.VerticalAlignment;
import org.apache.poi.ss.util.CellRangeAddressList;
import org.apache.poi.ss.util.WorkbookUtil;
import org.apache.poi.xssf.usermodel.XSSFCellStyle;
import org.apache.poi.xssf.usermodel.XSSFColor;
import org.apache.poi.xssf.usermodel.XSSFDataValidation;
import org.apache.poi.xssf.usermodel.XSSFDataValidationConstraint;
import org.apache.poi.xssf.usermodel.XSSFDataValidationHelper;
import org.apache.poi.xssf.usermodel.XSSFRow;
import org.apache.poi.xssf.usermodel.XSSFSheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.apache.log4j.Logger;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

import com.er.erbackend.DTO.Contract;
import com.er.erbackend.DTO.Design;
import com.er.erbackend.DTO.DesignsPaginationObject;
import com.er.erbackend.DTO.FileFormatModel;
import com.er.erbackend.DTO.FormHistory;
import com.er.erbackend.DTO.Issue;
import com.er.erbackend.DTO.RevisionCheckDTO;
import com.er.erbackend.DTO.Safety;
import com.er.erbackend.common.DateParser;
import com.er.erbackend.entity.User;
import com.er.erbackend.repo.IFormsHistoryDao;
import com.er.erbackend.service.IContractService;
import com.er.erbackend.service.IDesignService;
import com.er.erbackend.service.IIssueService;
import com.er.erbackend.service.ISafetyService;
import com.er.erbackend.service.IUserService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

@RestController
@RequestMapping("/design")
public class DesignController {
	
    @Value("${design.folder.path}")
    private String designFolderPath;		

	@Autowired
	private IDesignService designService;

	@Autowired
	private IUserService userService;

	@Autowired
	private ISafetyService safetyService;

	@Autowired
	private IContractService contractService;

	@Autowired
	private IIssueService issueService;

	@Autowired
	IFormsHistoryDao formsHistoryDao;

	@Value("${common.error.message}")
	public String commonError;

	@Value("${record.dataexport.success}")
	public String dataExportSucess;

	@Value("${record.dataexport.invalid.directory}")
	public String dataExportInvalid;

	@Value("${record.dataexport.error}")
	public String dataExportError;

	@Value("${record.dataexport.nodata}")
	public String dataExportNoData;

	@Value("${template.upload.common.error}")
	public String uploadCommonError;

	@Value("${template.upload.formatError}")
	public String uploadformatError;

	Logger logger = Logger.getLogger(DesignController.class);

	@PostMapping(value = "/ajax/form/update-design-status/projectsList")
	public List<Safety> getProjectsListForSafetyForm(@RequestBody Safety obj, HttpSession session) {
		List<Safety> objList = null;
		try {
			User uObj = (User) session.getAttribute("user");
			obj.setUser_id(uObj.getUserId());
			obj.setUser_role_code(userService.getRoleCode(uObj.getUserRoleNameFk()));
			objList = safetyService.getProjectsListForSafetyForm(obj);
		} catch (Exception e) {
			e.printStackTrace();
			logger.error("getP6ActivityData : " + e.getMessage());
		}
		return objList;
	}

	@PostMapping(value = "/ajax/form/update-design-status/contractsList")
	public List<Safety> getContractsListForSafetyForm(@RequestBody Safety obj, HttpSession session) {
		List<Safety> objList = null;
		try {
			User uObj = (User) session.getAttribute("user");
			obj.setUser_id(uObj.getUserId());
			obj.setUser_role_code(userService.getRoleCode(uObj.getUserRoleNameFk()));
			obj.setDepartment_fk(uObj.getDepartmentFk());
			objList = safetyService.getContractsListForSafetyForm(obj);
		} catch (Exception e) {
			e.printStackTrace();
			logger.error("getP6ActivityData : " + e.getMessage());
		}
		return objList;
	}

	@PostMapping(value = "/ajax/form/update-design-status/update-design-status")
	public boolean updateDesignStatusBulk(@RequestBody Design obj, RedirectAttributes attributes, HttpSession session) {
		// ModelAndView model = new ModelAndView();
		try {
			// model.setViewName("redirect:/update-design-status");
			User uObj = (User) session.getAttribute("user");
			String user_Id = uObj.getUserId();
			String userName = uObj.getUserName();
			String userDesignation = uObj.getDesignation();

			obj.setCreated_by_user_id_fk(user_Id);

			obj.setCreated_by_user_id_fk(user_Id);
			obj.setUser_name(userName);
			obj.setDesignation(userDesignation);

			// User uObj = (User) session.getAttribute("user");
			obj.setUser_role_code(userService.getRoleCode(uObj.getUserRoleNameFk()));
			obj.setUser_id(uObj.getUserId());
			// obj.setProgress_date(DateParser.parse(obj.getProgress_date()));
			boolean flag = designService.updateDesignStatusBulk(obj);
			/*
			 * if(flag) { attributes.addFlashAttribute("success",
			 * "Design Status Updated Succesfully."); } else {
			 * attributes.addFlashAttribute("success",
			 * "Design Status Updated Succesfully."); //attributes.addFlashAttribute(
			 * "error","Updating Design Status are failed. Try again."); }
			 */
			return flag;
		} catch (Exception e) {
			// attributes.addFlashAttribute("success", "Design Status Updated
			// Succesfully.");
			// attributes.addFlashAttribute("error","Updating Design Status are failed. Try
			// again.");
			logger.error("updateAcivitiesBulk : " + e.getMessage());
		}
		return false;
	}

	@PostMapping(value = "/ajax/getP6ActivitiesData")
	public List<Design> getP6ActivitiesData(@RequestBody Design obj) {
		List<Design> objList = null;
		try {
			objList = designService.getP6ActivitiesData(obj);
		} catch (Exception e) {
			e.printStackTrace();
			logger.error("getP6ActivityData : " + e.getMessage());
		}
		return objList;
	}

	@PostMapping(value = "/ajax/getDesignUpdateStructures")
	public List<Design> getDesignUpdateStructures(@RequestBody Design obj) {
		List<Design> objList = null;
		try {
			objList = designService.getDesignUpdateStructures(obj);
		} catch (Exception e) {
			e.printStackTrace();
			logger.error("getDesignUpdateStructures : " + e.getMessage());
		}
		return objList;
	}

	@PostMapping(value = "/ajax/getHodListFilterInDesign")
	public List<Design> getHodListFilter(@RequestBody Design obj) {
		List<Design> design = null;
		try {
			design = designService.getHodListFilter(obj);
		} catch (Exception e) {
			e.printStackTrace();
			logger.error("getHodListFilter : " + e.getMessage());
		}
		return design;
	}

	@PostMapping(value = "/ajax/getDepartmentListFilterInDesign")
	public List<Design> getDepartmentListFilter(@RequestBody Design obj) {
		List<Design> design = null;
		try {
			design = designService.getDepartmentListFilter(obj);
		} catch (Exception e) {
			e.printStackTrace();
			logger.error("getDepartmentListFilter : " + e.getMessage());
		}
		return design;
	}

	@PostMapping(value = "/ajax/getContractListFilterInDesign")
	public List<Design> getContractListFilter(@RequestBody Design obj, HttpSession session) {
		List<Design> design = null;
		try {

			User uObj = (User) session.getAttribute("user");
			obj.setUser_role_code(uObj.getUserRoleNameFk());
			obj.setUser_name(uObj.getUserName());

			design = designService.getContractListFilter(obj);
		} catch (Exception e) {
			e.printStackTrace();
			logger.error("getContractListFilter : " + e.getMessage());
		}
		return design;
	}

	@PostMapping(value = "/ajax/getStructureListFilterInDesign")
	public List<Design> getStructureListFilter(@RequestBody Design obj, HttpSession session) {
		List<Design> design = null;
		try {
			User uObj = (User) session.getAttribute("user");
			obj.setUser_role_code(uObj.getUserRoleNameFk());
			obj.setUser_name(uObj.getUserName());
			design = designService.getStructureListFilter(obj);
		} catch (Exception e) {
			e.printStackTrace();
			logger.error("getStructureListFilter : " + e.getMessage());
		}
		return design;
	}

	@PostMapping(value = "/ajax/getStructureIdListFilter")
	public List<Design> getStructureIdListFilter(@RequestBody Design obj, HttpSession session) {
		List<Design> design = null;
		try {
			User uObj = (User) session.getAttribute("user");
			obj.setUser_role_code(uObj.getUserRoleNameFk());
			obj.setUser_name(uObj.getUserName());
			design = designService.getStructureIdsListFilter(obj);
		} catch (Exception e) {
			e.printStackTrace();
			logger.error("getStructureIdsListFilter : " + e.getMessage());
		}
		return design;
	}

	@PostMapping(value = "/ajax/getDrawingTypeListFilterInDesign")
	public List<Design> getDrawingTypeListFilter(@RequestBody Design obj) {
		List<Design> design = null;
		try {
			design = designService.getDrawingTypeListFilter(obj);
		} catch (Exception e) {
			e.printStackTrace();
			logger.error("getDrawingTypeListFilter : " + e.getMessage());
		}
		return design;
	}

	@PostMapping(value = "/ajax/getDesigns")
	public List<Design> getDesigns(@RequestBody Design obj) {
		List<Design> design = null;
		try {
			design = designService.getDesigns(obj);
		} catch (Exception e) {
			e.printStackTrace();
			logger.error("getDesigns : " + e.getMessage());
		}
		return design;
	}

	@PostMapping(value = "/ajax/getDesignsList")
	public DesignsPaginationObject getActivitiesList(@RequestBody Design obj, HttpServletRequest request,
			HttpServletResponse response, HttpSession session) throws IOException {
		// PrintWriter pw = null;
		// JSONObject json = new JSONObject();
		String json2 = null;
		String userId = null;
		String userName = null;
		try {

			User uObj = (User) session.getAttribute("user");
			userId = uObj.getUserId();
			userName = uObj.getUserName();

			// Fetch the page number from client
			Integer pageNumber = 0;
			Integer pageDisplayLength = 0;
			if (null != request.getParameter("iDisplayStart")) {
				pageDisplayLength = Integer.valueOf(request.getParameter("iDisplayLength"));
				pageNumber = (Integer.valueOf(request.getParameter("iDisplayStart")) / pageDisplayLength) + 1;
			}
			// Fetch search parameter
			String searchParameter = request.getParameter("sSearch");
			String contractId = request.getParameter("contract_id_fk");
			String structureType = request.getParameter("structure_type_fk");
			String drawingType = request.getParameter("drawing_type_fk");

			obj.setContract_id_fk(contractId);
			obj.setStructure_type_fk(structureType);
			obj.setDrawing_type_fk(drawingType);

			// Fetch Page display length
			pageDisplayLength = Integer.valueOf(request.getParameter("iDisplayLength"));

			List<Design> designsList = new ArrayList<Design>();

			// Here is server side pagination logic. Based on the page number you could make
			// call
			// to the data base create new list and send back to the client. For demo I am
			// shuffling
			// the same list to show data randomly
			int startIndex = 0;
			int offset = pageDisplayLength;

			if (pageNumber == 1) {
				startIndex = 0;
				offset = pageDisplayLength;
				designsList = createPaginationData(startIndex, offset, obj, searchParameter);
			} else {
				startIndex = (pageNumber * offset) - offset;
				offset = pageDisplayLength;
				designsList = createPaginationData(startIndex, offset, obj, searchParameter);
			}

			// Search functionality: Returns filtered list based on search parameter
			// designsList = getListBasedOnSearchParameter(searchParameter,designsList);

			int totalRecords = getTotalRecords(obj, searchParameter, session);

			DesignsPaginationObject personJsonObject = new DesignsPaginationObject();
			// Set Total display record
			personJsonObject.setiTotalDisplayRecords(totalRecords);
			// Set Total record
			personJsonObject.setiTotalRecords(totalRecords);
			personJsonObject.setAaData(designsList);

			return personJsonObject;
		} catch (Exception e) {
			e.printStackTrace();
			logger.error(
					"getActivitiesList : User Id - " + userId + " - User Name - " + userName + " - " + e.getMessage());
		}

		return null;
	}

	@RequestMapping(value = "/ajax/getDrawingRepositoryList")
	public DesignsPaginationObject getDrawingRepositoryList(@RequestBody Design obj, HttpServletRequest request,
			HttpServletResponse response, HttpSession session) throws IOException {
		// PrintWriter pw = null;
		// JSONObject json = new JSONObject();
		String json2 = null;
		String userId = null;
		String userName = null;
		try {

			User uObj = (User) session.getAttribute("user");

			userId = uObj.getUserId();
			userName = uObj.getUserName();

			// pw = response.getWriter();
			// Fetch the page number from client
			Integer pageNumber = 0;
			Integer pageDisplayLength = 0;
			if (null != request.getParameter("iDisplayStart")) {
				pageDisplayLength = Integer.valueOf(request.getParameter("iDisplayLength"));
				pageNumber = (Integer.valueOf(request.getParameter("iDisplayStart")) / pageDisplayLength) + 1;
			}
			// Fetch search parameter
			String searchParameter = request.getParameter("sSearch");

			// Fetch Page display length
			pageDisplayLength = Integer.valueOf(request.getParameter("iDisplayLength"));

			List<Design> designsList = new ArrayList<Design>();

			// Here is server side pagination logic. Based on the page number you could make
			// call
			// to the data base create new list and send back to the client. For demo I am
			// shuffling
			// the same list to show data randomly
			int startIndex = 0;
			int offset = pageDisplayLength;

			if (pageNumber == 1) {
				startIndex = 0;
				offset = pageDisplayLength;
				designsList = createDrawingRepositoryPaginationData(startIndex, offset, obj, searchParameter, session);
			} else {
				startIndex = (pageNumber * offset) - offset;
				offset = pageDisplayLength;
				designsList = createDrawingRepositoryPaginationData(startIndex, offset, obj, searchParameter, session);
			}

			// Search functionality: Returns filtered list based on search parameter
			// designsList = getListBasedOnSearchParameter(searchParameter,designsList);

			int totalRecords = getTotalDrawingRepositoryRecords(obj, searchParameter, session);

			DesignsPaginationObject personJsonObject = new DesignsPaginationObject();
			// Set Total display record
			personJsonObject.setiTotalDisplayRecords(totalRecords);
			// Set Total record
			personJsonObject.setiTotalRecords(totalRecords);
			personJsonObject.setAaData(designsList);

			return personJsonObject;
		} catch (Exception e) {
			e.printStackTrace();
			logger.error(
					"getActivitiesList : User Id - " + userId + " - User Name - " + userName + " - " + e.getMessage());
		}

		return null;
	}

	public List<Design> createPaginationData(int startIndex, int offset, Design obj, String searchParameter) {
		List<Design> earthWorkList = null;
		try {
			earthWorkList = designService.getDesignsList(obj, startIndex, offset, searchParameter);
		} catch (Exception e) {
			logger.error("createPaginationData : " + e.getMessage());
		}
		return earthWorkList;
	}

	public int getTotalRecords(Design obj, String searchParameter, HttpSession session) {
		int totalRecords = 0;
		try {
			User uObj = (User) session.getAttribute("user");
			obj.setUser_role_code(uObj.getUserRoleNameFk());
			obj.setUser_name(uObj.getUserName());
			totalRecords = designService.getTotalRecords(obj, searchParameter);
		} catch (Exception e) {
			logger.error("getTotalRecords : " + e.getMessage());
		}
		return totalRecords;
	}

	public List<Design> createDrawingRepositoryPaginationData(int startIndex, int offset, Design obj,
			String searchParameter, HttpSession session) {
		List<Design> earthWorkList = null;
		try {
			User uObj = (User) session.getAttribute("user");
			obj.setUser_role_code(uObj.getUserRoleNameFk());
			obj.setUser_name(uObj.getUserName());
			earthWorkList = designService.getDrawingRepositoryDesignsList(obj, startIndex, offset, searchParameter);
		} catch (Exception e) {
			logger.error("createDrawingRepositoryPaginationData : " + e.getMessage());
		}
		return earthWorkList;
	}

	private int getTotalDrawingRepositoryRecords(Design obj, String searchParameter, HttpSession session) {
		int totalRecords = 0;
		try {
			User uObj = (User) session.getAttribute("user");
			obj.setUser_role_code(uObj.getUserRoleNameFk());
			obj.setUser_name(uObj.getUserName());
			totalRecords = designService.getTotalDrawingRepositoryRecords(obj, searchParameter);
		} catch (Exception e) {
			logger.error("getTotalRecords : " + e.getMessage());
		}
		return totalRecords;
	}

	@GetMapping(value = "/ajax/form/get-design/departmentList")
	public List<Contract> getDepartmentList() {
		List<Contract> design = null;
		try {
			design = contractService.getDepartmentList();
		} catch (Exception e) {
			e.printStackTrace();
			logger.error("getDesigns : " + e.getMessage());
		}
		return design;
	}

	@PostMapping(value = "/ajax/form/get-design/design")
	public Map<String, List<Design>> getDesignPayloadForDesign(@RequestBody Design obj) {
		Map<String, List<Design>> design = new LinkedHashMap<>();
		try {
			List<Design> projectsList = designService.getProjectsListForDesignForm(obj);
			design.put("projectsList", projectsList);

			List<Design> contractList = designService.getContractList();
			design.put("contractList", contractList);

			List<Design> preparedBy = designService.getPreparedByList();
			design.put("preparedBy", preparedBy);

			List<Design> componentList = designService.componentList();
			design.put("componentList", componentList);

			List<Design> approvingRailway = designService.getApprovingRailwayList();
			design.put("approvingRailway", approvingRailway);

			List<Design> structureTypeList = designService.structureList();
			design.put("structureTypeList", structureTypeList);

			List<Design> drawingTypeList = designService.drawingTypeList();
			design.put("drawingTypeList", drawingTypeList);

			List<Design> revisionStatuses = designService.getRevisionStatuses();
			design.put("revisionStatuses", revisionStatuses);

			List<Design> approvalAuthority = designService.getApprovalAuthority();
			design.put("approvalAuthority", approvalAuthority);

			List<Design> stage = designService.getStage();
			design.put("stage", stage);

			List<Design> submitted = designService.getSubmitted();
			design.put("submitted", submitted);

			List<Design> structureId = designService.getStructureId();
			design.put("structureId", structureId);

			List<Design> submssionpurpose = designService.getSubmssionpurpose();
			design.put("submssionpurpose", submssionpurpose);

			List<Design> designFileType = designService.getDesignFileType();
			design.put("designFileType", designFileType);

			List<Design> asBuiltStatuses = designService.getAsBuiltStatuses();
			design.put("asBuiltStatuses", asBuiltStatuses);

		} catch (Exception e) {
			e.printStackTrace();
			logger.error("getDesigns : " + e.getMessage());
		}
		return design;
	}

	@GetMapping(value = "/ajax/form/get-design/issue")
	public Map<String, List<Issue>> getDesignPayloadForIssue() {
		Map<String, List<Issue>> design = new LinkedHashMap<>();
		try {
			Issue iObj = new Issue();
			List<Issue> issueCategoryList = issueService.getIssuesCategoryList(iObj);
			design.put("issueCategoryList", issueCategoryList);

			List<Issue> issuePriorityList = issueService.getIssuesPriorityList();
			design.put("issuePriorityList", issuePriorityList);

		} catch (Exception e) {
			e.printStackTrace();
			logger.error("getDesigns : " + e.getMessage());
		}
		return design;
	}

	@PostMapping(value = "/ajax/form/get-design/designDetails")
	public Design getDesignDetails(@RequestBody Design obj) {
		Design designDetails = null;
		try {
			designDetails = designService.getDesignDetails(obj);
		} catch (Exception e) {
			e.printStackTrace();
			logger.error("getDesigns : " + e.getMessage());
		}
		return designDetails;
	}

	@PostMapping(value = "/ajax/form/drawing-repository")
	public Map<String, List<Design>> DrawingRepository(@RequestBody Design obj, HttpSession session) {
		Map<String, List<Design>> model = new LinkedHashMap<>();
		try {

			User uObj = (User) session.getAttribute("user");
			obj.setUser_role_code(uObj.getUserRoleNameFk());
			obj.setUser_name(uObj.getUserName());

			List<Design> contractList = designService.getContractListFilter(obj);
			model.put("contractList", contractList);

			List<Design> structureTypeList = designService.getStructureTypeListFilter(obj);
			model.put("structureTypeList", structureTypeList);

			List<Design> structureId = designService.getStructureIdsListFilter(obj);
			model.put("structureId", structureId);

		} catch (Exception e) {
			logger.error("Drawing Repository : " + e.getMessage());
		}
		return model;
	}

	@PostMapping(value = "/ajax/form/add-design-form")
	public Map<String, List<Design>> addDesignForm(@RequestBody Design obj) {
		Map<String, List<Design>> model = new LinkedHashMap<>();
		try {

			List<Design> projectsList = designService.getProjectsListForDesignForm(obj);
			model.put("projectsList", projectsList);

			List<Design> contractsList = designService.getContractsListForDesignForm(obj);
			model.put("contractsList", contractsList);

			List<Design> contractList = designService.getContractList();
			model.put("contractList", contractList);

			List<Design> preparedBy = designService.getPreparedByList();
			model.put("preparedBy", preparedBy);

			List<Design> componentList = designService.componentList();
			model.put("componentList", componentList);

			List<Design> approvingRailway = designService.getApprovingRailwayList();
			model.put("approvingRailway", approvingRailway);

			List<Design> structureTypeList = designService.structureList();
			model.put("structureTypeList", structureTypeList);

			List<Design> drawingTypeList = designService.drawingTypeList();
			model.put("drawingTypeList", drawingTypeList);

			List<Design> revisionStatuses = designService.getRevisionStatuses();
			model.put("revisionStatuses", revisionStatuses);

			List<Design> approvalAuthority = designService.getApprovalAuthority();
			model.put("approvalAuthority", approvalAuthority);

			List<Design> structureId = designService.getStructureId();
			model.put("structureId", structureId);

			List<Design> stage = designService.getStage();
			model.put("stage", stage);

			List<Design> submitted = designService.getSubmitted();
			model.put("submitted", submitted);

			List<Design> submssionpurpose = designService.getSubmssionpurpose();
			model.put("submssionpurpose", submssionpurpose);

			List<Design> designFileType = designService.getDesignFileType();
			model.put("designFileType", designFileType);

			List<Design> asBuiltStatuses = designService.getAsBuiltStatuses();
			model.put("asBuiltStatuses", asBuiltStatuses);

		} catch (Exception e) {
			logger.error("Drawing Repository : " + e.getMessage());
		}
		return model;
	}

	@PostMapping(value = "/ajax/getProjectsListForDesignForm")
	public List<Design> getProjectsListForDesignForm1(@RequestBody Design obj) {
		List<Design> objsList = null;
		try {
			objsList = designService.getProjectsListForDesignForm(obj);
		} catch (Exception e) {
			e.printStackTrace();
			logger.error("getProjectsListForDesignForm : " + e.getMessage());
		}
		return objsList;
	}

	@RequestMapping(value = "/ajax/getComponentsforDesign")
	public List<Design> getComponentsforDesign(@RequestBody Design obj) {
		List<Design> objsList = null;
		try {
			objsList = designService.getComponentsforDesign(obj);
		} catch (Exception e) {
			e.printStackTrace();
			logger.error("getComponentsforDesign : " + e.getMessage());
		}
		return objsList;
	}

	@PostMapping(value = "/ajax/getStructureIdsforDesign")
	public List<Design> getStructureIdsforDesign(@RequestBody Design obj) {
		List<Design> objsList = null;
		try {
			objsList = designService.getStructureIdsforDesign(obj);
		} catch (Exception e) {
			e.printStackTrace();
			logger.error("getStructureIdsforDesign : " + e.getMessage());
		}
		return objsList;
	}

	@PostMapping(value = "/ajax/getStructureTypesforDesign")
	public List<Design> getStructureTypesforDesign(@RequestBody Design obj) {
		List<Design> objsList = null;
		try {
			objsList = designService.getStructureTypesforDesign(obj);
		} catch (Exception e) {
			e.printStackTrace();
			logger.error("getStructureTypesforDesign : " + e.getMessage());
		}
		return objsList;
	}

	@PostMapping(value = "/ajax/getContractsListForDesignForm")
	public List<Design> getContractsListForDesignForm(@RequestBody Design obj) {
		List<Design> objsList = null;
		try {
			objsList = designService.getContractsListForDesignForm(obj);
		} catch (Exception e) {
			e.printStackTrace();
			logger.error("getContractsListForDesignForm : " + e.getMessage());
		}
		return objsList;
	}

	@PostMapping(value = "/ajax/getDesignUploadsList")
	public List<Design> getDesignUploadsList(@RequestBody Design obj) {
		List<Design> objsList = null;
		try {
			objsList = designService.getDesignUploadsList(obj);
		} catch (Exception e) {
			e.printStackTrace();
			logger.error("getDesignUploadsList : " + e.getMessage());
		}
		return objsList;
	}

	@PostMapping(value = "/ajax/getHodListForDesignForm")
	public List<Design> getHodList(@RequestBody Design obj, HttpSession session) {
		List<Design> dataList = null;
		try {
			User uObj = (User) session.getAttribute("user");
			obj.setUser_role_code(userService.getRoleCode(uObj.getUserRoleNameFk()));

			dataList = designService.getHodList(obj);
		} catch (Exception e) {
			e.printStackTrace();
			logger.error("getHodList : " + e.getMessage());
		}
		return dataList;
	}

	@PostMapping(value = "/ajax/getDyHodListForDesignForm")
	public List<Design> getDyHodList(@RequestBody Design obj, HttpSession session) {
		List<Design> dataList = null;
		try {
			User uObj = (User) session.getAttribute("user");
			obj.setUser_role_code(userService.getRoleCode(uObj.getUserRoleNameFk()));
			dataList = designService.getDyHodList(obj);
		} catch (Exception e) {
			e.printStackTrace();
			logger.error("getDyHodList : " + e.getMessage());
		}
		return dataList;
	}

	@GetMapping(value = "/getOrganizationsByDrawingType")
	public List<Design> getOrganizationsByDrawingType(@RequestParam("drawingType") String drawingType,
			@RequestParam("stage") String stage, @RequestParam(value = "designId", required = false) String designId) {
		List<Design> objList = null;
		try {
			objList = designService.getOrganizationsByDrawingType(drawingType, stage, designId);
		} catch (Exception e) {
			e.printStackTrace();
			logger.error("getOrganizationsByDrawingType : " + e.getMessage());
		}
		return objList;
	}
	@GetMapping(value = "/ajax/getDepartmentsByOrganization")
	public List<Design> getDepartmentsByOrganization(
	        @RequestParam("organization") String organization,
	        @RequestParam(value = "contract", required = false) String contract) {
	    List<Design> objList = null;
	    try {
	        objList = designService.getDepartmentsByOrganization(organization, contract);
	    } catch (Exception e) {
	        e.printStackTrace();
	        logger.error("getDepartmentsByOrganization : " + e.getMessage());
	    }
	    return objList;
	}

	@GetMapping(value = "/ajax/getOfficialsByDepartment")
	public List<Design> getOfficialsByDepartment(
	        @RequestParam("department") String department,
	        @RequestParam("organization") String organization,
	        @RequestParam(value = "contractId", required = false) String contractId) {
	    List<Design> objList = null;
	    try {
	        objList = designService.getOfficialsByDepartment(department, organization, contractId);
	    } catch (Exception e) {
	        e.printStackTrace();
	        logger.error("getOfficialsByDepartment : " + e.getMessage());
	    }
	    return objList;
	}
	

	@GetMapping(value = "/ajax/getOfficialsByAuthority")
	public List<Design> getOfficialsByAuthority(@RequestParam("authority") String authority) {
		List<Design> objList = new ArrayList<>();
		try {
			objList = designService.getOfficialsByAuthority(authority);
		} catch (Exception e) {
			e.printStackTrace();
			logger.error("getOfficialsByAuthority : " + e.getMessage());
		}
		return objList;
	}

	@PostMapping(value = "/add-design")
	public ResponseEntity<?> addDesign(@ModelAttribute Design obj, HttpSession session) {
		// ModelAndView model = new ModelAndView();
		try {
			// String user_Id = (String) session.getAttribute("USER_ID");
			// String userName = (String) session.getAttribute("USER_NAME");
			// String userDesignation = (String) session.getAttribute("USER_DESIGNATION");
			User uObj = (User) session.getAttribute("user");
			obj.setCreated_by_user_id_fk(uObj.getUserId());
			obj.setUser_id(uObj.getUserId());
			obj.setUser_name(uObj.getUserName());
			obj.setDesignation(uObj.getDesignation());
			// model.setViewName("redirect:/design");

			obj.setPlanned_start(DateParser.parse(obj.getPlanned_start()));
			obj.setPlanned_finish(DateParser.parse(obj.getPlanned_finish()));
			obj.setConsultant_submission(DateParser.parse(obj.getConsultant_submission()));
			obj.setMrvc_reviewed(DateParser.parse(obj.getMrvc_reviewed()));
			obj.setDivisional_approval(DateParser.parse(obj.getDivisional_approval()));
			obj.setHq_approval(DateParser.parse(obj.getHq_approval()));
			obj.setGfc_released(DateParser.parse(obj.getGfc_released()));
			obj.setAs_built_date(DateParser.parse(obj.getAs_built_date()));
			obj.setSubmitted_to_division(DateParser.parse(obj.getSubmitted_to_division()));
			obj.setSubmitted_to_hq(DateParser.parse(obj.getSubmitted_to_hq()));

			obj.setQuery_raised_by_division(DateParser.parse(obj.getQuery_raised_by_division()));
			obj.setQuery_replied_to_division(DateParser.parse(obj.getQuery_replied_to_division()));
			obj.setQuery_raised_by_hq(DateParser.parse(obj.getQuery_raised_by_hq()));
			obj.setQuery_replied_to_hq(DateParser.parse(obj.getQuery_replied_to_hq()));
			obj.setSubmitted_for_crs_sanction(DateParser.parse(obj.getSubmitted_for_crs_sanction()));
			obj.setQuery_raised_for_crs_sanction(DateParser.parse(obj.getQuery_raised_for_crs_sanction()));
			obj.setQuery_replied_for_crs_sanction(DateParser.parse(obj.getQuery_replied_for_crs_sanction()));
			obj.setCrs_sanction_approved(DateParser.parse(obj.getCrs_sanction_approved()));

			obj.setRequired_date(DateParser.parse(obj.getRequired_date()));
			obj.setSubmitted_date(DateParser.parse(obj.getSubmitted_date()));
			String designid = designService.addDesign(obj);
			  if (designid != null) {
		            return ResponseEntity.ok(designid);
		        } else {
		            return ResponseEntity.status(500).body("Adding Design failed.");
		        }
		    } catch (Exception e) {
		        logger.error("addDesign : " + e.getMessage());
		        return ResponseEntity.status(500).body("Adding Design failed: " + e.getMessage());
		    }
	}

	@PostMapping(value = "/update-design")
	public ResponseEntity<String> updateDesign(@ModelAttribute Design obj, HttpSession session) {
	    try {
	    	User uObj = (User) session.getAttribute("user");
	    	if (uObj == null) {
	    	    return ResponseEntity.status(401).body("Session expired. Please log in again.");
	    	}
	    	obj.setCreated_by_user_id_fk(uObj.getUserId());
	        obj.setUser_id(uObj.getUserId());
	        obj.setUser_name(uObj.getUserName());
	        obj.setDesignation(uObj.getDesignation());

	        obj.setPlanned_start(DateParser.parse(obj.getPlanned_start()));
	        obj.setPlanned_finish(DateParser.parse(obj.getPlanned_finish()));
	        obj.setConsultant_submission(DateParser.parse(obj.getConsultant_submission()));
	        obj.setMrvc_reviewed(DateParser.parse(obj.getMrvc_reviewed()));
	        obj.setDivisional_approval(DateParser.parse(obj.getDivisional_approval()));
	        obj.setHq_approval(DateParser.parse(obj.getHq_approval()));
	        obj.setGfc_released(DateParser.parse(obj.getGfc_released()));
	        obj.setAs_built_date(DateParser.parse(obj.getAs_built_date()));
	        obj.setSubmitted_to_division(DateParser.parse(obj.getSubmitted_to_division()));
	        obj.setSubmitted_to_hq(DateParser.parse(obj.getSubmitted_to_hq()));
	        obj.setQuery_raised_by_division(DateParser.parse(obj.getQuery_raised_by_division()));
	        obj.setQuery_replied_to_division(DateParser.parse(obj.getQuery_replied_to_division()));
	        obj.setQuery_raised_by_hq(DateParser.parse(obj.getQuery_raised_by_hq()));
	        obj.setQuery_replied_to_hq(DateParser.parse(obj.getQuery_replied_to_hq()));
	        obj.setSubmitted_for_crs_sanction(DateParser.parse(obj.getSubmitted_for_crs_sanction()));
	        obj.setQuery_raised_for_crs_sanction(DateParser.parse(obj.getQuery_raised_for_crs_sanction()));
	        obj.setQuery_replied_for_crs_sanction(DateParser.parse(obj.getQuery_replied_for_crs_sanction()));
	        obj.setCrs_sanction_approved(DateParser.parse(obj.getCrs_sanction_approved()));
	        obj.setRequired_date(DateParser.parse(obj.getRequired_date()));
	        obj.setSubmitted_date(DateParser.parse(obj.getSubmitted_date()));

	        String designid = designService.updateDesign(obj);

	        if (designid == null || designid.trim().isEmpty()) {
	            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
	                                  .body("Update failed: no design id returned");
	        }

	        return ResponseEntity.ok(designid);

	    } catch (Exception e) {
	        e.printStackTrace();
	        logger.error("updateDesign : " + e.getMessage());
	        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
	                              .body("Update failed: " + e.getMessage());
	    }
	}
	

	@PostMapping(value = "/export-design")
	public ResponseEntity<?> exportDesign(HttpServletRequest request, HttpServletResponse response, HttpSession session,
	        @ModelAttribute Design design, RedirectAttributes attributes) {

	    List<Design> dataList = new ArrayList<Design>();
	    List<Design> dataStatusList = new ArrayList<Design>();
	    String userId = null;
	    String userName = null;
	    try {
	        User uObj = (User) session.getAttribute("user");
	        userId = uObj.getUserId();
	        userName = uObj.getUserName();

	        dataList = designService.getDesignsForExport(design);
	        dataStatusList = designService.getDesignStatusForExport(design);

	        if (dataList != null && dataList.size() > 0) {
	            XSSFWorkbook workBook = new XSSFWorkbook();
	            XSSFSheet sheet = workBook.createSheet(WorkbookUtil.createSafeSheetName("Design"));
	            XSSFSheet sheet1 = workBook.createSheet(WorkbookUtil.createSafeSheetName("Design Status"));

	            workBook.setSheetOrder(sheet.getSheetName(), 0);
	            workBook.setSheetOrder(sheet1.getSheetName(), 1);

	            byte[] greenRGB = new byte[] { (byte) 146, (byte) 208, (byte) 80 };
	            byte[] whiteRGB = new byte[] { (byte) 255, (byte) 255, (byte) 255 };

	            boolean isWrapText = true;
	            int fontSize = 9;
	            String fontName = "Times New Roman";

	            CellStyle greenStyle = cellFormating(workBook, greenRGB, HorizontalAlignment.CENTER,
	                    VerticalAlignment.CENTER, isWrapText, true, false, fontSize, fontName);
	            CellStyle sectionStyle = cellFormating(workBook, whiteRGB, HorizontalAlignment.LEFT,
	                    VerticalAlignment.CENTER, isWrapText, false, false, fontSize, fontName);

	            // ===== SHEET 1: Design =====
	            XSSFRow headingRow = sheet.createRow(0);
	            String headerString = "SWRPMISDrawingno.,Project,Contract,Approving Railway,Structure Type,Structure,"
	                    + "Component,Prepared By,Consultant,Proof Consultant,3PVC,Drawing Type,Approval Authority,Required Date,"
	                    + "GFC Release Date,Drawing Title,Agency Drawing No,SWR Drawing No,Divisional Drawing No,"
	                    + "HQ Drawing No,Remarks";
	            String[] headerArr = headerString.split("\\,");
	            for (int i = 0; i < headerArr.length; i++) {
	                Cell cell = headingRow.createCell(i);
	                cell.setCellStyle(greenStyle);
	                cell.setCellValue(headerArr[i]);
	            }

	            short rowNo = 1;
	            for (Design obj : dataList) {
	                XSSFRow row = sheet.createRow(rowNo);
	                int c = 0;
	                row.createCell(c++, CellType.STRING).setCellValue(nz(obj.getDesign_seq_id()));
	                row.createCell(c++, CellType.STRING).setCellValue(nz(obj.getProject_id_fk()));
	                row.createCell(c++, CellType.STRING).setCellValue(nz(obj.getContract_id_fk()));
	                row.createCell(c++, CellType.STRING).setCellValue(nz(obj.getApproving_railway()));
	                row.createCell(c++, CellType.STRING).setCellValue(nz(obj.getStructure_type_fk()));
	                row.createCell(c++, CellType.STRING).setCellValue(nz(obj.getStructure_id_fk()));
	                row.createCell(c++, CellType.STRING).setCellValue(nz(obj.getComponent()));
	                row.createCell(c++, CellType.STRING).setCellValue(nz(obj.getPrepared_by_id_fk()));
	                row.createCell(c++, CellType.STRING).setCellValue(nz(obj.getConsultant_contract_id_fk()));
	                row.createCell(c++, CellType.STRING).setCellValue(nz(obj.getProof_consultant_contract_id_fk()));
	                row.createCell(c++, CellType.STRING).setCellValue(nz(obj.getThreepvc()));
	                row.createCell(c++, CellType.STRING).setCellValue(nz(obj.getDrawing_type_fk()));
	                row.createCell(c++, CellType.STRING).setCellValue(nz(obj.getApproval_authority_fk()));
	                row.createCell(c++, CellType.STRING).setCellValue(nz(obj.getRequired_date()));
	                row.createCell(c++, CellType.STRING).setCellValue(nz(obj.getGfc_released()));
	                row.createCell(c++, CellType.STRING).setCellValue(nz(obj.getDrawing_title()));
	                row.createCell(c++, CellType.STRING).setCellValue(nz(obj.getContractor_drawing_no()));
	                row.createCell(c++, CellType.STRING).setCellValue(nz(obj.getMrvc_drawing_no()));
	                row.createCell(c++, CellType.STRING).setCellValue(nz(obj.getDivision_drawing_no()));
	                row.createCell(c++, CellType.STRING).setCellValue(nz(obj.getHq_drawing_no()));
	                row.createCell(c++, CellType.STRING).setCellValue(nz(obj.getRemarks()));
	                for (int cc = 0; cc < c; cc++) row.getCell(cc).setCellStyle(sectionStyle);
	                rowNo++;
	            }

	            // ===== SHEET 2: Design Status =====
	            XSSFRow headingRow1 = sheet1.createRow(0);
	            String headerString1 = "Design Sequence Id,Drawing No,Stage,Submitted By Authority,Submitted By Department,"
	                    + "Submitted By Official,Submitted To Authority,Submitted To Department,Submitted To Official,"
	                    + "Purpose of Submission,Correspondence,Submitted Date,Remarks,Latest,Upload File";
	            String[] headerArr1 = headerString1.split("\\,");
	            for (int i = 0; i < headerArr1.length; i++) {
	                Cell cell = headingRow1.createCell(i);
	                cell.setCellStyle(greenStyle);
	                cell.setCellValue(headerArr1[i]);
	            }

	            short rowNo1 = 1;
	            if (dataStatusList != null) {
	                for (Design obj : dataStatusList) {
	                    XSSFRow row = sheet1.createRow(rowNo1);
	                    int c = 0;
	                    row.createCell(c++, CellType.STRING).setCellValue(nz(obj.getDesign_seq_id()));
	                    row.createCell(c++, CellType.STRING).setCellValue(nz(obj.getDrawing_no()));
	                    row.createCell(c++, CellType.STRING).setCellValue(nz(obj.getStage_fk()));
	                    row.createCell(c++, CellType.STRING).setCellValue(nz(obj.getSubmitted_by_authority_disp()));
	                    row.createCell(c++, CellType.STRING).setCellValue(nz(obj.getSubmitted_by_department_disp()));
	                    row.createCell(c++, CellType.STRING).setCellValue(nz(obj.getSubmitted_by_official_disp()));
	                    row.createCell(c++, CellType.STRING).setCellValue(nz(obj.getSubmitted_to_authority_disp()));
	                    row.createCell(c++, CellType.STRING).setCellValue(nz(obj.getSubmitted_to_department_disp()));
	                    row.createCell(c++, CellType.STRING).setCellValue(nz(obj.getSubmitted_to_official_disp()));
	                    row.createCell(c++, CellType.STRING).setCellValue(nz(obj.getSubmission_purpose()));
	                    row.createCell(c++, CellType.STRING).setCellValue(nz(obj.getCorrespondence()));
	                    row.createCell(c++, CellType.STRING).setCellValue(nz(obj.getSubmitted_date()));
	                    row.createCell(c++, CellType.STRING).setCellValue(nz(obj.getRemarks()));
	                    row.createCell(c++, CellType.STRING).setCellValue(nz(obj.getLatest_disp()));
	                    row.createCell(c++, CellType.STRING).setCellValue(nz(obj.getUpload_file()));
	                    for (int cc = 0; cc < c; cc++) row.getCell(cc).setCellStyle(sectionStyle);
	                    rowNo1++;
	                }
	            }

	            for (int columnIndex = 0; columnIndex < headerArr.length; columnIndex++) {
	                sheet.setColumnWidth(columnIndex, 25 * 200);
	            }
	            for (int columnIndex = 0; columnIndex < headerArr1.length; columnIndex++) {
	                sheet1.setColumnWidth(columnIndex, 25 * 200);
	            }

	            DateFormat dateFormat = new SimpleDateFormat("yyyy-MM-dd-HHmmss");
	            String fileName = "Design_" + dateFormat.format(new Date());

	            try {
	                response.setContentType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
	                response.addHeader("Content-Disposition", "attachment; filename=" + fileName + ".xlsx");
	                workBook.write(response.getOutputStream());
	                workBook.close();
	                response.getOutputStream().flush();
	                return ResponseEntity.ok(Map.of("success", dataExportSucess));
	            } catch (FileNotFoundException e) {
	                return ResponseEntity.ok(Map.of("error", dataExportInvalid));
	            } catch (IOException e) {
	                return ResponseEntity.ok(Map.of("error", dataExportError));
	            }
	        } else {
	            return ResponseEntity.ok(Map.of("error", dataExportNoData));
	        }
	    } catch (Exception e) {
	        e.printStackTrace();
	        logger.error("exportDesign : User Id - " + userId + " - User Name - " + userName + " - " + e.getMessage());
	        return ResponseEntity.ok(Map.of("error", commonError));
	    }
	}

	private String nz(String s) { return s == null ? "" : s; }
	private CellStyle cellFormating(XSSFWorkbook workBook, byte[] rgb, HorizontalAlignment hAllign,
			VerticalAlignment vAllign, boolean isWrapText, boolean isBoldText, boolean isItalicText, int fontSize,
			String fontName) {
		CellStyle style = workBook.createCellStyle();
		// Setting Background color
		// style.setFillBackgroundColor(IndexedColors.AQUA.getIndex());
		style.setFillPattern(FillPatternType.SOLID_FOREGROUND);

		if (style instanceof XSSFCellStyle) {
			XSSFCellStyle xssfcellcolorstyle = (XSSFCellStyle) style;
			xssfcellcolorstyle.setFillForegroundColor(new XSSFColor(rgb, null));
		}
		// style.setFillPattern(FillPatternType.ALT_BARS);
		style.setBorderBottom(BorderStyle.MEDIUM);
		style.setBorderTop(BorderStyle.MEDIUM);
		style.setBorderLeft(BorderStyle.MEDIUM);
		style.setBorderRight(BorderStyle.MEDIUM);
		style.setAlignment(hAllign);
		style.setVerticalAlignment(vAllign);
		style.setWrapText(isWrapText);

		Font font = workBook.createFont();
		// font.setColor(HSSFColor.HSSFColorPredefined.WHITE.getIndex());
		font.setFontHeightInPoints((short) fontSize);
		font.setFontName(fontName); // "Times New Roman"

		font.setItalic(isItalicText);
		font.setBold(isBoldText);
		// Applying font to the style
		style.setFont(font);

		return style;
	}
//---------------------------------------------------------------------------------------------------------------------------------------------------------------


	private static final String DESIGN_TEMPLATE_FILENAME = "Designs_Drawings_Template.xlsx";

	@GetMapping("/download-design-template")
	public void downloadDesignTemplate(HttpServletResponse response) {
	    try {
	        Design refObj = new Design();

	        List<Design> projects = designService.getProjectsListForDesignForm(refObj);
	        List<Design> allContracts = designService.getContractsListForDesignForm(new Design());
	        List<Design> approvingRailways = designService.getApprovingRailwayList();
	        List<Design> drawingTypes = designService.drawingTypeList();
	        List<Design> approvalAuthorities = designService.getApprovalAuthority();
	        List<Design> preparedByList = designService.getPreparedByList();
	        List<Design> submissionPurposes = designService.getSubmssionpurpose();
	        List<Design> departmentList = designService.getDepartmentList();

	        if (projects == null || projects.isEmpty())
	            logger.error("downloadDesignTemplate(): projects list is empty — check project data");
	        if (approvalAuthorities == null || approvalAuthorities.isEmpty())
	            logger.error("downloadDesignTemplate(): approval authorities list is empty — check approval_authority data");

	        List<String> submittedOrgValues = new ArrayList<>();
	        if (approvalAuthorities != null) {
	            for (Design a : approvalAuthorities) {
	                if (!StringUtils.isEmpty(a.getApproval_authority_fk())) submittedOrgValues.add(a.getApproval_authority_fk());
	            }
	        }
	        submittedOrgValues.add("Contractor");

	        // ---- Organisation grouped by (Drawing Type + Stage), matching your live

	        Map<String, LinkedHashSet<String>> orgsByDrawingTypeStage = new LinkedHashMap<>();
	        if (drawingTypes != null) {
	            for (Design dt : drawingTypes) {
	                String drawingType = dt.getDrawing_type_fk();
	                if (StringUtils.isEmpty(drawingType)) continue;

	                List<Design> matrix = designService.getDrawingApprovalMatrix(drawingType);
	                List<String> authorities = new ArrayList<>();
	                if (matrix != null) {
	                    for (Design m : matrix) {
	                        if (!StringUtils.isEmpty(m.getApprovalAuthority())) authorities.add(m.getApprovalAuthority());
	                    }
	                }
	                String sanitizedType = sanitizeKey(drawingType);

	                for (String a : authorities) addToParentMap(orgsByDrawingTypeStage, sanitizedType + "_Approval", a);

	                addToParentMap(orgsByDrawingTypeStage, sanitizedType + "_Review", "Contractor");
	                for (String a : authorities) addToParentMap(orgsByDrawingTypeStage, sanitizedType + "_Review", a);
	            }
	        }

	        XSSFWorkbook workbook;
	        try (InputStream is = getClass().getClassLoader()
	                .getResourceAsStream("templates/" + DESIGN_TEMPLATE_FILENAME)) {
	            if (is == null) throw new FileNotFoundException("Template not found on classpath at templates/" + DESIGN_TEMPLATE_FILENAME);
	            workbook = new XSSFWorkbook(is);
	        }

	        XSSFCellStyle headerStyle = workbook.createCellStyle();
	        Font headerFont = workbook.createFont();
	        headerFont.setBold(true);
	        headerStyle.setFont(headerFont);
	        headerStyle.setFillForegroundColor(new XSSFColor(new byte[]{(byte)0x7F,(byte)0xB2,(byte)0x50}, null));
	        headerStyle.setFillPattern(FillPatternType.SOLID_FOREGROUND);
	        headerStyle.setBorderBottom(BorderStyle.THIN);
	        headerStyle.setBorderTop(BorderStyle.THIN);
	        headerStyle.setBorderLeft(BorderStyle.THIN);
	        headerStyle.setBorderRight(BorderStyle.THIN);
	        headerStyle.setAlignment(HorizontalAlignment.CENTER);

	        XSSFCellStyle dataStyle = workbook.createCellStyle();
	        dataStyle.setBorderBottom(BorderStyle.THIN);
	        dataStyle.setBorderTop(BorderStyle.THIN);
	        dataStyle.setBorderLeft(BorderStyle.THIN);
	        dataStyle.setBorderRight(BorderStyle.THIN);
	        dataStyle.setWrapText(true);
	        dataStyle.setVerticalAlignment(org.apache.poi.ss.usermodel.VerticalAlignment.CENTER);

	        String refSheetName = "Reference Data";
	        int existingIdx = workbook.getSheetIndex(refSheetName);
	        if (existingIdx != -1) workbook.removeSheetAt(existingIdx);
	        XSSFSheet refSheet = workbook.createSheet(refSheetName);

	        int col = 0;

	        List<String> projectValues = new ArrayList<>();
	        if (projects != null) {
	            for (Design p : projects) {
	                if (StringUtils.isEmpty(p.getProject_id())) continue;
	                String label = p.getProject_id() + (StringUtils.isEmpty(p.getProject_name()) ? "" : " - " + p.getProject_name());
	                projectValues.add(label);
	            }
	        }
	        int projectColIndex = col;
	        col = writeReferenceColumn(refSheet, col, "Project", projectValues, headerStyle, dataStyle);

	        List<String> railwayValues = toValueList(approvingRailways, Design::getRailway_id);
	        int railwayColIndex = col;
	        col = writeReferenceColumn(refSheet, col, "Approving Railway", railwayValues, headerStyle, dataStyle);

	        List<String> drawingTypeValues = toValueList(drawingTypes, Design::getDrawing_type_fk);
	        int drawingTypeColIndex = col;
	        col = writeReferenceColumn(refSheet, col, "Drawing Type", drawingTypeValues, headerStyle, dataStyle);

	        List<String> approvalAuthorityValues = toValueList(approvalAuthorities, Design::getApproval_authority_fk);
	        int approvalAuthorityColIndex = col;
	        col = writeReferenceColumn(refSheet, col, "Approval Authority", approvalAuthorityValues, headerStyle, dataStyle);

	        List<String> preparedByValues = toValueList(preparedByList, Design::getPrepared_by_id_fk);
	        int preparedByColIndex = col;
	        col = writeReferenceColumn(refSheet, col, "Prepared By", preparedByValues, headerStyle, dataStyle);

	        List<String> submissionPurposeValues = toValueList(submissionPurposes, Design::getSubmission_purpose);
	        int submissionPurposeColIndex = col;
	        col = writeReferenceColumn(refSheet, col, "Submission Purpose", submissionPurposeValues, headerStyle, dataStyle);

	        List<String> stageValues = Arrays.asList("Review", "Approval");
	        int stageColIndex = col;
	        col = writeReferenceColumn(refSheet, col, "Stage", stageValues, headerStyle, dataStyle);

	        Map<String, LinkedHashSet<String>> contractsByProject = new LinkedHashMap<>();
	        if (allContracts != null) {
	            for (Design c : allContracts) {
	                if (StringUtils.isEmpty(c.getProject_id_fk())) continue;
	                String label = !StringUtils.isEmpty(c.getContract_short_name()) ? c.getContract_short_name() : c.getContract_name();
	                if (StringUtils.isEmpty(label)) continue;
	                addToParentMap(contractsByProject, c.getProject_id_fk(), label);
	            }
	        }
	        col = writeParentGroupedField(workbook, refSheet, col, "Project", "Contract", "CONTRACT", contractsByProject, headerStyle, dataStyle);

	        Map<String, LinkedHashSet<String>> structureTypesByProject = new LinkedHashMap<>();
	        Map<String, LinkedHashSet<String>> structuresByProjectAndType = new LinkedHashMap<>();

	        if (projects != null) {
	            for (Design p : projects) {
	                String projectId = p.getProject_id();
	                if (StringUtils.isEmpty(projectId)) continue;

	                Design typeFilter = new Design();
	                typeFilter.setProject_id_fk(projectId);
	                List<Design> structureTypesForProject = designService.getStructureTypesforDesign(typeFilter);
	                if (structureTypesForProject == null) continue;

	                for (Design st : structureTypesForProject) {
	                    String structureType = st.getStructure_type_fk();
	                    if (StringUtils.isEmpty(structureType)) continue;

	                    addToParentMap(structureTypesByProject, projectId, structureType);

	                    Design structFilter = new Design();
	                    structFilter.setProject_id_fk(projectId);
	                    structFilter.setStructure_type_fk(structureType);
	                    List<Design> structuresOfType = designService.getStructureIdsforDesign(structFilter);
	                    if (structuresOfType == null) continue;

	                    String comboKey = projectId + "_" + structureType;
	                    for (Design s : structuresOfType) {
	                        if (StringUtils.isEmpty(s.getStructure_name())) continue;
	                        addToParentMap(structuresByProjectAndType, comboKey, s.getStructure_name());
	                    }
	                }
	            }
	        }
	        col = writeParentGroupedField(workbook, refSheet, col, "Project", "Structure Type", "STY", structureTypesByProject, headerStyle, dataStyle);
	        col = writeParentGroupedField(workbook, refSheet, col, "Project+Type (internal)", "Structure", "STR", structuresByProjectAndType, headerStyle, dataStyle);

	        int submittedOrgColIndex = col;
	        col = writeReferenceColumn(refSheet, col, "Submitted Organisation ", submittedOrgValues, headerStyle, dataStyle);

	        List<String> contractIds = new ArrayList<>();
	        if (allContracts != null) {
	            for (Design c : allContracts) {
	                if (!StringUtils.isEmpty(c.getContract_id())) contractIds.add(c.getContract_id());
	            }
	        }

	        Map<String, LinkedHashSet<String>> departmentsByOrg = new LinkedHashMap<>();
	        Map<String, LinkedHashSet<String>> officialsByOrgDept = new LinkedHashMap<>();
	        LinkedHashSet<String> officialRefSet = new LinkedHashSet<>();

	        for (String org : submittedOrgValues) {
	            // Approval authority: organisations with that specialisation (no contract needed).
	            // "Contractor": depends on the contract, so collect across all contracts.
	            List<String> scopes = "Contractor".equalsIgnoreCase(org) ? contractIds : Arrays.asList("");
	            for (String cid : scopes) {
	                try {
	                    List<Design> depts = designService.getDepartmentsByOrganization(org, cid);
	                    if (depts == null) continue;
	                    for (Design d : depts) {
	                        if (StringUtils.isEmpty(d.getDepartment_name())) continue;
	                        String deptKey = sanitizeKey(d.getDepartment_name());
	                        addToParentMap(departmentsByOrg, sanitizeKey(org), d.getDepartment_name());

	                        List<Design> officials = designService.getOfficialsByDepartment(d.getDepartment(), org, cid);
	                        if (officials == null) continue;
	                        for (Design o : officials) {
	                            if (StringUtils.isEmpty(o.getUser_name())) continue;
	                            addToParentMap(officialsByOrgDept, sanitizeKey(org) + "_" + deptKey, o.getUser_name());
	                            if (!StringUtils.isEmpty(o.getUser_id()))
	                                officialRefSet.add(o.getUser_id() + " - " + o.getUser_name());
	                        }
	                    }
	                } catch (Exception ignore) {}
	            }
	        }
	        col = writeParentGroupedField(workbook, refSheet, col, "Organisation", "Department", "DEPT", departmentsByOrg, headerStyle, dataStyle);
	        col = writeParentGroupedField(workbook, refSheet, col, "Organisation+Department (internal)", "Official", "OFF", officialsByOrgDept, headerStyle, dataStyle);

	        int orgByDrawingTypeStageColIndex = col;
	        col = writeParentGroupedField(workbook, refSheet, col, "Drawing Type + Stage (internal)", "Organisation", "ORG", orgsByDrawingTypeStage, headerStyle, dataStyle);

	        col = writeReferenceColumn(refSheet, col, "Official (ID - Name)", new ArrayList<>(officialRefSet), headerStyle, dataStyle);
	      

	        hideColumnPair(refSheet, orgByDrawingTypeStageColIndex);

	        // ================= Design sheet =================

	        String designSheetName = "Design";
	        int designFirstDataRow = 1;

	        addFlatDropdown(workbook, refSheet, designSheetName, projectColIndex, projectValues.size(), 1, designFirstDataRow);
	        addCascadingDropdown(workbook, designSheetName, 2, "CONTRACT", 1, designFirstDataRow, true);
	        addFlatDropdown(workbook, refSheet, designSheetName, railwayColIndex, railwayValues.size(), 3, designFirstDataRow);
	        addCascadingDropdown(workbook, designSheetName, 4, "STY", 1, designFirstDataRow, true);  // Structure Type (col E) <- Project (col B)
	        addStructureDropdown(workbook, designSheetName, 5, 1, 4, designFirstDataRow);            // Structure (col F) <- Project (col B) + Structure Type (col E)
	        addFlatDropdown(workbook, refSheet, designSheetName, preparedByColIndex, preparedByValues.size(), 7, designFirstDataRow);
	        addFlatDropdown(workbook, refSheet, designSheetName, drawingTypeColIndex, drawingTypeValues.size(), 10, designFirstDataRow);
	        addFlatDropdown(workbook, refSheet, designSheetName, approvalAuthorityColIndex, approvalAuthorityValues.size(), 11, designFirstDataRow);

	        // ================= Design Status sheet =================
	        // 0 Sl.No,1 Drawing No,2 Stage,3 Submitted By Authority,4 Submitted By Department,
	        // 5 Submitted By Official,6 Submitted To Authority,7 Submitted To Department,
	        // 8 Submitted To Official,9 Purpose of Submission,...
	        String statusSheetName = "Design Status";
	        int statusFirstDataRow = 1;

	        addFlatDropdown(workbook, refSheet, statusSheetName, stageColIndex, stageValues.size(), 2, statusFirstDataRow);
	        addDrawingTypeStageOrgDropdown(workbook, statusSheetName, 3, designSheetName, statusFirstDataRow); // By Authority
	        addDeptDropdown(workbook, statusSheetName, 4, 3, statusFirstDataRow);
	        addOfficialDropdown(workbook, statusSheetName, 5, 3, 4, statusFirstDataRow);
	        addDrawingTypeStageOrgDropdown(workbook, statusSheetName, 6, designSheetName, statusFirstDataRow); // To Authority
	        addDeptDropdown(workbook, statusSheetName, 7, 6, statusFirstDataRow);
	        addOfficialDropdown(workbook, statusSheetName, 8, 6, 7, statusFirstDataRow); 
	        addFlatDropdown(workbook, refSheet, statusSheetName, submissionPurposeColIndex, submissionPurposeValues.size(), 9, statusFirstDataRow);

	        XSSFSheet statusSheetRef = workbook.getSheet(statusSheetName);
	        if (statusSheetRef != null) {
	            XSSFCellStyle textStyle = workbook.createCellStyle();
	            textStyle.setDataFormat(workbook.createDataFormat().getFormat("@"));
	            statusSheetRef.setDefaultColumnStyle(1, textStyle);
	        }
	        response.setContentType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
	        response.addHeader("Content-Disposition", "attachment; filename=Design_Drawing_Template.xlsx");
	        workbook.write(response.getOutputStream());
	        workbook.close();
	        response.getOutputStream().flush();
	        

	    } catch (Exception e) {
	        e.printStackTrace();
	        logger.error("downloadDesignTemplate() : " + e.getMessage());
	        try {
	            response.reset();
	            response.sendError(HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Failed to generate template: " + e.getMessage());
	        } catch (Exception ignore) {}
	    }
	}
	
	// ==================== helpers ====================
	
	private void addDrawingTypeStageOrgDropdown(XSSFWorkbook workbook, String statusSheetName,
	        int targetColIndex, String designSheetName, int firstDataRow) {
	    XSSFSheet targetSheet = workbook.getSheet(statusSheetName);
	    if (targetSheet == null) return;

	    int row = firstDataRow + 1;
	    String slNoRef = "$A" + row;
	    String stageRef = "$C" + row;
	    // Drawing Type is now column L (12th) on Design sheet, after Prepared By was inserted
	    String drawingTypeLookup = "VLOOKUP(" + slNoRef + ",'" + designSheetName + "'!$A:$K,11,FALSE)";
	    String keyExpr = "SUBSTITUTE(" + drawingTypeLookup + ",\" \",\"_\")&\"_\"&" + stageRef;
	    String formula = "INDIRECT(\"ORG_\"&" + keyExpr + ")";

	    applyDropdown(targetSheet, formula, targetColIndex, targetColIndex, firstDataRow, 500);
	}
	
	/** Hides a parent|value column pair (plus the blank spacer column) written by writeParentGroupedField/writeReferenceColumn. */
	private void hideColumnPair(XSSFSheet sheet, int firstColIndex) {
	    sheet.setColumnHidden(firstColIndex, true);
	    sheet.setColumnHidden(firstColIndex + 1, true);
	}

	private void addToParentMap(Map<String, LinkedHashSet<String>> map, String parentKey, String value) {
	    if (StringUtils.isEmpty(value) || StringUtils.isEmpty(parentKey)) return;
	    map.computeIfAbsent(parentKey, k -> new LinkedHashSet<>()).add(value);
	}

	private List<String> toValueList(List<Design> list, java.util.function.Function<Design, String> getter) {
	    List<String> values = new ArrayList<>();
	    if (list != null) {
	        for (Design d : list) {
	            String v = getter.apply(d);
	            if (!StringUtils.isEmpty(v)) values.add(v);
	        }
	    }
	    return values;
	}
	
	private int writeKeyLookup(XSSFSheet sheet, int col, String header, List<String[]> rows,
	        XSSFCellStyle headerStyle, XSSFCellStyle dataStyle) {
	    XSSFRow headerRow = sheet.getRow(0);
	    if (headerRow == null) headerRow = sheet.createRow(0);
	    writeCell(headerRow, col, header, headerStyle);
	    writeCell(headerRow, col + 1, "Key", headerStyle);
	    int r = 1;
	    for (String[] pair : rows) {
	        XSSFRow row = sheet.getRow(r);
	        if (row == null) row = sheet.createRow(r);
	        writeCell(row, col, pair[0], dataStyle);
	        writeCell(row, col + 1, pair[1], dataStyle);
	        r++;
	    }
	    sheet.setColumnWidth(col, 24 * 256);
	    sheet.setColumnWidth(col + 1, 24 * 256);
	    return col + 3;
	}

	private String lookupRange(XSSFSheet sheet, int col, int rowCount) {
	    String a = CellReference.convertNumToColString(col);
	    String b = CellReference.convertNumToColString(col + 1);
	    return "'" + sheet.getSheetName() + "'!$" + a + "$2:$" + b + "$" + (Math.max(rowCount, 1) + 1);
	}

	private String excelKey(String ref) {
	    // same result as sanitizeKey(): space, "/", ".", "-" and "&" become "_"
	    String expr = ref;
	    for (String ch : new String[]{" ", "/", ".", "-", "&"}) {
	        expr = "SUBSTITUTE(" + expr + ",\"" + ch + "\",\"_\")";
	    }
	    return expr;
	}

	private void addDeptDropdown(XSSFWorkbook workbook, String sheetName, int targetCol, int orgCol, int firstDataRow) {
	    XSSFSheet sheet = workbook.getSheet(sheetName);
	    if (sheet == null) return;
	    String orgRef = "$" + CellReference.convertNumToColString(orgCol) + (firstDataRow + 1);
	    String formula = "INDIRECT(\"DEPT_\"&" + excelKey(orgRef) + ")";
	    applyDropdown(sheet, formula, targetCol, targetCol, firstDataRow, 500);
	}

	private void addOfficialDropdown(XSSFWorkbook workbook, String sheetName, int targetCol, int orgCol, int deptCol, int firstDataRow) {
	    XSSFSheet sheet = workbook.getSheet(sheetName);
	    if (sheet == null) return;
	    String orgRef = "$" + CellReference.convertNumToColString(orgCol) + (firstDataRow + 1);
	    String deptRef = "$" + CellReference.convertNumToColString(deptCol) + (firstDataRow + 1);
	    String formula = "INDIRECT(\"OFF_\"&" + excelKey(orgRef) + "&\"_\"&" + excelKey(deptRef) + ")";
	    applyDropdown(sheet, formula, targetCol, targetCol, firstDataRow, 500);
	}

	private int writeReferenceColumn(XSSFSheet sheet, int col, String header, List<String> values,
	        XSSFCellStyle headerStyle, XSSFCellStyle dataStyle) {
	    XSSFRow headerRow = sheet.getRow(0);
	    if (headerRow == null) headerRow = sheet.createRow(0);
	    Cell headerCell = headerRow.createCell(col);
	    headerCell.setCellValue(header);
	    headerCell.setCellStyle(headerStyle);

	    if (values != null) {
	        for (int r = 0; r < values.size(); r++) {
	            XSSFRow row = sheet.getRow(r + 1);
	            if (row == null) row = sheet.createRow(r + 1);
	            Cell dataCell = row.createCell(col);
	            dataCell.setCellValue(values.get(r) == null ? "" : values.get(r));
	            dataCell.setCellStyle(dataStyle);
	        }
	    }
	    sheet.setColumnWidth(col, 28 * 256);
	    sheet.setColumnWidth(col + 1, 8 * 256);
	    return col + 2;
	}

	/** Writes one ParentKey|ChildValue block, registers a named range per parent key slice. */
	private int writeParentGroupedField(XSSFWorkbook workbook, XSSFSheet sheet, int col,
	        String parentLabel, String childLabel, String namePrefix,
	        Map<String, LinkedHashSet<String>> valuesByParent,
	        XSSFCellStyle headerStyle, XSSFCellStyle dataStyle) {
	    return writeParentGroupedField(workbook, sheet, col, parentLabel, childLabel, namePrefix,
	            valuesByParent, null, headerStyle, dataStyle);
	}

	private int writeParentGroupedField(XSSFWorkbook workbook, XSSFSheet sheet, int col,
	        String parentLabel, String childLabel, String namePrefix,
	        Map<String, LinkedHashSet<String>> valuesByParent,
	        Map<String, String> displayByParent,
	        XSSFCellStyle headerStyle, XSSFCellStyle dataStyle) {

	    XSSFRow headerRow = sheet.getRow(0);
	    if (headerRow == null) headerRow = sheet.createRow(0);
	    writeCell(headerRow, col, parentLabel, headerStyle);
	    writeCell(headerRow, col + 1, childLabel, headerStyle);

	    int r = 1;
	    for (Map.Entry<String, LinkedHashSet<String>> entry : valuesByParent.entrySet()) {
	        String parentKey = entry.getKey();
	        String shownParent = (displayByParent != null && displayByParent.containsKey(parentKey))
	                ? displayByParent.get(parentKey) : parentKey;
	        int startRow = r;
	        for (String value : entry.getValue()) {
	            XSSFRow row = sheet.getRow(r);
	            if (row == null) row = sheet.createRow(r);
	            writeCell(row, col, shownParent, dataStyle);
	            writeCell(row, col + 1, value, dataStyle);
	            r++;
	        }
	        int endRow = r - 1;
	        if (endRow >= startRow) {
	            registerNamedRange(workbook, sheet, namePrefix, parentKey, col + 1, startRow, endRow);
	        }
	    }

	    sheet.setColumnWidth(col, 22 * 256);
	    sheet.setColumnWidth(col + 1, 26 * 256);
	    sheet.setColumnWidth(col + 2, 8 * 256);
	    return col + 3;
	}

	private void registerNamedRange(XSSFWorkbook workbook, XSSFSheet sheet, String namePrefix, String parentKey,
	        int dataColIndex, int startRowIdx, int endRowIdx) {
	    // NOTE: assumes parentKey values (Project IDs, Structure IDs, Organisation names,
	    // Department codes) contain only letters/digits/underscore. If any contain spaces
	    // or special characters, the INDIRECT formula on the target sheet will fail to
	    // resolve — this must be re-checked against your real data before go-live.
	    String safeParentKey = parentKey.replaceAll("[^A-Za-z0-9_]", "_");
	    String rangeName = namePrefix + "_" + safeParentKey;

	    String colLetter = CellReference.convertNumToColString(dataColIndex);
	    int excelStartRow = startRowIdx + 1;
	    int excelEndRow = endRowIdx + 1;
	    String formula = "'" + sheet.getSheetName() + "'!$" + colLetter + "$" + excelStartRow + ":$" + colLetter + "$" + excelEndRow;

	    org.apache.poi.ss.usermodel.Name existing = workbook.getName(rangeName);
	    if (existing != null) workbook.removeName(existing);

	    org.apache.poi.ss.usermodel.Name name = workbook.createName();
	    name.setNameName(rangeName);
	    name.setRefersToFormula(formula);
	}

	private void writeCell(XSSFRow row, int col, String value, XSSFCellStyle style) {
	    Cell cell = row.createCell(col);
	    cell.setCellValue(value == null ? "" : value);
	    cell.setCellStyle(style);
	}

	private void addFlatDropdown(XSSFWorkbook workbook, XSSFSheet refSheet, String targetSheetName,
	        int refColIndex, int valueCount, int targetColIndex, int firstDataRow) {
	    XSSFSheet targetSheet = workbook.getSheet(targetSheetName);
	    if (targetSheet == null || valueCount == 0 || targetColIndex < 0) return;
	    String colLetter = CellReference.convertNumToColString(refColIndex);
	    String formula = "'" + refSheet.getSheetName() + "'!$" + colLetter + "$2:$" + colLetter + "$" + (valueCount + 1);
	    applyDropdown(targetSheet, formula, targetColIndex, targetColIndex, firstDataRow, 500);
	}

	private void addCascadingDropdown(XSSFWorkbook workbook, String targetSheetName, int targetColIndex,
	        String namePrefix, int parentColIndex, int firstDataRow, boolean parentIsComposite) {
	    XSSFSheet targetSheet = workbook.getSheet(targetSheetName);
	    if (targetSheet == null) return;
	    String parentColLetter = CellReference.convertNumToColString(parentColIndex);
	    String parentCellRef = "$" + parentColLetter + (firstDataRow + 1);

	    String keyExpr;
	    if (parentIsComposite) {
	        // If the cell has " - Name" appended, take only the part before it.
	        // If there's no " - " (e.g. blank or plain id), fall back to the raw cell value.
	        keyExpr = "IF(ISNUMBER(FIND(\" - \"," + parentCellRef + "))," +
	                  "LEFT(" + parentCellRef + ",FIND(\" - \"," + parentCellRef + ")-1)," +
	                  parentCellRef + ")";
	    } else {
	        keyExpr = parentCellRef;
	    }

	    String formula = "INDIRECT(\"" + namePrefix + "_\"&" + keyExpr + ")";
	    applyDropdown(targetSheet, formula, targetColIndex, targetColIndex, firstDataRow, 500);
	}


	private void applyDropdown(XSSFSheet sheet, String listFormula, int firstCol, int lastCol, int firstRow, int lastRow) {
	    XSSFDataValidationHelper validationHelper = new XSSFDataValidationHelper(sheet);
	    CellRangeAddressList addressList = new CellRangeAddressList(firstRow, lastRow, firstCol, lastCol);
	    XSSFDataValidationConstraint constraint =
	            (XSSFDataValidationConstraint) validationHelper.createFormulaListConstraint(listFormula);
	    XSSFDataValidation validation = (XSSFDataValidation) validationHelper.createValidation(constraint, addressList);
	    validation.setSuppressDropDownArrow(true);
	    validation.setShowErrorBox(false);
	    sheet.addValidationData(validation);
	}
	
	/** Same sanitization Java applies to named-range keys — call this on any text
	 *  key used to build a named-range prefix from data whose display value
	 *  might contain spaces (Organisation, Department names). */
	private String sanitizeKey(String value) {
	    return value == null ? "" : value.trim().replaceAll("[^A-Za-z0-9_]", "_");
	}

	/** Overload: cascading dropdown where the PARENT column's text also needs
	 *  space-to-underscore sanitization before the INDIRECT lookup (Organisation,
	 *  Department names — clean words, only spaces, safe to SUBSTITUTE). */
	private void addCascadingDropdown(XSSFWorkbook workbook, String targetSheetName, int targetColIndex,
	        String namePrefix, int parentColIndex, int firstDataRow, boolean parentIsComposite, boolean sanitizeParentText) {
	    XSSFSheet targetSheet = workbook.getSheet(targetSheetName);
	    if (targetSheet == null) return;
	    String parentColLetter = CellReference.convertNumToColString(parentColIndex);
	    String parentCellRef = "$" + parentColLetter + (firstDataRow + 1);

	    String keyExpr = sanitizeParentText
	            ? "SUBSTITUTE(" + parentCellRef + ",\" \",\"_\")"
	            : parentCellRef;

	    String formula = "INDIRECT(\"" + namePrefix + "_\"&" + keyExpr + ")";
	    applyDropdown(targetSheet, formula, targetColIndex, targetColIndex, firstDataRow, 500);
	}
	
	private void addStructureDropdown(XSSFWorkbook workbook, String targetSheetName, int targetColIndex,
	        int projectColIndex, int structureTypeColIndex, int firstDataRow) {
	    XSSFSheet targetSheet = workbook.getSheet(targetSheetName);
	    if (targetSheet == null) return;
	    int row = firstDataRow + 1;
	    String projColLetter = CellReference.convertNumToColString(projectColIndex);
	    String typeColLetter = CellReference.convertNumToColString(structureTypeColIndex);
	    String projRef = "$" + projColLetter + row;
	    String typeRef = "$" + typeColLetter + row;

	    String projectIdExpr = "IF(ISNUMBER(FIND(\" - \"," + projRef + ")),LEFT(" + projRef + ",FIND(\" - \"," + projRef + ")-1)," + projRef + ")";
	    String comboExpr = "SUBSTITUTE(" + projectIdExpr + "&\"_\"&" + typeRef + ",\" \",\"_\")";
	    String formula = "INDIRECT(\"STR_\"&" + comboExpr + ")";

	    applyDropdown(targetSheet, formula, targetColIndex, targetColIndex, firstDataRow, 500);
	}	
	
	//--------------------------------------------------------------------------------------------------------------------------------------------------
	
	
@PostMapping(value = "/upload-designs")
	public ResponseEntity<?> uploadDesigns(@RequestParam("designFile") MultipartFile designFile, HttpSession session) {
	    String userId = null;
	    try {
	        User uObj = (User) session.getAttribute("user");
	        userId = uObj.getUserId();
	    } catch (Exception ignore) {}

	    if (designFile == null || designFile.isEmpty()) {
	        return ResponseEntity.badRequest().body(Map.of("error", "No file uploaded"));
	    }

	    try {
	        Map<String, Integer> result = designService.uploadDesignsFromExcel(designFile, userId);
	        String msg = result.get("inserted") + " new design(s) added, " +
	                     result.get("updated") + " design(s) updated, " +
	                     result.get("statusRows") + " status row(s) saved.";

	        // ONE log row per uploaded file, no matter how many designs it contained
	        try {
	            Design logObj = new Design();
	            logObj.setStatus("Success");
	            logObj.setRemarks(msg.length() > 100 ? msg.substring(0, 100) : msg);
	            logObj.setUploaded_by_user_id_fk(userId);
	            logObj.setDesignFile(designFile);
	            designService.saveDesignDataUploadFile(logObj);
	        } catch (Exception logEx) {
	            logEx.printStackTrace();
	        }

	        return ResponseEntity.ok(Map.of("success", msg));
	    } catch (Exception e) {
	        e.printStackTrace();
	        logger.error("uploadDesigns : " + e.getMessage());

	        try {
	            String failMsg = "Something went wrong: " + e.getMessage();
	            Design logObj = new Design();
	            logObj.setStatus("Failed");
	            logObj.setRemarks(failMsg.length() > 100 ? failMsg.substring(0, 100) : failMsg);
	            logObj.setUploaded_by_user_id_fk(userId);
	            logObj.setDesignFile(designFile);
	            designService.saveDesignDataUploadFile(logObj);
	        } catch (Exception logEx) {
	            logEx.printStackTrace();
	        }

	        return ResponseEntity.status(500).body(Map.of("error", "Upload failed: " + e.getMessage()));
	    }
	}

	/*
	 * @PostMapping(value = "/upload-designs") public void
	 * uploadDesigns(@ModelAttribute Design design,RedirectAttributes
	 * attributes,HttpSession session){ //ModelAndView model = new ModelAndView();
	 * String msg = "";String userId = null; try { User uObj = (User)
	 * session.getAttribute("user");
	 * 
	 * userId = uObj.getUserId(); String userName = uObj.getUserName(); String
	 * userDesignation = uObj.getDesignation();
	 * 
	 * design.setCreated_by_user_id_fk(userId); design.setUser_id(userId);
	 * design.setUser_name(userName); design.setDesignation(userDesignation);
	 * //model.setViewName("redirect:/design");
	 * 
	 * 
	 * 
	 * if(!StringUtils.isEmpty(design.getDesignFile())){ MultipartFile multipartFile
	 * = design.getDesignFile(); // Creates a workbook object from the uploaded
	 * excelfile if (multipartFile.getSize() > 0){ XSSFWorkbook workbook = new
	 * XSSFWorkbook(multipartFile.getInputStream()); // Creates a worksheet object
	 * representing the first sheet int sheetsCount = workbook.getNumberOfSheets();
	 * if(sheetsCount > 0) { XSSFSheet designsDrawingsSheet =
	 * workbook.getSheetAt(0);
	 * //System.out.println(uploadFilesSheet.getSheetName()); //header row XSSFRow
	 * headerRow = designsDrawingsSheet.getRow(1);
	 * 
	 * 
	 * 
	 * //checking given file format if(headerRow != null) { List<String> fileFormat
	 * = FileFormatModel.getDesignFileFormat();
	 * 
	 * if(headerRow.getCell(0).getStringCellValue().trim().
	 * equals("Design Sequence Id")) {
	 * 
	 * int noOfColumns = headerRow.getLastCellNum(); if(noOfColumns ==
	 * fileFormat.size()){ for (int i = 0; i < fileFormat.size();i++) {
	 * //System.out.println(headerRow.getCell(i).getStringCellValue().trim());
	 * //if(!fileFormat.get(i).trim().equals(headerRow.getCell(i).getStringCellValue
	 * ().trim())){ String columnName =
	 * headerRow.getCell(i).getStringCellValue().trim();
	 * if(!columnName.equals(fileFormat.get(i).trim()) &&
	 * !columnName.contains(fileFormat.get(i).trim())){
	 * attributes.addFlashAttribute("error",uploadformatError); msg =
	 * uploadformatError; design.setUploaded_by_user_id_fk(userId);
	 * design.setStatus("Fail"); design.setRemarks(msg); boolean flag =
	 * designService.saveDesignDataUploadFile(design); return; } } }else{
	 * attributes.addFlashAttribute("error",uploadformatError); msg =
	 * uploadformatError; design.setUploaded_by_user_id_fk(userId);
	 * design.setStatus("Fail"); design.setRemarks(msg); boolean flag =
	 * designService.saveDesignDataUploadFile(design); return; } } else {
	 * List<String> fileFormatDesign = FileFormatModel.getDesignFirstFileFormat();
	 * int noOfColumns = headerRow.getLastCellNum(); if(noOfColumns ==
	 * fileFormatDesign.size()){ for (int i = 0; i < fileFormatDesign.size();i++) {
	 * //System.out.println(headerRow.getCell(i).getStringCellValue().trim());
	 * //if(!fileFormat.get(i).trim().equals(headerRow.getCell(i).getStringCellValue
	 * ().trim())){ String columnName =
	 * headerRow.getCell(i).getStringCellValue().trim();
	 * if(!columnName.equals(fileFormatDesign.get(i).trim()) &&
	 * !columnName.contains(fileFormatDesign.get(i).trim())){
	 * attributes.addFlashAttribute("error",uploadformatError); msg =
	 * uploadformatError; design.setUploaded_by_user_id_fk(userId);
	 * design.setStatus("Fail"); design.setRemarks(msg); boolean flag =
	 * designService.saveDesignDataUploadFile(design); return; } } }else{
	 * attributes.addFlashAttribute("error",uploadformatError); msg =
	 * uploadformatError; design.setUploaded_by_user_id_fk(userId);
	 * design.setStatus("Fail"); design.setRemarks(msg); boolean flag =
	 * designService.saveDesignDataUploadFile(design); return; }
	 * 
	 * } }else{ attributes.addFlashAttribute("error",uploadformatError); return ; }
	 * // ── UPLOAD WITH VALIDATION ──────────────────────────── int[] result = new
	 * int[3];
	 * 
	 * if
	 * (headerRow.getCell(0).getStringCellValue().trim().equals("Design Sequence Id"
	 * )) { // ← INNER try-catch for uploadDesigns try { result =
	 * uploadDesigns(design, userId, userName); } catch (Exception e) { // shows
	 * exact validation error to user String errorMsg = e.getCause() != null ?
	 * e.getCause().getMessage() : e.getMessage();
	 * attributes.addFlashAttribute("error", errorMsg); msg = errorMsg;
	 * design.setUploaded_by_user_id_fk(userId); design.setStatus("Fail");
	 * design.setRemarks(msg); designService.saveDesignDataUploadFile(design);
	 * return; // ← stop here } } else { // ← INNER try-catch for uploadDesignsFirst
	 * try { result = uploadDesignsFirst(design, userId, userName); } catch
	 * (Exception e) { // shows exact validation error to user String errorMsg =
	 * e.getCause() != null ? e.getCause().getMessage() : e.getMessage();
	 * attributes.addFlashAttribute("error", errorMsg); msg = errorMsg;
	 * design.setUploaded_by_user_id_fk(userId); design.setStatus("Fail");
	 * design.setRemarks(msg); designService.saveDesignDataUploadFile(design);
	 * return; // ← stop here } }
	 * 
	 * if (result != null) { StringBuilder sb = new StringBuilder();
	 * 
	 * if (result[0] > 0) { if
	 * (headerRow.getCell(0).getStringCellValue().trim().equals("Design Sequence Id"
	 * )) { sb.append(result[0]).append(" Designs updated successfully. "); } else {
	 * sb.append(result[0]).append(" Designs added successfully. "); } }
	 * 
	 * if (result[1] > 0) {
	 * sb.append(result[1]).append(" Revisions updated successfully. "); }
	 * 
	 * if (result[2] > 0) {
	 * sb.append(result[2]).append(" Revisions added successfully. "); }
	 * 
	 * msg = sb.toString().trim(); attributes.addFlashAttribute("success", msg);
	 * 
	 * 
	 * FormHistory formHistory = new FormHistory();
	 * formHistory.setCreated_by_user_id_fk(design.getCreated_by_user_id_fk());
	 * formHistory.setUser(design.getDesignation()+" - "+design.getUser_name());
	 * formHistory.setModule_name_fk("Design");
	 * formHistory.setForm_name("Upload Design");
	 * formHistory.setForm_action_type("Upload"); formHistory.setForm_details( msg);
	 * formHistory.setWork(design.getWork_id_fk());
	 * //formHistory.setContract(obj.getContract_id_fk());
	 * 
	 * boolean history_flag = formsHistoryDao.saveFormHistory(formHistory);
	 *//********************************************************************************//*
																							 * }else { attributes.
																							 * addFlashAttribute(
																							 * "success"," No records found."
																							 * ); msg =
																							 * " No records found."; }
																							 * design.
																							 * setUploaded_by_user_id_fk
																							 * (userId);
																							 * design.setStatus(
																							 * "Success");
																							 * design.setRemarks(msg);
																							 * boolean flag =
																							 * designService.
																							 * saveDesignDataUploadFile(
																							 * design); }
																							 * workbook.close(); } }
																							 * else { attributes.
																							 * addFlashAttribute(
																							 * "error",
																							 * "Something went wrong. Please try after some time"
																							 * );
																							 * 
																							 * msg = "No file exists";
																							 * design.
																							 * setUploaded_by_user_id_fk
																							 * (userId);
																							 * design.setStatus("Fail");
																							 * design.setRemarks(msg);
																							 * boolean flag =
																							 * designService.
																							 * saveDesignDataUploadFile(
																							 * design); }
																							 * 
																							 * } catch (Exception e) {
																							 * e.printStackTrace();
																							 * attributes.
																							 * addFlashAttribute(
																							 * "error",
																							 * "Something went wrong. Please try after some time"
																							 * ); logger.
																							 * fatal("updateDataDate() : "
																							 * +e.getMessage());
																							 * 
																							 * msg =
																							 * "Something went wrong. Please try after some time"
																							 * ; design.
																							 * setUploaded_by_user_id_fk
																							 * (userId);
																							 * design.setStatus("Fail");
																							 * design.setRemarks(msg);
																							 * try { boolean flag =
																							 * designService.
																							 * saveDesignDataUploadFile(
																							 * design); } catch
																							 * (Exception e1) {
																							 * attributes.
																							 * addFlashAttribute(
																							 * "error",
																							 * "Something went wrong. Please try after some time"
																							 * ); logger.
																							 * fatal("saveDesignDataUploadFile() : "
																							 * +e.getMessage()); } }
																							 * return; }
																							 * 
																							 * public int[]
																							 * uploadDesigns(Design obj,
																							 * String userId, String
																							 * userName) throws
																							 * Exception {
																							 * 
																							 * int[] result = new
																							 * int[3]; XSSFWorkbook
																							 * workbook = null; try {
																							 * MultipartFile excelfile =
																							 * obj.getDesignFile(); if
																							 * (excelfile == null ||
																							 * excelfile.getSize() == 0)
																							 * { return null; }
																							 * 
																							 * workbook = new
																							 * XSSFWorkbook(excelfile.
																							 * getInputStream()); int
																							 * sheetsCount = workbook.
																							 * getNumberOfSheets(); if
																							 * (sheetsCount <= 0) return
																							 * null;
																							 * 
																							 * XSSFSheet
																							 * designsDrawingsSheet =
																							 * workbook.getSheetAt(0);
																							 * XSSFSheet
																							 * designsRevisionSheet =
																							 * (sheetsCount > 1) ?
																							 * workbook.getSheetAt(1) :
																							 * null;
																							 * 
																							 * DataFormatter formatter =
																							 * new DataFormatter();
																							 * 
																							 * List<Design> designsList
																							 * = new ArrayList<>();
																							 * List<Design>
																							 * designsRevListUpdate =
																							 * new ArrayList<>();
																							 * List<Design>
																							 * designsRevListInsert =
																							 * new ArrayList<>();
																							 * List<Design>
																							 * structureTypeList =
																							 * designService.
																							 * structureList();
																							 * List<Design>
																							 * structureIdList =
																							 * designService.
																							 * getStructureId();
																							 * List<Design>
																							 * drawingTypeList =
																							 * designService.
																							 * drawingTypeList();
																							 * List<Design> stageList =
																							 * designService.getStage();
																							 * List<Design>
																							 * revisionStatusList =
																							 * designService.
																							 * getRevisionStatuses();
																							 * List<Design>
																							 * submissionPurposeList =
																							 * designService.
																							 * getSubmssionpurpose();
																							 * 
																							 * if (designsDrawingsSheet
																							 * != null) { for (int i =
																							 * 2; i <=
																							 * designsDrawingsSheet.
																							 * getLastRowNum(); i++) {
																							 * XSSFRow row =
																							 * designsDrawingsSheet.
																							 * getRow(i); if (row ==
																							 * null) continue;
																							 * 
																							 * Design design = new
																							 * Design(); String val;
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(0)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * )
																							 * design.setDesign_seq_id(
																							 * val);
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(1)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * )
																							 * {design.setContract_id_fk
																							 * (val);
																							 * design.setProject_id_fk(
																							 * val.substring(0, 3));}
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(2)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * ) design.
																							 * setApproving_railway(val)
																							 * ;
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(3)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * ) design.
																							 * setStructure_type_fk(val)
																							 * ;
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(4)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * )
																							 * design.setStructure_id_fk
																							 * (val);
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(5)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * )
																							 * design.setComponent(val);
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(6)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * ) design.
																							 * setConsultant_contract_id_fk
																							 * (val);
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(7)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * ) design.
																							 * setProof_consultant_contract_id_fk
																							 * (val);
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(8)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * )
																							 * design.setThreepvc(val);
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(9)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * ) design.
																							 * setPrepared_by_id_fk(val)
																							 * ;
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(10)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * )
																							 * design.setDrawing_type_fk
																							 * (val);
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(11)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * ) design.
																							 * setApproval_authority_fk(
																							 * val);
																							 * 
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(12)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * ) { val =
																							 * parseToStandardDate(val);
																							 * // ← handles any format
																							 * design.setRequired_date(
																							 * val); }
																							 * 
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(13)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * ) { val =
																							 * parseToStandardDate(val);
																							 * // ← handles any format
																							 * design.setGfc_released(
																							 * val); } val =
																							 * formatter.formatCellValue
																							 * (row.getCell(14)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * )
																							 * design.setDrawing_title(
																							 * val);
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(15)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * ) design.
																							 * setContractor_drawing_no(
																							 * val);
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(16)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * )
																							 * design.setMrvc_drawing_no
																							 * (val);
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(17)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * ) design.
																							 * setDivision_drawing_no(
																							 * val);
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(18)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * )
																							 * design.setHq_drawing_no(
																							 * val);
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(19)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * )
																							 * design.setStage_fk(val);
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(20)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * ) design.setSubmitted_by(
																							 * val);
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(21)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * ) design.setSubmitted_to(
																							 * val);
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(22)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * ) design.
																							 * setSubmission_purpose(val
																							 * );
																							 * 
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(23)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * ) {
																							 * design.setSubmitted_date(
																							 * parseToStandardDate(val))
																							 * ; }
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(24)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * ) design.setRemarks(val);
																							 * 
																							 * String error =
																							 * validateDesignRow(design,
																							 * i, structureTypeList,
																							 * structureIdList,
																							 * drawingTypeList,
																							 * stageList,
																							 * submissionPurposeList);
																							 * if (error != null) {
																							 * throw new
																							 * Exception(error); }
																							 * design.setGfc_released(
																							 * DateParser.parse(design.
																							 * getGfc_released()));
																							 * design.setSubmitted_date(
																							 * DateParser.parse(design.
																							 * getSubmitted_date()));
																							 * design.setRequired_date(
																							 * DateParser.parse(design.
																							 * getRequired_date()));
																							 * 
																							 * 
																							 * if
																							 * (!design.checkNullOrEmpty
																							 * ()) {
																							 * designsList.add(design);
																							 * } } }
																							 * 
																							 * if (designsRevisionSheet
																							 * != null) { for (int i1 =
																							 * 1; i1 <=
																							 * designsRevisionSheet.
																							 * getLastRowNum(); i1++) {
																							 * boolean update = false;
																							 * 
																							 * XSSFRow row1 =
																							 * designsRevisionSheet.
																							 * getRow(i1); if (row1 ==
																							 * null) continue;
																							 * 
																							 * String seqKey =
																							 * formatter.formatCellValue
																							 * (row1.getCell(0)).trim();
																							 * if (!StringUtils.hasText(
																							 * seqKey)) continue;
																							 * 
																							 * Design rev = new
																							 * Design();
																							 * rev.setDesign_seq_id(
																							 * seqKey);
																							 * 
																							 * String tmp =
																							 * formatter.formatCellValue
																							 * (row1.getCell(1)).trim();
																							 * if
																							 * (StringUtils.hasText(tmp)
																							 * ) rev.setRevision(tmp);
																							 * 
																							 * tmp =
																							 * formatter.formatCellValue
																							 * (row1.getCell(2)).trim();
																							 * if
																							 * (StringUtils.hasText(tmp)
																							 * ) rev.setDrawing_no(tmp);
																							 * 
																							 * tmp =
																							 * formatter.formatCellValue
																							 * (row1.getCell(3)).trim();
																							 * if
																							 * (StringUtils.hasText(tmp)
																							 * ) rev.
																							 * setCorrespondence_letter_no
																							 * (tmp);
																							 * 
																							 * 
																							 * tmp =
																							 * formatter.formatCellValue
																							 * (row1.getCell(4)).trim();
																							 * if
																							 * (StringUtils.hasText(tmp)
																							 * ) { rev.setRevision_date(
																							 * parseToStandardDate(tmp))
																							 * ; } tmp =
																							 * formatter.formatCellValue
																							 * (row1.getCell(5)).trim();
																							 * if
																							 * (StringUtils.hasText(tmp)
																							 * ) rev.setRevision_status(
																							 * tmp);
																							 * 
																							 * tmp =
																							 * formatter.formatCellValue
																							 * (row1.getCell(6)).trim();
																							 * if
																							 * (StringUtils.hasText(tmp)
																							 * ) rev.setRemarks(tmp);
																							 * 
																							 * String revError =
																							 * validateRevisionRow(rev,
																							 * i1, revisionStatusList);
																							 * if (revError != null) {
																							 * throw new
																							 * Exception(revError); // ←
																							 * stops at first error }
																							 * 
																							 * 
																							 * if
																							 * (StringUtils.hasText(rev.
																							 * getDesign_seq_id()) &&
																							 * StringUtils.hasText(rev.
																							 * getRevision())) {
																							 * RevisionCheckDTO dto =
																							 * designService.
																							 * revisionCheckUpdateOrInsert(
																							 * rev.getDesign_seq_id(),
																							 * rev.getRevision() );
																							 * 
																							 * if (dto != null &&
																							 * StringUtils.hasText(dto.
																							 * getDesignIdFk()) &&
																							 * StringUtils.hasText(dto.
																							 * getRevision())) { update
																							 * = true; }
																							 * rev.setDesign_id_fk(dto.
																							 * getDesignIdFk());
																							 * 
																							 * }
																							 * 
																							 * if(update) {
																							 * designsRevListUpdate.add(
																							 * rev); } else {
																							 * designsRevListInsert.add(
																							 * rev); } } }
																							 * 
																							 * boolean isServiceNeeded =
																							 * !designsList.isEmpty() ||
																							 * !designsRevListUpdate.
																							 * isEmpty() ||
																							 * !designsRevListInsert.
																							 * isEmpty();
																							 * 
																							 * if (isServiceNeeded) {
																							 * result = designService.
																							 * uploadDesignsNew(List(
																							 * designsList));
																							 * 
																							 * }else { result = null; }
																							 * 
																							 * } catch (Exception e) {
																							 * e.printStackTrace();
																							 * logger.
																							 * error("uploadDesigns() : "
																							 * + e.getMessage(), e);
																							 * throw new Exception(e); }
																							 * finally { try { if
																							 * (workbook != null)
																							 * workbook.close(); } catch
																							 * (IOException ex) {
																							 * logger.
																							 * error("Error closing workbook: "
																							 * + ex.getMessage(), ex); }
																							 * } return result; }
																							 * 
																							 * 
																							 * public int[]
																							 * uploadDesignsFirst(Design
																							 * obj, String userId,
																							 * String userName) throws
																							 * Exception {
																							 * 
																							 * int[] result = new
																							 * int[3]; XSSFWorkbook
																							 * workbook = null; try {
																							 * MultipartFile excelfile =
																							 * obj.getDesignFile(); if
																							 * (excelfile == null ||
																							 * excelfile.getSize() == 0)
																							 * { return null; }
																							 * 
																							 * 
																							 * workbook = new
																							 * XSSFWorkbook(excelfile.
																							 * getInputStream()); int
																							 * sheetsCount = workbook.
																							 * getNumberOfSheets(); if
																							 * (sheetsCount <= 0) return
																							 * null;
																							 * 
																							 * XSSFSheet
																							 * designsDrawingsSheet =
																							 * workbook.getSheetAt(0);
																							 * XSSFSheet
																							 * designsRevisionSheet =
																							 * (sheetsCount > 1) ?
																							 * workbook.getSheetAt(1) :
																							 * null;
																							 * 
																							 * DataFormatter formatter =
																							 * new DataFormatter();
																							 * List<Design> designsList
																							 * = new ArrayList<>();
																							 * List<Design>
																							 * designsRevListUpdate =
																							 * new ArrayList<>();
																							 * List<Design>
																							 * designsRevListInsert =
																							 * new ArrayList<>();
																							 * List<Design>
																							 * structureTypeList =
																							 * designService.
																							 * structureList();
																							 * List<Design>
																							 * structureIdList =
																							 * designService.
																							 * getStructureId();
																							 * List<Design>
																							 * drawingTypeList =
																							 * designService.
																							 * drawingTypeList();
																							 * List<Design> stageList =
																							 * designService.getStage();
																							 * List<Design>
																							 * revisionStatusList =
																							 * designService.
																							 * getRevisionStatuses();
																							 * //List<Design>
																							 * submissionPurposeList =
																							 * designService.
																							 * getSubmissionPurposes();
																							 * 
																							 * 
																							 * if (designsDrawingsSheet
																							 * != null) { for (int i =
																							 * 2; i <=
																							 * designsDrawingsSheet.
																							 * getLastRowNum(); i++) {
																							 * XSSFRow row =
																							 * designsDrawingsSheet.
																							 * getRow(i); if (row ==
																							 * null) continue;
																							 * 
																							 * Design design = new
																							 * Design(); String val;
																							 * 
																							 * 
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(0)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * )
																							 * {design.setContract_id_fk
																							 * (val);
																							 * design.setProject_id_fk(
																							 * val.substring(0, 3));}
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(1)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * ) design.
																							 * setApproving_railway(val)
																							 * ;
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(2)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * ) design.
																							 * setStructure_type_fk(val)
																							 * ;
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(3)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * )
																							 * design.setStructure_id_fk
																							 * (val);
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(4)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * )
																							 * design.setComponent(val);
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(5)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * ) design.
																							 * setConsultant_contract_id_fk
																							 * (val);
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(6)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * ) design.
																							 * setProof_consultant_contract_id_fk
																							 * (val);
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(7)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * )
																							 * design.setThreepvc(val);
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(8)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * ) design.
																							 * setPrepared_by_id_fk(val)
																							 * ;
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(9)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * )
																							 * design.setDrawing_type_fk
																							 * (val);
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(10)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * ) design.
																							 * setApproval_authority_fk(
																							 * val);
																							 * 
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(11)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * ) { val =
																							 * parseToStandardDate(val);
																							 * // ← handles any format
																							 * design.setRequired_date(
																							 * val); }
																							 * 
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(12)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * ) { val =
																							 * parseToStandardDate(val);
																							 * // ← handles any format
																							 * design.setGfc_released(
																							 * val); }
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(13)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * )
																							 * design.setDrawing_title(
																							 * val);
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(14)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * ) design.
																							 * setContractor_drawing_no(
																							 * val);
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(15)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * )
																							 * design.setMrvc_drawing_no
																							 * (val);
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(16)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * ) design.
																							 * setDivision_drawing_no(
																							 * val);
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(17)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * )
																							 * design.setHq_drawing_no(
																							 * val);
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(18)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * )
																							 * design.setStage_fk(val);
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(19)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * ) design.setSubmitted_by(
																							 * val);
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(20)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * ) design.setSubmitted_to(
																							 * val);
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(21)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * ) design.
																							 * setSubmission_purpose(val
																							 * );
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(22)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * ) {
																							 * design.setSubmitted_date(
																							 * parseToStandardDate(val))
																							 * ; }
																							 * 
																							 * val =
																							 * formatter.formatCellValue
																							 * (row.getCell(23)).trim();
																							 * if
																							 * (StringUtils.hasText(val)
																							 * ) design.setRemarks(val);
																							 * 
																							 * String error =
																							 * validateDesignRow(design,
																							 * i, structureTypeList,
																							 * structureIdList,
																							 * drawingTypeList,
																							 * stageList); if (error !=
																							 * null) { throw new
																							 * Exception(error); // ←
																							 * stops at first error }
																							 * 
																							 * design.setGfc_released(
																							 * DateParser.parse(design.
																							 * getGfc_released()));
																							 * design.setSubmitted_date(
																							 * DateParser.parse(design.
																							 * getSubmitted_date()));
																							 * design.setRequired_date(
																							 * DateParser.parse(design.
																							 * getRequired_date()));
																							 * 
																							 * 
																							 * if
																							 * (!design.checkNullOrEmpty
																							 * ()) {
																							 * designsList.add(design);
																							 * } } }
																							 * 
																							 * if (designsRevisionSheet
																							 * != null) { for (int i1 =
																							 * 1; i1 <=
																							 * designsRevisionSheet.
																							 * getLastRowNum(); i1++) {
																							 * boolean update = false;
																							 * 
																							 * XSSFRow row1 =
																							 * designsRevisionSheet.
																							 * getRow(i1); if (row1 ==
																							 * null) continue;
																							 * 
																							 * String seqKey =
																							 * formatter.formatCellValue
																							 * (row1.getCell(0)).trim();
																							 * if (!StringUtils.hasText(
																							 * seqKey)) continue;
																							 * 
																							 * Design rev = new
																							 * Design();
																							 * rev.setDesign_seq_id(
																							 * seqKey);
																							 * 
																							 * String tmp =
																							 * formatter.formatCellValue
																							 * (row1.getCell(1)).trim();
																							 * if
																							 * (StringUtils.hasText(tmp)
																							 * ) rev.setRevision(tmp);
																							 * 
																							 * tmp =
																							 * formatter.formatCellValue
																							 * (row1.getCell(2)).trim();
																							 * if
																							 * (StringUtils.hasText(tmp)
																							 * ) rev.setDrawing_no(tmp);
																							 * 
																							 * tmp =
																							 * formatter.formatCellValue
																							 * (row1.getCell(3)).trim();
																							 * if
																							 * (StringUtils.hasText(tmp)
																							 * ) rev.
																							 * setCorrespondence_letter_no
																							 * (tmp);
																							 * 
																							 * tmp =
																							 * formatter.formatCellValue
																							 * (row1.getCell(4)).trim();
																							 * if
																							 * (StringUtils.hasText(tmp)
																							 * ) { rev.setRevision_date(
																							 * parseToStandardDate(tmp))
																							 * ; }
																							 * 
																							 * tmp =
																							 * formatter.formatCellValue
																							 * (row1.getCell(5)).trim();
																							 * if
																							 * (StringUtils.hasText(tmp)
																							 * ) rev.setRevision_status(
																							 * tmp);
																							 * 
																							 * tmp =
																							 * formatter.formatCellValue
																							 * (row1.getCell(6)).trim();
																							 * if
																							 * (StringUtils.hasText(tmp)
																							 * ) rev.setRemarks(tmp);
																							 * 
																							 * String revError =
																							 * validateRevisionRow(rev,
																							 * i1, revisionStatusList);
																							 * if (revError != null) {
																							 * throw new
																							 * Exception(revError); // ←
																							 * stops at first error } if
																							 * (StringUtils.hasText(rev.
																							 * getDesign_seq_id()) &&
																							 * StringUtils.hasText(rev.
																							 * getRevision())) {
																							 * 
																							 * 
																							 * RevisionCheckDTO dto =
																							 * designService.
																							 * revisionCheckUpdateOrInsert(
																							 * rev.getDesign_seq_id(),
																							 * rev.getRevision() );
																							 * 
																							 * if (dto != null &&
																							 * StringUtils.hasText(dto.
																							 * getDesignIdFk()) &&
																							 * StringUtils.hasText(dto.
																							 * getRevision())) { update
																							 * = true; }
																							 * rev.setDesign_id_fk(dto.
																							 * getDesignIdFk());
																							 * 
																							 * } if(update) {
																							 * designsRevListUpdate.add(
																							 * rev); } else {
																							 * designsRevListInsert.add(
																							 * rev); } } }
																							 * 
																							 * boolean isServiceNeeded =
																							 * !designsList.isEmpty() ||
																							 * !designsRevListUpdate.
																							 * isEmpty() ||
																							 * !designsRevListInsert.
																							 * isEmpty();
																							 * 
																							 * if (isServiceNeeded) {
																							 * result = designService.
																							 * uploadDesignsNew(
																							 * designsList);
																							 * 
																							 * }else { result = null; }
																							 * 
																							 * } catch (Exception e) {
																							 * e.printStackTrace();
																							 * logger.
																							 * error("uploadDesigns() : "
																							 * + e.getMessage(), e);
																							 * throw new Exception(e); }
																							 * finally { try { if
																							 * (workbook != null)
																							 * workbook.close(); } catch
																							 * (IOException ex) {
																							 * logger.
																							 * error("Error closing workbook: "
																							 * + ex.getMessage(), ex); }
																							 * } return result; }
																							 * 
																							 * private String
																							 * validateDesignRow(Design
																							 * design, int rowNum,
																							 * List<Design>
																							 * structureTypeList,
																							 * List<Design>
																							 * structureIdList,
																							 * List<Design>
																							 * drawingTypeList,
																							 * List<Design>
																							 * stageList,List<Design>
																							 * submissionPurposeList) {
																							 * 
																							 * // // 1. Contract ID -
																							 * required + must exist in
																							 * DB // if
																							 * (!StringUtils.hasText(
																							 * design.getContract_id_fk(
																							 * ))) { // return
																							 * "Sheet 1, Row " + rowNum
																							 * +
																							 * ": Contract ID is required"
																							 * ; // } // try { //
																							 * boolean contractExists =
																							 * designService.
																							 * checkContractExists(
																							 * design.getContract_id_fk(
																							 * )); // if
																							 * (!contractExists) { //
																							 * return "Sheet 1, Row " +
																							 * rowNum +
																							 * ": Contract ID '" +
																							 * design.getContract_id_fk(
																							 * ) + "' not found in DB";
																							 * // } // } catch
																							 * (Exception e) { // return
																							 * "Sheet 1, Row " + rowNum
																							 * +
																							 * ": Error checking Contract ID '"
																							 * +
																							 * design.getContract_id_fk(
																							 * ) + "'"; // }
																							 * 
																							 * // 2. Approving Railway -
																							 * required + reference
																							 * check if
																							 * (!StringUtils.hasText(
																							 * design.
																							 * getApproving_railway()))
																							 * { return "Sheet 1, Row "
																							 * + rowNum +
																							 * ": Approving Railway is required"
																							 * ; } // 3. Structure Type
																							 * - required + reference
																							 * check if
																							 * (!StringUtils.hasText(
																							 * design.
																							 * getStructure_type_fk()))
																							 * { return "Sheet 1, Row "
																							 * + rowNum +
																							 * ": Structure Type is required"
																							 * ; } boolean
																							 * structureTypeExists =
																							 * structureTypeList.stream(
																							 * ) .anyMatch(s ->
																							 * s.getStructure_type_fk()
																							 * != null &&
																							 * s.getStructure_type_fk().
																							 * equalsIgnoreCase(design.
																							 * getStructure_type_fk().
																							 * trim())); if
																							 * (!structureTypeExists) {
																							 * return "Sheet 1, Row " +
																							 * rowNum +
																							 * ": Structure Type '" +
																							 * design.
																							 * getStructure_type_fk() +
																							 * "' not found. Please check the reference sheet"
																							 * ; }
																							 * 
																							 * // 4. Structure ID -
																							 * required + reference
																							 * check if
																							 * (!StringUtils.hasText(
																							 * design.getStructure_id_fk
																							 * ())) { return
																							 * "Sheet 1, Row " + rowNum
																							 * +
																							 * ": Structure is required"
																							 * ; } boolean
																							 * structureIdExists =
																							 * structureIdList.stream()
																							 * .anyMatch(s ->
																							 * s.getStructure() != null
																							 * && s.getStructure().
																							 * equalsIgnoreCase(design.
																							 * getStructure_id_fk().trim
																							 * ())); if
																							 * (!structureIdExists) {
																							 * return "Sheet 1, Row " +
																							 * rowNum + ": Structure '"
																							 * +
																							 * design.getStructure_id_fk
																							 * () +
																							 * "' not found. Please check the reference sheet"
																							 * ; }
																							 * 
																							 * // 5. Drawing Type -
																							 * required + reference
																							 * check if
																							 * (!StringUtils.hasText(
																							 * design.getDrawing_type_fk
																							 * ())) { return
																							 * "Sheet 1, Row " + rowNum
																							 * +
																							 * ": Drawing Type is required"
																							 * ; } boolean
																							 * drawingTypeExists =
																							 * drawingTypeList.stream()
																							 * .anyMatch(d ->
																							 * d.getDrawing_type_fk() !=
																							 * null &&
																							 * d.getDrawing_type_fk().
																							 * equalsIgnoreCase(design.
																							 * getDrawing_type_fk().trim
																							 * ())); if
																							 * (!drawingTypeExists) {
																							 * return "Sheet 1, Row " +
																							 * rowNum +
																							 * ": Drawing Type '" +
																							 * design.getDrawing_type_fk
																							 * () +
																							 * "' not found. Please check the reference sheet"
																							 * ; }
																							 * 
																							 * // 6. Drawing Title -
																							 * required if
																							 * (!StringUtils.hasText(
																							 * design.getDrawing_title()
																							 * )) { return
																							 * "Sheet 1, Row " + rowNum
																							 * +
																							 * ": Drawing Title is required"
																							 * ; }
																							 * 
																							 * // 7. Stage - reference
																							 * check (optional) if
																							 * (StringUtils.hasText(
																							 * design.getStage_fk())) {
																							 * boolean stageExists =
																							 * stageList.stream()
																							 * .anyMatch(s ->
																							 * s.getStage_fk() != null
																							 * && s.getStage_fk().
																							 * equalsIgnoreCase(design.
																							 * getStage_fk().trim()));
																							 * if (!stageExists) {
																							 * return "Sheet 1, Row " +
																							 * rowNum + ": Stage '" +
																							 * design.getStage_fk() +
																							 * "' not found. Please check the reference sheet"
																							 * ; } }
																							 * 
																							 * // 8. Required Date -
																							 * validate format if
																							 * (StringUtils.hasText(
																							 * design.getRequired_date()
																							 * )) { if
																							 * (!isValidDate(design.
																							 * getRequired_date())) {
																							 * return "Sheet 1, Row " +
																							 * rowNum +
																							 * ": Required Date '" +
																							 * design.getRequired_date()
																							 * +
																							 * "' is invalid.Please enter a valid date (e.g. dd-mm-yyyy or dd/mm/yyyy)"
																							 * ; } }
																							 * 
																							 * // 9. GFC Released Date -
																							 * validate format if
																							 * (StringUtils.hasText(
																							 * design.getGfc_released())
																							 * ) { if
																							 * (!isValidDate(design.
																							 * getGfc_released())) {
																							 * return "Sheet 1, Row " +
																							 * rowNum +
																							 * ": GFC Released Date '" +
																							 * design.getGfc_released()
																							 * +
																							 * "' is invalid.Please enter a valid date (e.g. dd-mm-yyyy or dd/mm/yyyy)"
																							 * ; } }
																							 * 
																							 * // 10. Submitted Date -
																							 * validate format if
																							 * (StringUtils.hasText(
																							 * design.getSubmitted_date(
																							 * ))) { if
																							 * (!isValidDate(design.
																							 * getSubmitted_date())) {
																							 * return "Sheet 1, Row " +
																							 * rowNum +
																							 * ": Submitted Date '" +
																							 * design.getSubmitted_date(
																							 * ) +
																							 * "' is invalid. Please enter a valid date (e.g. dd-mm-yyyy or dd/mm/yyyy)"
																							 * ; } } if
																							 * (StringUtils.hasText(
																							 * design.
																							 * getSubmission_purpose()))
																							 * { boolean valid =
																							 * submissionPurposeList.
																							 * stream() .anyMatch(sp ->
																							 * sp.getSubmission_purpose(
																							 * ).trim()
																							 * .equalsIgnoreCase(design.
																							 * getSubmission_purpose().
																							 * trim())); if (!valid) {
																							 * String validValues =
																							 * submissionPurposeList.
																							 * stream() .map(Design::
																							 * getSubmission_purpose)
																							 * .collect(Collectors.
																							 * joining(", ")); return
																							 * "Row " + rowNum +
																							 * ": Invalid Submission Purpose '"
																							 * + design.
																							 * getSubmission_purpose() +
																							 * "'. Valid values: " +
																							 * validValues; } } return
																							 * null; // no error ✅ }
																							 * private String
																							 * validateRevisionRow(
																							 * Design rev, int rowNum,
																							 * List<Design>
																							 * revisionStatusList) {
																							 * 
																							 * // // 1. Design Seq ID -
																							 * required + must exist in
																							 * DB // if
																							 * (!StringUtils.hasText(rev
																							 * .getDesign_seq_id())) {
																							 * // return "Sheet 2, Row "
																							 * + rowNum +
																							 * ": Design Seq ID is required"
																							 * ; // } // try { //
																							 * boolean seqExists =
																							 * designService.
																							 * checkDesignSeqIdExists(
																							 * rev.getDesign_seq_id());
																							 * // if (!seqExists) { //
																							 * return "Sheet 2, Row " +
																							 * rowNum +
																							 * ": Design Seq ID '" +
																							 * rev.getDesign_seq_id() +
																							 * "' not found in DB"; // }
																							 * // } catch (Exception e)
																							 * { // return
																							 * "Sheet 2, Row " + rowNum
																							 * +
																							 * ": Error checking Design Seq ID '"
																							 * + rev.getDesign_seq_id()
																							 * + "'"; // }
																							 * 
																							 * // // 2. Revision -
																							 * required // if
																							 * (!StringUtils.hasText(rev
																							 * .getRevision())) { //
																							 * return "Sheet 2, Row " +
																							 * rowNum +
																							 * ": Revision is required";
																							 * // }
																							 * 
																							 * // 3. Revision Status -
																							 * required + reference
																							 * check // if
																							 * (!StringUtils.hasText(rev
																							 * .getRevision_status())) {
																							 * // return "Sheet 2, Row "
																							 * + rowNum +
																							 * ": Revision Status is required"
																							 * ; // } boolean
																							 * statusExists =
																							 * revisionStatusList.stream
																							 * () .anyMatch(s ->
																							 * s.getRevision_status() !=
																							 * null &&
																							 * s.getRevision_status().
																							 * equalsIgnoreCase(rev.
																							 * getRevision_status().trim
																							 * ())); if (!statusExists)
																							 * { return "Sheet 2, Row "
																							 * + rowNum +
																							 * ": Revision Status '" +
																							 * rev.getRevision_status()
																							 * +
																							 * "' not found. Please check the reference sheet"
																							 * ; }
																							 * 
																							 * // 4. Revision Date -
																							 * validate format if
																							 * (StringUtils.hasText(rev.
																							 * getRevision_date())) { if
																							 * (!isValidDate(rev.
																							 * getRevision_date())) {
																							 * return "Sheet 2, Row " +
																							 * rowNum +
																							 * ": Revision Date '" +
																							 * rev.getRevision_date() +
																							 * "' is invalid. Expected: MM/dd/yyyy or yyyy-MM-dd"
																							 * ; } }
																							 * 
																							 * return null; // no error
																							 * ✅ }
																							 */

	private boolean isValidDate(String dateStr) {
		if (!StringUtils.hasText(dateStr))
			return true;

		String[] formats = { "M/dd/yy", "MM/dd/yy", "MM/dd/yyyy", "M/dd/yyyy", "dd/MM/yyyy", "dd-MM-yyyy", "yyyy-MM-dd",
				"dd-MMM-yyyy", "dd/MMM/yyyy", "d/MM/yyyy", "d-MM-yyyy" };

		for (String format : formats) {
			try {
				SimpleDateFormat sdf = new SimpleDateFormat(format);
				sdf.setLenient(false);
				sdf.parse(dateStr.trim());
				return true; // valid date ✅
			} catch (ParseException e) {
				// try next format
			}
		}
		return false; // no format matched ❌
	}

	private String parseToStandardDate(String dateStr) {
		if (!StringUtils.hasText(dateStr))
			return dateStr;

		String[] formats = { "M/dd/yy", "MM/dd/yy", "MM/dd/yyyy", "M/dd/yyyy", "dd/MM/yyyy", "dd-MM-yyyy", "yyyy-MM-dd",
				"dd-MMM-yyyy", "dd/MMM/yyyy", "d/MM/yyyy", "d-MM-yyyy" };

		for (String format : formats) {
			try {
				SimpleDateFormat sdf = new SimpleDateFormat(format);
				sdf.setLenient(false);
				Date date = sdf.parse(dateStr.trim());
				// convert to standard yyyy-MM-dd
				return new SimpleDateFormat("yyyy-MM-dd").format(date);
			} catch (ParseException e) {
				// try next format
			}
		}

		return dateStr;
	}
	
	@GetMapping(value = "/ajax/getSubmitterEmail")
	public ResponseEntity<Map<String, Object>> getSubmitterEmail(@RequestParam("designId") String designId) {
		try {
			String email = designService.getSubmitterEmail(designId);
 
			if (StringUtils.isEmpty(email)) {
				return ResponseEntity.ok(Map.of("success", false, "message", "No submitter email found for this design"));
			}
 
			return ResponseEntity.ok(Map.of("success", true, "email", email));
 
		} catch (Exception e) {
			e.printStackTrace();
			logger.error("getSubmitterEmail : " + e.getMessage());
			return ResponseEntity.ok(Map.of("success", false, "message", "Server error looking up submitter email"));
		}
	}	
	
	
	@PostMapping("/save-revision")
	public ResponseEntity<?> saveRevision(
	        @RequestParam("originalFilename") String originalFilename,
	        @RequestParam("file") MultipartFile file) {

	    try {

	        if (file == null || file.isEmpty()) {
	            return ResponseEntity.badRequest().body(Map.of(
	                    "success", false,
	                    "message", "No file received"));
	        }

	        File folder = new File(designFolderPath);
	        if (!folder.exists() && !folder.mkdirs()) {
	            return ResponseEntity.status(500).body(Map.of(
	                    "success", false,
	                    "message", "Could not create design folder: " + folder.getAbsolutePath()));
	        }
	        logger.info("save-revision: writing into " + folder.getAbsolutePath());

	        // Base name without extension
	        // Example:
	        // 20241111 Approved GAD BR 75 (Well) A2.pdf
	        // becomes:
	        // 20241111 Approved GAD BR 75 (Well) A2

	        String baseName = originalFilename.contains(".")
	                ? originalFilename.substring(0, originalFilename.lastIndexOf('.'))
	                : originalFilename;

	        // Match existing files like:
	        // 20241111 Approved GAD BR 75 (Well) A2_R1.pdf
	        // 20241111 Approved GAD BR 75 (Well) A2_R2.pdf
	        // 20241111 Approved GAD BR 75 (Well) A2_R3.pdf

	        Pattern revisionPattern = Pattern.compile(
	                "^" + Pattern.quote(baseName) + "_R(\\d+)\\.pdf$",
	                Pattern.CASE_INSENSITIVE);

	        int highestRevision = 0;

	        File[] existingFiles = folder.listFiles();

	        if (existingFiles != null) {

	            for (File f : existingFiles) {

	                Matcher m = revisionPattern.matcher(f.getName());

	                if (m.matches()) {

	                    int rev = Integer.parseInt(m.group(1));

	                    if (rev > highestRevision) {
	                        highestRevision = rev;
	                    }
	                }
	            }
	        }

	        int nextRevision = highestRevision + 1;

	        // Revision number at the END
	        String newFileName = baseName + "_R" + nextRevision + ".pdf";

	        File targetFile = new File(folder, newFileName);

	        try (FileOutputStream fos = new FileOutputStream(targetFile)) {
	            fos.write(file.getBytes());
	        }

	        return ResponseEntity.ok(Map.of(
	                "success", true,
	                "fileName", newFileName,
	                "revision", nextRevision,
	                "message", "Saved as " + newFileName
	        ));

	    } catch (Exception e) {

	        e.printStackTrace();

	        return ResponseEntity.status(500).body(Map.of(
	                "success", false,
	                "message", "Failed to save revision: " + e.getMessage()
	        ));
	    }
	}


	@PostMapping(value = "/ajax/getDesignOverview")
	public Map<String, List<Design>> getDesignOverview(@RequestBody Design obj) {
		Map<String, List<Design>> model = new LinkedHashMap<>();
		try {
			List<Design> structurewise = designService.getDesignOverviewStructurewise(obj);
			model.put("structurewise", structurewise);

			List<Design> details = designService.getDesignOverviewDetails(obj);
			model.put("details", details);
		} catch (Exception e) {
			e.printStackTrace();
			logger.error("getDesignOverview : " + e.getMessage());
		}
		return model;
	}

}