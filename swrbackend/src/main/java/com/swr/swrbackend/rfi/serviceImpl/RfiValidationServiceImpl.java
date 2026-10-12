package com.swr.swrbackend.rfi.serviceImpl;

import java.awt.Color;
import java.io.File;
import java.io.IOException;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.font.PDFont;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.swr.swrbackend.rfi.constants.ESignStatus;
import com.swr.swrbackend.rfi.constants.EnumRfiStatus;
import com.swr.swrbackend.rfi.constants.EnumValidation;
import com.swr.swrbackend.rfi.constants.InspectionWorkFlowStatus;
import com.swr.swrbackend.rfi.dto.AttachmentFileDTO;
import com.swr.swrbackend.rfi.dto.ChecklistItemDTO;
import com.swr.swrbackend.rfi.dto.ChecklistTableDataDTO;
import com.swr.swrbackend.rfi.dto.ChecklistsDTO;
import com.swr.swrbackend.rfi.dto.ContractFilterDto;
import com.swr.swrbackend.rfi.dto.EnclosureDTO;
import com.swr.swrbackend.rfi.dto.GetRfiDTO;
import com.swr.swrbackend.rfi.dto.MaterialInspectionDetailsDTO;
import com.swr.swrbackend.rfi.dto.MeasurementDTO;
import com.swr.swrbackend.rfi.dto.ProjectFilterDto;
import com.swr.swrbackend.rfi.dto.RfiCategoryFilterDto;
import com.swr.swrbackend.rfi.dto.RfiDetailsDTO;
import com.swr.swrbackend.rfi.dto.RfiReportDTO;
import com.swr.swrbackend.rfi.dto.RfiStatusProjection;
import com.swr.swrbackend.rfi.dto.RfiValidateDTO;
import com.swr.swrbackend.rfi.dto.ValidationFilterRequestDto;
import com.swr.swrbackend.rfi.dto.WorkInspectionDetailsDTO;
import com.swr.swrbackend.rfi.entity.RFI;
import com.swr.swrbackend.rfi.entity.RFIInspectionDetails;
import com.swr.swrbackend.rfi.entity.RfiValidation;
import com.swr.swrbackend.rfi.repository.ChecklistDescriptionRepository;
import com.swr.swrbackend.rfi.repository.MeasurementsRepository;
import com.swr.swrbackend.rfi.repository.RFIEnclosureRepository;
import com.swr.swrbackend.rfi.repository.RFIInspectionDetailsRepository;
import com.swr.swrbackend.rfi.repository.RFIRepository;
import com.swr.swrbackend.rfi.repository.RfiContractRepository;
import com.swr.swrbackend.rfi.repository.RfiValidationRepository;
import com.swr.swrbackend.rfi.service.RfiValidationService;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import java.nio.file.Files;
import java.nio.file.StandardCopyOption;



@Service
@RequiredArgsConstructor
public class RfiValidationServiceImpl implements RfiValidationService {

	private final RFIRepository rfiRepository;
	private final RfiValidationRepository rfiValidationRepository;
	private final ChecklistDescriptionRepository checklistDescriptionRepository;
	private final RFIEnclosureRepository enclosureRepository;
	private final MeasurementsRepository measurementsRepository;
	private final RFIInspectionDetailsRepository inspRepo;
	private final RfiContractRepository contractRepository;

	
    @Value("${rfi.pdf.storage-path}")
    private String pdfStoragePath;


	@Autowired
	private RFIEmailService emailService;
	
	

	@Override
	public List<GetRfiDTO> showValidations(
	        String userRole,
	        String userType,
	        String userId,
	        String department,
	        String userName,
	        String designation,
	        ValidationFilterRequestDto request) {

	    boolean isAdmin =
	            "IT Admin".equalsIgnoreCase(userRole)
	            || "Data Admin".equalsIgnoreCase(userRole);

	    boolean isDyHod =
	            "DyHOD".equalsIgnoreCase(userType);

	    boolean isEngineer =
	            "Engg".equalsIgnoreCase(department);


	    String projectId = null;
	    String contractId = null;
	    String rfiCategory = null;


	    if (request != null) {

	        if (request.getProjectId() != null
	                && !request.getProjectId().trim().isEmpty()) {

	            projectId = request.getProjectId().trim();
	        }


	        if (request.getContractId() != null
	                && !request.getContractId().trim().isEmpty()) {

	            contractId = request.getContractId().trim();
	        }


	        if (request.getRfiCategory() != null
	                && !request.getRfiCategory().trim().isEmpty()) {

	            rfiCategory = request.getRfiCategory().trim();
	        }
	    }


	    System.out.println("========== VALIDATION FILTER ==========");
	    System.out.println("User Role    : " + userRole);
	    System.out.println("User Type    : " + userType);
	    System.out.println("User ID      : " + userId);
	    System.out.println("Department   : " + department);
	    System.out.println("Project ID   : " + projectId);
	    System.out.println("Contract ID  : " + contractId);
	    System.out.println("RFI Category : " + rfiCategory);
	    System.out.println("=======================================");


	    if (isAdmin) {

	        return rfiRepository.getRfiValidationsItAdmin(
	                projectId,
	                contractId,
	                rfiCategory
	        );
	    }


	    if (isDyHod) {

	        return rfiRepository.getRfiValidationsDyHod(
	                userId,
	                projectId,
	                contractId,
	                rfiCategory
	        );
	    }


	    if (isEngineer) {

	        return rfiRepository.getRfiValidationsAssignedBy(
	                userId,
	                projectId,
	                contractId,
	                rfiCategory
	        );
	    }


	    return Collections.emptyList();
	}
	
	
	

	private List<AttachmentFileDTO> parseAttachmentData(String attachmentData) {
		if (attachmentData == null || attachmentData.trim().isEmpty()) {
			return new ArrayList<>();
		}

		List<AttachmentFileDTO> list = new ArrayList<>();

		String[] items = attachmentData.split("\\|\\|"); // split ||

		for (String item : items) {
			if (item == null || item.trim().isEmpty())
				continue;

			item = item.replace("##", "");

			String[] parts = item.split("::", 2);
			String fileName = parts.length > 0 ? parts[0].trim() : "";
			String desc = parts.length > 1 ? parts[1].trim() : "";

			list.add(new AttachmentFileDTO(fileName, desc));
		}

		return list;
	}

	@Override
	public RfiDetailsDTO getRfiPreview(Long rfiId) {
		List<RfiReportDTO> reportList = rfiRepository.getRfiReportDetails(rfiId);
		
		 String contractor = reportList.get(0).getContractor();
		 
		 String rfiCategory = reportList.get(0).getRfiCategory();

		    Optional<String> companyName =
		            contractRepository.findContractCompanyNameByCreatedUser(contractor);

		    contractor = companyName.isPresent()
		            ? contractor + " - " + companyName.get()
		            : contractor;
		    reportList.get(0).setContractor(contractor);
		    
		RfiReportDTO report = reportList.isEmpty() ? null : reportList.get(0);
		String data = report.getAttachmentData();
		report.setAttachments(parseAttachmentData(data));
		List<MeasurementDTO> measurementDetails =
		        measurementsRepository.findMeasurementByRfiId(rfiId);

		if (measurementDetails == null) {
		    measurementDetails = new ArrayList<>();
		}
		
	    List<MaterialInspectionDetailsDTO> materialDetails = null;
	    List<WorkInspectionDetailsDTO> workDetails = null;
		
		
	    if (rfiCategory != null) {

	        if ("MATERIAL".equalsIgnoreCase(
	        		rfiCategory
	        )) {

	            materialDetails =
	                    rfiRepository
	                            .findMaterialInspectionDetails(rfiId);

	        } else if ("WORK".equalsIgnoreCase(
	        		rfiCategory
	        )) {

	            workDetails =
	                    rfiRepository
	                            .findWorkInspectionDetails(rfiId);
	        }
	    }

		List<ChecklistTableDataDTO> rows =
	            checklistDescriptionRepository.findChecklistItemsByRfiId(rfiId);

	    Map<String, ChecklistsDTO> groupedChecklist = new LinkedHashMap<>();

	    for (ChecklistTableDataDTO row : rows) {

	        String key =
	                row.getRfiDescription() + "|" +
	                row.getEnclosureName();

	        ChecklistsDTO dto = groupedChecklist.computeIfAbsent(
	                key,
	                k -> {
	                    ChecklistsDTO c = new ChecklistsDTO();
	                    c.setRfiDescription(row.getRfiDescription());
	                    c.setEnclosureName(row.getEnclosureName());
	                    c.setGradeOfConcrete(row.getGradeOfConcrete());
	                    c.setChecklist(new ArrayList<>());
	                    return c;
	                });

	        dto.getChecklist().add(
	                new ChecklistItemDTO(
	                        row.getChecklistDescription(),
	                        row.getConStatus(),
	                        row.getAeStatus(),
	                        row.getContractorRemark(),
	                        row.getAeRemark()
	                )
	        );
	    }

	    List<ChecklistsDTO> checklist =
	            new ArrayList<>(groupedChecklist.values());
	    List<EnclosureDTO> enclosures = enclosureRepository.findEnclosuresByRfiId(rfiId);

		return new RfiDetailsDTO(report, checklist, enclosures, measurementDetails,materialDetails,
	            workDetails);
	}

	@Override
	@Transactional
	public String sendRfiForValidation(Long rfiId, EnumValidation validationAuth) {
		Optional<RfiStatusProjection> rfiProjOpt = rfiRepository.findStatusById(rfiId);

		if (rfiProjOpt.isEmpty()) {
			return "RFI not found.";
		}
		RfiStatusProjection rfi = rfiProjOpt.get();
//		System.out.println("RFI ID: " + rfi.getId() + ", Status: " + rfi.getStatus() + ", Approval Status: "
//				+ rfi.getApprovalStatus());

		if (EnumRfiStatus.VALIDATION_PENDING.name().equalsIgnoreCase(rfi.getStatus())) {
			return "RFI has already been sent for validation.";
		}

		if (EnumRfiStatus.INSPECTION_DONE.name().equalsIgnoreCase(rfi.getStatus())) {
			return "RFI has already been Closed.";
		}

		if (!EnumRfiStatus.INSPECTED_BY_AE.name().equalsIgnoreCase(rfi.getStatus())) {
			return "RFI has not been inspected yet by the engineer.";
		}

		if (rfi.getApprovalStatus() == null) {
			return "Inspection Approval Status By Engineer is Pending...";
		}

		if (!"Accepted".equalsIgnoreCase(rfi.getApprovalStatus())) {
			return "Inspection was rejected  by the engineer.";
		}

		RFI fullRfi = rfiRepository.findById(rfi.getId()).orElseThrow(() -> new RuntimeException("RFI not found"));

		fullRfi.setStatus(EnumRfiStatus.VALIDATION_PENDING);

		RfiValidation validation = new RfiValidation();
		validation.setRfi(fullRfi);
		validation.setValidationAuthority(validationAuth);
		validation.setSentForValidationAt(LocalDateTime.now());

		if (fullRfi.getRfiValidations() == null) {
			fullRfi.setRfiValidations(new ArrayList<>());
		}

		fullRfi.getRfiValidations().add(validation);

		rfiRepository.save(fullRfi);

		return "RFI sent for validation successfully.";
	}
	
	
	private List<String> wrapText(String text, float maxWidth, PDFont font, float fontSize) throws IOException {
	    List<String> lines = new ArrayList<>();
	    StringBuilder line = new StringBuilder();

	    for (String word : text.split(" ")) {
	        String testLine = line + (line.length() == 0 ? "" : " ") + word;
	        float size = font.getStringWidth(testLine) / 1000 * fontSize;

	        if (size > maxWidth) {
	            lines.add(line.toString());
	            line = new StringBuilder(word);
	        } else {
	            if (line.length() > 0) line.append(" ");
	            line.append(word);
	        }
	    }
	    if (!line.isEmpty()) lines.add(line.toString());
	    return lines;
	}


    private void drawTickMark(PDPageContentStream content, float x, float y) throws IOException {
        content.setStrokingColor(Color.BLACK);
        content.setLineWidth(1.5f);
        content.moveTo(x - 2, y + 5);
        content.lineTo(x + 3, y - 1);
        content.lineTo(x + 10, y + 10);
        content.stroke();
    }
    
    private String sanitizePdfText(String text) {

        if (text == null) {
            return "";
        }

        return text
                .replace("\r", " ")
                .replace("\n", " ")
                .trim();
    }



	
    @Override
    @Transactional
    public boolean validateRfi(RfiValidateDTO dto) {

        // =========================================================
        // VALIDATE IDs FIRST
        // =========================================================

        Optional<RFI> rfiOpt =
                rfiRepository.findById(dto.getLong_rfi_id());

        Optional<RfiValidation> valOpt =
                rfiValidationRepository.findById(
                        dto.getLong_rfi_validate_id()
                );

        Optional<RFIInspectionDetails> inspOpt =
                inspRepo.findByRfiIdAndUploadedBy(
                        dto.getLong_rfi_id(),
                        "Engg"
                );

        if (rfiOpt.isEmpty() || valOpt.isEmpty()) {

            throw new RuntimeException(
                    "Invalid RFI or Validation ID."
            );
        }


        // =========================================================
        // GET ENTITIES
        // =========================================================

        RFI rfi = rfiOpt.get();

        RFIInspectionDetails inspection =
                inspOpt.orElse(new RFIInspectionDetails());

        RfiValidation validation =
                valOpt.get();


        // =========================================================
        // VALIDATE STATUS
        // =========================================================

        EnumValidation status =
                dto.getAction();

        if (status == null) {

            throw new RuntimeException(
                    "Validation action cannot be null."
            );
        }


        // =========================================================
        // RETURNED FOR CLARIFICATION
        // =========================================================

        if (status.equals(
                EnumValidation.Returned_For_Clarification
        )) {

            rfi.setStatus(
                    EnumRfiStatus.UNDER_ENGG_RECTIFICATION
            );

            rfi.setEStatus(
                    ESignStatus.CON_SUCCESS
            );

            inspection.setWorkStatus(
                    InspectionWorkFlowStatus.draft
            );

            inspection.setRectifyMessage(
                    dto.getComment()
            );

            inspRepo.save(inspection);

        } else {

            // =====================================================
            // APPROVED / REJECTED
            // =====================================================

            rfi.setStatus(
                    EnumRfiStatus.INSPECTION_DONE
            );
        }


        // =========================================================
        // SAVE VALIDATION DETAILS
        // =========================================================

        validation.setRemarks(
                dto.getRemarks()
        );

        validation.setEnumValidation(
                dto.getAction()
        );

        validation.setComment(
                dto.getComment()
        );

        validation.setValidatedByUserId(
                dto.getValidatedByUserId()
        );

        validation.setValidatedByUserName(
                dto.getValidatedByUserName()
        );

        validation.setValidatedOn(
                LocalDateTime.now()
        );

        rfiRepository.save(rfi);

        rfiValidationRepository.save(validation);


        // =========================================================
        // DO NOT STAMP PDF FOR CLARIFICATION
        // =========================================================

        if (status.equals(
                EnumValidation.Returned_For_Clarification
        )) {

            return true;
        }


        // =========================================================
        // STAMP VALIDATION DETAILS INTO PDF
        // =========================================================

        try {

            String txnId =
                    rfi.getTxn_id();

            String eSignedFilePath =
                    rfi.getESignedFilePath();


            if (eSignedFilePath == null ||
                eSignedFilePath.isBlank()) {

                throw new RuntimeException(
                        "E-signed PDF path is empty."
                );
            }


            File pdfFile =
                    new File(
                            pdfStoragePath,
                            eSignedFilePath
                    );


            if (!pdfFile.exists()) {

                throw new RuntimeException(
                        "Final PDF not found for stamping: "
                        + pdfFile.getAbsolutePath()
                );
            }


            // =====================================================
            // TEMP FILE
            // =====================================================

            File tempPdfFile =
                    new File(
                            pdfFile.getParentFile(),
                            pdfFile.getName()
                                    .replace(
                                            ".pdf",
                                            "_validation_temp.pdf"
                                    )
                    );


            // =====================================================
            // LOAD PDF - PDFBOX 3.0.5
            // =====================================================

            try (PDDocument document =
                         Loader.loadPDF(pdfFile)) {


                System.out.println(
                        "PDF pages before stamping: "
                        + document.getNumberOfPages()
                );


                // =================================================
                // PAGE INDEX
                // =================================================
                // getPage(0) = first page
                // getPage(1) = second page
                //
                // Your existing code uses getPage(1),
                // so validation is intentionally being printed
                // on the SECOND page.
                // =================================================

                if (document.getNumberOfPages() < 2) {

                    throw new RuntimeException(
                            "PDF does not contain a second page."
                    );
                }


                PDPage page =
                        document.getPage(1);


                // =================================================
                // COORDINATES
                // =================================================

                Map<String, float[]> coords =
                        new HashMap<>();

                coords.put(
                        "Approved",
                        new float[]{53, 758}
                );

                coords.put(
                        "Rejected",
                        new float[]{403, 758}
                );

                coords.put(
                        "Remarks",
                        new float[]{100, 736}
                );

                coords.put(
                        "Comment",
                        new float[]{55, 690}
                );

                coords.put(
                        "ValidatedBy",
                        new float[]{115, 587}
                );

                coords.put(
                        "ValidatedOn",
                        new float[]{470, 587}
                );


                // =================================================
                // PDFBOX 3.0.5 FONTS
                // =================================================

                PDFont normalFont =
                        new PDType1Font(
                                Standard14Fonts.FontName.HELVETICA
                        );

                PDFont boldFont =
                        new PDType1Font(
                                Standard14Fonts.FontName.HELVETICA_BOLD
                        );


                // =================================================
                // APPEND TO EXISTING CONTENT
                // =================================================
                //
                // resetContext = true is important when the
                // existing PDF has graphics transformations.
                // =================================================

                try (PDPageContentStream content =
                             new PDPageContentStream(
                                     document,
                                     page,
                                     PDPageContentStream.AppendMode.APPEND,
                                     true,
                                     true
                             )) {


                    // =================================================
                    // APPROVED / REJECTED TICK
                    // =================================================

                    if (status.equals(
                            EnumValidation.APPROVED
                    )) {

                        float[] pos =
                                coords.get("Approved");

                        drawTickMark(
                                content,
                                pos[0],
                                pos[1]
                        );

                    } else if (status.equals(
                            EnumValidation.REJECTED
                    )) {

                        float[] pos =
                                coords.get("Rejected");

                        drawTickMark(
                                content,
                                pos[0],
                                pos[1]
                        );
                    }


                    // =================================================
                    // REMARKS
                    // =================================================

                    if (dto.getRemarks() != null &&
                        !dto.getRemarks().isBlank()) {

                        float[] pos =
                                coords.get("Remarks");

                        content.beginText();

                        content.setFont(
                                boldFont,
                                10
                        );

                        content.newLineAtOffset(
                                pos[0],
                                pos[1]
                        );

                        content.showText(
                                sanitizePdfText(
                                        dto.getRemarks()
                                )
                        );

                        content.endText();
                    }


                    // =================================================
                    // COMMENT
                    // =================================================

                    if (dto.getComment() != null &&
                        !dto.getComment().isBlank()) {

                        float[] pos =
                                coords.get("Comment");

                        float startX =
                                pos[0];

                        float startY =
                                pos[1];

                        float lineHeight =
                                12;

                        float maxWidth =
                                460;


                        List<String> lines =
                                wrapText(
                                        dto.getComment(),
                                        maxWidth,
                                        normalFont,
                                        10
                                );


                        content.setFont(
                                normalFont,
                                10
                        );


                        for (String line : lines) {

                            content.beginText();

                            content.newLineAtOffset(
                                    startX,
                                    startY
                            );

                            content.showText(
                                    sanitizePdfText(line)
                            );

                            content.endText();

                            startY -= lineHeight;
                        }
                    }


                    // =================================================
                    // VALIDATED BY
                    // =================================================

                    float[] vb =
                            coords.get("ValidatedBy");

                    content.beginText();

                    content.setFont(
                            normalFont,
                            10
                    );

                    content.newLineAtOffset(
                            vb[0],
                            vb[1]
                    );

                    content.showText(
                            sanitizePdfText(
                                    dto.getValidatedByUserName()
                            )
                    );

                    content.endText();


                    // =================================================
                    // VALIDATED ON
                    // =================================================

                    float[] vo =
                            coords.get("ValidatedOn");

                    content.beginText();

                    content.setFont(
                            normalFont,
                            10
                    );

                    content.newLineAtOffset(
                            vo[0],
                            vo[1]
                    );

                    content.showText(
                            LocalDate.now().toString()
                    );

                    content.endText();
                }


                // =====================================================
                // SAVE TO TEMP FILE
                // =====================================================

                document.save(tempPdfFile);
            }


            // =========================================================
            // VERIFY TEMP PDF
            // =========================================================

            if (!tempPdfFile.exists() ||
                tempPdfFile.length() == 0) {

                throw new RuntimeException(
                        "Temporary validation PDF was not created."
                );
            }


            // =========================================================
            // REPLACE ORIGINAL PDF
            // =========================================================

            Files.move(
                    tempPdfFile.toPath(),
                    pdfFile.toPath(),
                    StandardCopyOption.REPLACE_EXISTING
            );


            System.out.println(
                    "Validation successfully stamped into PDF: "
                    + pdfFile.getAbsolutePath()
            );


        } catch (Exception e) {

            e.printStackTrace();

            return false;
        }


        // =========================================================
        // EMAIL
        // =========================================================

        // emailService.sendValidationMail(rfi, validation);


        return true;
    }

	
	
	// ===================== PROJECT FILTER =====================

	@Override
	public List<ProjectFilterDto> getValidationProjectFilter(
	        String userRole,
	        String userType,
	        String userId,
	        String department,
	        ValidationFilterRequestDto request) {

	    boolean isAdmin =
	            "IT Admin".equalsIgnoreCase(userRole)
	            || "Data Admin".equalsIgnoreCase(userRole);

	    boolean isDyHod =
	            "DyHOD".equalsIgnoreCase(userType);

	    boolean isEngineer =
	            "Engg".equalsIgnoreCase(department);


	    String contractId =
	            request != null
	                    && request.getContractId() != null
	                    && !request.getContractId().trim().isEmpty()
	                    ? request.getContractId().trim()
	                    : null;

	    String rfiCategory =
	            request != null
	                    && request.getRfiCategory() != null
	                    && !request.getRfiCategory().trim().isEmpty()
	                    ? request.getRfiCategory().trim()
	                    : null;


	    if (isAdmin) {

	        return rfiRepository.getValidationProjectsItAdmin(
	                contractId,
	                rfiCategory
	        );
	    }


	    if (isDyHod) {

	        return rfiRepository.getValidationProjectsDyHod(
	                userId,
	                contractId,
	                rfiCategory
	        );
	    }


	    if (isEngineer) {

	        return rfiRepository.getValidationProjectsAssignedBy(
	                userId,
	                contractId,
	                rfiCategory
	        );
	    }


	    return Collections.emptyList();
	}


	// ===================== CONTRACT FILTER =====================

	@Override
	public List<ContractFilterDto> getValidationContractFilter(
	        String userRole,
	        String userType,
	        String userId,
	        String department,
	        ValidationFilterRequestDto request) {

	    boolean isAdmin =
	            "IT Admin".equalsIgnoreCase(userRole)
	            || "Data Admin".equalsIgnoreCase(userRole);

	    boolean isDyHod =
	            "DyHOD".equalsIgnoreCase(userType);

	    boolean isEngineer =
	            "Engg".equalsIgnoreCase(department);


	    String projectId =
	            request != null
	                    && request.getProjectId() != null
	                    && !request.getProjectId().trim().isEmpty()
	                    ? request.getProjectId().trim()
	                    : null;

	    String rfiCategory =
	            request != null
	                    && request.getRfiCategory() != null
	                    && !request.getRfiCategory().trim().isEmpty()
	                    ? request.getRfiCategory().trim()
	                    : null;


	    if (isAdmin) {

	        return rfiRepository.getValidationContractsItAdmin(
	                projectId,
	                rfiCategory
	        );
	    }


	    if (isDyHod) {

	        return rfiRepository.getValidationContractsDyHod(
	                userId,
	                projectId,
	                rfiCategory
	        );
	    }


	    if (isEngineer) {

	        return rfiRepository.getValidationContractsAssignedBy(
	                userId,
	                projectId,
	                rfiCategory
	        );
	    }


	    return Collections.emptyList();
	}


	// ===================== RFI CATEGORY FILTER =====================

	@Override
	public List<RfiCategoryFilterDto> getValidationRfiCategoryFilter(
	        String userRole,
	        String userType,
	        String userId,
	        String department,
	        ValidationFilterRequestDto request) {

	    boolean isAdmin =
	            "IT Admin".equalsIgnoreCase(userRole)
	            || "Data Admin".equalsIgnoreCase(userRole);

	    boolean isDyHod =
	            "DyHOD".equalsIgnoreCase(userType);

	    boolean isEngineer =
	            "Engg".equalsIgnoreCase(department);


	    String projectId =
	            request != null
	                    && request.getProjectId() != null
	                    && !request.getProjectId().trim().isEmpty()
	                    ? request.getProjectId().trim()
	                    : null;

	    String contractId =
	            request != null
	                    && request.getContractId() != null
	                    && !request.getContractId().trim().isEmpty()
	                    ? request.getContractId().trim()
	                    : null;


	    if (isAdmin) {

	        return rfiRepository.getValidationRfiCategoriesItAdmin(
	                projectId,
	                contractId
	        );
	    }


	    if (isDyHod) {

	        return rfiRepository.getValidationRfiCategoriesDyHod(
	                userId,
	                projectId,
	                contractId
	        );
	    }


	    if (isEngineer) {

	        return rfiRepository.getValidationRfiCategoriesAssignedBy(
	                userId,
	                projectId,
	                contractId
	        );
	    }


	    return Collections.emptyList();
	}


}