package com.swr.swrbackend.rfi.serviceImpl;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.swr.swrbackend.entity.User;
import com.swr.swrbackend.rfi.constants.EnumRfiStatus;
import com.swr.swrbackend.rfi.constants.RfiCategory;
import com.swr.swrbackend.rfi.dto.AssignPersonDTO;
import com.swr.swrbackend.rfi.dto.ContractDropdownDTO;
import com.swr.swrbackend.rfi.dto.ContractFilterDto;
import com.swr.swrbackend.rfi.dto.ContractInfoProjection;
import com.swr.swrbackend.rfi.dto.InspectionItemProjection;
import com.swr.swrbackend.rfi.dto.InspectionSubCategoryProjection;
import com.swr.swrbackend.rfi.dto.InspectionTypeProjection;
import com.swr.swrbackend.rfi.dto.ItemFilterDto;
import com.swr.swrbackend.rfi.dto.MaterialFilterDto;
import com.swr.swrbackend.rfi.dto.PmisP6ActivityDTO;
import com.swr.swrbackend.rfi.dto.ProjectDTO;
import com.swr.swrbackend.rfi.dto.ProjectFilterDto;
import com.swr.swrbackend.rfi.dto.RFI_DTO;
import com.swr.swrbackend.rfi.dto.RfiDescriptionDTO;
import com.swr.swrbackend.rfi.dto.RfiFilterRequestDto;
import com.swr.swrbackend.rfi.dto.RfiListDTO;
import com.swr.swrbackend.rfi.dto.StructureFilterDto;
import com.swr.swrbackend.rfi.dto.StructureTypeFilterDto;
import com.swr.swrbackend.rfi.dto.TaskCodeRequestDto;
import com.swr.swrbackend.rfi.entity.AssignExecutiveLog;
import com.swr.swrbackend.rfi.entity.MaterialsRfi;
import com.swr.swrbackend.rfi.entity.RFI;
import com.swr.swrbackend.rfi.entity.RfiDescription;
import com.swr.swrbackend.rfi.entity.WorksRfiActivity;
import com.swr.swrbackend.rfi.repository.AssignExecutiveLogRepository;
import com.swr.swrbackend.rfi.repository.RFIRepository;
import com.swr.swrbackend.rfi.repository.RfiContractRepository;
import com.swr.swrbackend.rfi.repository.RfiContractorRepository;
import com.swr.swrbackend.rfi.repository.RfiDescriptionRepository;
import com.swr.swrbackend.rfi.repository.RfiLoginRepository;
import com.swr.swrbackend.rfi.repository.RfiP6ActivityRepository;
import com.swr.swrbackend.rfi.repository.RfiProjectRepository;
import com.swr.swrbackend.rfi.repository.RfiStructureRepository;
import com.swr.swrbackend.rfi.service.RFIService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class RFIServiceImpl implements RFIService {

	private final RFIRepository rfiRepository;

	private final RfiProjectRepository projectRepository;

	private final RfiContractRepository contractRepository;

	private final RfiStructureRepository structureRepository;

	private final RfiP6ActivityRepository p6ActivityRepository;

	private final RfiLoginRepository loginRepo;

	private final RfiDescriptionRepository rfiDescriptionRepository;
	
	
	@Autowired
	private RfiContractorRepository contractorRepo;
	
    private static final Pattern LAYER_PATTERN = Pattern.compile("^Layer\\s+(\\d+)$", Pattern.CASE_INSENSITIVE);

	

	@Autowired
	private AssignExecutiveLogRepository assignExecutiveRepository;

	@Override
	@Transactional
	public RFI createRFI(RFI_DTO dto, String userName, String userId, String emailId) {

		String contractShortName = dto.getContract();

		String contractId = dto.getContractId();

		String rfiId;
		if (contractId == null) {
			throw new RuntimeException("No contract ID found for short name: " + contractShortName);
		}

		long totalCount = rfiRepository.count() + 1;
		String rfiNumber = String.format("RFI%04d", totalCount);
		String revision = "R0";

		TaskCodeRequestDto taskReqDto = new TaskCodeRequestDto();
		taskReqDto.setContractId(dto.getContractId());
		taskReqDto.setStructureType(dto.getStructureType());
		taskReqDto.setStructure(dto.getStructure());
		taskReqDto.setComponent(dto.getComponent());

		Optional<String> taskCode = p6ActivityRepository.getTaskCodeforSelectedDetails(taskReqDto);
		if (taskCode.isPresent()) {
			rfiId = String.format("%s_%s_%s", taskCode.get(), rfiNumber, revision);
		} else {
			rfiId = String.format("%s_%s_%s_%s", contractId, dto.getActivity(), rfiNumber, revision);
		}
		RFI rfi = new RFI();
		rfi.setRfi_Id(rfiId);
		rfi.setContract(dto.getContract());
		rfi.setContractId(dto.getContractId());
		rfi.setProject(dto.getProject());
		rfi.setWork(dto.getWork());
		rfi.setStructureType(dto.getStructureType());
		rfi.setStructure(dto.getStructure());
		rfi.setComponent(dto.getComponent());
		rfi.setElement(
		        dto.getElement() != null
		                ? String.join(",", dto.getElement())
		                : null);

		rfi.setActivity(
		        dto.getActivity() != null
		                ? String.join(",", dto.getActivity())
		                : null);
		
		rfi.setP6ActivityId(
		        dto.getP6ActivityIdFk() != null
		                ? String.join(",", dto.getP6ActivityIdFk())
		                : null);

		rfi.setRfiDescription(
		        dto.getRfiDescription() != null
		                ? String.join(",", dto.getRfiDescription())
		                : null);


		rfi.setPmisCalcFk(
		        dto.getPmisCalcFk() != null
		                ? String.join(",", dto.getPmisCalcFk())
		                : null);
		
		rfi.setAction(dto.getAction());
		rfi.setTypeOfRFI(dto.getTypeOfRFI());
		rfi.setNameOfRepresentative(dto.getNameOfRepresentative());
		rfi.setUserIdOfRepresentative(dto.getUserIdOfRepresentative());


		if (dto.getEnclosures() != null && !dto.getEnclosures().isEmpty()) {
			rfi.setEnclosures(String.join(",", dto.getEnclosures()));
		} else {
			rfi.setEnclosures("");
		}
		rfi.setLocation(dto.getLocation());

		rfi.setDescription(dto.getDescription());
		rfi.setTimeOfInspection(dto.getTimeOfInspection());
		rfi.setDateOfSubmission(dto.getDateOfSubmission() != null ? dto.getDateOfSubmission() : LocalDate.now());
		rfi.setDateOfInspection(dto.getDateOfInspection());
		rfi.setCreatedBy(userName);
		rfi.setCreatedByUserId(userId);
		rfi.setEmailUser(emailId);
		rfi.setDyHodUserId(dto.getDyHodUserId());
		rfi.setAssignedPersonClient(dto.getContractor());
		rfi.setStatus(EnumRfiStatus.CREATED);
		
		
		
		AssignExecutiveLog latestExecutive = assignExecutiveRepository
		        .findTopByContractIdAndStructureTypeAndStructureOrderByAssignedAtDesc(
		                contractId,
		                dto.getStructureType(),
		                dto.getStructure());

		if (latestExecutive != null) {
		    rfi.setAssignedPersonClient(latestExecutive.getAssignedPersonClient());
		    rfi.setClientDepartment(latestExecutive.getAssignedPersonDepartment());
		    rfi.setAssignedPersonUserId(latestExecutive.getAssignedPersonUserId());
		}



//		AssignExecutiveLog latestExecutive = assignExecutiveRepository
//				.findTopByContractIdAndStructureTypeAndStructureOrderByAssignedAtDesc(contractId,
//						dto.getStructureType(), dto.getStructure());
//
//		if (latestExecutive != null) {
//			rfi.setAssignedPersonClient(latestExecutive.getAssignedPersonClient());
//			rfi.setClientDepartment(latestExecutive.getAssignedPersonDepartment());
//			rfi.setAssignedPersonUserId(latestExecutive.getAssignedPersonUserId());
//		} else {
//
//		    // Fetch default users PMIS_DA_003 & PMIS_RU_001
//		    List<User> defaultUsers = loginRepo.findByUserIdIn(
//		            Arrays.asList("PMIS_DA_003", "PMIS_RU_001")
//		    );
//
//		    if (defaultUsers != null && !defaultUsers.isEmpty()) {
//
//		        // Collect usernames
//		        String assignedNames = defaultUsers.stream()
//		                .map(User::getUserName)
//		                .collect(Collectors.joining(","));
//
//		        // Collect departments (comma-separated)
//		        String assignedDepartments = defaultUsers.stream()
//		                .map(User::getDepartmentFk)
//		                .collect(Collectors.joining(","));
//
//		        // Collect user IDs
//		        String assignedUserIds = defaultUsers.stream()
//		                .map(User::getUserId)
//		                .collect(Collectors.joining(","));
//
//		        rfi.setAssignedPersonClient(assignedNames);
//		        rfi.setClientDepartment(assignedDepartments);
//		        rfi.setAssignedPersonUserId(assignedUserIds);
//
//		    } else {
//		        rfi.setAssignedPersonClient(null);
//		        rfi.setClientDepartment(null);
//		        rfi.setAssignedPersonUserId(null);
//		    }
//		}


		return rfiRepository.save(rfi);
	}

	@Override
	public List<ContractDropdownDTO> getAllowedContractsForUser(String userId, String ContractorId) {
		User user = loginRepo.findById(userId).orElse(null);

		if (user == null)
			return Collections.emptyList();

		if ("IT Admin".equalsIgnoreCase(user.getUserRoleNameFk())) {
			return contractRepository.findAllContractShortNames();
		}

		return contractRepository.findAllowedContractShortNames(userId, ContractorId);
	}



	@Override
	public List<ContractInfoProjection> getContractShortNamesByWorkId(String projectId) {
		return contractRepository.findContractInfoByProjectId(projectId);
	}

	@Override
	public List<String> getStructureTypeByContractId(String contractId) {

		return structureRepository.findStructureTypeByContractId(contractId);
	}

	@Override
	public List<String> getStructureByStructureTypeContractId(String structureType, String cpntractId) {
		return structureRepository.findStructureByStructureTypeAndContractId(structureType, cpntractId);
	}

	@Override
	public List<String> getComponentByStructureStructureTypeContractId(String structureType, String cpntractId,
			String structure) {
		return p6ActivityRepository.findComponentByStructureTypeAndContractIdAndStructure(structureType, cpntractId,
				structure);
	}

	@Override
	public List<String> getElementByStructureStructureTypeComponent(String contractId, String structureType,
			String structure, String component) {
		return p6ActivityRepository.findElementByStructureTypeAndStructureAndComponent(contractId, structureType,
				structure, component);
	}

	@Override
	public List<PmisP6ActivityDTO> getActivityNamesByStructureStructureTypeComponentComponentId(String structureType,
			String structure, String component, List<String> componentIds) {
		return p6ActivityRepository.findActivityNamesByStructureTypeAndStructureAndComponentAndCompId(structureType,
				structure, component, componentIds);
	}

	@Override
	public List<RfiDescriptionDTO> getRfiDescriptionsByActivity(List<String> activity) {
		List<RfiDescription> descriptions = rfiDescriptionRepository.findByActivity(activity);

	    return descriptions.stream()
	            .map(desc -> new RfiDescriptionDTO(desc.getId(), desc.getRfiDescription(), desc.getPmisCalc(),
	                    Arrays.stream(desc.getEnclosures().split(",")).map(String::trim).collect(Collectors.toList())))
	            .collect(Collectors.toList());
	}
	
	@Override
	public List<RfiDescriptionDTO> getRfiTypeDescriptionsByActivity(List<String> activity, String rfiType) {
	    List<RfiDescription> descriptions = rfiDescriptionRepository.findByActivityAndRfiType(activity, rfiType);
	    return descriptions.stream()
	            .map(desc -> new RfiDescriptionDTO(desc.getId(), desc.getRfiDescription(), desc.getPmisCalc(),
	                    Arrays.stream(desc.getEnclosures().split(",")).map(String::trim).collect(Collectors.toList())))
	            .collect(Collectors.toList());
	}
	

	@Override
	public List<Map<String, Object>> getContractors(String userId) {
		System.out.println("Fetching contractors for manager userId: " + userId);
		List<Map<String, Object>> result = loginRepo.findContractorsByReporting(userId);
		System.out.println("Result size: " + result.size());
		return result;
	}

	@Override
	public List<Map<String, Object>> getRegularUsers(String userId) {
		System.out.println("Fetching regular users (representatives) for manager userId: " + userId);
		return loginRepo.findRegularContractorReps(); // Use the new query method
	}

	@Override
	public List<String> getContractorUserNamesWithReportingId(String loggedInUserName) {

		List<String> loggedInUsers = loginRepo.findUserNamesByUserName(loggedInUserName);
		if (loggedInUsers == null || loggedInUsers.isEmpty()) {
			return Collections.emptyList();
		}
		boolean isContractor = loginRepo.findByUserId(loggedInUserName).stream()
				.anyMatch(u -> "Contractor".equalsIgnoreCase(u.getUserRoleNameFk()));

		if (!isContractor) {
			return Collections.emptyList();
		}
		return loginRepo.findAllContractorUserNamesWithReportingId();
	}



	@Override
	public String updateRfi(Long id, RFI_DTO rfiDto) {
		Optional<RFI> optionalRfi = rfiRepository.findById(id);

		if (optionalRfi.isPresent()) {
			RFI existingRfi = optionalRfi.get();

			existingRfi.setProject(rfiDto.getProject());
			existingRfi.setWork(rfiDto.getWork());
			existingRfi.setContract(rfiDto.getContract());
			existingRfi.setStructureType(rfiDto.getStructureType());
			existingRfi.setStructure(rfiDto.getStructure());
			existingRfi.setComponent(rfiDto.getComponent());
			existingRfi.setElement(
			        rfiDto.getElement() != null
			                ? String.join(",", rfiDto.getElement())
			                : null);

			existingRfi.setActivity(
			        rfiDto.getActivity() != null
			                ? String.join(",", rfiDto.getActivity())
			                : null);

			existingRfi.setRfiDescription(
			        rfiDto.getRfiDescription() != null
			                ? String.join(",", rfiDto.getRfiDescription())
			                : null);

			existingRfi.setP6ActivityId(
			        rfiDto.getP6ActivityIdFk() != null
			                ? rfiDto.getP6ActivityIdFk().stream()
			                        .map(String::valueOf)
			                        .collect(Collectors.joining(","))
			                : null);

			existingRfi.setPmisCalcFk(
			        rfiDto.getPmisCalcFk() != null
			                ? String.join(",", rfiDto.getPmisCalcFk())
			                : null);
			existingRfi.setAction(rfiDto.getAction());
			existingRfi.setTypeOfRFI(rfiDto.getTypeOfRFI());
			existingRfi.setNameOfRepresentative(rfiDto.getNameOfRepresentative());
			existingRfi.setTimeOfInspection(rfiDto.getTimeOfInspection());
			existingRfi.setDateOfSubmission(rfiDto.getDateOfSubmission());
			existingRfi.setDateOfInspection(rfiDto.getDateOfInspection());
			existingRfi.setEnclosuresList(rfiDto.getEnclosures());
			existingRfi.setLocation(rfiDto.getLocation());
			existingRfi.setDescription(rfiDto.getDescription());

			// ✅ Set status based on action
			String action = rfiDto.getAction();
			if ("Reschedule".equalsIgnoreCase(action)) {
				existingRfi.setStatus(EnumRfiStatus.RESCHEDULED);
			} else if ("Reassign".equalsIgnoreCase(action)) {
				existingRfi.setStatus(EnumRfiStatus.REASSIGNED);
			} else {
				existingRfi.setStatus(EnumRfiStatus.UPDATED);
			}

			String updatedRfiId = incrementRevision(existingRfi.getRfi_Id());
			existingRfi.setRfi_Id(updatedRfiId);

			rfiRepository.save(existingRfi);

			return "✅ RFI updated successfully.";
		} else {
			throw new ResponseStatusException(HttpStatus.NOT_FOUND, "❌ RFI not found with ID: " + id);
		}
	}

	private String incrementRevision(String rfiId) {
		if (rfiId == null || !rfiId.contains("_R")) {
			return rfiId;
		}

		String[] parts = rfiId.split("_");
		String lastPart = parts[parts.length - 1];

		if (lastPart.startsWith("R")) {
			try {
				int revision = Integer.parseInt(lastPart.substring(1));
				parts[parts.length - 1] = "R" + (revision + 1);
			} catch (NumberFormatException e) {
				parts[parts.length - 1] = "R1";
			}
		} else {
			parts[parts.length - 1] = "R1";
		}

		return String.join("_", parts);
	}

	@Override
	public boolean assignPersonToClient(AssignPersonDTO obj) {

	    Optional<RFI> optional =
	            rfiRepository.findByRfiId(obj.getRfi_Id());

	    if (optional.isPresent()) {

	        RFI rfi = optional.get();

	        String assignedPersonClient = obj.getAssignedPersonClient();
	        String clientDepartment = obj.getClientDepartment();
	        String clientUserId = obj.getClientUserId();

	        if (clientDepartment == null || clientDepartment.isEmpty()) {

	            Optional<User> userOptional =
	                    loginRepo.findByUserName(assignedPersonClient);

	            if (userOptional.isPresent()) {
	                clientDepartment =
	                        userOptional.get().getDepartmentFk();
	            }
	        }

	        rfi.setAssignedPersonClient(assignedPersonClient);
	        rfi.setClientDepartment(clientDepartment);
	        rfi.setAssignedPersonUserId(clientUserId);

	        rfiRepository.save(rfi);

	        return true;
	    }

	    return false;
	}

	
	
	
	// ===================== FILTERED RFI LIST =====================

	@Override
	public List<RfiListDTO> getFilteredRFIs(
	        RfiFilterRequestDto request,
	        String accessType,
	        String userId,
	        List<String> contracts) {

	    /*
	     * ==========================
	     * PROJECT
	     * ==========================
	     */
	    String projectId =
	            request.getProjectId() != null
	                    && !request.getProjectId().trim().isEmpty()
	                    ? request.getProjectId().trim()
	                    : null;


	    /*
	     * ==========================
	     * CONTRACT
	     * ==========================
	     */
	    String contractId =
	            request.getContractId() != null
	                    && !request.getContractId().trim().isEmpty()
	                    ? request.getContractId().trim()
	                    : null;


	    /*
	     * ==========================
	     * STRUCTURE TYPE
	     * ==========================
	     */
	    String structureType =
	            request.getStructureType() != null
	                    && !request.getStructureType().trim().isEmpty()
	                    ? request.getStructureType().trim()
	                    : null;


	    /*
	     * ==========================
	     * MATERIAL
	     *
	     * r.material is VARCHAR
	     * and stores comma-separated IDs.
	     *
	     * Example:
	     * 1,2,5
	     * ==========================
	     */
	    String materialId =
	            request.getMaterialId() != null
	                    && !request.getMaterialId().trim().isEmpty()
	                    ? request.getMaterialId().trim()
	                    : null;


	    /*
	     * ==========================
	     * RFI CATEGORY
	     *
	     * DTO uses RfiCategory enum.
	     *
	     * Convert:
	     * MATERIAL -> "MATERIAL"
	     * WORK     -> "WORK"
	     * QUALITY  -> "QUALITY"
	     * SAFETY   -> "SAFETY"
	     * ==========================
	     */
	    String rfiCategory =
	            request.getRfiCategory() != null
	                    ? request.getRfiCategory().name()
	                    : null;


	    /*
	     * ==========================
	     * STRUCTURE ID
	     *
	     * rfi_data.structure_id
	     * is INTEGER
	     * ==========================
	     */
	    Integer structureId =
	            request.getStructureId();


	    /*
	     * ==========================
	     * ITEM ID
	     *
	     * rfi_data.item
	     * is INTEGER
	     * ==========================
	     */
	    Integer itemId =
	            request.getItemId();


	    /*
	     * ==========================
	     * DASHBOARD STATUS
	     *
	     * Repository now expects
	     * a comma-separated String,
	     * NOT List<String>.
	     *
	     * Example:
	     *
	     * APPROVED
	     *
	     * APPROVED,REJECTED
	     *
	     * CLOSED
	     * ==========================
	     */
	    String filterStatus = null;

	    if (request.getFilterStatus() != null
	            && !request.getFilterStatus().isEmpty()) {

	        filterStatus = request.getFilterStatus()
	                .stream()
	                .filter(Objects::nonNull)
	                .map(String::trim)
	                .filter(value -> !value.isEmpty())
	                .collect(Collectors.joining(","));
	    }


	    /*
	     * ==========================
	     * REQUESTED FORM NAME
	     * ==========================
	     */
	    String requestedFormName =
	            request.getRequestedFormName() != null
	                    && !request.getRequestedFormName().trim().isEmpty()
	                    ? request.getRequestedFormName().trim()
	                    : null;


	    /*
	     * ==========================
	     * CONTRACTOR CONTRACTS
	     *
	     * Only CONTRACTOR uses this.
	     * ==========================
	     */
	    if (contracts == null) {
	        contracts = Collections.emptyList();
	    }


	    /*
	     * ==========================
	     * DEBUG
	     * ==========================
	     */
	    System.out.println(
	            "========== FILTERED RFI REQUEST =========="
	    );

	    System.out.println(
	            "Access Type     : " + accessType
	    );

	    System.out.println(
	            "User ID         : " + userId
	    );

	    System.out.println(
	            "Contracts       : " + contracts
	    );

	    System.out.println(
	            "Project ID      : " + projectId
	    );

	    System.out.println(
	            "Contract ID     : " + contractId
	    );

	    System.out.println(
	            "Structure ID    : " + structureId
	    );

	    System.out.println(
	            "Structure Type  : " + structureType
	    );

	    System.out.println(
	            "Item ID         : " + itemId
	    );

	    System.out.println(
	            "Material ID     : " + materialId
	    );

	    System.out.println(
	            "RFI Category    : " + rfiCategory
	    );

	    System.out.println(
	            "Filter Status   : " + filterStatus
	    );

	    System.out.println(
	            "Form Name       : " + requestedFormName
	    );

	    System.out.println(
	            "=========================================="
	    );


	    /*
	     * ==========================
	     * REPOSITORY
	     * ==========================
	     */
	    return rfiRepository.findFilteredRfis(
	            accessType,
	            userId,
	            contracts,
	            projectId,
	            contractId,
	            structureId,
	            structureType,
	            itemId,
	            materialId,
	            rfiCategory,
	            filterStatus,
	            requestedFormName
	    );
	}

	

	


	@Override
	public List<RfiListDTO> getRFIsByCreatedBy(String userId) {
		return rfiRepository.findByCreatedBy(userId);
	}
	

	@Override
	public List<Map<String, Object>> getAllRepresentativesReportingToContractor() {
		return loginRepo.getAllRepresentativesReportingToContractor();
	}
	
	

	

	@Override
	public int countByTotalRfiCreated() {
		return rfiRepository.countOfAllRfiCreatedSoFar();
	}
	
	
	@Override
	public int countByDyHod(String userId) {
		return rfiRepository.countByDyHodUserId(userId);

	}
	
	@Override
	public int rfiCountContractor(List<String> contracts) {
		return rfiRepository.rfiCountContractor(contracts);

	}

	@Override
	public int countByAssignedTo(String userId) {
		return rfiRepository.countByAssignedPersonUserId(userId);

	}
	@Override
	public int countByCreatedBy(String createdBy) {
		return rfiRepository.countByCreatedBy(createdBy);
	}

	@Override
	public int countByRegularUser(String userId) {

	    List<String> statuses = Arrays.stream(EnumRfiStatus.values())
	            .map(EnumRfiStatus::name)
	            .toList();

	    return (int) rfiRepository.countByStatusesByRegularUser(
	            statuses,
	            userId);
	}

	@Override
	public String closeRfi(long rfiId) {
		Optional<RFI> rfiOpt = rfiRepository.findById(rfiId);

		if (rfiOpt.isEmpty()) {
			return "RFI not found";
		}

		RFI rfi = rfiOpt.get();
		EnumRfiStatus currentStatus = rfi.getStatus();

		if (currentStatus == EnumRfiStatus.INSPECTION_DONE) {
			return "RFI is already closed!";
		}

		if (currentStatus == EnumRfiStatus.VALIDATION_PENDING) {
			return "RFI is under validation process";
		}

		if (currentStatus != EnumRfiStatus.INSPECTED_BY_AE) {
			return "Engineer inspection is pending";
		}

		rfi.setStatus(EnumRfiStatus.INSPECTION_DONE);
		rfiRepository.save(rfi);

		return "RFI closed successfully";
	}
	

	@Override
	public void autoCancelRFIs() {
		List<RFI> rfiList = rfiRepository.findAll();

		LocalDate today = LocalDate.now();

		for (RFI rfi : rfiList) {
			if (rfi.getDateOfInspection() != null) {
				LocalDate inspectionDate = rfi.getDateOfInspection();
				if (inspectionDate == null)
					continue;

				long daysBetween = ChronoUnit.DAYS.between(inspectionDate, today);

				// ✅ Cancel if more than 7 days have passed and not already in progress
				if (daysBetween > 7 && !isInProgress(rfi.getStatus())) {
					rfi.setStatus(EnumRfiStatus.CANCELLED);
					rfiRepository.save(rfi);
				}
			}
		}
	}

	private boolean isInProgress(EnumRfiStatus status) {
		return status == EnumRfiStatus.CON_INSP_ONGOING || status == EnumRfiStatus.AE_INSP_ONGOING
				|| status == EnumRfiStatus.INSPECTED_BY_CON || status == EnumRfiStatus.INSPECTED_BY_AE
				|| status == EnumRfiStatus.VALIDATION_PENDING || status == EnumRfiStatus.INSPECTION_DONE;
	}
	
	@Override
	public List<ProjectDTO> getProjects(String userId, String ContractorId, String Dept) {

	    if (userId == null || userId.trim().isEmpty()) {
	        return Collections.emptyList();
	    }

	    User user = loginRepo.findById(userId).orElse(null);

	    if (user == null) {
	        return Collections.emptyList();
	    }

	    if ("CON".equalsIgnoreCase(Dept)) {
	        return projectRepository.findAllowedProjects(userId, ContractorId);
	    }

	    return projectRepository.findDistinctProjectNames();
	}
	
	
	public List<String> getAllowedContractsforContractor(String userId) {

	    if (userId == null) {
	        return Collections.emptyList();
	    }

	    String contractorId = contractorRepo.findContractorIdByUserId(userId);
	    System.out.println("Resolved contractorId for user " + userId + ": " + contractorId);

	    List<ContractDropdownDTO> allowedContracts =
	                   getAllowedContractsForUser(userId, contractorId);

	    return allowedContracts.stream()
	            .map(ContractDropdownDTO::getContractIdFk)
	            .toList();
	}
	
	
	
	


	//Filter Methods

	private boolean isAdmin(String userRole) {

	    return "IT Admin".equalsIgnoreCase(userRole)
	            || "Data Admin".equalsIgnoreCase(userRole)
	            || "Super User".equalsIgnoreCase(userRole);
	}


	private boolean isDyHOD(String userType) {

	    return "DyHOD".equalsIgnoreCase(userType);
	}
	
	
	@Override
	public List<ProjectFilterDto> getRfiProjectsFilter(
	        String userRole,
	        String userType,
	        String userId,
	        String department,
	        RfiFilterRequestDto filter) {

	    String rfiCategory = filter.getRfiCategory() != null
	            ? filter.getRfiCategory().name()
	            : null;

	    if (isAdmin(userRole)) {
	        return rfiRepository.getProjectsAdmin(
	                filter.getContractId(),
	                rfiCategory,
	                filter.getRequestedFormName());
	    }

	    if ("DyHOD".equalsIgnoreCase(userType)) {
	        return rfiRepository.getProjectsDyHod(
	                userId,
	                filter.getContractId(),
	                rfiCategory,
	                filter.getRequestedFormName());
	    }

	    if ("Contractor".equalsIgnoreCase(userRole)) {

	        List<String> contracts = Optional
	                .ofNullable(getAllowedContractsforContractor(userId))
	                .orElse(Collections.emptyList());

	        if (contracts.isEmpty()) {
	            return Collections.emptyList();
	        }

	        return rfiRepository.getProjectsContractor(
	                contracts,
	                filter.getContractId(),
	                rfiCategory,
	                filter.getRequestedFormName());
	    }

	    if ("Engg".equalsIgnoreCase(department)) {
	        return rfiRepository.getProjectsEngineer(
	                userId,
	                filter.getContractId(),
	                rfiCategory,
	                filter.getRequestedFormName());
	    }

	    if ("Regular User".equalsIgnoreCase(userRole)) {
	        return rfiRepository.getProjectsRepresentative(
	                userId,
	                filter.getContractId(),
	                rfiCategory,
	                filter.getRequestedFormName());
	    }

	    return rfiRepository.getProjectsCreatedBy(
	            userId,
	            filter.getContractId(),
	            rfiCategory,
	            filter.getRequestedFormName());
	}
	
	
	
	
	@Override
	public List<ContractFilterDto> getRfiContractsFilter(
	        String userRole,
	        String userType,
	        String userId,
	        String department,
	        RfiFilterRequestDto filter) {

	    String rfiCategory = filter.getRfiCategory() != null
	            ? filter.getRfiCategory().name()
	            : null;

	    if (isAdmin(userRole)) {
	        return rfiRepository.getContractsAdmin(
	                filter.getProjectId(),
	                rfiCategory,
	                filter.getRequestedFormName());
	    }

	    if ("DyHOD".equalsIgnoreCase(userType)) {
	        return rfiRepository.getContractsDyHod(
	                userId,
	                filter.getProjectId(),
	                rfiCategory,
	                filter.getRequestedFormName());
	    }

	    if ("Contractor".equalsIgnoreCase(userRole)) {

	        List<String> contracts = Optional
	                .ofNullable(getAllowedContractsforContractor(userId))
	                .orElse(Collections.emptyList());

	        if (contracts.isEmpty()) {
	            return Collections.emptyList();
	        }

	        return rfiRepository.getContractsContractor(
	                contracts,
	                filter.getProjectId(),
	                rfiCategory,
	                filter.getRequestedFormName());
	    }

	    if ("Engg".equalsIgnoreCase(department)) {
	        return rfiRepository.getContractsEngineer(
	                userId,
	                filter.getProjectId(),
	                rfiCategory,
	                filter.getRequestedFormName());
	    }

	    if ("Regular User".equalsIgnoreCase(userRole)) {
	        return rfiRepository.getContractsRepresentative(
	                userId,
	                filter.getProjectId(),
	                rfiCategory,
	                filter.getRequestedFormName());
	    }

	    return rfiRepository.getContractsCreatedBy(
	            userId,
	            filter.getProjectId(),
	            rfiCategory,
	            filter.getRequestedFormName());
	}

	
	@Override
	public List<StructureFilterDto> getRfiStructuresFilter(
	        String userRole,
	        String userType,
	        String userId,
	        String department,
	        RfiFilterRequestDto filter) {

	    String rfiCategory = filter.getRfiCategory() != null
	            ? filter.getRfiCategory().name()
	            : null;

	    if (isAdmin(userRole)) {
	        return rfiRepository.getStructuresAdmin(
	                filter.getProjectId(),
	                filter.getContractId(),
	                rfiCategory,
	                filter.getRequestedFormName());
	    }

	    if ("DyHOD".equalsIgnoreCase(userType)) {
	        return rfiRepository.getStructuresDyHod(
	                userId,
	                filter.getProjectId(),
	                filter.getContractId(),
	                rfiCategory,
	                filter.getRequestedFormName());
	    }

	    if ("Contractor".equalsIgnoreCase(userRole)) {

	        List<String> contracts = Optional
	                .ofNullable(getAllowedContractsforContractor(userId))
	                .orElse(Collections.emptyList());

	        if (contracts.isEmpty()) {
	            return Collections.emptyList();
	        }

	        return rfiRepository.getStructuresContractor(
	                contracts,
	                filter.getProjectId(),
	                filter.getContractId(),
	                rfiCategory,
	                filter.getRequestedFormName());
	    }

	    if ("Engg".equalsIgnoreCase(department)) {
	        return rfiRepository.getStructuresEngineer(
	                userId,
	                filter.getProjectId(),
	                filter.getContractId(),
	                rfiCategory,
	                filter.getRequestedFormName());
	    }

	    if ("Regular User".equalsIgnoreCase(userRole)) {
	        return rfiRepository.getStructuresRepresentative(
	                userId,
	                filter.getProjectId(),
	                filter.getContractId(),
	                rfiCategory,
	                filter.getRequestedFormName());
	    }

	    return rfiRepository.getStructuresCreatedBy(
	            userId,
	            filter.getProjectId(),
	            filter.getContractId(),
	            rfiCategory,
	            filter.getRequestedFormName());
	}
	
	
	@Override
	public List<StructureTypeFilterDto> getRfiStructureTypesFilter(
	        String userRole,
	        String userType,
	        String userId,
	        String department,
	        RfiFilterRequestDto filter) {

	    String rfiCategory = filter.getRfiCategory() != null
	            ? filter.getRfiCategory().name()
	            : null;

	    if (isAdmin(userRole)) {
	        return rfiRepository.getStructureTypesAdmin(
	                filter.getProjectId(),
	                filter.getContractId(),
	                filter.getStructureId(),
	                rfiCategory,
	                filter.getRequestedFormName());
	    }

	    if ("DyHOD".equalsIgnoreCase(userType)) {
	        return rfiRepository.getStructureTypesDyHod(
	                userId,
	                filter.getProjectId(),
	                filter.getContractId(),
	                filter.getStructureId(),
	                rfiCategory,
	                filter.getRequestedFormName());
	    }

	    if ("Contractor".equalsIgnoreCase(userRole)) {

	        List<String> contracts = Optional
	                .ofNullable(getAllowedContractsforContractor(userId))
	                .orElse(Collections.emptyList());

	        if (contracts.isEmpty()) {
	            return Collections.emptyList();
	        }

	        return rfiRepository.getStructureTypesContractor(
	                contracts,
	                filter.getProjectId(),
	                filter.getContractId(),
	                filter.getStructureId(),
	                rfiCategory,
	                filter.getRequestedFormName());
	    }

	    if ("Engg".equalsIgnoreCase(department)) {
	        return rfiRepository.getStructureTypesEngineer(
	                userId,
	                filter.getProjectId(),
	                filter.getContractId(),
	                filter.getStructureId(),
	                rfiCategory,
	                filter.getRequestedFormName());
	    }

	    if ("Regular User".equalsIgnoreCase(userRole)) {
	        return rfiRepository.getStructureTypesRepresentative(
	                userId,
	                filter.getProjectId(),
	                filter.getContractId(),
	                filter.getStructureId(),
	                rfiCategory,
	                filter.getRequestedFormName());
	    }

	    return rfiRepository.getStructureTypesCreatedBy(
	            userId,
	            filter.getProjectId(),
	            filter.getContractId(),
	            filter.getStructureId(),
	            rfiCategory,
	            filter.getRequestedFormName());
	}
	
	
	@Override
	public List<ItemFilterDto> getRfiItemsFilter(
	        String userRole,
	        String userType,
	        String userId,
	        String department,
	        RfiFilterRequestDto filter) {

	    String rfiCategory = filter.getRfiCategory() != null
	            ? filter.getRfiCategory().name()
	            : null;

	    if (isAdmin(userRole)) {
	        return rfiRepository.getItemsAdmin(
	                filter.getProjectId(),
	                filter.getContractId(),
	                filter.getStructureId(),
	                filter.getStructureType(),
	                filter.getMaterialId(),
	                rfiCategory,
	                filter.getRequestedFormName());
	    }

	    if ("DyHOD".equalsIgnoreCase(userType)) {
	        return rfiRepository.getItemsDyHod(
	                userId,
	                filter.getProjectId(),
	                filter.getContractId(),
	                filter.getStructureId(),
	                filter.getStructureType(),
	                filter.getMaterialId(),
	                rfiCategory,
	                filter.getRequestedFormName());
	    }

	    if ("Contractor".equalsIgnoreCase(userRole)) {

	        List<String> contracts = Optional
	                .ofNullable(getAllowedContractsforContractor(userId))
	                .orElse(Collections.emptyList());

	        if (contracts.isEmpty()) {
	            return Collections.emptyList();
	        }

	        return rfiRepository.getItemsContractor(
	                contracts,
	                filter.getProjectId(),
	                filter.getContractId(),
	                filter.getStructureId(),
	                filter.getStructureType(),
	                filter.getMaterialId(),
	                rfiCategory,
	                filter.getRequestedFormName());
	    }

	    if ("Engg".equalsIgnoreCase(department)) {
	        return rfiRepository.getItemsEngineer(
	                userId,
	                filter.getProjectId(),
	                filter.getContractId(),
	                filter.getStructureId(),
	                filter.getStructureType(),
	                filter.getMaterialId(),
	                rfiCategory,
	                filter.getRequestedFormName());
	    }

	    if ("Regular User".equalsIgnoreCase(userRole)) {
	        return rfiRepository.getItemsRepresentative(
	                userId,
	                filter.getProjectId(),
	                filter.getContractId(),
	                filter.getStructureId(),
	                filter.getStructureType(),
	                filter.getMaterialId(),
	                rfiCategory,
	                filter.getRequestedFormName());
	    }

	    return rfiRepository.getItemsCreatedBy(
	            userId,
	            filter.getProjectId(),
	            filter.getContractId(),
	            filter.getStructureId(),
	            filter.getStructureType(),
	            filter.getMaterialId(),
	            rfiCategory,
	            filter.getRequestedFormName());
	}
	
	

	@Override
	public List<MaterialFilterDto> getRfiMaterialsFilter(
	        String userRole,
	        String userType,
	        String userId,
	        String department,
	        RfiFilterRequestDto filter) {

	    String rfiCategory = filter.getRfiCategory() != null
	            ? filter.getRfiCategory().name()
	            : null;

	    if (isAdmin(userRole)) {
	        return rfiRepository.getMaterialsAdmin(
	                filter.getProjectId(),
	                filter.getContractId(),
	                filter.getStructureId(),
	                filter.getStructureType(),
	                filter.getItemId(),
	                rfiCategory,
	                filter.getRequestedFormName());
	    }

	    if ("DyHOD".equalsIgnoreCase(userType)) {
	        return rfiRepository.getMaterialsDyHod(
	                userId,
	                filter.getProjectId(),
	                filter.getContractId(),
	                filter.getStructureId(),
	                filter.getStructureType(),
	                filter.getItemId(),
	                rfiCategory,
	                filter.getRequestedFormName());
	    }

	    if ("Contractor".equalsIgnoreCase(userRole)) {

	        List<String> contracts = Optional
	                .ofNullable(getAllowedContractsforContractor(userId))
	                .orElse(Collections.emptyList());

	        if (contracts.isEmpty()) {
	            return Collections.emptyList();
	        }

	        return rfiRepository.getMaterialsContractor(
	                contracts,
	                filter.getProjectId(),
	                filter.getContractId(),
	                filter.getStructureId(),
	                filter.getStructureType(),
	                filter.getItemId(),
	                rfiCategory,
	                filter.getRequestedFormName());
	    }

	    if ("Engg".equalsIgnoreCase(department)) {
	        return rfiRepository.getMaterialsEngineer(
	                userId,
	                filter.getProjectId(),
	                filter.getContractId(),
	                filter.getStructureId(),
	                filter.getStructureType(),
	                filter.getItemId(),
	                rfiCategory,
	                filter.getRequestedFormName());
	    }

	    if ("Regular User".equalsIgnoreCase(userRole)) {
	        return rfiRepository.getMaterialsRepresentative(
	                userId,
	                filter.getProjectId(),
	                filter.getContractId(),
	                filter.getStructureId(),
	                filter.getStructureType(),
	                filter.getItemId(),
	                rfiCategory,
	                filter.getRequestedFormName());
	    }

	    return rfiRepository.getMaterialsCreatedBy(
	            userId,
	            filter.getProjectId(),
	            filter.getContractId(),
	            filter.getStructureId(),
	            filter.getStructureType(),
	            filter.getItemId(),
	            rfiCategory,
	            filter.getRequestedFormName());
	}
	
	
	
	
	@Override
	public List<String> getRfiCategoriesFilter(
	        String userRole,
	        String userType,
	        String userId,
	        String department,
	        RfiFilterRequestDto filter) {

	    /*
	     * Do NOT pass RfiCategory directly to native SQL.
	     *
	     * Convert:
	     * WORK -> "WORK"
	     * QUALITY -> "QUALITY"
	     * MATERIAL -> "MATERIAL"
	     * SAFETY -> "SAFETY"
	     */
	    String rfiCategory = filter.getRfiCategory() != null
	            ? filter.getRfiCategory().name()
	            : null;

	    if (isAdmin(userRole)) {
	        return rfiRepository.getRfiCategoriesAdmin(
	                filter.getProjectId(),
	                filter.getContractId(),
	                filter.getStructureId(),
	                filter.getStructureType(),
	                filter.getItemId(),
	                filter.getMaterialId(),
	                filter.getRequestedFormName());
	    }

	    if ("DyHOD".equalsIgnoreCase(userType)) {
	        return rfiRepository.getRfiCategoriesDyHod(
	                userId,
	                filter.getProjectId(),
	                filter.getContractId(),
	                filter.getStructureId(),
	                filter.getStructureType(),
	                filter.getItemId(),
	                filter.getMaterialId(),
	                filter.getRequestedFormName());
	    }

	    if ("Contractor".equalsIgnoreCase(userRole)) {

	        List<String> contracts = Optional
	                .ofNullable(getAllowedContractsforContractor(userId))
	                .orElse(Collections.emptyList());

	        if (contracts.isEmpty()) {
	            return Collections.emptyList();
	        }

	        return rfiRepository.getRfiCategoriesContractor(
	                contracts,
	                filter.getProjectId(),
	                filter.getContractId(),
	                filter.getStructureId(),
	                filter.getStructureType(),
	                filter.getItemId(),
	                filter.getMaterialId(),
	                filter.getRequestedFormName());
	    }

	    if ("Engg".equalsIgnoreCase(department)) {
	        return rfiRepository.getRfiCategoriesEngineer(
	                userId,
	                filter.getProjectId(),
	                filter.getContractId(),
	                filter.getStructureId(),
	                filter.getStructureType(),
	                filter.getItemId(),
	                filter.getMaterialId(),
	                filter.getRequestedFormName());
	    }

	    if ("Regular User".equalsIgnoreCase(userRole)) {
	        return rfiRepository.getRfiCategoriesRepresentative(
	                userId,
	                filter.getProjectId(),
	                filter.getContractId(),
	                filter.getStructureId(),
	                filter.getStructureType(),
	                filter.getItemId(),
	                filter.getMaterialId(),
	                filter.getRequestedFormName());
	    }

	    return rfiRepository.getRfiCategoriesCreatedBy(
	            userId,
	            filter.getProjectId(),
	            filter.getContractId(),
	            filter.getStructureId(),
	            filter.getStructureType(),
	            filter.getItemId(),
	            filter.getMaterialId(),
	            filter.getRequestedFormName());
	}

	@Override
	public List<ContractInfoProjection> getContractorRepresentatives() {
		return rfiRepository.getContractorRepresentatives();
	}
	

	@Override
	public RFI create(RFI_DTO dto, RfiCategory category) {
	    RFI rfi = new RFI();

	    rfi.setProject(dto.getProject());
	    rfi.setWork(dto.getWork());
	    rfi.setContract(dto.getContract());
	    rfi.setContractId(dto.getContractId() != null ? dto.getContractId() : dto.getContract());
	    rfi.setStructureType(dto.getStructureType());
	    rfi.setStructure(dto.getStructure());
	    rfi.setComponent(dto.getComponent());
	    rfi.setElement(dto.getElement());
	    rfi.setActivity(dto.getActivity());
	    rfi.setRfiDescription(dto.getRfiDescription());
	    rfi.setAction(dto.getAction());
	    rfi.setTypeOfRFI(dto.getTypeOfRFI());
	    rfi.setNameOfRepresentative(dto.getNameOfRepresentative());
	    rfi.setUserIdOfRepresentative(
	        dto.getUserIdOfRepresentative() != null ? dto.getUserIdOfRepresentative() : dto.getContractorRepresentative()
	    );
	    rfi.setLocation(dto.getLocation());
	    rfi.setDescription(dto.getDescription());
	    rfi.setTimeOfInspection(dto.getTimeOfInspection());
	    rfi.setDateOfSubmission(dto.getDateOfSubmission());
	    rfi.setDateOfInspection(dto.getDateOfInspection());
	    rfi.setClientDepartment(dto.getClientDepartment());
	    rfi.setDyHodUserId(dto.getDyHodUserId());
	    rfi.setAssignedPersonUserId(dto.getAssignedPersonUserId());

	    List<String> enclosureIds = dto.getSelectedEnclosures() != null ? dto.getSelectedEnclosures() : dto.getEnclosures();
	    rfi.setEnclosuresList(enclosureIds);

	    rfi.setRfiCategory(category);
	    rfi.setStatus(EnumRfiStatus.CREATED);
	    rfi.setIsDeleted(false);

	    if (rfi.getInspectionDetails() != null) {
	        rfi.getInspectionDetails().forEach(d -> d.setRfi(rfi));
	    }
	    if (rfi.getChecklistItems() != null) {
	        rfi.getChecklistItems().forEach(c -> c.setRfi(rfi));
	    }
	    if (rfi.getEnclosure() != null) {
	        rfi.getEnclosure().forEach(e -> e.setRfi(rfi));
	    }
	    if (rfi.getRfiValidations() != null) {
	        rfi.getRfiValidations().forEach(v -> v.setRfi(rfi));
	    }
	    if (rfi.getAttachments() != null) {
	        rfi.getAttachments().forEach(a -> a.setRfi(rfi));
	    }
	    if (rfi.getMeasurements() != null) {
	        rfi.getMeasurements().setRfi(rfi);
	    }
	    rfi.setRfi_Id(buildRfiId(category, rfi));
	    rfi.setRfiRequired(dto.getRfiRequired());
	    rfi.setBoqItem(dto.getBoqItemRequired() != null && dto.getBoqItemRequired().equalsIgnoreCase("Yes")
	            ? dto.getBoqItem()
	            : null);
	    if (dto.getP6ActivityIdFk() != null && !dto.getP6ActivityIdFk().isEmpty()) {
	        rfi.setP6ActivityId(String.join(",", dto.getP6ActivityIdFk()));
	    }
	    
	    
	    if (dto.getActivities() != null && !dto.getActivities().isEmpty()) {
	        List<WorksRfiActivity> activityRows = dto.getActivities().stream()
	            .map(row -> {
	                WorksRfiActivity activityRow = new WorksRfiActivity();
	                try {
	                    activityRow.setActivity(Integer.parseInt(row.getId()));
	                } catch (NumberFormatException e) {
	                    throw new RuntimeException(
	                        "Cannot save activity row '" + row.getActivity() + "': id '" + row.getId()
	                        + "' is not a valid numeric activity id (works_rfi_activities.activity is an "
	                        + "integer column).", e);
	                }
	                activityRow.setUnit(row.getUnit());
	                activityRow.setScope(row.getScope() != null && !row.getScope().isBlank()
	                        ? new BigDecimal(row.getScope()) : null);
	                activityRow.setCompletedTillDate(row.getCompleted() != null && !row.getCompleted().isBlank()
	                        ? new BigDecimal(row.getCompleted()) : null);
	                activityRow.setInspectionQty(row.getInspectionQty() != null && !row.getInspectionQty().isBlank()
	                        ? new BigDecimal(row.getInspectionQty()) : null);
	                activityRow.setRfi(rfi);
	                return activityRow;
	            })
	            .collect(Collectors.toList());
	        rfi.setWorksRfiActivities(activityRows);
	    }	
	    if (dto.getItem() != null) {
	        rfi.setItem(parseIntOrNull(dto.getItem()));
	    }
	    if (dto.getBatchNo() != null) {
	        rfi.setBatchLotNo(dto.getBatchNo());
	    }
	    
	    if (dto.getInspectionType() != null) {
	        rfi.setInspectionType(dto.getInspectionType());
	    }
	    
	    if (dto.getMaterials() != null && !dto.getMaterials().isEmpty()) {
	        List<MaterialsRfi> materialRows = dto.getMaterials().stream()
	            .map(row -> {
	                MaterialsRfi m = new MaterialsRfi();
	                try {
	                    m.setMaterialName(Integer.parseInt(row.getId()));
	                } catch (NumberFormatException e) {
	                    throw new RuntimeException(
	                        "Cannot save material row '" + row.getMaterialName() + "': id '" + row.getId()
	                        + "' is not a valid numeric material id (materials_rfi.material_name is an integer column).", e);
	                }
	                m.setInspectionQuantity(row.getQuantity() != null && !row.getQuantity().isBlank()
	                        ? new BigDecimal(row.getQuantity()) : null);
	                // row.getUnit() is intentionally not saved -- materials_rfi has
	                // no unit column. See note above.
	                m.setRfi(rfi);
	                return m;
	            })
	            .collect(Collectors.toList());
	        rfi.setMaterialsRfiList(materialRows);
	    }	   
	    
	    
	    
	    rfi.setProjectId(dto.getProjectId() != null ? dto.getProjectId() : dto.getProject());
	    rfi.setStructureId(parseIntOrNull(dto.getStructureId() != null ? dto.getStructureId() : dto.getStructure()));	    
	    List<String> activityIds = dto.getSelectedActivities();
	    rfi.setActivityList(activityIds);

	    List<String> rfiDescriptionIds = dto.getRfiDescriptions() != null
	            ? dto.getRfiDescriptions()
	            : dto.getSelectedRfiDescriptions();
	    rfi.setRfiDescriptionList(rfiDescriptionIds);	
	    
	    rfi.setChainageFrom(dto.getChainageFrom());
	    rfi.setChainageTo(dto.getChainageTo());
	    rfi.setLayer(dto.getLayer());

	    
	    
	    
	    return rfiRepository.save(rfi);
	}
	private Integer parseIntOrNull(String value) {
	    if (value == null || value.isBlank()) return null;
	    try {
	        return Integer.parseInt(value.trim());
	    } catch (NumberFormatException e) {

	        return null;
	    }
	}
    @Override
    public List<RFI> getAllByCategory(RfiCategory category) {
        return rfiRepository.findAllActiveByCategory(category);
    }
    @Override
    public RFI update(Long id, RFI_DTO dto, RfiCategory category) {
        RFI existing = rfiRepository.findByIdAndRfiCategory(id, category)
                .orElseThrow(() -> new RuntimeException(category + " RFI not found with id: " + id));

        existing.setProject(dto.getProject());
        existing.setWork(dto.getWork());
        existing.setContract(dto.getContract());
        existing.setContractId(dto.getContractId() != null ? dto.getContractId() : dto.getContract());
        existing.setStructureType(dto.getStructureType());
        existing.setStructure(dto.getStructure());
        existing.setComponent(dto.getComponent());
        existing.setElement(dto.getElement());
        existing.setChainageFrom(dto.getChainageFrom());
        existing.setChainageTo(dto.getChainageTo());
        existing.setLayer(dto.getLayer());
        existing.setAction(dto.getAction());
        existing.setTypeOfRFI(dto.getTypeOfRFI());
        existing.setNameOfRepresentative(dto.getNameOfRepresentative());
        existing.setUserIdOfRepresentative(
            dto.getUserIdOfRepresentative() != null ? dto.getUserIdOfRepresentative() : dto.getContractorRepresentative()
        );
        existing.setLocation(dto.getLocation());
        existing.setDescription(dto.getDescription());
        existing.setTimeOfInspection(dto.getTimeOfInspection());
        existing.setDateOfSubmission(dto.getDateOfSubmission());
        existing.setDateOfInspection(dto.getDateOfInspection());
        existing.setClientDepartment(dto.getClientDepartment());
        existing.setDyHodUserId(dto.getDyHodUserId());
        existing.setAssignedPersonUserId(dto.getAssignedPersonUserId());
        existing.setRfiRequired(dto.getRfiRequired());
        existing.setBoqItem(
            dto.getBoqItemRequired() != null && dto.getBoqItemRequired().equalsIgnoreCase("Yes")
                ? dto.getBoqItem()
                : null
        );

        List<String> enclosureIds = dto.getSelectedEnclosures() != null ? dto.getSelectedEnclosures() : dto.getEnclosures();
        existing.setEnclosuresList(enclosureIds);

        existing.setActivityList(dto.getSelectedActivities());
        existing.setProjectId(dto.getProjectId() != null ? dto.getProjectId() : dto.getProject());
        existing.setStructureId(parseIntOrNull(dto.getStructureId() != null ? dto.getStructureId() : dto.getStructure()));
        List<String> rfiDescriptionIds = dto.getRfiDescriptions() != null
                ? dto.getRfiDescriptions()
                : dto.getSelectedRfiDescriptions();
        existing.setRfiDescriptionList(rfiDescriptionIds);

        if (dto.getP6ActivityIdFk() != null && !dto.getP6ActivityIdFk().isEmpty()) {
            existing.setP6ActivityId(String.join(",", dto.getP6ActivityIdFk()));
        }

	    if (dto.getInspectionType() != null) {
	    	existing.setInspectionType(dto.getInspectionType());
	    }
	    
	    
        String action = dto.getAction();
        if ("Reschedule".equalsIgnoreCase(action)) {
            existing.setStatus(EnumRfiStatus.RESCHEDULED);
        } else if ("Reassign".equalsIgnoreCase(action)) {
            existing.setStatus(EnumRfiStatus.REASSIGNED);
        } else {
            existing.setStatus(EnumRfiStatus.UPDATED);
        }
        
        if (dto.getActivities() != null && !dto.getActivities().isEmpty()) {
            List<WorksRfiActivity> activityRows = dto.getActivities().stream()
                .map(row -> {
                    WorksRfiActivity activityRow = new WorksRfiActivity();
                    try {
                        activityRow.setActivity(Integer.parseInt(row.getId()));
                    } catch (NumberFormatException e) {
                        throw new RuntimeException(
                            "Cannot save activity row '" + row.getActivity() + "': id '" + row.getId()
                            + "' is not a valid numeric activity id (works_rfi_activities.activity is an "
                            + "integer column).", e);
                    }
                    activityRow.setUnit(row.getUnit());
                    activityRow.setScope(row.getScope() != null && !row.getScope().isBlank()
                            ? new BigDecimal(row.getScope()) : null);
                    activityRow.setCompletedTillDate(row.getCompleted() != null && !row.getCompleted().isBlank()
                            ? new BigDecimal(row.getCompleted()) : null);
                    activityRow.setInspectionQty(row.getInspectionQty() != null && !row.getInspectionQty().isBlank()
                            ? new BigDecimal(row.getInspectionQty()) : null);
                    activityRow.setRfi(existing);
                    return activityRow;
                })
                .collect(Collectors.toList());


            existing.getWorksRfiActivities().clear();
            existing.getWorksRfiActivities().addAll(activityRows);
        } 
        
        if (dto.getItem() != null) {
        	existing.setItem(parseIntOrNull(dto.getItem()));
        }
        if (dto.getBatchNo() != null) {
        	existing.setBatchLotNo(dto.getBatchNo());
        }        
        
        if (dto.getMaterials() != null && !dto.getMaterials().isEmpty()) {
            List<MaterialsRfi> materialRows = dto.getMaterials().stream()
                .map(row -> {
                    MaterialsRfi m = new MaterialsRfi();
                    try {
                        m.setMaterialName(Integer.parseInt(row.getId()));
                    } catch (NumberFormatException e) {
                        throw new RuntimeException(
                            "Cannot save material row '" + row.getMaterialName() + "': id '" + row.getId()
                            + "' is not a valid numeric material id (materials_rfi.material_name is an integer column).", e);
                    }
                    m.setInspectionQuantity(row.getQuantity() != null && !row.getQuantity().isBlank()
                            ? new BigDecimal(row.getQuantity()) : null);

                    m.setRfi(existing);
                    return m;
                })
                .collect(Collectors.toList());
            existing.getMaterialsRfiList().clear();
            existing.getMaterialsRfiList().addAll(materialRows);
        }       

        return rfiRepository.save(existing);
    }
    
    @Override
    public List<RfiDescriptionDTO> getRfiDescriptionsByCategory(String rfiCategory) {
        List<RfiDescription> descriptions = rfiDescriptionRepository.findByRfiCategory(rfiCategory);
        return descriptions.stream()
                .map(desc -> new RfiDescriptionDTO(desc.getId(), desc.getRfiDescription(), desc.getPmisCalc(),
                        Arrays.stream(desc.getEnclosures().split(",")).map(String::trim).collect(Collectors.toList())))
                .collect(Collectors.toList());
    }   
    
    private String buildRfiId(RfiCategory category, RFI rfi) {
        String prefix;
        String code;

        switch (category) {
            case WORK:
                prefix = "RFI_W";
                code = lookupTaskCode(
                    findTaskCodeUptoComponent(rfi), "Work RFI (upto Component level)"
                );
                break;
            case MATERIAL:
                prefix = "RFI_M";
                // TODO: material code lookup -- see open question below.
                code = "MATCODE_TODO";
                break;
            case QUALITY_OR_SAFETY:
                // Quality vs Safety is no longer a separate enum value -- it's
                // stored in rfi.getRfiDescription() ("QUALITY" or "SAFETY",
                // set from the frontend's RFI Description pick). Prefix is
                // derived from that string instead of the category itself.
                boolean isSafety = "SAFETY".equalsIgnoreCase(rfi.getRfiDescription());
                prefix = isSafety ? "RFI_SHE" : "RFI_QA";
                code = lookupTaskCode(
                    findTaskCodeUptoStructure(rfi), (isSafety ? "Safety" : "Quality") + " RFI (upto Structure level)"
                );
                break;
            default:
                prefix = "RFI";
                code = "UNKNOWN";
        }

        int nextSeq = getNextSequence(prefix, code);
        return prefix + "_" + code + "_" + String.format("%04d", nextSeq);
    }

    private List<String> findTaskCodeUptoComponent(RFI rfi) {
        Integer structureId = rfi.getStructure() != null ? Integer.valueOf(rfi.getStructure()) : null;
        return rfiRepository.findTaskCodeUptoComponent(
            rfi.getContractId(), rfi.getStructureType(), structureId, rfi.getComponent()
        );
    }

    private List<String> findTaskCodeUptoStructure(RFI rfi) {
        Integer structureId = rfi.getStructure() != null ? Integer.valueOf(rfi.getStructure()) : null;
        return rfiRepository.findTaskCodeUptoStructure(
            rfi.getContractId(), rfi.getStructureType(), structureId
        );
    }

    private String lookupTaskCode(List<String> results, String context) {
        if (results.isEmpty()) {
            throw new RuntimeException("No task_code found in p6_activities for " + context
                + " -- check project/contract/structureType/structure/component match the activities data.");
        }
        if (results.size() > 1) {
            // eslint-disable-next-line -- (Java, not JS, but keeping the flag visible)
            System.err.println("WARNING: multiple distinct task_code values found for " + context
                + ": " + results + " -- using the first one. This may indicate the narrower-query "
                + "assumption is wrong and truncation logic is actually needed instead.");
        }
        return results.get(0);
    }

    private int getNextSequence(String prefix, String code) {
        String likePattern = prefix + "_" + code + "_%";
        List<String> existingIds = rfiRepository.findRfiIdsMatching(likePattern);
        int max = 0;
        for (String id : existingIds) {
            String[] parts = id.split("_");
            try {
                int n = Integer.parseInt(parts[parts.length - 1]);
                if (n > max) max = n;
            } catch (NumberFormatException ignored) { }
        }
        return max + 1;
    }


    @Override
    public Map<String, Integer> getLayerRangeForStructureType(String structureType) {
        List<String> names = rfiRepository.findActivityNamesByStructureType(structureType);
        int min = Integer.MAX_VALUE;
        int max = 0;
        boolean found = false;
        for (String name : names) {
            if (name == null) continue;
            Matcher m = LAYER_PATTERN.matcher(name.trim());
            if (m.matches()) {
                int n = Integer.parseInt(m.group(1));
                found = true;
                if (n < min) min = n;
                if (n > max) max = n;
            }
        }
        Map<String, Integer> result = new HashMap<>();
        result.put("minLayer", found ? min : 1);
        result.put("maxLayer", found ? max : 0);
        return result;
    }
    
    @Override
    public List<InspectionItemProjection> getInspectionItems() {
        return rfiRepository.findAllItems();
    }

    @Override
    public List<InspectionSubCategoryProjection> getMaterialsByItemId(Integer itemId) {
        return rfiRepository.findMaterialsByItemId(itemId);
    } 
    
    @Override
    public List<InspectionTypeProjection> getInspectionTypes() {
        return rfiRepository.findAllInspectionTypes();
    }
    @Override
    public List<InspectionSubCategoryProjection> getMaterialsByIds(List<Integer> ids) {
        return rfiRepository.findMaterialsByIds(ids);
    }   
    public Optional<RFI> getByIdAndCategory(Long id, RfiCategory category) {
        return rfiRepository.findByIdAndRfiCategoryWithActivities(id, category);
    }
}
