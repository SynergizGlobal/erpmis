package com.swr.swrbackend.dms.controller;

import lombok.RequiredArgsConstructor;

import org.apache.poi.hssf.usermodel.HSSFWorkbook;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.time.LocalDate;

import com.swr.swrbackend.dms.dto.DocumentDTO;
import com.swr.swrbackend.dms.dto.MetaDataDto;
import com.swr.swrbackend.dms.dto.SaveMetaDataDto;
import com.swr.swrbackend.dms.service.DocumentService;
import com.swr.swrbackend.entity.User;

import jakarta.servlet.http.HttpSession;

import java.io.InputStream;
import java.text.SimpleDateFormat;
import java.util.*;

@RestController
@RequestMapping("/api/bulk")
@RequiredArgsConstructor
public class BulkUploadController {

    private final DocumentService documentService;

    private static Map<Long, List<DocumentDTO>> bulkStore = new HashMap<>();
    private static long counter = 1;

  
    @PostMapping("/upload-excel")
    public ResponseEntity<List<DocumentDTO>> uploadExcel(@RequestParam("file") MultipartFile file) throws Exception {

        List<DocumentDTO> docs = new ArrayList<>();

        try (InputStream is = file.getInputStream();
             Workbook workbook = new XSSFWorkbook(is)) {

            Sheet sheet = workbook.getSheetAt(0);

            for (int i = 1; i <= sheet.getLastRowNum(); i++) {

                Row row = sheet.getRow(i);
                if (row == null) continue;

                DocumentDTO dto = new DocumentDTO();

                dto.setFileName(getCellValue(row.getCell(0)));
                dto.setFileNumber(getCellValue(row.getCell(1)));
                dto.setRevisionNo(getCellValue(row.getCell(2)));
                String dateStr = getCellValue(row.getCell(3));

                if (dateStr != null && !dateStr.isBlank()) {
                    dto.setRevisionDate(LocalDate.parse(dateStr)); // expects yyyy-MM-dd
                }

                dto.setProjectName(getCellValue(row.getCell(4)));
                dto.setContractName(getCellValue(row.getCell(5)));

                dto.setDepartment(getCellValue(row.getCell(6)));
                dto.setCurrentStatus(getCellValue(row.getCell(7)));

                dto.setPath(getCellValue(row.getCell(8)));

                docs.add(dto);
            }
        }

        return ResponseEntity.ok(docs);
    }

    
    @PostMapping("/save")
    public ResponseEntity<Long> saveMetadata(@RequestBody List<DocumentDTO> docs) {

        long id = counter++;
        bulkStore.put(id, docs);

        return ResponseEntity.ok(id);
    }

    
    @PostMapping("/upload-zip/{id}")
    public ResponseEntity<String> uploadZip(
            @PathVariable Long id,
            @RequestParam("file") MultipartFile zipFile) throws Exception {

        documentService.processBulkZip(id, zipFile, bulkStore);

        return ResponseEntity.ok("Bulk upload successful");
    }

    private String getCellValue(Cell cell) {

        if (cell == null) return "";

        switch (cell.getCellType()) {

            case STRING:
                return cell.getStringCellValue().trim();

            case NUMERIC:
                if (DateUtil.isCellDateFormatted(cell)) {
                    return cell.getLocalDateTimeCellValue()
                            .toLocalDate()
                            .toString(); // yyyy-MM-dd
                }
                return String.valueOf((long) cell.getNumericCellValue());

            case BOOLEAN:
                return String.valueOf(cell.getBooleanCellValue());

            default:
                return "";
        }
    }
    
    //==============================================================
    
    
	@PostMapping("/metadata/upload")
	public ResponseEntity<List<Map<String, MetaDataDto>>> uploadMetadataFile(
	        @RequestParam("file") MultipartFile file,
	        HttpSession session) throws Exception {

	    User user = (User) session.getAttribute("user");

	    if (file.isEmpty()) {
	        throw new Exception("File is Empty");
	    }

	    String fileName = file.getOriginalFilename();
	    if (fileName == null || !(fileName.endsWith(".xlsx") || fileName.endsWith(".xls"))) {
	        throw new Exception("Invalid file type. Only .xlsx and .xls are supported.");
	    }

	    try (InputStream inputStream = file.getInputStream();
	         Workbook workbook = fileName.endsWith(".xlsx") ? new XSSFWorkbook(inputStream)
	                                                       : new HSSFWorkbook(inputStream)) {

	        Sheet sheet = workbook.getSheetAt(0); // First sheet
	        List<List<String>> rows = new ArrayList<>();

	        // 🔹 Decide column count from the header row
	        Row headerRow = sheet.getRow(0);
	        if (headerRow == null) {
	            throw new Exception("Sheet is empty");
	        }
	        int totalColumns = headerRow.getLastCellNum(); // includes blanks

	        for (Row row : sheet) {
	            List<String> cellValues = new ArrayList<>();

	            for (int i = 0; i < totalColumns; i++) { // use <, not <=
	                Cell cell = row.getCell(i, Row.MissingCellPolicy.CREATE_NULL_AS_BLANK);
	                String cellValue = "";

	                if (cell != null) {
	                    switch (cell.getCellType()) {
	                        case STRING:
	                            cellValue = cell.getStringCellValue().trim();
	                            break;
	                        case NUMERIC:
	                            if (DateUtil.isCellDateFormatted(cell)) {
	                                cellValue = new SimpleDateFormat("yyyy-MM-dd").format(cell.getDateCellValue());
	                            } else {
	                                double numericValue = cell.getNumericCellValue();
	                                if (numericValue == Math.floor(numericValue)) {
	                                    cellValue = String.valueOf((long) numericValue); // integer
	                                } else {
	                                    cellValue = String.valueOf(numericValue); // decimal
	                                }
	                            }
	                            break;
	                        case BOOLEAN:
	                            cellValue = String.valueOf(cell.getBooleanCellValue());
	                            break;
	                        case BLANK:
	                            cellValue = ""; // keep as empty string
	                            break;
	                        default:
	                            cellValue = cell.toString().trim();
	                    }
	                }

	                cellValues.add(cellValue);
	            }
	            rows.add(cellValues);
	        }

	        List<Map<String, MetaDataDto>> map =
	                documentService.validateMetadata(rows, user.getUserId(), user.getUserRoleNameFk());

	        return ResponseEntity.ok(map);

	    } catch (Exception e) {
	        throw e;
	    }
	}

	@PostMapping("/metadata/validate")
	public ResponseEntity<List<Map<String, MetaDataDto>>> validateMetadataFile(@RequestBody List<List<String>> rows, HttpSession session)
			throws Exception {
		User user = (User) session.getAttribute("user");
		List<Map<String, MetaDataDto>> map = documentService.validateMetadata(rows, user.getUserId(), user.getUserRoleNameFk());
		return ResponseEntity.ok(map);
	}
	
	@PostMapping("/metadata/save")
	public ResponseEntity<Long> saveMetadata(@RequestBody List<SaveMetaDataDto> dto, HttpSession session)
			throws Exception {
		//List<Map<String, MetaDataDto>> map = documentservice.validateMetadata(rows);
		User user = (User) session.getAttribute("user");
		Long metadataSavedId = documentService.saveMetadata(dto, user.getUserId());
		return ResponseEntity.ok(metadataSavedId);
	}
	
	@GetMapping("/metadata/get")
	public ResponseEntity<Long> getMetadata(HttpSession session)
			throws Exception {
		User user = (User) session.getAttribute("user");
		//List<Map<String, MetaDataDto>> map = documentservice.validateMetadata(rows);
		Long metadataSavedId = documentService.getMetadata(user.getUserId());
		return ResponseEntity.ok(metadataSavedId);
	}
	
	@PostMapping("/zipfile/save/{uploadId}")
	public ResponseEntity<String> saveZipFileAndCreateDocuments(@PathVariable("uploadId") Long uploadId, @RequestParam("file") MultipartFile file, HttpSession session)
			throws Exception {
		User user = (User) session.getAttribute("user");
		String userId = user.getUserId();
		return ResponseEntity.ok(documentService.saveZipFileAndCreateDocuments(uploadId, file, userId));
		//return uploadId);
	}
}