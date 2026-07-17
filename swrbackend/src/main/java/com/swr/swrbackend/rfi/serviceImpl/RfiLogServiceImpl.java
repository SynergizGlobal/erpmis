package com.swr.swrbackend.rfi.serviceImpl;

import java.io.File;
import java.io.FileNotFoundException;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.swr.swrbackend.rfi.dto.AttachmentFileDTO;
import com.swr.swrbackend.rfi.dto.ChecklistItemDTO;
import com.swr.swrbackend.rfi.dto.ChecklistTableDataDTO;
import com.swr.swrbackend.rfi.dto.ChecklistsDTO;
import com.swr.swrbackend.rfi.dto.ContractDropdownDTO;
import com.swr.swrbackend.rfi.dto.EnclosureDTO;
import com.swr.swrbackend.rfi.dto.MeasurementDTO;
import com.swr.swrbackend.rfi.dto.RfiDetailsLogDTO;
import com.swr.swrbackend.rfi.dto.RfiLogDTO;
import com.swr.swrbackend.rfi.dto.RfiLogFetchDTO;
import com.swr.swrbackend.rfi.dto.RfiLogWrappedDTO;
import com.swr.swrbackend.rfi.repository.ChecklistDescriptionRepository;
import com.swr.swrbackend.rfi.repository.MeasurementsRepository;
import com.swr.swrbackend.rfi.repository.RFIEnclosureRepository;
import com.swr.swrbackend.rfi.repository.RFIRepository;
import com.swr.swrbackend.rfi.repository.RfiContractRepository;
import com.swr.swrbackend.rfi.repository.RfiContractorRepository;
import com.swr.swrbackend.rfi.repository.RfiSwrUserRepository;
import com.swr.swrbackend.rfi.service.InspectionService;
import com.swr.swrbackend.rfi.service.RFIService;
import com.swr.swrbackend.rfi.service.RfiLogService;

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
	private final RfiContractRepository contractRepository;
	private final RfiContractorRepository contractorRepo;
	private final RFIService rfiService;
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


	@Override
	public List<RfiLogDTO> listAllRfiLog(RfiLogFetchDTO obj) {

		if ("IT Admin".equalsIgnoreCase(obj.getUserRole()) ||
			"Super User".equalsIgnoreCase(obj.getUserRole()) ||
			"Data Admin".equalsIgnoreCase(obj.getUserRole())) {
			return rfiRepository.listAllRfiLogItAdmin(obj);              
		}
		
		else if ("DyHOD".equalsIgnoreCase(obj.getUserType())) {

			return rfiRepository.listAllRfiLogByDyHod(obj);
		}
		
		
		else if ("Contractor".equalsIgnoreCase(obj.getUserRole())) {

		    List<String> contracts = getAllowedContractsforContractor(obj.getUserId());

		    if (contracts == null || contracts.isEmpty()) {
		        return Collections.emptyList();
		    }

		    obj.setContracts(contracts);

		    return rfiRepository.listAllRfiLogByContractor(obj);
		}
		
		else if ("Engg".equalsIgnoreCase(obj.getDeparmentFK())) {
			return rfiRepository.listAllRfiLogByAssignedBy(obj);
		}
		
		else if ("Regular User".equalsIgnoreCase(obj.getUserRole())) { 
	        return rfiRepository.listAllRfiLogByRepresentative(obj);

	    } 
		else
		return rfiRepository.listAllRfiLogByCreatedBy(obj);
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

	    Optional<String> companyName =
	            contractRepository.findContractCompanyNameByCreatedUser(contractor);

	    contractor = companyName.isPresent()
	            ? contractor + " - " + companyName.get()
	            : contractor;
	    reportList.get(0).setContractor(contractor);

	    RfiDetailsLogDTO report = reportList.isEmpty() ? null : reportList.get(0);

	    if (report != null) {
	        String data = report.getAttachmentData();
	        report.setAttachments(parseAttachmentData(data));
	        report.setAttachmentData("");
	    }

	    MeasurementDTO measurementDetails =
	            measurementsRepository.findMeasurementByRfiId(rfiId).orElse(null);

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

	    return new RfiLogWrappedDTO(report, checklist, enclosures, measurementDetails);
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
	public List<String> getProjectsFilter(RfiLogFetchDTO obj, String contract) {

	    if ("IT Admin".equalsIgnoreCase(obj.getUserRole())
	            || "Super User".equalsIgnoreCase(obj.getUserRole())
	            || "Data Admin".equalsIgnoreCase(obj.getUserRole())) {

	        return rfiRepository.listAllProjectFilter(contract);
	    }

	    else if ("DyHOD".equalsIgnoreCase(obj.getUserType())) {

	        return rfiRepository.listProjectFilterRfiLogByDyHod(obj, contract);
	    }

	    else if ("Contractor".equalsIgnoreCase(obj.getUserRole())) {

	        List<String> contracts = getAllowedContractsforContractor(obj.getUserId());
	        obj.setContracts(contracts);

	        return rfiRepository.listProjectFilterRfiLogByContractor(obj, contract);
	    }

	    else if ("Engg".equalsIgnoreCase(obj.getDeparmentFK())) {

	        return rfiRepository.listProjectFilterRfiLogByAssignedBy(obj, contract);
	    }

	    else if ("Regular User".equalsIgnoreCase(obj.getUserRole())) {

	        return rfiRepository.listProjectFilterRfiLogByRepresentative(obj, contract);
	    }

	    else {

	        return rfiRepository.listProjectFilterRfiLogByCreatedBy(obj, contract);
	    }
	}
	
	
	
	@Override
	public List<String> getContractsFilter(RfiLogFetchDTO obj, String project) {

	    if ("IT Admin".equalsIgnoreCase(obj.getUserRole())
	            || "Super User".equalsIgnoreCase(obj.getUserRole())
	            || "Data Admin".equalsIgnoreCase(obj.getUserRole())) {

	        return rfiRepository.listAllContractFilter(project);
	    }

	    else if ("DyHOD".equalsIgnoreCase(obj.getUserType())) {

	        return rfiRepository.listContractFilterRfiLogByDyHod(obj, project);
	    }

	    else if ("Contractor".equalsIgnoreCase(obj.getUserRole())) {

	        List<String> contracts = getAllowedContractsforContractor(obj.getUserId());
	        obj.setContracts(contracts);

	        return rfiRepository.listContractFilterRfiLogByContractor(obj, project);
	    }

	    else if ("Engg".equalsIgnoreCase(obj.getDeparmentFK())) {

	        return rfiRepository.listContractFilterRfiLogByAssignedBy(obj, project);
	    }

	    else if ("Regular User".equalsIgnoreCase(obj.getUserRole())) {

	        return rfiRepository.listContractFilterRfiLogByRepresentative(obj, project);
	    }

	    else {

	        return rfiRepository.listContractFilterRfiLogByCreatedBy(obj, project);
	    }
	}

	
	



}
