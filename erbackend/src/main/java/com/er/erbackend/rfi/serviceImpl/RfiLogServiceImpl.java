package com.er.erbackend.rfi.serviceImpl;

import java.io.File;
import java.io.FileNotFoundException;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.er.erbackend.rfi.dto.AttachmentFileDTO;
import com.er.erbackend.rfi.dto.ChecklistItemDTO;
import com.er.erbackend.rfi.dto.ChecklistTableDataDTO;
import com.er.erbackend.rfi.dto.ChecklistsDTO;
import com.er.erbackend.rfi.dto.ContractDropdownDTO;
import com.er.erbackend.rfi.dto.ContractFilterDto;
import com.er.erbackend.rfi.dto.EnclosureDTO;
import com.er.erbackend.rfi.dto.TestFilterDto;
import com.er.erbackend.rfi.dto.MaterialFilterDto;
import com.er.erbackend.rfi.dto.MaterialInspectionDetailsDTO;
import com.er.erbackend.rfi.dto.MeasurementBoqDetailsDTO;
import com.er.erbackend.rfi.dto.MeasurementBoqDetailsProjection;
import com.er.erbackend.rfi.dto.MeasurementDTO;
import com.er.erbackend.rfi.dto.ProjectFilterDto;
import com.er.erbackend.rfi.dto.QualitySafetyFilterDto;
import com.er.erbackend.rfi.dto.RfiCategoryFilterDto;
import com.er.erbackend.rfi.dto.RfiCategoryPermissionDto;
import com.er.erbackend.rfi.dto.RfiDetailsLogDTO;
import com.er.erbackend.rfi.dto.RfiLogDTO;
import com.er.erbackend.rfi.dto.RfiLogFilterRequestDto;
import com.er.erbackend.rfi.dto.RfiLogWrappedDTO;
import com.er.erbackend.rfi.dto.RfiValidationHistoryDTO;
import com.er.erbackend.rfi.dto.StructureFilterDto;
import com.er.erbackend.rfi.dto.StructureTypeFilterDto;
import com.er.erbackend.rfi.dto.ValidationFileProjection;
import com.er.erbackend.rfi.dto.ValidationSiteImageProjection;
import com.er.erbackend.rfi.dto.WorkInspectionDetailsDTO;
import com.er.erbackend.rfi.repository.ChecklistDescriptionRepository;
import com.er.erbackend.rfi.repository.MeasurementsRepository;
import com.er.erbackend.rfi.repository.RFIEnclosureRepository;
import com.er.erbackend.rfi.repository.RFIRepository;
import com.er.erbackend.rfi.repository.RfiContractRepository;
import com.er.erbackend.rfi.repository.RfiContractorRepository;
import com.er.erbackend.rfi.repository.RfiSwrUserRepository;
import com.er.erbackend.rfi.repository.RfiValidationRepository;
import com.er.erbackend.rfi.service.InspectionService;
import com.er.erbackend.rfi.service.RFIService;
import com.er.erbackend.rfi.service.RfiLogService;

import com.er.erbackend.rfi.dto.ComponentFilterDto;
import com.er.erbackend.rfi.dto.ElementFilterDto;

import lombok.RequiredArgsConstructor;



@Service
@RequiredArgsConstructor
public class RfiLogServiceImpl implements RfiLogService {

	private final RFIRepository rfiRepository;
	private final ChecklistDescriptionRepository checklistDescriptionRepository;
	private final RFIEnclosureRepository enclosureRepository;
	private final MeasurementsRepository measurementsRepository;
	private final RfiSwrUserRepository userRepository;
	private final InspectionService inspService;
	private final RfiContractorRepository contractorRepo;
	private final RFIService rfiService;
	private final RfiValidationRepository rfiValidationRepository;

	   @Value("${rfi.pdf.storage-path}")
	    private String pdfStoragePath;
	   
	   
	public List<String> getAllowedContractsforContractor(String userId) {

		if (userId == null) {
			return Collections.emptyList();
		}

		String contractorId = contractorRepo.findContractorIdByUserId(userId);
		System.out.println("Resolved contractorId for user " + userId + ": " + contractorId);

		List<ContractDropdownDTO> allowedContracts = rfiService.getAllowedContractsForUser(userId, contractorId);

		return allowedContracts.stream().map(ContractDropdownDTO::getContractIdFk).toList();
	}




	private String getRfiLogAccessType(RfiLogFilterRequestDto request) {
        if (request == null || request.getUserId() == null || request.getUserId().isBlank()) {
            return "NO_ACCESS";
        }
        String userId = request.getUserId().trim();
        String role = request.getUserRole();
        String userType = request.getUserType();
        if ("IT Admin".equalsIgnoreCase(role) || "Super User".equalsIgnoreCase(role)) {
            return "ADMIN";
        }
        if ("Data Admin".equalsIgnoreCase(role)
                || "HOD".equalsIgnoreCase(userType)
                || "DyHOD".equalsIgnoreCase(userType)) {
            return "DATA_ADMIN";
        }
        RfiCategoryPermissionDto permissions = rfiRepository.findInspectionPagePermissions(userId);
        if (permissions == null) {
            return "NO_ACCESS";
        }
        boolean hasPermission = permissions.isCanCreate()
                || permissions.isCanInspect()
                || permissions.isCanVerify()
                || permissions.isCanValidate()
                || permissions.isCanView();
        return hasPermission ? "PERMISSION" : "NO_ACCESS";
    }
	
	
    private List<String> getRfiLogContracts(RfiLogFilterRequestDto request) {
    	
       if (request == null || request.getUserId() == null || request.getUserId().isBlank()) {
           return Collections.singletonList("__NO_CONTRACT__");
       }
       String accessType = getRfiLogAccessType(request);
       boolean shouldLoadAssignedContracts = "DATA_ADMIN".equals(accessType);
       if ("PERMISSION".equals(accessType)) {
           RfiCategoryPermissionDto permissions =
                   rfiRepository.findInspectionPagePermissions(request.getUserId().trim());
           shouldLoadAssignedContracts = permissions != null && permissions.isCanView();
       }
       if (shouldLoadAssignedContracts) {
           List<String> assignedContracts =
                   rfiRepository.findAssignedContractIds(request.getUserId().trim());
           if (assignedContracts != null) {
               List<String> validContracts = assignedContracts.stream()
                       .filter(Objects::nonNull)
                       .map(String::trim)
                       .filter(value -> !value.isEmpty())
                       .distinct()
                       .collect(Collectors.toList());
               if (!validContracts.isEmpty()) {
                   return validContracts;
               }
           }
       }
       // Prevent an empty IN (:contracts) list and ensure no unintended rows match.
       return Collections.singletonList("__NO_CONTRACT__");
   }
    
    
    private void normalizeRfiLogFilter(
            RfiLogFilterRequestDto request) {
        if (request.getProjectId() != null
                && request.getProjectId().trim().isEmpty()) {
            request.setProjectId(null);
        }
        if (request.getContractId() != null
                && request.getContractId().trim().isEmpty()) {
            request.setContractId(null);
        }
        if (request.getStructureType() != null
                && request.getStructureType().trim().isEmpty()) {
            request.setStructureType(null);
        }
        request.setComponentId(normalizeMultiSelectFilter(request.getComponentId()));
        request.setElementId(normalizeMultiSelectFilter(request.getElementId()));
        if (request.getMaterialId() != null
                && request.getMaterialId().trim().isEmpty()) {
            request.setMaterialId(null);
        }
        if (request.getQualityOrSafetyId() != null
                && request.getQualityOrSafetyId() <= 0) {
            request.setQualityOrSafetyId(null);
        }
    }

    private String normalizeMultiSelectFilter(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return java.util.Arrays.stream(value.split(","))
                .map(String::trim)
                .filter(part -> !part.isEmpty())
                .distinct()
                .collect(Collectors.joining(","));
    }

    private String getRfiLogCategory(
            RfiLogFilterRequestDto request) {
        return request.getRfiCategory() != null
                ? request.getRfiCategory().name()
                : null;
    }
    private String getRfiLogFilterStatus(RfiLogFilterRequestDto request) {
    if (request.getFilterStatus() == null || request.getFilterStatus().isEmpty()) {
        return null;
    }
    return request.getFilterStatus().stream()
            .filter(Objects::nonNull)
            .map(String::trim)
            .filter(value -> !value.isEmpty())
            .collect(Collectors.joining(","));
}
    @Override
    public List<RfiLogDTO> listFilteredRfiLog(
            RfiLogFilterRequestDto request) {
        if (request == null || request.getUserId() == null
                || request.getUserId().isBlank()) {
            return Collections.emptyList();
        }

        // ============================
        // NORMALIZE FILTERS

        // ============================
        
        
        
		Long rfiId = request.getRfiId() != null && request.getRfiId() > 0 ? request.getRfiId() : null;
		
        String projectId =
                request.getProjectId() != null
                        && !request.getProjectId().trim().isEmpty()
                        ? request.getProjectId().trim()
                        : null;
        String contractId =
                request.getContractId() != null
                        && !request.getContractId().trim().isEmpty()
                        ? request.getContractId().trim()
                        : null;
        String structureType =
                request.getStructureType() != null
                        && !request.getStructureType().trim().isEmpty()
                        ? request.getStructureType().trim()
                        : null;
        String materialId =
                request.getMaterialId() != null
                        && !request.getMaterialId().trim().isEmpty()
                        ? request.getMaterialId().trim()
                        : null;
        Integer structureId = request.getStructureId();
        String componentId = normalizeMultiSelectFilter(request.getComponentId());
        String elementId = normalizeMultiSelectFilter(request.getElementId());
        Long testId = request.getTestId();
        Integer qualityOrSafetyId = request.getQualityOrSafetyId();
        String rfiCategory =
                request.getRfiCategory() != null
                        ? request.getRfiCategory().name()
                        : null;

        // ============================
        // FILTER STATUS

        // ============================
        String filterStatus = null;
        if (request.getFilterStatus() != null
                && !request.getFilterStatus().isEmpty()) {
            filterStatus = request.getFilterStatus()
                    .stream()
                    .filter(Objects::nonNull)
                    .map(String::trim)
                    .filter(value -> !value.isEmpty())
                    .collect(Collectors.joining(","));
            if (filterStatus.isEmpty()) {
                filterStatus = null;
            }
        }

        // ============================
        // ACCESS TYPE

        // ============================
        String userId = request.getUserId().trim();
        String accessType = getRfiLogAccessType(request);
        if ("NO_ACCESS".equals(accessType)) {
            return Collections.emptyList();
        }
        List<String> contracts = getRfiLogContracts(request);
        if ("DATA_ADMIN".equals(accessType)
                && (contracts.isEmpty() || contracts.contains("__NO_CONTRACT__"))) {
            return Collections.emptyList();
        }



        // ============================
        // REPOSITORY QUERY

        // ============================
        return rfiRepository.findFilteredRfiLogs(
                accessType,
                userId,
                contracts,
                projectId,
                contractId,
                structureId,
                structureType,
                componentId,
                elementId,
                testId,
                materialId,
                rfiCategory,
                qualityOrSafetyId,
                filterStatus,
                rfiId
        );
    }

    // ============================================================
    // RFI CATEGORY FILTER

    // ============================================================
    @Override
    public List<RfiCategoryFilterDto> getRfiCategoryFilter(
            RfiLogFilterRequestDto request) {
        normalizeRfiLogFilter(request);
        String filterStatus = getRfiLogFilterStatus(request);
        String accessType =
                getRfiLogAccessType(request);
        List<String> contracts =
                getRfiLogContracts(request);
        return rfiRepository.getRfiLogCategories(
                accessType,
                request.getUserId(),
                contracts,
                request.getProjectId(),
                request.getContractId(),
                request.getStructureType(),
                request.getStructureId(),
                request.getTestId(),
                request.getMaterialId(),
                request.getQualityOrSafetyId(),
                filterStatus,
                request.getRfiId()
        );
    }

    // ============================================================
    // PROJECT FILTER

    // ============================================================
    @Override
    public List<ProjectFilterDto> getProjectsFilter(
            RfiLogFilterRequestDto request) {
        normalizeRfiLogFilter(request);
        String filterStatus = getRfiLogFilterStatus(request);
        String accessType =
                getRfiLogAccessType(request);
        List<String> contracts =
                getRfiLogContracts(request);
        String rfiCategory =
                getRfiLogCategory(request);
        return rfiRepository.getRfiLogProjects(
                accessType,
                request.getUserId(),
                contracts,
                request.getContractId(),
                rfiCategory,
                request.getStructureType(),
                request.getStructureId(),
                request.getTestId(),
                request.getMaterialId(),
                request.getQualityOrSafetyId(),
                filterStatus,
                request.getRfiId()
        );
    }

    // ============================================================
    // CONTRACT FILTER

    // ============================================================
    @Override
    public List<ContractFilterDto> getContractsFilter(
            RfiLogFilterRequestDto request) {
        normalizeRfiLogFilter(request);
        String filterStatus = getRfiLogFilterStatus(request);
        String accessType =
                getRfiLogAccessType(request);
        List<String> contracts =
                getRfiLogContracts(request);
        String rfiCategory =
                getRfiLogCategory(request);
        return rfiRepository.getRfiLogContracts(
                accessType,
                request.getUserId(),
                contracts,
                request.getProjectId(),
                rfiCategory,
                request.getStructureType(),
                request.getStructureId(),
                request.getTestId(),
                request.getMaterialId(),
                request.getQualityOrSafetyId(),
                filterStatus,
                request.getRfiId()
        );
    }

    // ============================================================
    // STRUCTURE TYPE FILTER

    // ============================================================
    @Override
    public List<StructureTypeFilterDto> getStructureTypesFilter(
            RfiLogFilterRequestDto request) {
        normalizeRfiLogFilter(request);
        String filterStatus = getRfiLogFilterStatus(request);
        String accessType =
                getRfiLogAccessType(request);
        List<String> contracts =
                getRfiLogContracts(request);
        String rfiCategory =
                getRfiLogCategory(request);
        return rfiRepository.getRfiLogStructureTypes(
                accessType,
                request.getUserId(),
                contracts,
                request.getProjectId(),
                request.getContractId(),
                request.getStructureId(),
                rfiCategory,
                request.getTestId(),
                request.getMaterialId(),
                request.getQualityOrSafetyId(),
                filterStatus,
                request.getRfiId()
        );
    }

    // ============================================================
    // STRUCTURE FILTER

    // ============================================================
    @Override
    public List<StructureFilterDto> getStructuresFilter(
            RfiLogFilterRequestDto request) {
        normalizeRfiLogFilter(request);
        String filterStatus = getRfiLogFilterStatus(request);
        String accessType =
                getRfiLogAccessType(request);
        List<String> contracts =
                getRfiLogContracts(request);
        String rfiCategory =
                getRfiLogCategory(request);
        return rfiRepository.getRfiLogStructures(
                accessType,
                request.getUserId(),
                contracts,
                request.getProjectId(),
                request.getContractId(),
                request.getStructureType(),
                rfiCategory,
                request.getTestId(),
                request.getMaterialId(),
                request.getQualityOrSafetyId(),
                filterStatus,
                request.getRfiId()
        );
    }

    // ============================================================
    // MATERIAL FILTER

    // ============================================================
    @Override
    public List<MaterialFilterDto> getMaterialsFilter(
            RfiLogFilterRequestDto request) {
        normalizeRfiLogFilter(request);
        String filterStatus = getRfiLogFilterStatus(request);
        String accessType =
                getRfiLogAccessType(request);
        List<String> contracts =
                getRfiLogContracts(request);
        String rfiCategory =
                getRfiLogCategory(request);
        return rfiRepository.getRfiLogMaterials(
                accessType,
                request.getUserId(),
                contracts,
                request.getProjectId(),
                request.getContractId(),
                request.getStructureType(),
                request.getStructureId(),
                null, // material list is not narrowed by test
                rfiCategory,
                request.getQualityOrSafetyId(),
                filterStatus,
                request.getRfiId()
        );
    }

    // ============================================================
    // TEST NAME FILTER

    // ============================================================
    @Override
    public List<TestFilterDto> getTestsFilter(
            RfiLogFilterRequestDto request) {
        normalizeRfiLogFilter(request);
        if (request.getMaterialId() == null) {
            return Collections.emptyList();
        }
        String filterStatus = getRfiLogFilterStatus(request);
        String accessType =
                getRfiLogAccessType(request);
        List<String> contracts =
                getRfiLogContracts(request);
        String rfiCategory =
                getRfiLogCategory(request);
        return rfiRepository.getRfiLogTests(
                accessType,
                request.getUserId(),
                contracts,
                request.getProjectId(),
                request.getContractId(),
                request.getStructureType(),
                request.getStructureId(),
                request.getMaterialId(),
                rfiCategory,
                request.getQualityOrSafetyId(),
                filterStatus,
                request.getRfiId()
        );
    }

    // ============================================================
    // QUALITY / SAFETY FILTER

    // ============================================================
    @Override
    public List<QualitySafetyFilterDto> getQualitySafetyFilter(
            RfiLogFilterRequestDto request) {
        normalizeRfiLogFilter(request);
        String filterStatus = getRfiLogFilterStatus(request);
        String accessType =
                getRfiLogAccessType(request);
        List<String> contracts =
                getRfiLogContracts(request);
        String rfiCategory =
                getRfiLogCategory(request);
        return rfiRepository.getRfiLogQualitySafetyFilter(
                accessType,
                request.getUserId(),
                contracts,
                request.getProjectId(),
                request.getContractId(),
                request.getStructureType(),
                request.getStructureId(),
                request.getTestId(),
                request.getMaterialId(),
                rfiCategory,
                filterStatus,
                request.getRfiId()
        );
    }



	
	
	
	
	
	private List<AttachmentFileDTO> parseAttachmentData(String attachmentData) {
	    if (attachmentData == null || attachmentData.trim().isEmpty()) {
	        return new ArrayList<>();
	    }

	    List<AttachmentFileDTO> list = new ArrayList<>();

	    String[] items = attachmentData.split("\\|\\|"); // split ||

	    for (String item : items) {
	        if (item == null || item.trim().isEmpty()) continue;

	        item = item.replace("##", "");

	        String[] parts = item.split("::", 2);
	        String fileName = parts.length > 0 ? parts[0].trim() : "";
	        String desc = parts.length > 1 ? parts[1].trim() : "";

	        list.add(new AttachmentFileDTO(fileName, desc));
	    }

	    return list;
	}


	@Override
	public RfiLogWrappedDTO getRfiDetails(Long rfiId) {

	    List<RfiDetailsLogDTO> reportList = rfiRepository.getRfiReportDetailsRfiLog(rfiId);

	    String contractor = reportList.get(0).getContractor();
	    
	    String rfiCategory = reportList.get(0).getRfiCategory();

	    String contractId = reportList.get(0).getContractId();

	    List<String> companyNames =
	    		contractorRepo.findContractorNameByContractId(contractId);

	    if (companyNames != null && !companyNames.isEmpty()) {
	        String companyName = companyNames.get(0);

	        contractor = contractor + " - " + companyName;
	    }

	    reportList.get(0).setContractor(contractor);

	    RfiDetailsLogDTO report = reportList.isEmpty() ? null : reportList.get(0);

	    if (report != null) {
	        String data = report.getAttachmentData();
	        report.setAttachments(parseAttachmentData(data));
	        report.setAttachmentData("");
	    }

	    List<MeasurementDTO> measurementDetails =
	            Optional.ofNullable(measurementsRepository.findMeasurementByRfiId(rfiId)).orElse(Collections.emptyList());
	    
		 // Fetch BOQ details only when billItem is Yes
	    List<MeasurementBoqDetailsDTO> measurementBoqDetails = null;

	    if ("Yes".equalsIgnoreCase(reportList.get(0).getBillItem())) {

	        List<MeasurementBoqDetailsProjection> boqResults =
	                rfiRepository.findMeasurementBoqDetails(rfiId);

	        if (boqResults != null && !boqResults.isEmpty()) {

	            measurementBoqDetails = boqResults.stream()
	                    .map(row -> new MeasurementBoqDetailsDTO(
	                            row.getId(),
	                            row.getActivityName(),
	                            row.getBillItemNo(),
	                            row.getBillDescription(),
	                            row.getUnit(),
	                            row.getScope(),
	                            row.getApprovedTillDate(),
	                            row.getQuantityUpdated()
	                    ))
	                    .toList();
	        }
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
	    
	    

	    if (report != null && report.getDyHodUserId() != null) {
	        String DyHodUserName = userRepository.findUserNameByUserId(report.getDyHodUserId());
	        report.setDyHodUserName(DyHodUserName);
	    }

	    // Checklist Data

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

	    // Getting Enclosures

	    List<EnclosureDTO> enclosures =
	            enclosureRepository.findEnclosuresByRfiId(rfiId);
	    
	    
	    // Load completed validation history.
	    List<Object[]> validationRecords =
	            rfiValidationRepository
	                    .findCompletedValidationHistoryForInspection(rfiId);

	    List<RfiValidationHistoryDTO> validationList = new ArrayList<>();

	    if (validationRecords != null) {

		    if (validationRecords != null) {
		        for (Object[] row : validationRecords) {

		            Long historyValidationId =
		                    row[0] != null
		                            ? ((Number) row[0]).longValue()
		                            : null;

		            // Fetch site images for this validation row.
		            List<ValidationSiteImageProjection> siteImages =
		                    historyValidationId != null
		                            ? rfiValidationRepository.findValidationSiteImages(
		                                    historyValidationId,
		                                    rfiId
		                            )
		                            : new ArrayList<>();

		            // Fetch supporting files for this validation row.
		            List<ValidationFileProjection> files =
		                    historyValidationId != null
		                            ? rfiValidationRepository.findValidationFiles(
		                                    historyValidationId,
		                                    rfiId
		                            )
		                            : new ArrayList<>();

		            RfiValidationHistoryDTO historyDTO =
		                    new RfiValidationHistoryDTO(
		                            historyValidationId,
		                            row[1] != null ? row[1].toString() : "",
		                            row[2] != null ? row[2].toString() : "",
		                            row[3] != null ? row[3].toString() : "",
		                            row[4] != null ? row[4].toString() : "Pending",
		                            row[5] != null ? row[5].toString() : "",
		                            row[6] != null ? row[6].toString() : "",
		                            row[7] != null ? row[7].toString() : "Pending",
		                            row[8] != null ? row[8].toString() : "Pending",
		                            siteImages,
		                            files
		                    );

		            validationList.add(historyDTO);
		        }
	    
	    }
		    
}

	    return new RfiLogWrappedDTO(report, checklist, enclosures, measurementDetails,measurementBoqDetails,materialDetails,
	            workDetails,validationList);
	}

	
	@Override
	public File getSignedPdfByTxnId(String txnId) throws FileNotFoundException {

	    File pdfDir = new File(pdfStoragePath);

	    Map<String, String> res = inspService.getFileNameAndEsignStatus(txnId);

	    String status = res.get("e_sign_status");
	    String dbFilePath = res.get("e_signed_file_path");

	    File contractorPdf = new File(pdfDir, "signed_" + txnId + ".pdf");

	    if ("ENGG_SUCCESS".equalsIgnoreCase(status) && dbFilePath != null) {
	        File engineerPdf = new File(pdfDir, dbFilePath);

	        if (engineerPdf.exists()) {
	            return engineerPdf;
	        }
	    }
	    if (contractorPdf.exists()) {
	        return contractorPdf;
	    }

	    throw new FileNotFoundException(
	        "No PDF found for txnId: " + txnId + " in " + pdfStoragePath);
	}




	@Override
	public List<ComponentFilterDto> getComponentsFilter(
	        RfiLogFilterRequestDto request) {
	    normalizeRfiLogFilter(request);
	    String filterStatus = getRfiLogFilterStatus(request);
	    String accessType =
	            getRfiLogAccessType(request);
	    List<String> contracts =
	            getRfiLogContracts(request);
	    String rfiCategory =
	            getRfiLogCategory(request);
	    List<Object[]> rows = rfiRepository.getRfiLogComponents(
	            accessType,
	            request.getUserId(),
	            contracts,
	            request.getProjectId(),
	            request.getContractId(),
	            request.getStructureType(),
	            request.getStructureId(),
	            rfiCategory,
	            request.getElementId(),
	            filterStatus,
	            request.getRfiId()
	    );
	    return rows.stream()
	            .map(row -> new ComponentFilterDto(
	                    row[0] == null ? null : row[0].toString(),
	                    row[1] == null ? null : row[1].toString()))
	            .toList();
	}


	@Override
	public List<ElementFilterDto> getElementsFilter(
	        RfiLogFilterRequestDto request) {
	    normalizeRfiLogFilter(request);
	    String filterStatus = getRfiLogFilterStatus(request);
	    String accessType =
	            getRfiLogAccessType(request);
	    List<String> contracts =
	            getRfiLogContracts(request);
	    String rfiCategory =
	            getRfiLogCategory(request);
	    List<Object[]> rows = rfiRepository.getRfiLogElements(
	            accessType,
	            request.getUserId(),
	            contracts,
	            request.getProjectId(),
	            request.getContractId(),
	            request.getStructureType(),
	            request.getStructureId(),
	            rfiCategory,
	            request.getComponentId(),
	            filterStatus,
	            request.getRfiId()
	    );
	    return rows.stream()
	            .map(row -> new ElementFilterDto(
	                    row[0] == null ? null : row[0].toString(),
	                    row[1] == null ? null : row[1].toString()))
	            .toList();
	}


}
