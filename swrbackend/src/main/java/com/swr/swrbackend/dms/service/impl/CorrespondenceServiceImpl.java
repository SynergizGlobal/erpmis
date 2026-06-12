package com.swr.swrbackend.dms.service.impl;

import java.nio.file.Paths;


import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.stream.Collectors;
import org.springframework.data.domain.Example;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import com.swr.swrbackend.dms.common.CommonUtil;
import com.swr.swrbackend.dms.constant.Constant;
import com.swr.swrbackend.dms.dto.CorrespondenceDraftGridDTO;
import com.swr.swrbackend.dms.dto.CorrespondenceGridDTO;
import com.swr.swrbackend.dms.dto.CorrespondenceLetterProjection;
import com.swr.swrbackend.dms.dto.CorrespondenceLetterViewDto;
import com.swr.swrbackend.dms.dto.CorrespondenceLetterViewProjection;
import com.swr.swrbackend.dms.dto.CorrespondenceUploadLetter;
import com.swr.swrbackend.dms.dto.DraftDataTableRequest;
import com.swr.swrbackend.dms.dto.DraftDataTableResponse;
import com.swr.swrbackend.dms.dto.FileViewDto;
import com.swr.swrbackend.dms.entity.CorrespondenceFile;
import com.swr.swrbackend.dms.entity.CorrespondenceLetter;
import com.swr.swrbackend.dms.entity.CorrespondenceReference;
import com.swr.swrbackend.dms.entity.CorrespondenceReferenceId;
import com.swr.swrbackend.dms.entity.ReferenceLetter;
import com.swr.swrbackend.dms.entity.SendCorrespondenceLetter;
import com.swr.swrbackend.dms.repository.CorrespondenceFileRepository;
import com.swr.swrbackend.dms.repository.CorrespondenceLetterRepository;
import com.swr.swrbackend.dms.repository.CorrespondenceReferenceRepository;
import com.swr.swrbackend.dms.repository.DMSDepartmentRepository;
import com.swr.swrbackend.dms.repository.ReferenceLetterRepository;
import com.swr.swrbackend.dms.repository.SendCorrespondenceLetterRepository;
import com.swr.swrbackend.dms.repository.StatusRepository;
import com.swr.swrbackend.dms.service.ICorrespondenceService;
import com.swr.swrbackend.entity.User;
import com.swr.swrbackend.repo.ContractorRepository;
import com.swr.swrbackend.repo.UserDao;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.Query;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Root;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;


@Slf4j
@Service
@RequiredArgsConstructor
public class CorrespondenceServiceImpl implements ICorrespondenceService {

	private final CorrespondenceLetterRepository correspondenceRepo;

	private final CorrespondenceReferenceRepository correspondenceReferenceRepository;
	
	private final CorrespondenceFileRepository correspondenceFileRepository;

	private final FileStorageService fileStorageService;

	private final ReferenceLetterRepository referenceRepo;

	private final EmailServiceImpl emailService;

	private final UserDao userRepository;

	private final SendCorrespondenceLetterRepository sendCorrespondenceLetterRepository;

	private final DMSDepartmentRepository departmentRepository;
	
	private final StatusRepository statusRepository;
	
	private final ContractorRepository contractorRepository;
	
	@PersistenceContext(unitName = "dmsPU")
	private EntityManager entityManager;

	@Override
	@Transactional
	public CorrespondenceLetter saveLetter(CorrespondenceUploadLetter dto, String baseUrl, String loggedUserId,
	        String loggedUserName, String userRole) throws Exception {

	    System.out.println("===== LETTER VALIDATION =====");
	    System.out.println("CorrespondenceId = " + dto.getCorrespondenceId());
	    System.out.println("LetterNumber     = " + dto.getLetterNumber());

	    // -------- Letter Number Uniqueness Check --------
	    Optional<CorrespondenceLetter> existingLetter =
	            correspondenceRepo.findByLetterNumber(dto.getLetterNumber());

	    if (dto.getCorrespondenceId() == null) {
	        // CREATE: letter number must not exist at all
	        if (existingLetter.isPresent()) {
	            throw new IllegalArgumentException(
	                "Letter number " + dto.getLetterNumber() + " already exists");
	        }
	    } else {
	        // UPDATE: letter number must not belong to a different correspondence
	        if (existingLetter.isPresent() &&
	            !existingLetter.get().getCorrespondenceId().equals(dto.getCorrespondenceId())) {
	            throw new IllegalArgumentException(
	                "Letter number " + dto.getLetterNumber() + " already exists");
	        }
	    }

	    // -------- Load or Create Entity --------
	    CorrespondenceLetter entity;

	    if (dto.getCorrespondenceId() != null) {
	        // UPDATE flow
	        entity = correspondenceRepo.findByCorrespondenceId(dto.getCorrespondenceId())
	                .orElseThrow(() -> new RuntimeException("Correspondence not found"));

	        // Delete old child records first
	        correspondenceReferenceRepository.deleteByCorrespondenceLetter(entity);
	        sendCorrespondenceLetterRepository.deleteByCorrespondenceLetter(entity);

	        // Remove files marked for deletion
	        if (dto.getRemovedExistingFiles() != null && !dto.getRemovedExistingFiles().isEmpty()) {
	            for (String fileId : dto.getRemovedExistingFiles()) {
	                Long id = Long.parseLong(fileId);

	                // ✅ Remove from in-memory list FIRST
	                entity.getFiles().removeIf(f -> f.getId().equals(id));

	                // ✅ Then delete from DB
	                correspondenceFileRepository.deleteById(id);
	            }

	            // ✅ Flush deletions before proceeding
	            correspondenceFileRepository.flush();
	        }

	        // Clear in-memory collections to stay in sync
	        entity.getCorrespondenceReferences().clear();
	        entity.getSendCorLetters().clear();

	    } else {
	        // CREATE flow
	        entity = new CorrespondenceLetter();
	    }

	    // -------- Map DTO Fields to Entity --------
	    entity.setUserId(loggedUserId);
	    entity.setCategory(dto.getCategory());
	    entity.setLetterNumber(dto.getLetterNumber());
	    entity.setLetterDate(dto.getLetterDate());
	    entity.setSubject(dto.getSubject());
	    entity.setKeyInformation(dto.getKeyInformation());
	    entity.setRequiredResponse(dto.getRequiredResponse());
	    entity.setDueDate(dto.getDueDate());
	    entity.setProjectName(dto.getProjectName());
	    entity.setContractName(dto.getContractName());

	    String action = dto.getAction();
	    if ("draft".equalsIgnoreCase(action) || "Save as Draft".equalsIgnoreCase(action)) {
	        action = Constant.SAVE_AS_DRAFT;
	    }
	    entity.setAction(action);

	    if (dto.getDepartment() != null) {
	        departmentRepository.findById(dto.getDepartment())
	            .ifPresent(entity::setDepartment);
	    }

	    if (dto.getCurrentStatus() != null) {
	        statusRepository.findById(dto.getCurrentStatus())
	            .ifPresent(entity::setCurrentStatus);
	    }

	    // -------- Save Entity --------
	    CorrespondenceLetter savedEntity = correspondenceRepo.saveAndFlush(entity);

	    // -------- Load Logged-In User --------
	    User loggedInUserObj = userRepository.findById(loggedUserId)
	            .orElseThrow(() -> new RuntimeException("User not found"));

	    // -------- Handle TO and CC (SendCorrespondenceLetter) --------
	    List<SendCorrespondenceLetter> sendCors = new ArrayList<>();

	    // TO
	    if (dto.getTo() != null && !dto.getTo().isBlank()) {
	        User userTo = findUserByEmailOrUsername(dto.getTo());

	        if (Constant.SEND.equalsIgnoreCase(action) && 
	        	    (savedEntity.getReferenceNumber() == null || savedEntity.getReferenceNumber().isBlank())) {
	        	    String refNo = generateReferenceNumber(loggedInUserObj, userTo);
	        	    savedEntity.setReferenceNumber(refNo);
	        	}
	        // Outgoing row for TO
	        SendCorrespondenceLetter outgoing = buildSendCorrespondenceLetter(
	            userTo, loggedUserId, loggedInUserObj, "Outgoing", false, savedEntity);
	        sendCors.add(outgoing);

	        // Incoming row for TO
	        SendCorrespondenceLetter incoming = buildSendCorrespondenceLetter(
	            userTo, loggedUserId, loggedInUserObj, "Incoming", false, savedEntity);
	        sendCors.add(incoming);
	    }

	    // CCs
	    if (dto.getCc() != null && !dto.getCc().isEmpty()) {
	        for (String cc : dto.getCc()) {
	            User userCC = findUserByEmailOrUsername(cc);

	            // Outgoing row for CC
	            SendCorrespondenceLetter outgoing = buildSendCorrespondenceLetter(
	                userCC, loggedUserId, loggedInUserObj, "Outgoing", true, savedEntity);
	            sendCors.add(outgoing);

	            // Incoming row for CC
	            SendCorrespondenceLetter incoming = buildSendCorrespondenceLetter(
	                userCC, loggedUserId, loggedInUserObj, "Incoming", true, savedEntity);
	            sendCors.add(incoming);
	        }
	    }

	    // Save all SendCorrespondenceLetter records
	    sendCorrespondenceLetterRepository.saveAll(sendCors);

	    // Sync collection on entity
	    savedEntity.setSendCorLetters(sendCors);

	    // -------- Handle References --------
	    System.out.println("Reference Numbers: " + dto.getReferenceLetters());

	    List<String> refNumbers = new ArrayList<>();
	    if (dto.getReferenceLetters() != null && !dto.getReferenceLetters().isEmpty()) {
	        refNumbers = dto.getReferenceLetters().stream()
	                .flatMap(ref -> Arrays.stream(ref.split(";")))
	                .map(String::trim)
	                .filter(s -> !s.isEmpty() && s.length() <= 100)
	                .distinct()
	                .toList();
	    }

	    List<CorrespondenceReference> referenceList = new ArrayList<>();
	    for (String refNum : refNumbers) {
	        ReferenceLetter ref = referenceRepo.findByRefLetters(refNum)
	                .orElseGet(() -> {
	                    ReferenceLetter newRef = new ReferenceLetter();
	                    newRef.setRefLetters(refNum);
	                    return referenceRepo.saveAndFlush(newRef);
	                });

	        CorrespondenceReferenceId id = new CorrespondenceReferenceId();
	        id.setCorrespondenceId(savedEntity.getCorrespondenceId());
	        id.setRefId(ref.getRefId());

	        CorrespondenceReference corrRef = new CorrespondenceReference();
	        corrRef.setId(id);
	        corrRef.setReferenceLetter(ref);
	        corrRef.setCorrespondenceLetter(savedEntity);
	        referenceList.add(corrRef);
	    }

	    correspondenceReferenceRepository.saveAll(referenceList);
	    savedEntity.setCorrespondenceReferences(referenceList);

	    // -------- Handle Files --------
	    saveFileDetails(dto, savedEntity);

	    // -------- Handle Action: Send or Draft --------
	    if (Constant.SEND.equalsIgnoreCase(action)) {
	        // Persist any final changes (e.g. reference number set above)
	        correspondenceRepo.saveAndFlush(savedEntity);

	        try {
	            emailService.sendCorrespondenceEmail(savedEntity, baseUrl, loggedUserName);
	        } catch (Exception e) {
	            log.error("Email sending failed, but letter is already saved.", e);
	        }

	    } else if (Constant.SAVE_AS_DRAFT.equalsIgnoreCase(action)) {
	    	  correspondenceRepo.saveAndFlush(savedEntity);
	    	  System.out.println("💾 Draft saved with " + 
	    		        (savedEntity.getFiles() != null ? savedEntity.getFiles().size() : 0) + " files");
	    } else {
	        throw new IllegalArgumentException("Invalid action. Send a valid action: 'send' or 'draft'.");
	    }

	    return savedEntity;
	}

	// -------- Private Helper: Build SendCorrespondenceLetter --------
	private SendCorrespondenceLetter buildSendCorrespondenceLetter(
	        User targetUser,
	        String fromUserId,
	        User fromUser,
	        String type,
	        boolean isCC,
	        CorrespondenceLetter correspondenceLetter) {

	    SendCorrespondenceLetter record = new SendCorrespondenceLetter();
	    record.setToUserId(targetUser.getUserId());
	    record.setToUserName(targetUser.getUserName());
	    record.setToUserEmail(targetUser.getEmailId());
	    record.setToDept(targetUser.getDepartmentFk());
	    record.setFromUserId(fromUserId);
	    record.setFromUserName(fromUser.getUserName());
	    record.setFromDept(fromUser.getDepartmentFk());
	    record.setType(type);
	    record.setCC(isCC);
	    record.setCorrespondenceLetter(correspondenceLetter);
	    return record;
	}
	private String generateReferenceNumber(
	        User fromUser,
	        User toUser
	) {

	    boolean fromContractor = "Contractor".equalsIgnoreCase(fromUser.getUserRoleNameFk());
	    boolean toContractor   = "Contractor".equalsIgnoreCase(toUser.getUserRoleNameFk());

	    String fromCode = fromContractor
	            ? getContractorShortCodeByUserId(fromUser.getUserId())
	            : "SWR";

	    String toCode = toContractor
	            ? getContractorShortCodeByUserId(toUser.getUserId())
	            : "SWR";

	    // prefix logic
	    String prefix;
	    if (!fromContractor && toContractor) {
	        // Employee → Contractor
	        prefix = "SWR/" + toCode + "/";
	    } else if (fromContractor && !toContractor) {
	        // Contractor → Employee
	        prefix = fromCode + "/SWR/";
	    } else {
	        // Contractor → Contractor
	        prefix = fromCode + "/" + toCode + "/";
	    }

	    // get max existing
	    String maxRef = correspondenceRepo.findMaxReferenceByPrefix(prefix);

	    int nextSeq = 1;
	    if (maxRef != null) {
	        String lastPart = maxRef.substring(maxRef.lastIndexOf('/') + 1);
	        nextSeq = Integer.parseInt(lastPart) + 1;
	    }

	    return prefix + String.format("%03d", nextSeq);
	}
	
	private String getContractorShortCodeByUserId(String userId) {

	    return contractorRepository
	            .findContractorShortCodeByUserId(userId)
	            .orElseThrow(() ->
	                    new RuntimeException("Contractor short code not found for user: " + userId)
	            );
	}
	private User findUserByEmailOrUsername(String value) {
		return userRepository.findByEmailId(value).or(() -> userRepository.findByUserName(value))
				.orElseThrow(() -> new IllegalArgumentException("User not found: " + value));
	}
	

	private CorrespondenceLetter saveFileDetails(
	        CorrespondenceUploadLetter dto,
	        CorrespondenceLetter entity) throws Exception {

	    List<MultipartFile> documents = dto.getDocuments();

	    if (documents != null && !documents.isEmpty()) {

	       
	        entity.setFileCount(
	            (entity.getFiles() != null ? entity.getFiles().size() : 0)
	            + documents.size()
	        );

	        List<String> fileRelativePaths = fileStorageService.saveFiles(documents);
	        List<CorrespondenceFile> newFileEntities = new ArrayList<>();

	        for (int i = 0; i < documents.size(); i++) {
	            MultipartFile file = documents.get(i);
	            String relativePath = (i < fileRelativePaths.size()) ? fileRelativePaths.get(i) : null;

	            String fileName = file.getOriginalFilename();
	            String fileExtension = "unknown";
	            if (fileName != null && fileName.contains(".")) {
	                fileExtension = fileName.substring(fileName.lastIndexOf('.') + 1);
	            }

	            CorrespondenceFile cf = new CorrespondenceFile();
	            cf.setCorrespondenceLetter(entity);
	            cf.setFileType(fileExtension.toLowerCase());

	            if (relativePath != null) {
	                cf.setFilePath(relativePath);
	                cf.setFileName(Paths.get(relativePath).getFileName().toString());
	            } else {
	                cf.setFileName(fileName);
	            }

	            newFileEntities.add(cf);
	        }

	        // ✅ Save new files to DB explicitly
	        List<CorrespondenceFile> savedNewFiles = correspondenceFileRepository.saveAll(newFileEntities);

	        // ✅ Append to entity's file list (works for both CREATE and UPDATE)
	        if (entity.getFiles() == null) {
	            entity.setFiles(new ArrayList<>(savedNewFiles));
	        } else {
	            entity.getFiles().addAll(savedNewFiles);
	        }

	    } else {
	        // No new documents uploaded
	        entity.setFileCount(
	            entity.getFiles() != null ? entity.getFiles().size() : 0
	        );
	    }

	    return entity;
	}

	public List<CorrespondenceLetter> getAllCorrespondences() {
		return correspondenceRepo.findAll();
	}

	@Override
	public List<CorrespondenceLetterProjection> getLettersByAction(String action) {
		return correspondenceRepo.findLetters(action);
	}

	@Override
	public List<String> findReferenceLetters(String query) {
		List<ReferenceLetter> entities;

		if (query != null && !query.isBlank()) {
			entities = referenceRepo.findDistinctByRefLettersContainingIgnoreCase(query);
		} else {
			entities = referenceRepo.findAll();
		}

		return entities.stream().map(ReferenceLetter::getRefLetters).filter(Objects::nonNull).distinct()
				.map(String::trim).filter(s -> !s.isEmpty() && s.length() <= 100).toList();
	}

	@Override
	public CorrespondenceLetterViewDto getCorrespondenceWithFiles(Long id) {

		List<CorrespondenceLetterViewProjection> flatList = correspondenceRepo.findCorrespondenceWithFilesView(id);

		if (flatList.isEmpty()) {
			return null;
		}
		
	

		// Take first row for correspondence details
		CorrespondenceLetterViewProjection first = flatList.get(0);

		
		List<FileViewDto> files = flatList.stream().filter(f -> f.getFileName() != null && !f.getFileName().isBlank())
				.collect(Collectors.toMap(
						// key: filename + path (safer than just filename)
						f -> f.getFileName() + "|" + (f.getFilePath() == null ? "" : f.getFilePath()),
						// value: construct DTO with correct order: (fileName, fileType, filePath,
						// downloadUrl)
						f -> new FileViewDto(f.getFileName(), f.getFileType(), f.getFilePath(), null),
						// merge function: keep the first occurrence
						(existing, replacement) -> existing,
						// preserve insertion order
						LinkedHashMap::new))
				.values().stream().toList();

		List<String> refLetters = flatList.stream().map(CorrespondenceLetterViewProjection::getRefLetter)
				.filter(Objects::nonNull).distinct().toList();
		
		  List<String> senders = flatList.stream()
		            .map(CorrespondenceLetterViewProjection::getSender)
		            .filter(Objects::nonNull)
		            .map(String::trim)
		            .filter(s -> !s.isEmpty())
		            .distinct()
		            .toList();
		  
		    // toRecipients: collected from copiedTo CASE column
		    List<String> toRecipients = flatList.stream()
		            .map(CorrespondenceLetterViewProjection::getCopiedTo)
		            .filter(Objects::nonNull)
		            .map(String::trim)
		            .filter(s -> !s.isEmpty())
		            .distinct()
		            .toList();
		    
		    // ccRecipients: collected from ccRecipient CASE column
		    List<String> ccRecipients = flatList.stream()
		            .map(CorrespondenceLetterViewProjection::getCcRecipient)
		            .filter(Objects::nonNull)
		            .map(String::trim)
		            .filter(s -> !s.isEmpty())
		            .distinct()
		            .toList();
		    // Fallbacks if nothing in send_correspondence rows
		    String senderStr = senders.isEmpty() ? first.getOriginalRecipient() : String.join(", ", senders);
		    String copiedToStr = toRecipients.isEmpty() ? first.getOriginalRecipient() : String.join(", ", toRecipients);
		    String ccRecipientStr = ccRecipients.isEmpty() ? first.getOriginalCcRecipient() : String.join(", ", ccRecipients);


		
		
		CorrespondenceLetterViewDto dto = new CorrespondenceLetterViewDto();
		
		
		dto.setCategory(first.getCategory());
		dto.setLetterNumber(first.getLetterNumber());
		dto.setLetterDate(first.getLetterDate());
		dto.setSender(senderStr);
		dto.setCopiedTo( copiedToStr);
		dto.setCcRecipient( ccRecipientStr);
		dto.setDepartment(first.getDepartment());
		dto.setSubject(first.getSubject());
		dto.setKeyInformation(first.getKeyInformation());
		dto.setRequiredResponse(first.getRequiredResponse());
		dto.setDueDate(first.getDueDate());
		dto.setCurrentStatus(first.getCurrentStatus());
		dto.setFiles(files);
		dto.setRefLetters(refLetters);
		dto.setProjectName(first.getProjectName());
		dto.setContractName(first.getContractName());

		return dto;
	}

	@Override
	public List<CorrespondenceLetter> getFiltered(CorrespondenceLetter letter) {

		return correspondenceRepo.findAll(Example.of(letter));
	}

	@Override
	public CorrespondenceLetterViewDto getCorrespondenceWithFilesByLetterNumber(String letterNumber) {
		// normalize letterNumber if needed
		if (letterNumber == null)
			return null;
		String normalized = letterNumber.trim();

		List<CorrespondenceLetterViewProjection> flatList = correspondenceRepo
				.findCorrespondenceWithFilesViewByLetterNumber(normalized);

		if (flatList.isEmpty()) {
			return null;
		}

		CorrespondenceLetterViewProjection first = flatList.get(0);

		List<FileViewDto> files = flatList.stream().filter(f -> f.getFileName() != null)
				.map(f -> new FileViewDto(f.getFileName(), f.getFileType(), f.getFilePath(), null)).distinct().toList();

		List<String> refLetters = flatList.stream().map(CorrespondenceLetterViewProjection::getRefLetter)
				.filter(Objects::nonNull).distinct().toList();
		
		  List<String> senders = flatList.stream()
		            .map(CorrespondenceLetterViewProjection::getSender)
		            .filter(Objects::nonNull)
		            .map(String::trim)
		            .filter(s -> !s.isEmpty())
		            .distinct()
		            .toList();
		  
		    // toRecipients: collected from copiedTo CASE column
		    List<String> toRecipients = flatList.stream()
		            .map(CorrespondenceLetterViewProjection::getCopiedTo)
		            .filter(Objects::nonNull)
		            .map(String::trim)
		            .filter(s -> !s.isEmpty())
		            .distinct()
		            .toList();
		    
		    // ccRecipients: collected from ccRecipient CASE column
		    List<String> ccRecipients = flatList.stream()
		            .map(CorrespondenceLetterViewProjection::getCcRecipient)
		            .filter(Objects::nonNull)
		            .map(String::trim)
		            .filter(s -> !s.isEmpty())
		            .distinct()
		            .toList();
		    // Fallbacks if nothing in send_correspondence rows
		    String senderStr = senders.isEmpty() ? first.getOriginalRecipient() : String.join(", ", senders);
		    String copiedToStr = toRecipients.isEmpty() ? first.getOriginalRecipient() : String.join(", ", toRecipients);
		    String ccRecipientStr = ccRecipients.isEmpty() ? first.getOriginalCcRecipient() : String.join(", ", ccRecipients);


		CorrespondenceLetterViewDto dto = new CorrespondenceLetterViewDto();
		dto.setCategory(first.getCategory());
		dto.setLetterNumber(first.getLetterNumber());
		dto.setLetterDate(first.getLetterDate());
		dto.setSender(senderStr);
		dto.setCopiedTo( copiedToStr);
		dto.setCcRecipient( ccRecipientStr);
		dto.setDepartment(first.getDepartment());
		dto.setSubject(first.getSubject());
		dto.setKeyInformation(first.getKeyInformation());
		dto.setRequiredResponse(first.getRequiredResponse());
		dto.setDueDate(first.getDueDate());
		dto.setCurrentStatus(first.getCurrentStatus());
		dto.setFiles(files);
		dto.setRefLetters(refLetters);
		dto.setProjectName(first.getProjectName());
		dto.setContractName(first.getContractName());

		return dto;
	}

	@Override
	public List<Map<String, Object>> fetchDynamic(List<String> fields, boolean distinct) {
		// TODO Auto-generated method stub
		return null;
	}

	@Override
	public List<CorrespondenceLetter> search(CorrespondenceLetter letter) {

		return null;
	}

	@Override
	public List<CorrespondenceGridDTO> getFilteredCorrespondence(Map<Integer, List<String>> columnFilters, int start,
			int length, User user) {

		jakarta.persistence.criteria.CriteriaBuilder cb = entityManager.getCriteriaBuilder();
		jakarta.persistence.criteria.CriteriaQuery<jakarta.persistence.Tuple> cq = cb.createTupleQuery();
		jakarta.persistence.criteria.Root<CorrespondenceLetter> root = cq.from(CorrespondenceLetter.class);

		List<jakarta.persistence.criteria.Predicate> predicates = new ArrayList<>();
		DateTimeFormatter formatter = DateTimeFormatter.ofPattern("yyyy-MM-dd");
		for (Map.Entry<Integer, List<String>> entry : columnFilters.entrySet()) {
			Integer columnIndex = entry.getKey();
			List<String> values = entry.getValue();

			if (values == null || values.isEmpty())
				continue;

			String path = Constant.CORESSPONDENCE_COLUMN_INDEX_FIELD_MAP.get(columnIndex);
			if (path == null || path.isBlank())
				continue;

			jakarta.persistence.criteria.Path<?> fieldPath;
			switch (path) {
			default -> fieldPath = root.get(path);
			}
			if ("dueDate".equals(path)) {
				List<LocalDate> dates = new ArrayList<>();
				for (String dateStr : values) {
					try {
						LocalDate date = LocalDate.parse(dateStr, formatter);
						dates.add(date);
					} catch (DateTimeParseException e) {
						// skip invalid
					}
				}
				if (!dates.isEmpty()) {
					predicates.add(fieldPath.in(dates));
				}
			} else {
				predicates.add(fieldPath.in(values));
			}
		}
	//	String role = user.getUserRoleNameFk();

		// 🔹 Restrict by creator or recipient if not IT Admin
		if (!CommonUtil.isITAdminOrSuperUser(user)) {
			jakarta.persistence.criteria.Predicate createdByUser = cb.equal(root.get("userId"), user.getUserId());

			// Wrap OR in parentheses
			predicates.add(createdByUser);
		}
		// predicates.add(cb.equal(root.get("action"), "send"));
		// If action filter passed from UI, use it
		if (columnFilters.containsKey(-1)) {
			List<String> actionValues = columnFilters.get(-1);
			if (actionValues != null && !actionValues.isEmpty()) {
				predicates.add(root.get("action").in(actionValues));
			}
		} else {
			// Default behavior = show only sent letters
			predicates.add(cb.equal(root.get("action"), Constant.SEND));
		}
		// 🔹 DISTINCT by fileName, fileNumber, and docFile.id using GROUP BY
		cq.multiselect(root // DocumentFile
		).where(cb.and(predicates.toArray(new jakarta.persistence.criteria.Predicate[0]))).groupBy(root.get("id"))
				.orderBy(cb.desc(root.get("updatedAt")));

		var query = entityManager.createQuery(cq);
		query.setFirstResult(start); // pagination offset
		query.setMaxResults(length); // pagination limit

		List<jakarta.persistence.Tuple> tuples = query.getResultList();

		return tuples.stream().map(tuple -> {
			CorrespondenceLetter cor = tuple.get(root);
			// DocumentFile file = tuple.get(docFileJoin);
			return convertToDTOWithSingleFile(cor);
		}).collect(Collectors.toList());
	}

	private CorrespondenceGridDTO convertToDTOWithSingleFile(CorrespondenceLetter cor) {

		return CorrespondenceGridDTO.builder().correspondenceId(cor.getCorrespondenceId()).category(cor.getCategory())
				.letterNumber(cor.getLetterNumber()).from(cor.getUserName()).to(cor.getTo()).subject(cor.getSubject())
				.requiredResponse(cor.getRequiredResponse()).dueDate(cor.getDueDate())
				//.currentStatus(cor.getCurrentStatus()).department(cor.getDepartment()).attachment(cor.getFileCount())
				.type(cor.getMailDirection()).projectName(cor.getProjectName()).contractName(cor.getContractName())
				.build();
	}

	@Override
	public long countFilteredCorrespondence(Map<Integer, List<String>> columnFilters, User user) {
		CriteriaBuilder cb = entityManager.getCriteriaBuilder();
		CriteriaQuery<Long> countQuery = cb.createQuery(Long.class);
		Root<CorrespondenceLetter> root = countQuery.from(CorrespondenceLetter.class);
		List<jakarta.persistence.criteria.Predicate> predicates = new ArrayList<>();
		DateTimeFormatter formatter = DateTimeFormatter.ofPattern("yyyy-MM-dd");

		for (Map.Entry<Integer, List<String>> entry : columnFilters.entrySet()) {
			Integer columnIndex = entry.getKey();
			List<String> values = entry.getValue();

			if (values == null || values.isEmpty())
				continue;

			String path = Constant.CORESSPONDENCE_COLUMN_INDEX_FIELD_MAP.get(columnIndex);
			if (path == null || path.isBlank())
				continue;

			jakarta.persistence.criteria.Path<?> fieldPath;
			switch (path) {
			default -> fieldPath = root.get(path);
			}

			if ("dueDate".equals(path)) {
				List<LocalDate> dates = new ArrayList<>();
				for (String dateStr : values) {
					try {
						LocalDate date = LocalDate.parse(dateStr, formatter);
						dates.add(date);
					} catch (DateTimeParseException e) {
						// ignore invalid dates
					}
				}
				if (!dates.isEmpty()) {
					predicates.add(fieldPath.in(dates));
				}
			} else {
				predicates.add(fieldPath.in(values));
			}
		}
		// predicates.add(cb.equal(root.get("action"), "send"));
		if (columnFilters.containsKey(-1)) {
			List<String> actionValues = columnFilters.get(-1);
			if (actionValues != null && !actionValues.isEmpty()) {
				predicates.add(root.get("action").in(actionValues));
			}
		} else {
			predicates.add(cb.equal(root.get("action"), Constant.SEND));
		}
	//	String role = user.getUserRoleNameFk();

		// 🔹 Apply user restrictions
		if (!CommonUtil.isITAdminOrSuperUser(user)) {
			jakarta.persistence.criteria.Predicate createdByUser = cb.equal(root.get("userId"), user.getUserId());

			// Wrap OR in parentheses
			predicates.add(createdByUser);
		}
		countQuery.select(cb.countDistinct(root.get("correspondenceId")))
				.where(cb.and(predicates.toArray(new jakarta.persistence.criteria.Predicate[0])));

		return entityManager.createQuery(countQuery).getSingleResult();
	}

	@Override
	public long countAllCorrespondence(User user) {
	//	String role = user.getUserRoleNameFk();

		if (!CommonUtil.isITAdminOrSuperUser(user)) {
	
			return correspondenceRepo.countAllFiles(user.getUserId());
		} else {
			return correspondenceRepo.countAllFiles();
		}
	}

	@Override
	public List<String> findAllCategory() {

		return correspondenceRepo.findAllCategory();
	}

	@Override
	public List<String> findGroupedCategory(String userId) {

		return correspondenceRepo.findGroupedCategory(userId);
	}

	@Override
	public List<String> findAllLetterNumbers() {

		return correspondenceRepo.findAllLetterNumbers();
	}

	@Override
	public List<String> findGroupedLetterNumbers(String userId) {

		return correspondenceRepo.findGroupedLetterNumbers(userId);
	}

	@Override
	public List<String> findAllFrom() {

		return correspondenceRepo.findAllFrom();
	}

	@Override
	public List<String> findGroupedFrom(String userId) {

		return correspondenceRepo.findGroupedFrom(userId);
	}

	@Override
	public List<String> findAllSubject() {

		return correspondenceRepo.findAllSubject();
	}

	@Override
	public List<String> findGroupedSubject(String userId) {

		return correspondenceRepo.findGroupedSubject(userId);
	}

	@Override
	public List<String> findAllRequiredResponse() {

		return correspondenceRepo.findAllRequiredResponse();
	}

	@Override
	public List<String> findGroupedRequiredResponse(String userId) {

		return correspondenceRepo.findGroupedRequiredResponse(userId);
	}

	@Override
	public List<String> findAllDueDates() {

		return correspondenceRepo.findAllDueDates();
	}

	@Override
	public List<String> findGroupedDueDates(String userId) {

		return correspondenceRepo.findGroupedDueDates(userId);
	}

	@Override
	public List<String> findAllProjectNames() {

		return correspondenceRepo.findAllProjectNames();
	}

	@Override
	public List<String> findGroupedProjectNames(String userId) {

		return correspondenceRepo.findGroupedProjectNames(userId);
	}

	@Override
	public List<String> findAllContractNames() {

		return correspondenceRepo.findAllContractNames();
	}

	@Override
	public List<String> findGroupedContractNames(String userId) {

		return correspondenceRepo.findGroupedContractNames(userId);
	}

	@Override
	public List<String> findAllStatus() {

		return correspondenceRepo.findAllStatus();
	}

	@Override
	public List<String> findGroupedStatus(String userId) {

		return correspondenceRepo.findGroupedStatus(userId);
	}

	@Override
	public List<String> findAllDepartment() {

		return correspondenceRepo.findAllDepartment();
	}

	@Override
	public List<String> findGroupedDepartment(String userId) {

		return correspondenceRepo.findGroupedDepartment(userId);
	}

	@Override
	public List<String> findAllAttachment() {

		return correspondenceRepo.findAllAttachment();
	}

	@Override
	public List<String> findGroupedAttachment(String userId) {

		return correspondenceRepo.findGroupedAttachment(userId);
	}

	@Override
	public List<String> findAllTypesOfMail() {

		return correspondenceRepo.findAllTypesOfMail();
	}

	@Override
	public List<String> findGroupedTypesOfMail(String userId) {

		return correspondenceRepo.findGroupedTypesOfMail(userId);
	}

	@Override
	public List<String> findAllToSend() {

		return correspondenceRepo.findAllToSend();
	}

	@Override
	public List<String> findGroupedToSend(String userId) {

		return correspondenceRepo.findGroupedToSend(userId);
	}

	@Override
	public DraftDataTableResponse<CorrespondenceDraftGridDTO> getDrafts(DraftDataTableRequest request, String userId) {
		int limit = request.getLength(); // rows per page
		int offset = request.getStart(); // starting row
		// PageRequest pageRequest = PageRequest.of(page, request.getLength(),
		// Sort.by(Sort.Direction.DESC, "updatedAt"));

		List<CorrespondenceDraftGridDTO> dtos = correspondenceRepo.findByUserIdAndAction(userId, limit, offset);

		return new DraftDataTableResponse<>(request.getDraw(),
				correspondenceRepo.countByUserIdAndAction(userId, Constant.SAVE_AS_DRAFT),
				correspondenceRepo.countByUserIdAndAction(userId, Constant.SAVE_AS_DRAFT), dtos);
	}

	@Override
		public List<CorrespondenceGridDTO> getFilteredCorrespondenceNative(
				Map<Integer, List<String>> columnFilters,
				int start, int length, User user) {

			String userId = user.getUserId();

			boolean isDraftRequest = false;

			if (columnFilters != null && columnFilters.containsKey(-1)) {
				List<String> actions = columnFilters.get(-1);
				if (actions != null &&
						actions.stream().anyMatch(a ->
								a.equalsIgnoreCase("draft")
								|| a.equalsIgnoreCase("Save as Draft"))) {
					isDraftRequest = true;
				}
			}

			List<Object> params = new ArrayList<>();
			
			if (isDraftRequest) {

				StringBuilder sql = new StringBuilder();

				sql.append(" SELECT c.correspondence_id as correspondenceId, ")
				.append(" c.action as action, ")
				.append(" c.category as category, ")
				.append(" c.letter_number as letterNumber, ")
				.append(" c.reference_number as referenceNumber, ")
				.append(" '' as `from`, ")
				.append(" '' as `to`, ")
				.append(" c.subject as subject, ")
				.append(" c.required_response as requiredResponse, ")
				.append(" c.due_date as dueDate, ")
				.append(" c.project_name as projectName, ")
				.append(" c.contract_name as contractName, ")
				.append(" s.name as currentStatus, ")
				.append(" d.name as department, ")
				.append(" c.file_count as attachment, ")
				.append(" '' as `type`, ")
				.append(" c.updated_at ")
				.append(" FROM correspondence_letter c ")
				.append(" LEFT JOIN departments d ON c.department_id = d.id ")
				.append(" LEFT JOIN statuses s ON c.status_id = s.id ")
				.append(" WHERE c.action IN ('draft','Save as Draft') ");

				if (!CommonUtil.isITAdminOrSuperUser(user)) {
					sql.append(" AND c.user_id = ? ");
					params.add(userId);
				}

				sql.append(" ORDER BY c.updated_at DESC LIMIT ? OFFSET ? ");
				params.add(length);
				params.add(start);

				Query query = entityManager.createNativeQuery(
						sql.toString(), "CorrespondenceNativeDTOMapping");

				for (int i = 0; i < params.size(); i++) {
					query.setParameter(i + 1, params.get(i));
				}

				return query.getResultList();
			}

			String baseSelect = " SELECT c.correspondence_id as correspondenceId, "
			        + " ANY_VALUE(c.action) as action, "
			        + " ANY_VALUE(c.category) as category, "
			        + " ANY_VALUE(c.letter_number) as letterNumber, "
			        + " ANY_VALUE(c.reference_number) as referenceNumber, "
			        + " ANY_VALUE(sl.from_user_name) as `from`, "
			        + " ANY_VALUE(sl.to_user_name) as `to`, "
			        + " ANY_VALUE(c.subject) as subject, "
			        + " ANY_VALUE(c.required_response) as requiredResponse, "
			        + " ANY_VALUE(c.due_date) as dueDate, "
			        + " ANY_VALUE(c.project_name) as projectName, "
			        + " ANY_VALUE(c.contract_name) as contractName, "
			        + " ANY_VALUE(s.name) as currentStatus, "
			        + " ANY_VALUE(d.name) as department, "
			        + " ANY_VALUE(c.file_count) as attachment, "
			        + " ANY_VALUE(sl.type) as `type`, "
			        + " MAX(c.updated_at) as updated_at "          // MAX for deterministic sort
			        + " FROM correspondence_letter c "
			        + " LEFT JOIN departments d ON c.department_id = d.id "
			        + " LEFT JOIN statuses s ON c.status_id = s.id "
			        + " LEFT JOIN send_correspondence_letter sl "
			        + " ON c.correspondence_id = sl.correspondence_id ";
			
			String outgoing;
			String incoming;

			if (!CommonUtil.isITAdminOrSuperUser(user)) {

				outgoing = baseSelect
						+ " WHERE sl.type = 'Outgoing' "
						+ " AND sl.from_user_id = ? "
						+ " AND sl.is_cc = 0 "
						+ " AND c.action = 'send' "
						+ " GROUP BY c.correspondence_id ";

				incoming = baseSelect
						+ " WHERE sl.type = 'Incoming' "
						+ " AND sl.to_user_id = ? "
						+ " AND c.action = 'send' "
						+ " GROUP BY c.correspondence_id ";

				params.add(userId);
				params.add(userId);

			} else {

				outgoing = baseSelect
						+ " WHERE sl.type = 'Outgoing' "
						+ " AND sl.is_cc = 0 "
						+ " AND c.action = 'send' "
						+ " GROUP BY c.correspondence_id ";

				incoming = baseSelect
						+ " WHERE sl.type = 'Incoming' "
						+ " AND sl.is_cc = 0 "
						+ " AND c.action = 'send' "
						+ " GROUP BY c.correspondence_id ";
			}

			String sql = " SELECT * FROM ( "
					+ outgoing
					+ " UNION "
					+ incoming
					+ " ) x "
					+ " ORDER BY x.updated_at DESC "
					+ " LIMIT ? OFFSET ? ";

			params.add(length);
			params.add(start);

			Query query = entityManager.createNativeQuery(
					sql, "CorrespondenceNativeDTOMapping");

			for (int i = 0; i < params.size(); i++) {
				query.setParameter(i + 1, params.get(i));
			}

			return query.getResultList();
		}

	@Override
	public long getFilteredCorrespondenceNativeCount(
			Map<Integer, List<String>> columnFilters,
			User user) {

		String userId = user.getUserId();

		boolean isDraftRequest = false;

		if (columnFilters != null && columnFilters.containsKey(-1)) {
			List<String> actions = columnFilters.get(-1);
			if (actions != null &&
					actions.stream().anyMatch(a ->
							a.equalsIgnoreCase("draft")
							|| a.equalsIgnoreCase("Save as Draft"))) {
				isDraftRequest = true;
			}
		}

		List<Object> params = new ArrayList<>();

		// =========================
		// ✅ DRAFT COUNT
		// =========================
		if (isDraftRequest) {

			StringBuilder sql = new StringBuilder();
			sql.append(" SELECT COUNT(*) FROM correspondence_letter c ")
			.append(" WHERE c.action IN ('draft','Save as Draft') ");

			if (!CommonUtil.isITAdminOrSuperUser(user)) {
				sql.append(" AND c.user_id = ? ");
				params.add(userId);
			}

			Query q = entityManager.createNativeQuery(sql.toString());

			for (int i = 0; i < params.size(); i++) {
				q.setParameter(i + 1, params.get(i));
			}

			return ((Number) q.getSingleResult()).longValue();
		}

		// =========================
		// ✅ SENT COUNT
		// =========================

		String baseSelect = " SELECT c.correspondence_id "
				+ " FROM correspondence_letter c "
				+ " LEFT JOIN send_correspondence_letter sl "
				+ " ON c.correspondence_id = sl.correspondence_id ";

		String outgoing;
		String incoming;

		if (!CommonUtil.isITAdminOrSuperUser(user)) {

			outgoing = baseSelect
					+ " WHERE sl.type = 'Outgoing' "
					+ " AND sl.from_user_id = ? "
					+ " AND sl.is_cc = 0 "
					+ " AND c.action = 'send' ";

			incoming = baseSelect
					+ " WHERE sl.type = 'Incoming' "
					+ " AND sl.to_user_id = ? "
					+ " AND c.action = 'send' ";

			params.add(userId);
			params.add(userId);

		} else {

			outgoing = baseSelect
					+ " WHERE sl.type = 'Outgoing' "
					+ " AND sl.is_cc = 0 "
					+ " AND c.action = 'send' ";

			incoming = baseSelect
					+ " WHERE sl.type = 'Incoming' "
					+ " AND sl.is_cc = 0 "
					+ " AND c.action = 'send' ";
		}

		String sql = " SELECT COUNT(*) FROM ( "
				+ outgoing
				+ " UNION "
				+ incoming
				+ " ) x ";

		Query q = entityManager.createNativeQuery(sql);

		for (int i = 0; i < params.size(); i++) {
			q.setParameter(i + 1, params.get(i));
		}

		return ((Number) q.getSingleResult()).longValue();
	}


	@Transactional(readOnly = true)
	public CorrespondenceLetter getCorrespondeneceById(Long id) {

	    CorrespondenceLetter letter = correspondenceRepo.findById(id).orElseThrow();

	    letter.getFiles().size();
	    letter.getCorrespondenceReferences().size();
	    letter.getSendCorLetters().size();

	    return letter;
	}


	@Override
	public List<SendCorrespondenceLetter> getSendCorrespondeneceById(Long correspondenceId) {
	
		return sendCorrespondenceLetterRepository.findAllByCorrespondenceId(correspondenceId);
	}

	@Override
	public List<String> searchReferenceLetters(String query) {
		
		 return correspondenceRepo.searchSentLetters(query);
	}
}