package com.swr.swrbackend.rfi.serviceImpl;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import com.swr.swrbackend.entity.User;
import com.swr.swrbackend.rfi.constants.EnumRfiStatus;
import com.swr.swrbackend.rfi.dto.AssignPersonDTO;
import com.swr.swrbackend.rfi.dto.ContractDropdownDTO;
import com.swr.swrbackend.rfi.dto.ContractInfoProjection;
import com.swr.swrbackend.rfi.dto.PmisP6ActivityDTO;
import com.swr.swrbackend.rfi.dto.ProjectDTO;
import com.swr.swrbackend.rfi.dto.RFI_DTO;
import com.swr.swrbackend.rfi.dto.RfiDescriptionDTO;
import com.swr.swrbackend.rfi.dto.RfiListDTO;
import com.swr.swrbackend.rfi.dto.TaskCodeRequestDto;
import com.swr.swrbackend.rfi.entity.AssignExecutiveLog;
import com.swr.swrbackend.rfi.entity.RFI;
import com.swr.swrbackend.rfi.entity.RfiDescription;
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
				.map(desc -> new RfiDescriptionDTO(desc.getRfiDescription(),desc.getPmisCalc(),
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
	public List<RfiListDTO> getAllRFIs() {
		return rfiRepository.findAllRfiList();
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

	@Override
	public List<RfiListDTO> getRFIsByCreatedBy(String userId) {
		return rfiRepository.findByCreatedBy(userId);
	}

	@Override
	public List<RfiListDTO> getRFIsCreatedBy(String createdBy) {
		return rfiRepository.getRFIsCreatedBy(createdBy);
	}

	@Override
	public List<RfiListDTO> getRFIsByRepresentative(String userId) {
		return rfiRepository.findByRepresentative(userId);
	}

	@Override
	public List<Map<String, Object>> getAllRepresentativesReportingToContractor() {
		return loginRepo.getAllRepresentativesReportingToContractor();
	}
	
	
	@Override
	public List<RfiListDTO> getRFIsDyHod(String userId) {
		return rfiRepository.findByDyHod(userId);
	}
	

	@Override
	public List<RfiListDTO> getRFIsAssignedTo(String userId) {
		return rfiRepository.findByAssignedPersonClient(userId);
	}
	
	@Override
	public List<RfiListDTO> getContractorRFIs(List<String> contracts) {
		// TODO Auto-generated method stub
		return rfiRepository.findContractorRfisByResponsibleContracts(contracts);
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

	@Override
	public List<String> getRfiProjectsFilter(
	        String userRole,
	        String userType,
	        String userId,
	        String department,
	        String contract,
	        String requestedFormName) {

	    boolean isAdmin =
	            "IT Admin".equalsIgnoreCase(userRole)
	            || "Data Admin".equalsIgnoreCase(userRole)
	            || "Super User".equalsIgnoreCase(userRole);

	    boolean isDyHOD =
	            "DyHOD".equalsIgnoreCase(userType);

	    if (isAdmin) {
	        return rfiRepository.getProjectsAdmin(contract, requestedFormName);
	    }

	    if (isDyHOD) {
	        return rfiRepository.getProjectsDyHod(userId, contract, requestedFormName);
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
	                contract,
	                requestedFormName);
	    }

	    if ("Engg".equalsIgnoreCase(department)) {
	        return rfiRepository.getProjectsEngineer(
	                userId,
	                contract,
	                requestedFormName);
	    }

	    if ("Regular User".equalsIgnoreCase(userRole)) {
	        return rfiRepository.getProjectsRepresentative(
	                userId,
	                contract,
	                requestedFormName);
	    }

	    return rfiRepository.getProjectsCreatedBy(
	            userId,
	            contract,
	            requestedFormName);
	}




	@Override
	public List<String> getRfiContractsFilter(
	        String userRole,
	        String userType,
	        String userId,
	        String department,
	        String project,
	        String requestedFormName) {

	    boolean isAdmin =
	            "IT Admin".equalsIgnoreCase(userRole)
	            || "Data Admin".equalsIgnoreCase(userRole)
	            || "Super User".equalsIgnoreCase(userRole);

	    boolean isDyHOD =
	            "DyHOD".equalsIgnoreCase(userType);

	    if (isAdmin) {
	        return rfiRepository.getContractsAdmin(project, requestedFormName);
	    }

	    if (isDyHOD) {
	        return rfiRepository.getContractsDyHod(
	                userId,
	                project,
	                requestedFormName);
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
	                project,
	                requestedFormName);
	    }

	    if ("Engg".equalsIgnoreCase(department)) {
	        return rfiRepository.getContractsEngineer(
	                userId,
	                project,
	                requestedFormName);
	    }

	    if ("Regular User".equalsIgnoreCase(userRole)) {
	        return rfiRepository.getContractsRepresentative(
	                userId,
	                project,
	                requestedFormName);
	    }

	    return rfiRepository.getContractsCreatedBy(
	            userId,
	            project,
	            requestedFormName);
	}
	



}
