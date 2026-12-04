package com.er.erbackend.service;

import java.util.*;
import java.util.function.Consumer;
import java.util.regex.*;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.math.BigDecimal;
import org.apache.poi.ss.usermodel.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.er.erbackend.entity.EpcBillBank;
import com.er.erbackend.repo.EpcBillBankRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class EpcBillBankImportService {
	
	
	    private final EpcBillBankRepository repository;

	    @Transactional
	    public Map<String, Object> importExcel(
	            MultipartFile file,
	            String projectId,
	            String contractId,
	            String contractShortName,
	            String userId) throws Exception {

	        int inserted = 0;
	        int skipped = 0;
	        int invalid = 0;

	        List<String> errors = new ArrayList<>();

	        try (Workbook workbook = WorkbookFactory.create(file.getInputStream())) {

	            Sheet sheet = workbook.getSheetAt(0);

	            // Excel row 4 is the first data row
	            for (int rowIndex = 4; rowIndex <= sheet.getLastRowNum(); rowIndex++) {

	                Row row = sheet.getRow(rowIndex);

	                if (row == null || isEmptyRow(row)) {
	                    continue;
	                }

	                try {
	                    EpcBillBank bill = parseRow(
	                        row,
	                        projectId,
	                        contractId,
	                        contractShortName,
	                        file.getOriginalFilename(),
	                        userId
	                    );

	                    if (bill.getBillNo() == null || bill.getBillNo().isBlank()) {
	                        invalid++;
	                        errors.add("Excel row " + (rowIndex + 1)
	                                   + ": Bill Number is missing");
	                        continue;
	                    }

	                    // Existing bill = skip, do not update
	                    if (repository.existsByContractIdAndBillNo(
	                            contractId, bill.getBillNo())) {
	                        skipped++;
	                        continue;
	                    }

	                    repository.save(bill);
	                    inserted++;

	                } catch (Exception ex) {
	                    invalid++;
	                    errors.add(
	                        "Excel row " + (rowIndex + 1) + ": " + ex.getMessage()
	                    );
	                }
	            }
	        }

	        Map<String, Object> result = new LinkedHashMap<>();
	        result.put("totalRows", inserted + skipped + invalid);
	        result.put("inserted", inserted);
	        result.put("skippedDuplicates", skipped);
	        result.put("invalidRows", invalid);
	        result.put("errors", errors);

	        return result;
	    }

	    private boolean isEmptyRow(Row row) {
	        for (int i = 0; i < 12; i++) {
	            Cell cell = row.getCell(i);
	            if (cell != null && cell.getCellType() != CellType.BLANK
	                    && !cell.toString().trim().isEmpty()) {
	                return false;
	            }
	        }
	        return true;
	    }

	    private EpcBillBank parseRow(
	            Row row,
	            String projectId,
	            String contractId,
	            String contractShortName,
	            String sourceFile,
	            String userId) {

	        EpcBillBank b = new EpcBillBank();

	        b.setProjectId(projectId);
	        b.setContractId(contractId);
	        b.setContractShortName(contractShortName);

	        // B - Bill Number, Bill Date, Bill Type
	        parseBillCell(cell(row, 1), b);

	        // C - IPC number and period
	        parseIpcCell(cell(row, 2), b);

	        // D - LOA number
	        b.setLoaNo(cell(row, 3));

	        // E - Agreement Number
	        b.setAgreementNo(cell(row, 4));

	        // F - Work Name
	        b.setWorkName(cell(row, 5));

	        // G - Current stage
	        b.setCurrentStage(cell(row, 6));

	        // H - Certified by
	        b.setCertifiedBy(cell(row, 7));

	        // I - CO6 Number and date
	        parseNumberDate(cell(row, 8),
	                b::setCo6Number, b::setCo6Date);

	        // J - Paid Amount and date
	        parseAmountDate(cell(row, 9),
	                b::setPaidAmount, b::setPaidDate);

	        // K - Return Reason and Return Date
	        parseReasonDate(cell(row, 10),
	                b::setReturnReason, b::setReturnDate);

	        // L - Mode of processing
	        b.setProcessingMode(cell(row, 11));

	        b.setSourceFile(sourceFile);
	        b.setUploadedBy(userId);

	        return b;
	    }

	    private String cell(Row row, int index) {
	        if (row.getCell(index) == null) return "";
	        return new DataFormatter().formatCellValue(row.getCell(index)).trim();
	    }

	    private static final Pattern BILL_PATTERN = Pattern.compile(
	    	    "^(.+?)\\s*\\((\\d{2}/\\d{2}/\\d{4})\\)\\s*\\((.+)\\)$"
	    	);

	    	private static final Pattern NUMBER_DATE_PATTERN = Pattern.compile(
	    	    "^(.+?)\\s*\\((\\d{2}/\\d{2}/\\d{4})\\)$"
	    	);

	    	private static final Pattern IPC_PATTERN = Pattern.compile(
	    	    "^(.+?)\\s*\\((.+)\\)$"
	    	);

	    	private static final DateTimeFormatter DATE_FORMAT =
	    	    DateTimeFormatter.ofPattern("dd/MM/yyyy");

	    	private LocalDate parseDate(String value) {
	    	    if (value == null || value.isBlank()) return null;

	    	    try {
	    	        return LocalDate.parse(value.trim(), DATE_FORMAT);
	    	    } catch (Exception e) {
	    	        return null;
	    	    }
	    	}

	    	private void parseBillCell(String value, EpcBillBank b) {
	    	    if (value == null || value.isBlank()) return;

	    	    Matcher m = BILL_PATTERN.matcher(value.trim());

	    	    if (m.matches()) {
	    	        b.setBillNo(m.group(1).trim());
	    	        b.setBillDate(parseDate(m.group(2)));
	    	        b.setBillType(m.group(3).trim());
	    	    } else {
	    	        // Keep bill number if the format differs
	    	        b.setBillNo(value.trim());
	    	    }
	    	}

	    	private void parseIpcCell(String value, EpcBillBank b) {
	    	    if (value == null || value.isBlank()) return;

	    	    Matcher m = IPC_PATTERN.matcher(value.trim());

	    	    if (m.matches()) {
	    	        b.setIpcNo(m.group(1).trim());
	    	        b.setIpcPeriod(m.group(2).trim());
	    	    } else {
	    	        b.setIpcNo(value.trim());
	    	    }
	    	}

	    	private void parseNumberDate(
	    	        String value,
	    	        Consumer<String> numberSetter,
	    	        Consumer<LocalDate> dateSetter) {

	    	    if (value == null || value.isBlank()) return;

	    	    Matcher m = NUMBER_DATE_PATTERN.matcher(value.trim());

	    	    if (m.matches()) {
	    	        numberSetter.accept(m.group(1).trim());
	    	        dateSetter.accept(parseDate(m.group(2)));
	    	    } else {
	    	        numberSetter.accept(value.trim());
	    	    }
	    	}

	    	private void parseAmountDate(
	    	        String value,
	    	        Consumer<BigDecimal> amountSetter,
	    	        Consumer<LocalDate> dateSetter) {

	    	    if (value == null || value.isBlank()) return;

	    	    Matcher m = NUMBER_DATE_PATTERN.matcher(value.trim());

	    	    String amount = value.trim();
	    	    String date = null;

	    	    if (m.matches()) {
	    	        amount = m.group(1).trim();
	    	        date = m.group(2).trim();
	    	    }

	    	    amount = amount.replace(",", "").replace("₹", "").trim();

	    	    try {
	    	        amountSetter.accept(new BigDecimal(amount));
	    	    } catch (Exception ignored) {
	    	        amountSetter.accept(null);
	    	    }

	    	    dateSetter.accept(parseDate(date));
	    	}

	    	private void parseReasonDate(
	    	        String value,
	    	        Consumer<String> reasonSetter,
	    	        Consumer<LocalDate> dateSetter) {

	    	    if (value == null || value.isBlank()) return;

	    	    Matcher m = NUMBER_DATE_PATTERN.matcher(value.trim());

	    	    if (m.matches()) {
	    	        reasonSetter.accept(m.group(1).trim());
	    	        dateSetter.accept(parseDate(m.group(2)));
	    	    } else {
	    	        reasonSetter.accept(value.trim());
	    	    }
	    	}	}


