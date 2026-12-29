package com.er.erbackend.service;
import java.util.List;


import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.DataValidation;
import org.apache.poi.ss.usermodel.DataValidationConstraint;
import org.apache.poi.ss.usermodel.DataValidationHelper;
import org.apache.poi.ss.usermodel.FillPatternType;
import org.apache.poi.ss.usermodel.Font;
import org.apache.poi.ss.usermodel.IndexedColors;
import org.apache.poi.ss.usermodel.Name;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.ss.util.CellRangeAddressList;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import com.itextpdf.io.exceptions.IOException;
import com.itextpdf.io.source.ByteArrayOutputStream;
import com.er.erbackend.DTO.FilterOptionsResponse;
import com.er.erbackend.DTO.ItemDecisionDto;
import com.er.erbackend.DTO.MaterialDocumentDTO;
import com.er.erbackend.DTO.MaterialDropdownDTO;
import com.er.erbackend.DTO.MaterialItemImportDTO;
import com.er.erbackend.DTO.MaterialReceipt;
import com.er.erbackend.DTO.MaterialReceiptDto;
import com.er.erbackend.DTO.MaterialReceiptItemTestInfo;
import com.er.erbackend.DTO.MaterialReceiptListRequestDTO;
import com.er.erbackend.DTO.MaterialReceiptRequestDTO;
import com.er.erbackend.DTO.MaterialReceiptStatus;
import com.er.erbackend.DTO.MaterialReceiptViewDTO;
import com.er.erbackend.DTO.PagedResponse;
import com.er.erbackend.DTO.ProjectDropdownDTO;
import com.er.erbackend.DTO.QualityInspectionRequestDTO;
import com.er.erbackend.DTO.ReceiptDecisionDto;
import com.er.erbackend.DTO.ReceiptDecisionRequestDTO;
import com.er.erbackend.DTO.ReceiptDocumentDto;
import com.er.erbackend.DTO.ReceiptItemDto;
import com.er.erbackend.DTO.ReferenceItem;
import com.er.erbackend.DTO.SectionDropdownDTO;
import com.er.erbackend.common.CommonConstants;
import com.er.erbackend.dms.dto.ContractDTO;
import com.er.erbackend.reference.model.MaterialMaster;
import com.er.erbackend.repo.IMaterialReceiptRepo;
import com.er.erbackend.rfi.dto.TestDropdownDTO;

import jakarta.xml.bind.ValidationException;

import org.apache.poi.ss.usermodel.*;
import org.apache.poi.ss.util.CellRangeAddressList;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Repository;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.InputStream;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;
@Service
public class MaterialReceiptServiceIMPL implements IMaterialReceiptService {
 
       @Autowired
       private IMaterialReceiptRepo repository;
       
       @Autowired
       private TestGenerationEngineService testGenerationEngineService;

	@Override
	public List<ProjectDropdownDTO> getProjectsListForQualityInspection(QualityInspectionRequestDTO requestDTO)
			throws Exception {
	
		return repository.getProjectsListForQualityInspection( requestDTO);
	}


	@Override
	public List<SectionDropdownDTO> getSections(String projectId) throws Exception {
		
		return repository.getSections(projectId);
	}


	@Override
	public List<ContractDTO> getContractsListForQualityInspection(QualityInspectionRequestDTO requestDTO)
			throws Exception {
		
		return repository.getContractsListForQualityInspection(requestDTO);
	}


	@Override
	public List<MaterialDropdownDTO> getMaterialsList() {
	
		return repository.getMaterialsList();
	}


	@Override
	public List<MaterialDocumentDTO> getDocumentsByMaterialNames(List<String> materialNames) {
	    return repository.getDocumentsByMaterialNames(materialNames);
	}

	 // =========================================================
    // TEMPLATE GENERATION
    // =========================================================

    public byte[] generateTemplate() throws IOException, java.io.IOException {
        try (Workbook workbook = new XSSFWorkbook();
             ByteArrayOutputStream out = new ByteArrayOutputStream()) {

            Sheet dataSheet = workbook.createSheet("Material Items");

            // ── Header row ──────────────────────────────────────────────
            Row header = dataSheet.createRow(0);
            String[] headers = {
                "Material", "Specification / Grade", "Size / Type",
                "Unit", "Quantity", "Remarks"
            };
            CellStyle headerStyle = createHeaderStyle(workbook);
            for (int i = 0; i < headers.length; i++) {
                Cell cell = header.createCell(i);
                cell.setCellValue(headers[i]);
                cell.setCellStyle(headerStyle);
            }
            for (int i = 0; i < headers.length; i++) {
                dataSheet.setColumnWidth(i, 20 * 256);
            }

            // ── Pull both lists from reference master tables ────────────
            List<ReferenceItem> materials = repository.findAllMaterials();
            List<ReferenceItem> uoms = repository.findAllUoms();

            // ── Hidden helper sheet holding dropdown source lists ───────
            Sheet listSheet = workbook.createSheet("Lists");
            workbook.setSheetHidden(workbook.getSheetIndex(listSheet), true);

            for (int i = 0; i < materials.size(); i++) {
                Row row = listSheet.createRow(i);
                row.createCell(0).setCellValue(materials.get(i).getName());
            }
            for (int i = 0; i < uoms.size(); i++) {
                Row row = listSheet.getRow(i) != null ? listSheet.getRow(i) : listSheet.createRow(i);
                row.createCell(1).setCellValue(uoms.get(i).getName());
            }

            // ── Named ranges pointing at the helper sheet columns ───────
            Name materialListName = workbook.createName();
            materialListName.setNameName("MaterialList");
            materialListName.setRefersToFormula(
                "Lists!$A$1:$A$" + Math.max(materials.size(), 1));

            Name uomListName = workbook.createName();
            uomListName.setNameName("UomList");
            uomListName.setRefersToFormula(
                "Lists!$B$1:$B$" + Math.max(uoms.size(), 1));

            // ── Dropdown validation: Material column (A) ─────────────────
            DataValidationHelper validationHelper = dataSheet.getDataValidationHelper();

            DataValidationConstraint materialConstraint =
                validationHelper.createFormulaListConstraint("MaterialList");
            CellRangeAddressList materialRange = new CellRangeAddressList(1, 500, 0, 0);
            DataValidation materialValidation =
                validationHelper.createValidation(materialConstraint, materialRange);
            materialValidation.setShowErrorBox(true);
            materialValidation.createErrorBox(
                "Invalid Material", "Please select a material from the dropdown list.");
            dataSheet.addValidationData(materialValidation);

            // ── Dropdown validation: Unit column (D) ─────────────────────
            DataValidationConstraint uomConstraint =
                validationHelper.createFormulaListConstraint("UomList");
            CellRangeAddressList uomRange = new CellRangeAddressList(1, 500, 3, 3);
            DataValidation uomValidation =
                validationHelper.createValidation(uomConstraint, uomRange);
            uomValidation.setShowErrorBox(true);
            uomValidation.createErrorBox(
                "Invalid Unit", "Please select a unit from the dropdown list.");
            dataSheet.addValidationData(uomValidation);

            workbook.write(out);
            return out.toByteArray();
        }
    }

    private CellStyle createHeaderStyle(Workbook workbook) {
        CellStyle style = workbook.createCellStyle();
        Font font = workbook.createFont();
        font.setBold(true);
        font.setColor(IndexedColors.WHITE.getIndex());
        style.setFont(font);
        style.setFillForegroundColor(IndexedColors.DARK_BLUE.getIndex());
        style.setFillPattern(FillPatternType.SOLID_FOREGROUND);
        return style;
    }

    // =========================================================
    // IMPORT PARSING
    // =========================================================

    public List<MaterialItemImportDTO> parseExcel(MultipartFile file) throws Exception {
        List<MaterialItemImportDTO> items = new ArrayList<>();

        Map<String, String> materialNameToCode = repository.findAllMaterials().stream()
                .collect(Collectors.toMap(
                        m -> m.getName().trim().toLowerCase(),
                        ReferenceItem::getCode,
                        (existing, duplicate) -> existing
                ));

        Set<String> validUoms = repository.findAllUoms().stream()
                .map(u -> u.getName().trim().toLowerCase())
                .collect(Collectors.toSet());

        try (InputStream is = file.getInputStream();
             Workbook workbook = WorkbookFactory.create(is)) {

            Sheet sheet = workbook.getSheetAt(0);

            for (int rowIdx = 1; rowIdx <= sheet.getLastRowNum(); rowIdx++) {
                Row row = sheet.getRow(rowIdx);
                if (row == null || isRowEmpty(row)) {
                    continue;
                }

                MaterialItemImportDTO item = new MaterialItemImportDTO();
                item.setRowNumber(rowIdx + 1);

                item.setMaterial(getCellString(row, 0));
                item.setSpecification(getCellString(row, 1));
                item.setSizeType(getCellString(row, 2));
                item.setUnit(getCellString(row, 3));
                item.setRemarks(getCellString(row, 5));

                String errors = validateRow(item, row, materialNameToCode, validUoms);
                item.setErrorMessage(errors);

                items.add(item);
            }
        }

        return items;
    }

    private String validateRow(MaterialItemImportDTO item, Row row,
                                Map<String, String> materialNameToCode, Set<String> validUoms) {
        List<String> errors = new ArrayList<>();

        if (item.getMaterial() == null || item.getMaterial().trim().isEmpty()) {
            errors.add("Material is required");
        } else {
            String matchedCode = materialNameToCode.get(item.getMaterial().trim().toLowerCase());
            if (matchedCode == null) {
                errors.add("Material not found in Material Master: \"" + item.getMaterial() + "\"");
            } else {
                item.setMaterialCode(matchedCode);
            }
        }

        if (item.getUnit() == null || item.getUnit().trim().isEmpty()) {
            errors.add("Unit is required");
        } else if (!validUoms.contains(item.getUnit().trim().toLowerCase())) {
            errors.add("Unit not found in UOM Master: \"" + item.getUnit() + "\"");
        }

        try {
            BigDecimal quantity = getCellNumeric(row, 4);
            if (quantity == null || quantity.compareTo(BigDecimal.ZERO) <= 0) {
                errors.add("Quantity must be a positive number");
            } else {
                item.setQuantity(quantity);
            }
        } catch (Exception e) {
            errors.add("Quantity must be a valid number");
        }

        return errors.isEmpty() ? null : String.join("; ", errors);
    }

    private boolean isRowEmpty(Row row) {
        for (int c = 0; c < 6; c++) {
            Cell cell = row.getCell(c);
            if (cell != null && cell.getCellType() != CellType.BLANK
                    && !getCellString(row, c).trim().isEmpty()) {
                return false;
            }
        }
        return true;
    }

    private String getCellString(Row row, int col) {
        Cell cell = row.getCell(col);
        if (cell == null) return "";
        return switch (cell.getCellType()) {
            case STRING -> cell.getStringCellValue().trim();
            case NUMERIC -> String.valueOf(cell.getNumericCellValue());
            case BOOLEAN -> String.valueOf(cell.getBooleanCellValue());
            default -> "";
        };
    }

    private BigDecimal getCellNumeric(Row row, int col) {
        Cell cell = row.getCell(col);
        if (cell == null) return null;
        if (cell.getCellType() == CellType.NUMERIC) {
            return BigDecimal.valueOf(cell.getNumericCellValue());
        }
        if (cell.getCellType() == CellType.STRING) {
            String val = cell.getStringCellValue().trim();
            if (val.isEmpty()) return null;
            return new BigDecimal(val);
        }
        return null;
    }

    @Override
    public String saveMaterialReceipt(MaterialReceiptRequestDTO requestDTO) throws ValidationException {
        MaterialReceiptDto dto = requestDTO.getReceipt();
        String userId = requestDTO.getUserId();

        if (dto.getItems() == null || dto.getItems().isEmpty())
            throw new ValidationException("At least one material line item is required.");

        String currentStatus = null;
        if (dto.getReceiptId() != null) {
            currentStatus = repository.getStatus(dto.getReceiptId());

            boolean isEditable =
                    MaterialReceiptStatus.DRAFT.equals(currentStatus) ||
                    MaterialReceiptStatus.REJECTED.equals(currentStatus) ||
                    MaterialReceiptStatus.PENDING_REVIEW.equals(currentStatus) ||
                    MaterialReceiptStatus.PARTIALLY_ACCEPTED.equals(currentStatus);

            if (!isEditable)
                throw new ValidationException("Receipt can no longer be edited in its current status.");
        }

        if (MaterialReceiptStatus.PENDING_REVIEW.equals(dto.getStatus())) {
            if (dto.getBatchLotNo() == null || dto.getBatchLotNo().isBlank())
                throw new ValidationException("Batch/Lot No. is mandatory.");
            if (dto.getDeliveryDate() != null && dto.getDeliveryDate().isAfter(LocalDate.now()))
                throw new ValidationException("Delivery date cannot be in the future.");
            for (ReceiptItemDto item : dto.getItems()) {
                if (item.getQuantity() == null || item.getQuantity().compareTo(BigDecimal.ZERO) <= 0)
                    throw new ValidationException("Quantity must be greater than zero.");
            }
            // checkMandatoryDocuments(dto);  // still disabled per earlier decision
        }

        // Resubmission = editing something that was already reviewed (in any way)
        // and pushing it back into the review queue. Any non-DRAFT status editing,
        // when saved as PENDING_REVIEW, counts as a fresh review cycle.
        boolean isResubmission = dto.getReceiptId() != null
                && MaterialReceiptStatus.PENDING_REVIEW.equals(dto.getStatus())
                && !MaterialReceiptStatus.DRAFT.equals(currentStatus);

        if (dto.getReceiptDocumentFiles() != null) {
            attachUploadedFilePaths(dto);
        }

        return repository.save(dto, userId, requestDTO.getUserName(), requestDTO.getUserRoleCode(), isResubmission);
    }
    
    private void attachUploadedFilePaths(MaterialReceiptDto dto) {
        MultipartFile[] files = dto.getReceiptDocumentFiles();
        if (files == null || files.length == 0) return;

        // both brand-new documents AND existing documents being replaced need a file matched
        List<ReceiptDocumentDto> docsNeedingFiles = dto.getDocuments().stream()
                .filter(d -> d.getDocId() == null || d.isHasNewFile())
                .toList();

        for (int i = 0; i < files.length && i < docsNeedingFiles.size(); i++) {
            String savedPath = repository.store(files[i]);
            docsNeedingFiles.get(i).setFilePath(savedPath);
        }
    }

 
    
    @Override
    public void decideMaterialReceipt(ReceiptDecisionRequestDTO requestDTO) throws ValidationException {
        ReceiptDecisionDto dto = requestDTO.getDecision();
        String engineerId = requestDTO.getUserId();

        if (dto.getReceiptId() == null || dto.getReceiptId().isBlank())
            throw new ValidationException("Receipt ID is required.");

        String currentStatus = repository.getStatus(dto.getReceiptId());
        if (!"PENDING_REVIEW".equals(currentStatus))
            throw new ValidationException("Only receipts pending review can be decided.");

        if ("RETURN".equals(dto.getAction())) {
            if (dto.getRemarks() == null || dto.getRemarks().isBlank())
                throw new ValidationException("Remarks are mandatory when returning for correction.");

            repository.recordDecision(dto.getReceiptId(), "REJECTED", "RETURN_FOR_CORRECTION",
                    dto.getRemarks(), engineerId, requestDTO.getUserName());

        //    notificationService.notifyDecision(dto.getReceiptId(), "REJECTED");
            return;
        }

        if ("FINALIZE".equals(dto.getAction())) {
            if (dto.getItems() == null || dto.getItems().isEmpty())
                throw new ValidationException("Item decisions are required to finalize review.");

            for (ItemDecisionDto item : dto.getItems()) {
                if (item.getItemDecision() == null ||
                    !List.of("ACCEPTED", "PARTIALLY_ACCEPTED", "REJECTED").contains(item.getItemDecision()))
                    throw new ValidationException("Each item must have a valid decision (Accepted, Partially Accepted, or Rejected).");

                repository.updateItemVerification(item.getItemId(), item.getVerifiedQuantity(),
                        item.getEngineerItemRemarks(), item.getItemDecision());
            }

            String headerStatus = deriveHeaderStatus(dto.getItems());

            repository.recordDecision(dto.getReceiptId(), headerStatus, "FINALIZE_REVIEW",
                    dto.getRemarks(), engineerId, requestDTO.getUserName());

            // ---- TEST OBLIGATION GENERATION — per accepted item, not per receipt ----
            for (ItemDecisionDto item : dto.getItems()) {
                if ("ACCEPTED".equals(item.getItemDecision())) {
                    MaterialReceiptItemTestInfo info = repository.getItemInfoForTestGeneration(item.getItemId());

                    testGenerationEngineService.generateForMaterialReceipt(
                            info.getProjectId(),
                            info.getSectionId() != null ? info.getSectionId().longValue() : null,
                            info.getContractId(),
                            info.getMaterialCode(),
                            info.getMaterialName(),
                            info.getBatchLotNo(),
                            item.getVerifiedQuantity(),
                            Long.valueOf(item.getItemId()),
                            null
                    );
                }
            }

          //  notificationService.notifyDecision(dto.getReceiptId(), headerStatus);
            return;
        }

        throw new ValidationException("Invalid action. Must be RETURN or FINALIZE.");
    }

    private String deriveHeaderStatus(List<ItemDecisionDto> items) {
        boolean anyRejected = items.stream().anyMatch(i -> "REJECTED".equals(i.getItemDecision()));
        if (anyRejected) return "REJECTED";

        boolean allAccepted = items.stream().allMatch(i -> "ACCEPTED".equals(i.getItemDecision()));
        if (allAccepted) return "ACCEPTED";

        return "PARTIALLY_ACCEPTED";
    }
    
    @Override
    public PagedResponse<MaterialReceipt> materialReceiptList(MaterialReceipt obj) throws Exception {
        return repository.getmaterialReceiptList(obj);
    }


	@Override
	public FilterOptionsResponse getFilterOptions(MaterialReceipt obj) throws Exception {
	
		return repository.getFilterOptions(obj);
	}
	
	@Override
	public MaterialReceiptViewDTO getMaterialReceiptDetail(String receiptId, MaterialReceiptListRequestDTO req) {
	    MaterialReceiptViewDTO receipt = repository.getReceiptHeader(receiptId);
	    if (receipt == null) {
	        return null;
	    }

	    // access check — same role rules as the list endpoint
	    if (!CommonConstants.ROLE_CODE_IT_ADMIN.equals(req.getUserRoleCode())) {
	        boolean allowed = repository.checkReceiptAccess(receiptId, req.getUserId(), req.getUserRoleCode());
	        if (!allowed) {
	            throw new AccessDeniedException("Not authorized to view this receipt.");
	        }
	    }

	    receipt.setItems(repository.getReceiptItems(receiptId));
	    receipt.setDocuments(repository.getReceiptDocuments(receiptId));

	    return receipt;
	}


	@Override
	public String getDocumentFilePath(Integer docId) {
	
		return repository.getDocumentFilePath( docId) ;
	}


    @Override
    public List<TestDropdownDTO> getTestsByMaterial(String materialCode) {
      
        return repository.getTestsByMaterial( materialCode) ;
    }

}
