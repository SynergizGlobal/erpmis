package com.er.erbackend.controller;

import java.io.FileNotFoundException;
import java.io.IOException;
import java.io.Writer;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.text.DateFormat;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.apache.log4j.Logger;
import org.apache.poi.ss.usermodel.BorderStyle;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.FillPatternType;
import org.apache.poi.ss.usermodel.Font;
import org.apache.poi.ss.usermodel.HorizontalAlignment;
import org.apache.poi.ss.usermodel.VerticalAlignment;
import org.apache.poi.ss.util.WorkbookUtil;
import org.apache.poi.xssf.usermodel.XSSFCellStyle;
import org.apache.poi.xssf.usermodel.XSSFColor;
import org.apache.poi.xssf.usermodel.XSSFRow;
import org.apache.poi.xssf.usermodel.XSSFSheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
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

import com.er.erbackend.DTO.Contract;
import com.er.erbackend.DTO.FileFormatModel;
import com.er.erbackend.DTO.LandAcquisition;
import com.er.erbackend.DTO.OrganizationDTO;
import com.er.erbackend.DTO.RandRMain;
import com.er.erbackend.DTO.RfiPermissionDTO;
import com.er.erbackend.DTO.Risk;
import com.er.erbackend.DTO.Structure;
import com.er.erbackend.DTO.StructureContractsDTO;
import com.er.erbackend.DTO.StructureFilterDTO;
import com.er.erbackend.DTO.StructureTypesDTO;
import com.er.erbackend.DTO.StructuresDTO;
import com.er.erbackend.DTO.User;
import com.er.erbackend.DTO.UtilityShifting;
import com.er.erbackend.common.CommonConstants2;
import com.er.erbackend.common.FileUploads;
import com.er.erbackend.dms.dto.UserSearchDto;
import com.er.erbackend.service.IUserService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

@RestController
@RequestMapping("/users")
public class UserController {
	Logger logger = Logger.getLogger(UserController.class);
	@Autowired
	IUserService userService;
	
	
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
	
	@PostMapping(value = "/ajax/getUserTypesFilterInUser")
	public List<User> getUserTypesFilterInUser(@RequestBody User obj) {
		List<User> users = null;
		try {
			users = userService.getUserTypesFilter(obj);
		} catch (Exception e) {
			e.printStackTrace();
			logger.error("getUserTypesFilterInUser : " + e.getMessage());
		}
		return users;
	}
	
	@PostMapping(value = "/ajax/getUserRolesFilterInUser")
	public List<User> getUserRolesFilterInUser(@RequestBody User obj) {
		List<User> users = null;
		try {
			users = userService.getUserRolesFilter(obj);
		} catch (Exception e) {
			e.printStackTrace();
			logger.error("getUserRolesFilterInUser : " + e.getMessage());
		}
		return users;
	}
	
	@PostMapping(value = "/ajax/getUserDepartmentsFilterInUser")
	public List<User> getUserDepartmentsFilterInUser(@RequestBody User obj) {
		List<User> users = null;
		try {
			users = userService.getUserDepartmentsFilter(obj);
		} catch (Exception e) {
			e.printStackTrace();
			logger.error("getUserDepartmentsFilterInUser : " + e.getMessage());
		}
		return users;
	}
	
	@PostMapping(value = "/ajax/getUserReportingToListFilterInUser")
	public List<User> getUserReportingToListFilterInUser(@RequestBody User obj) {
		List<User> users = null;
		try {
			users = userService.getUserReportingToListFilter(obj);
		} catch (Exception e) {
			e.printStackTrace();
			logger.error("getUserReportingToListFilterInUser : " + e.getMessage());
		}
		return users;
	}
	@PostMapping(value = "/ajax/getStructuresByContractId")
	public List<User> getStructuresByContractId(@RequestBody User obj) {
		List<User> users = null;
		try {
			users = userService.getStructuresByContractId(obj);
		} catch (Exception e) {
			e.printStackTrace();
			logger.error("getStructuresByContractId : " + e.getMessage());
		}
		return users;
	}
	
	@PostMapping(value = "/ajax/getUsersList")
	public List<User> getUsersList(@RequestBody User obj) {
		List<User> users = null;
		//List<User> usersExport = null;
		try {
			users = userService.getUsersList(obj);
			//usersExport = userService.getUsersExportList(obj);
		} catch (Exception e) {
			e.printStackTrace();
			logger.error("getUsersList : " + e.getMessage());
		}
		return users;
	}
	
	@PostMapping(value = "/ajax/checkPMISKeyAvailability")
	public User checkPMISKeyAvailability(@RequestBody User obj) {
		String pmis_key = null;
		User dObj = new User();

		try {
			pmis_key = userService.checkPMISKeyAvailability(obj);
			dObj.setKeyAvailability(pmis_key);

		} catch (Exception e) {
			e.printStackTrace();
			logger.error("checkPMISKeyAvailability : " + e.getMessage());
		}
		return dObj;
	}
	
	@PostMapping(value = "/ajax/getUserReportingToList")
	public List<User> getUserReportingToList(@RequestBody User obj) {
		List<User> reportingToList = null;
		try {
			reportingToList = userService.getUserReportingToList(obj);
		} catch (Exception e) {
			e.printStackTrace();
			logger.error("getUserReportingToList : " + e.getMessage());
		}
		return reportingToList;
	}
	
	@PostMapping(value="/ajax/form/add-user-form")
	public Map<String,List<?>> addUserForm(HttpSession session, @RequestBody User obj) {
	    //ModelAndView model = new ModelAndView();
	    Map<String,List<?>> map = new HashMap<>();
	    try {
	        //model.setViewName(PageConstants2.addEditUser);

	        //model.addObject("action", "add");

	        List<User> roles = userService.getUserRoles();
	        map.put("roles", roles);

	        List<User> types = userService.getUserTypes();
	        map.put("types", types);

	        List<User> departments = userService.getUserDepartments();
	        map.put("departments", departments);

	        List<User> reportingToList = userService.getUserReportingToList(null);
	        map.put("reportingToList", reportingToList);

	        List<User> pmisKeys = userService.getPmisKeys();
	        map.put("pmisKeys", pmisKeys);

	        map.put("contractsList", userService.getContractors());

	        List<OrganizationDTO> approvalAuthorityList = userService.getOrganizationListUserForm();
	        map.put("approvalAuthorityList", approvalAuthorityList);

	        List<User> moduleList = userService.getModuleSList(obj);
	        map.put("moduleList", moduleList);

	    } catch (Exception e) {
	        logger.error("addUserForm : " + e.getMessage());
	    }
	    return map;
	}
	
	@PostMapping(value="/ajax/form/add-user-form/getContractsList")
	public Map<String,List<Contract>> addUserForm1(HttpSession session, @RequestBody User obj) {
		//ModelAndView model = new ModelAndView();
		Map<String,List<Contract>> map = new HashMap<>();
		try {
			//model.setViewName(PageConstants2.addEditUser);
			
			//model.addObject("action", "add");
			
			List<Contract> contractsList = userService.getContractsList(obj);
			map.put("contractsList", contractsList);
			
		} catch (Exception e) {
			logger.error("addUserForm : " + e.getMessage());
		}
		return map;
	}
	@PostMapping(value="/ajax/form/add-user-form/getStructuresList")
	public Map<String,List<Structure>> addUserForm2(HttpSession session, @RequestBody User obj) {
		//ModelAndView model = new ModelAndView();
		Map<String,List<Structure>> map = new HashMap<>();
		try {
	
			List<Structure> structuresList = userService.getStructuresList(obj);
			map.put("structuresList", structuresList);
			
		} catch (Exception e) {
			logger.error("addUserForm : " + e.getMessage());
		}
		return map;
	}
	
	@PostMapping(value="/ajax/form/add-user-form/getRiskList")
	public Map<String,List<Risk>> addUserForm3(HttpSession session, @RequestBody User obj) {

		Map<String,List<Risk>> map = new HashMap<>();
		try {
		
			List<Risk> riskList = userService.getRiskList(obj);
			map.put("riskList", riskList);
			
		} catch (Exception e) {
			logger.error("addUserForm : " + e.getMessage());
		}
		return map;
	}
	
	@PostMapping(value="/ajax/form/add-user-form/getLandList")
	public Map<String,List<LandAcquisition>> addUserForm4(HttpSession session, @RequestBody User obj) {
		//ModelAndView model = new ModelAndView();
		Map<String,List<LandAcquisition>> map = new HashMap<>();
		try {
	
			
			List<LandAcquisition> landList = userService.getLandListFromProject(obj);
			map.put("landList", landList);
			
		} catch (Exception e) {
			logger.error("addUserForm : " + e.getMessage());
		}
		return map;
	}
	
	@PostMapping(value="/ajax/form/add-user-form/getUtilityList")
	public Map<String,List<UtilityShifting>> addUserForm5(HttpSession session, @RequestBody User obj) {

		Map<String,List<UtilityShifting>> map = new HashMap<>();
		try {
			
			List<UtilityShifting> utilityList = userService.getUtilityListFromProject(obj);
			map.put("utilityList", utilityList);
			
		} catch (Exception e) {
			logger.error("addUserForm : " + e.getMessage());
		}
		return map;
	}
	
	@PostMapping(value="/ajax/form/add-user-form/getRRList")
	public Map<String,List<RandRMain>> addUserForm6(HttpSession session, @RequestBody User obj) {
		
		Map<String,List<RandRMain>> map = new HashMap<>();
		try {
			
			List<RandRMain> rrList = userService.getRRList(obj);
			map.put("rrList", rrList);
			
		} catch (Exception e) {
			logger.error("addUserForm : " + e.getMessage());
		}
		return map;
	}
	
	@PostMapping(value = "/add-user")
	public ResponseEntity<?> addUser(
	        @ModelAttribute User obj,
	        HttpSession session,
	        @RequestParam(value = "rfi_type", required = false) String[] rfiTypes,
	        @RequestParam(value = "rfi_create", required = false) String[] rfiCreate,
	        @RequestParam(value = "rfi_inspect", required = false) String[] rfiInspect,
	        @RequestParam(value = "rfi_verify", required = false) String[] rfiVerify,
	        @RequestParam(value = "rfi_validate_type", required = false) String[] rfiValidateType,
	        @RequestParam(value = "rfi_validate", required = false) String[] rfiValidate,
	        @RequestParam(value = "rfi_view", required = false) String[] rfiView,
	        @RequestParam(value = "rfi_contract_scope", required = false) String[] rfiContractScope) {

	    String attributeMsg = null;
	    String attributeKey = null;
	    String user_Id = null;
	    String userName = null;
	    String userId = null;

	    try {
	        com.er.erbackend.entity.User uObj =
	                (com.er.erbackend.entity.User) session.getAttribute("user");

	        user_Id = uObj.getUserId();
	        userName = uObj.getUserName();

	        String fileDirectory = CommonConstants2.USER_IMAGE_SAVING_PATH;
	        MultipartFile file = obj.getFileName();

	        // Set image filename before saving user details
	        if (file != null && !file.isEmpty()) {
	            String fileName = file.getOriginalFilename();
	            obj.setUser_image(fileName);
	        }

	        // Add user
	        userId = userService.addUser(obj);

	        if (!StringUtils.isEmpty(userId)) {

	            // Save RFI Permissions
	            userService.saveRfiPermissions(
	                    userId,
	                    rfiTypes,
	                    rfiCreate,
	                    rfiInspect,
	                    rfiVerify,
	                    rfiValidate,
	                    rfiValidateType,
	                    rfiView,
	                    rfiContractScope
	            );

	            // Save Image only once
	            if (file != null && !file.isEmpty()) {
	                String fileName = file.getOriginalFilename();
	                FileUploads.singleFileSaving(file, fileDirectory, fileName);
	            }

	            attributeKey = "success";
	            attributeMsg = "User added successfully";

	        } else {
	            attributeKey = "error";
	            attributeMsg = "Adding user failed. Try again.";
	        }

	    } catch (Exception e) {
	        e.printStackTrace();

	        attributeKey = "error";
	        attributeMsg = commonError;

	        logger.error("addUser : " + e.getMessage());
	    }

	    // Include assigned user ID in successful response
	    if ("success".equals(attributeKey)) {
	        return ResponseEntity.ok(
	                Map.of(
	                        "success", attributeMsg,
	                        "userId", userId
	                )
	        );
	    }

	    return ResponseEntity.ok(
	            Map.of(
	                    "error", attributeMsg != null ? attributeMsg : commonError
	            )
	    );
	}
	
	@RequestMapping(value="/ajax/form/get-user/getUser")
	public Map<String,Object> getUser(@RequestBody User obj, HttpSession session) {

	    Map<String,Object> map = new HashMap<>();

	    try {

	        User user = userService.getUser(obj);
	        map.put("usrObj", user);

	        List<User> moduleList = userService.getModuleList(obj);
	        map.put("moduleList", moduleList);

	        // Add this
	        List<RfiPermissionDTO> rfiPermissions =
	                userService.getRfiPermissions(user.getUser_id());

	        map.put("rfiPermissions", rfiPermissions);

	    } catch (Exception e) {
	        e.printStackTrace();
	        logger.error("getUser : " + e.getMessage());
	    }

	    return map;
	}
	
	@RequestMapping(value="/ajax/form/get-user/getUserReportingToList")
	public Map<String,List<User>> getUser2(@RequestBody User obj,HttpSession session) {
		Map<String,List<User>> map = new HashMap<>();
		try {			
			User user = userService.getUser(obj);			
			//model.addObject("usrObj", user);
			
			List<User> reportingToList = userService.getUserReportingToList(user);
			map.put("reportingToList", reportingToList);
			
		} catch (Exception e) {
			e.printStackTrace();
			//attributes.addFlashAttribute("error", commonError);
			logger.error("getUser : " + e.getMessage());
		}
		return map;
	}
	
	@PostMapping(value = "/update-user")
	public ResponseEntity<?> updateUser(
	        @ModelAttribute User obj,
	        HttpSession session,
	        @RequestParam(value = "rfi_type", required = false) String[] rfiTypes,
	        @RequestParam(value = "rfi_create", required = false) String[] rfiCreate,
	        @RequestParam(value = "rfi_inspect", required = false) String[] rfiInspect,
	        @RequestParam(value = "rfi_verify", required = false) String[] rfiVerify,
	        @RequestParam(value = "rfi_validate", required = false) String[] rfiValidate,
	        @RequestParam(value = "rfi_validate_type", required = false)
	        String[] rfiValidateType,
	        @RequestParam(value = "rfi_view", required = false) String[] rfiView,
	        @RequestParam(value = "rfi_contract_scope", required = false) String[] rfiContractScope) {

	    String attributeMsg = null;
	    String attributeKey = null;
	    String user_Id = null;
	    String userName = null;

	    try {
	        com.er.erbackend.entity.User uObj =
	                (com.er.erbackend.entity.User) session.getAttribute("user");
	        user_Id = uObj.getUserId();
	        userName = uObj.getUserName();

	        String fileDirectory = CommonConstants2.USER_IMAGE_SAVING_PATH;
	        MultipartFile file = obj.getFileName();
	        if (null != file && !file.isEmpty()) {
	            String fileName = file.getOriginalFilename();
	            obj.setUser_image(fileName);
	        }

	        boolean flag = userService.updateUser(obj);
	        if (flag) {

	            // FIX: save RFI permissions on update too, same call addUser makes
	        	userService.saveRfiPermissions(
	        			obj.getUser_id(),
	        			rfiTypes,
	        	        rfiCreate,
	        	        rfiInspect,
	        	        rfiVerify,
	        	        rfiValidate,
	        	        rfiValidateType,
	        	        rfiView,
	        	        rfiContractScope
	        	);

	            if (null != file && !file.isEmpty()) {
	                String fileName = file.getOriginalFilename();
	                FileUploads.singleFileSaving(file, fileDirectory, fileName);
	            }
	            attributeKey = "success";
	            attributeMsg = "User updated successfully";
	        } else {
	            attributeKey = "error";
	            attributeMsg = "Updating user is failed. Try again.";
	        }
	    } catch (Exception e) {
	        e.printStackTrace();
	        attributeKey = "error";
	        attributeMsg = commonError;
	        logger.error("updateUser : " + e.getMessage());
	    }
	    return ResponseEntity.ok(Map.of(attributeKey, attributeMsg));
	}
	

    @GetMapping("/search")
    public ResponseEntity<List<UserSearchDto>> searchUsers(@RequestParam("query") String query) {
        return ResponseEntity.ok(userService.searchUsers(query));
    }
	
	
	@PostMapping(value="/delete-user")
	public ResponseEntity<?> deleteUser(@RequestBody User obj,HttpSession session) {
		//ModelAndView model = new ModelAndView();
		String attributeKey = "";
		String attributeMsg = "";
		try {
			//model.setViewName("redirect:/users");
			boolean flag = userService.deleteUser(obj);
			if(flag) {
				attributeKey = "success";
				attributeMsg = "User deleted successfully";
			}else {
				attributeKey = "error";
				attributeMsg = "Deleting user is failed. Try again.";
			}
		} catch (Exception e) {
			attributeKey = "error";
			attributeMsg = commonError;
			//attributes.addFlashAttribute("error", commonError);
			logger.error("deleteUser : " + e.getMessage());
		}
		return ResponseEntity.ok(Map.of(attributeKey, attributeMsg));
	}
	

	@PostMapping(value = "/export-users")
	public void exportUsers(HttpServletRequest request, HttpServletResponse response, HttpSession session, @RequestBody User user) throws IOException{
	    //ModelAndView view = new ModelAndView(PageConstants2.usersGrid);
	    List<User> dataList = new ArrayList<User>();
	    String userId = null;String userName = null;
	    String attributeKey = "";
	    String attributeMsg = "";
	    try {
	    	com.er.erbackend.entity.User uObj = (com.er.erbackend.entity.User) session.getAttribute("user");

	    	if (uObj == null) {
	    	    response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
	    	    return;
	    	}

	    	userId = uObj.getUserId();
	    	userName = uObj.getUserName();
	        dataList = userService.getUsersExportList(user);  
	        if(dataList != null && dataList.size() > 0){
	            XSSFWorkbook  workBook = new XSSFWorkbook ();
	            XSSFSheet sheet = workBook.createSheet(WorkbookUtil.createSafeSheetName("User"));
	            workBook.setSheetOrder(sheet.getSheetName(), 0);
	            byte[] blueRGB = new byte[]{(byte)0, (byte)176, (byte)240};
	            byte[] yellowRGB = new byte[]{(byte)255, (byte)255, (byte)0};
	            byte[] greenRGB = new byte[]{(byte)146, (byte)208, (byte)80};
	            byte[] redRGB = new byte[]{(byte)255, (byte)0, (byte)0};
	            byte[] whiteRGB = new byte[]{(byte)255, (byte)255, (byte)255};
	            
	            boolean isWrapText = true;boolean isBoldText = true;boolean isItalicText = false; int fontSize = 11;String fontName = "Calibri";
	            CellStyle blueStyle = cellFormating(workBook,blueRGB,HorizontalAlignment.CENTER,VerticalAlignment.CENTER,isWrapText,isBoldText,isItalicText,fontSize,fontName);
	            CellStyle yellowStyle = cellFormating(workBook,yellowRGB,HorizontalAlignment.LEFT,VerticalAlignment.CENTER,isWrapText,isBoldText,isItalicText,fontSize,fontName);
	            CellStyle greenStyle = cellFormating(workBook,greenRGB,HorizontalAlignment.CENTER,VerticalAlignment.CENTER,isWrapText,isBoldText,isItalicText,fontSize,fontName);
	            CellStyle redStyle = cellFormating(workBook,redRGB,HorizontalAlignment.CENTER,VerticalAlignment.CENTER,isWrapText,isBoldText,isItalicText,fontSize,fontName);
	            CellStyle whiteStyle = cellFormating(workBook,whiteRGB,HorizontalAlignment.CENTER,VerticalAlignment.CENTER,isWrapText,isBoldText,isItalicText,fontSize,fontName);
	            
	            CellStyle indexWhiteStyle = cellFormating(workBook,whiteRGB,HorizontalAlignment.LEFT,VerticalAlignment.CENTER,isWrapText,isBoldText,isItalicText,fontSize,fontName);
	            
	            isWrapText = true;isBoldText = false;isItalicText = false; fontSize = 9;fontName = "Calibri";
	            CellStyle sectionStyle = cellFormating(workBook,whiteRGB,HorizontalAlignment.LEFT,VerticalAlignment.CENTER,isWrapText,isBoldText,isItalicText,fontSize,fontName);
	            
	            
	            XSSFRow headingRow = sheet.createRow(0);
	            String headerString = "User ID^User Name^Designation^Department^Reporting to^Email-Id^Mobile Number^User Type^Role";
	            String[] firstHeaderStringArr = headerString.split("\\^");
	            for (int i = 0; i < firstHeaderStringArr.length; i++) {                
	                Cell cell = headingRow.createCell(i);
	                cell.setCellStyle(yellowStyle);
	                cell.setCellValue(firstHeaderStringArr[i]);
	            }
	            int rowNo = 1;
	            for (User obj : dataList) {
	                XSSFRow row = sheet.createRow(rowNo);
	                row.createCell(0).setCellValue(obj.getUser_id() != null ? obj.getUser_id() : "");
	                row.createCell(1).setCellValue(obj.getUser_name() != null ? obj.getUser_name() : "");
	                row.createCell(2).setCellValue(obj.getDesignation() != null ? obj.getDesignation() : "");
	                row.createCell(3).setCellValue(obj.getDepartment_name() != null ? obj.getDepartment_name() : "");
	                row.createCell(4).setCellValue(obj.getReporting_to_designation() != null ? obj.getReporting_to_designation() : "");
	                
	                row.createCell(5).setCellValue(obj.getEmail_id() != null ? obj.getEmail_id() : "");
	                row.createCell(6).setCellValue(obj.getMobile_number() != null ? obj.getMobile_number() : 0);
	                row.createCell(7).setCellValue(obj.getUser_type_fk() != null ? obj.getUser_type_fk() : "");
	                row.createCell(8).setCellValue(obj.getUser_role_name_fk() != null ? obj.getUser_role_name_fk() : "");
	                
	                rowNo++;
	            }
	            for(int columnIndex = 0; columnIndex < firstHeaderStringArr.length; columnIndex++) {
	                sheet.setColumnWidth(columnIndex, 25 * 200);
	            }
	            DateFormat dateFormat = new SimpleDateFormat("yyyy-MM-dd-HHmmss");
	            Date date = new Date();
	            String fileName = "User_"+dateFormat.format(date);
	            
	            try{
	                response.setContentType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
	                // add response header
	                response.addHeader("Content-Disposition", "attachment; filename=" + fileName+".xlsx");
	                
	                //copies all bytes from a file to an output stream
	                workBook.write(response.getOutputStream()); // Write workbook to response.
	                workBook.close();
	                //flushes output stream
	                response.getOutputStream().flush();
	                
	                // IMPORTANT: Don't return anything after writing to response
	                return; // Just return void
	                
	            }catch(FileNotFoundException e){
	                e.printStackTrace();
	                // Set error message in session or redirect
	                session.setAttribute("error", dataExportInvalid);
	                response.sendRedirect(request.getContextPath() + "/users");
	            }catch(IOException e){
	                e.printStackTrace();
	                session.setAttribute("error", dataExportError);
	                response.sendRedirect(request.getContextPath() + "/users");
	            }
	        }else{
	            session.setAttribute("error", dataExportNoData);
	            response.sendRedirect(request.getContextPath() + "/users");
	        }
	    }catch(Exception e){    
	        e.printStackTrace();
	        logger.error("exportUsers : : User Id - "+userId+" - User Name - "+userName+" - "+e.getMessage());
	        session.setAttribute("error", commonError);
	        response.sendRedirect(request.getContextPath() + "/users");
	    }
	}
	private CellStyle cellFormating(XSSFWorkbook workBook,byte[] rgb,HorizontalAlignment hAllign, VerticalAlignment vAllign, boolean isWrapText,boolean isBoldText,boolean isItalicText,int fontSize,String fontName) {
		CellStyle style = workBook.createCellStyle();
		//Setting Background color  
		//style.setFillBackgroundColor(IndexedColors.AQUA.getIndex());
		style.setFillPattern(FillPatternType.SOLID_FOREGROUND);
		
		if (style instanceof XSSFCellStyle) {
		   XSSFCellStyle xssfcellcolorstyle = (XSSFCellStyle)style;
		   xssfcellcolorstyle.setFillForegroundColor(new XSSFColor(rgb, null));
		}
		//style.setFillPattern(FillPatternType.ALT_BARS);
		style.setBorderBottom(BorderStyle.MEDIUM);
		style.setBorderTop(BorderStyle.MEDIUM);
		style.setBorderLeft(BorderStyle.MEDIUM);
		style.setBorderRight(BorderStyle.MEDIUM);
		style.setAlignment(hAllign);
		style.setVerticalAlignment(vAllign);
		style.setWrapText(isWrapText);
		
		Font font = workBook.createFont();
	    //font.setColor(HSSFColor.HSSFColorPredefined.WHITE.getIndex());
	    font.setFontHeightInPoints((short)fontSize);  
	    font.setFontName(fontName);  //"Times New Roman"
	    
	    font.setItalic(isItalicText); 
	    font.setBold(isBoldText);
	    // Applying font to the style  
	    style.setFont(font); 
	    
	    return style;
	}
	
	@PostMapping(value = "/upload-users")
	public ResponseEntity<?> uploadUsers(@ModelAttribute User user,HttpSession session){
		//ModelAndView model = new ModelAndView();
		String fileName = null;
		String userId = null;String userName = null;
		XSSFWorkbook workbook = null;
		XSSFSheet uploadFilesSheet = null;
		String attributeKey = "";
		String attributeMsg = "";
		try {
			//userId = (String) session.getAttribute("USER_ID");
			//userName = (String) session.getAttribute("USER_NAME");
			com.er.erbackend.entity.User uObj = (com.er.erbackend.entity.User) session.getAttribute("user");
			userId = uObj.getUserId();
			userName = uObj.getUserName();
			//model.setViewName("redirect:/users");
			
			if(!StringUtils.isEmpty(user.getFileName())){
				MultipartFile multipartFile = user.getFileName();
				// Creates a workbook object from the uploaded excelfile
				if (null != multipartFile && multipartFile.getSize() > 0){					
					workbook = new XSSFWorkbook(multipartFile.getInputStream());
					// Creates a worksheet object representing the first sheet
					if(workbook != null && !"".equals(workbook)) {
						int sheetsCount = workbook.getNumberOfSheets();
						if(sheetsCount > 0) {
							int sheetNo =0;
							if(sheetsCount >1) {sheetNo =1;}
							uploadFilesSheet = workbook.getSheetAt(sheetNo);
							//System.out.println(uploadFilesSheet.getSheetName());
							//header row
							XSSFRow headerRow = uploadFilesSheet.getRow(0);
							//checking given file format
							if(headerRow != null){
								List<String> fileFormat = FileFormatModel.getUserFileFormat();;	
								int noOfColumns = headerRow.getLastCellNum();
								int noOfrOWs = uploadFilesSheet.getLastRowNum();
								if(noOfColumns == fileFormat.size()){
									for (int i = 0; i < fileFormat.size();i++) {
					                	//System.out.println(headerRow.getCell(i).getStringCellValue().trim());
					                	//if(!fileFormat.get(i).trim().equals(headerRow.getCell(i).getStringCellValue().trim())){
										String columnName = headerRow.getCell(i).getStringCellValue().trim();
										if(!columnName.equals(fileFormat.get(i).trim()) && !columnName.contains(fileFormat.get(i).trim())){
					                		//attributes.addFlashAttribute("error",uploadformatError);
					                		return ResponseEntity.ok(Map.of("error",uploadformatError));
					                	}
									}
								}else{
									//attributes.addFlashAttribute("error",uploadformatError);
									return ResponseEntity.ok(Map.of("error",uploadformatError));
								}
							}else{
								//attributes.addFlashAttribute("error",uploadformatError);
								return ResponseEntity.ok(Map.of("error",uploadformatError));
							}
							String errorRows = "";int rowNo = 1,errorNo = 0;
							for(int i = 1; i<= uploadFilesSheet.getLastRowNum();i++){
								XSSFRow row = uploadFilesSheet.getRow(i);
								DataFormatter formatter = new DataFormatter(); 
								if(!StringUtils.isEmpty(formatter.formatCellValue(row.getCell(4)).trim()))
								user.setReporting_to_id_srfk(formatter.formatCellValue(row.getCell(4)).trim());	
								List<User> error_rows = userService.getReportingToUserId(user.getReporting_to_id_srfk());
								rowNo++;
								if(error_rows.size() > 1) {
									errorRows = errorRows+ ","+rowNo;
									errorNo++;
								}
							}
							int count = uploadUsers(user,userId,userName,workbook,sheetNo);
							//attributes.addFlashAttribute("success", count + " Users added successfully.");	
							attributeKey = "success";
							attributeMsg = count + " Users added successfully.";
							if(errorNo >0) {
								errorRows = String.join(",",Arrays.asList(errorRows.split(",")).stream().distinct().collect(Collectors.toList()));
								errorRows  = errorRows.replaceAll("(^(\\s*?\\,+)+\\s?)", "");
								errorRows = "<br><span style='color:red;'>Error occurs at "+ errorRows + " Rows, Conflict with same Designation for multiple Reporting to Users </span> ";
								//attributes.addFlashAttribute("error",errorRows);	
								attributeKey = "error";
								attributeMsg = errorRows;
							}
						}
					}
					
				}
			} else {
				attributeKey = "error";
				attributeMsg = "Something went wrong. Please try after some time";
				//attributes.addFlashAttribute("error", "Something went wrong. Please try after some time");
			}
			
		} catch (Exception e) {
			e.printStackTrace();
			attributeKey = "error";
			attributeMsg = "Something went wrong. Please try after some time";
			//attributes.addFlashAttribute("error", "Something went wrong. Please try after some time");
			logger.fatal("updateDataDate() : "+e.getMessage());
		}
		return ResponseEntity.ok(Map.of(attributeKey, attributeMsg));
	}
	
	
	public int uploadUsers(User obj, String userId, String userName, XSSFWorkbook workbook, int sheetNo) throws Exception {
		User user = null;
		List<User> usersList = new ArrayList<User>();
		
		//XSSFWorkbook workbook = null;
		XSSFSheet uploadFilesSheet = null;
		Writer w = null;
		int count = 0;
		try {	
			
			MultipartFile excelfile = obj.getFileName();
			// Creates a workbook object from the uploaded excelfile
			if (null != excelfile){
				 String fileName = excelfile.getOriginalFilename();
				 String fileType = org.apache.commons.io.FilenameUtils.getExtension(fileName);
				 
				 if(excelfile.getSize() > 0)
			
					if(workbook != null && !"".equals(workbook)) {
						int sheetsCount = workbook.getNumberOfSheets();
						if(sheetsCount > 0) {
							uploadFilesSheet = workbook.getSheetAt(sheetNo);
							
							for(int i = 1; i<= uploadFilesSheet.getLastRowNum();i++){
								XSSFRow row = uploadFilesSheet.getRow(i);
								// Sets the Read data to the model class
								DataFormatter formatter = new DataFormatter(); //creating formatter using the default locale
								// Cell cell = row.getCell(0);
								// String j_username = formatter.formatCellValue(row.getCell(0));
								
								user = new User();
								
								if(!StringUtils.isEmpty(formatter.formatCellValue(row.getCell(0)).trim()))
									user.setUser_id(formatter.formatCellValue(row.getCell(0)).trim());
								
								if(!StringUtils.isEmpty(formatter.formatCellValue(row.getCell(1)).trim()))
									user.setUser_name(formatter.formatCellValue(row.getCell(1)).trim());
								
								if(!StringUtils.isEmpty(formatter.formatCellValue(row.getCell(2)).trim()))
									user.setDesignation(formatter.formatCellValue(row.getCell(2)).trim());	
								
								if(!StringUtils.isEmpty(formatter.formatCellValue(row.getCell(3)).trim()))
									user.setDepartment_name(formatter.formatCellValue(row.getCell(3)).trim());
								
								if(!StringUtils.isEmpty(formatter.formatCellValue(row.getCell(4)).trim()))
									user.setReporting_to_id_srfk(formatter.formatCellValue(row.getCell(4)).trim());	
								
								if(!StringUtils.isEmpty(formatter.formatCellValue(row.getCell(5)).trim()))
									user.setEmail_id(formatter.formatCellValue(row.getCell(5)).trim());
								
								if (!StringUtils.isEmpty(formatter.formatCellValue(row.getCell(7)).trim())) {
								    user.setPersonal_contact_number(
								        Long.parseLong(formatter.formatCellValue(row.getCell(7)).trim()));
								}

								if(!StringUtils.isEmpty(formatter.formatCellValue(row.getCell(7)).trim()))
									user.setUser_type_fk(formatter.formatCellValue(row.getCell(7)).trim());	
								
								if(!StringUtils.isEmpty(formatter.formatCellValue(row.getCell(8)).trim()))
									user.setUser_role_name_fk(formatter.formatCellValue(row.getCell(8)).trim());	
						
								
								if(!StringUtils.isEmpty(user) && !StringUtils.isEmpty(user.getUser_name()) && !StringUtils.isEmpty(user.getDepartment_name())) {
									usersList.add(user);
								}
							}
							
							if(!usersList.isEmpty() && usersList != null){
								count  = userService.uploadUsers(usersList);
							}
						}
						workbook.close();
					}
			}
				
		} catch (Exception e) {
			e.printStackTrace();
			logger.error("uploadUsers() : "+e.getMessage());
			throw new Exception(e);	
		}finally{
		    try{
		        if ( w != null)
		        	w.close( );
		    }catch ( IOException e){
		    	e.printStackTrace();
		    	logger.error("uploadUsers() : "+e.getMessage());
		    	throw new Exception(e);
		    }
		}
		
		return count;
	}
	
	
	@PostMapping("/ajax/form/add-user-form/get-structure-contracts")
	public ResponseEntity<?> getStructurePermissionContracts() {

	    try {

	        List<StructureContractsDTO> contracts =
	                userService.getStructurePermissionContracts();

	        return ResponseEntity.ok(contracts);

	    } catch (Exception e) {

	        logger.error("Error fetching structure permission contracts", e);

	        return ResponseEntity.internalServerError()
	                .body("Unable to fetch contracts");
	    }
	}
	
	
	@PostMapping("/ajax/form/add-user-form/get-structure-structuretypes")
	public ResponseEntity<?> getStructureTypesByContractId(
	        @RequestBody StructureFilterDTO filterDTO) {

	    try {

	        if (filterDTO.getContractId() == null
	                || filterDTO.getContractId().trim().isEmpty()) {

	            return ResponseEntity.badRequest()
	                    .body("Contract ID is required");
	        }

	        List<StructureTypesDTO> structureTypes =
	                userService.getStructureTypesByContractId(
	                        filterDTO.getContractId());

	        return ResponseEntity.ok(structureTypes);

	    } catch (Exception e) {

	        logger.error("Error fetching structure types", e);

	        return ResponseEntity.internalServerError()
	                .body("Unable to fetch structure types");
	    }
	}
	
	
	@PostMapping("/ajax/form/add-user-form/getStructure")
	public ResponseEntity<?> getStructuresByContractAndType(
	        @RequestBody StructureFilterDTO filterDTO) {

	    try {
	        if (filterDTO.getContractId() == null ||
	                filterDTO.getContractId().trim().isEmpty()) {
	            return ResponseEntity.badRequest()
	                    .body("Contract ID is required");
	        }

	        if (filterDTO.getStructureTypeFks() == null ||
	                filterDTO.getStructureTypeFks().isEmpty()) {
	            return ResponseEntity.badRequest()
	                    .body("At least one structure type is required");
	        }

	        List<StructuresDTO> structures =
	                userService.getStructuresByContractAndType(filterDTO);

	        return ResponseEntity.ok(structures);

	    } catch (Exception e) {
	        logger.error("Error fetching structures", e);
	        return ResponseEntity.internalServerError()
	                .body("Unable to fetch structures");
	    }
	}
	
	@GetMapping("/previewFiles/user-image")
	public ResponseEntity<Resource> previewUserImage(
	        @RequestParam String fileName) throws IOException {

	    if (fileName == null || fileName.trim().isEmpty()) {
	        return ResponseEntity.badRequest().build();
	    }

	    Path baseDir = Paths.get(CommonConstants2.USER_IMAGE_SAVING_PATH)
	            .toAbsolutePath()
	            .normalize();

	    // Resolve only the filename inside USER_IMAGES directory
	    Path filePath = baseDir.resolve(fileName).normalize();

	    // Prevent directory traversal
	    if (!filePath.startsWith(baseDir)) {
	        return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
	    }

	    if (!Files.exists(filePath) || !Files.isRegularFile(filePath)
	            || !Files.isReadable(filePath)) {
	        return ResponseEntity.notFound().build();
	    }

	    Resource resource = new UrlResource(filePath.toUri());

	    String contentType = Files.probeContentType(filePath);

	    if (contentType == null) {
	        contentType = "application/octet-stream";
	    }

	    return ResponseEntity.ok()
	            .contentType(MediaType.parseMediaType(contentType))
	            .header(HttpHeaders.CONTENT_DISPOSITION,
	                    "inline; filename=\"" + filePath.getFileName() + "\"")
	            .body(resource);
	}
	
}