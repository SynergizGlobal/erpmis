package com.er.erbackend.controller;

import com.er.erbackend.DTO.*;
import com.er.erbackend.dms.dto.ContractDTO;
import com.er.erbackend.entity.TestObligation;
import com.er.erbackend.entity.User;
import com.er.erbackend.DTO.TestObligationDTO;
import com.er.erbackend.service.IMaterialReceiptService;
import com.er.erbackend.service.IUserService;
import com.er.erbackend.service.QualityTestRegisterService;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/quality/test-obligations")
@RequiredArgsConstructor
public class QualityTestRegisterController {

    private final QualityTestRegisterService qualityTestRegisterService;
    private final IMaterialReceiptService materialReceiptService;
    private final IUserService userService;
    private final com.er.erbackend.service.NcrObservationService ncrObservationService;
    private final org.springframework.jdbc.core.JdbcTemplate jdbcTemplate;

    @org.springframework.beans.factory.annotation.Value("${quality.attachments.upload-dir}")
    private String uploadDir;

    @GetMapping
    public ResponseEntity<PagedResponse<TestObligationDTO>> search(
            @RequestParam(required = false) String projectId,
            @RequestParam(required = false) Long sectionId,
            @RequestParam(required = false) String contractId,
            @RequestParam(required = false) String materialCode,
            @RequestParam(required = false) String testStatus,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateFrom,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateTo,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            HttpSession session) {


        Map<String, String> visibleContracts = visibleContracts(session);

        if (contractId != null && !contractId.isBlank() && !visibleContracts.containsKey(contractId)) {
            visibleContracts = Map.of();
        }

        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        PagedResponse<TestObligationDTO> response = qualityTestRegisterService.search(
                projectId, sectionId, contractId, materialCode, testStatus, q, dateFrom, dateTo,
                visibleContracts.keySet(), pageable);

        enrichWithProjectAndContractNames(response, session, visibleContracts);
        enrichWithAssignments(response, session);

        return ResponseEntity.ok(response);
    }

    private Map<String, String> visibleContracts(HttpSession session) {
        Map<String, String> names = new HashMap<>();
        User user = (User) session.getAttribute("user");
        if (user == null) {
            return names;
        }
        try {
            List<ContractDTO> contracts = materialReceiptService.getContractsListForQualityInspection(requestFor(user));
            if (contracts != null) {
                for (ContractDTO c : contracts) {
                    names.put(c.getId(), c.getName());
                }
            }
        } catch (Exception e) {
            e.printStackTrace();
            names.clear();
        }
        return names;
    }

    private QualityInspectionRequestDTO requestFor(User user) {
        QualityInspectionRequestDTO requestDTO = new QualityInspectionRequestDTO();
        requestDTO.setUserId(user.getUserId());
        requestDTO.setUserType(user.getUserTypeFk());
        requestDTO.setUserRoleCode(userService.getRoleCode(user.getUserRoleNameFk()));
        return requestDTO;
    }

    private void enrichWithProjectAndContractNames(PagedResponse<TestObligationDTO> response, HttpSession session,
                                                   Map<String, String> contractNamesById) {
        if (response == null || response.getData() == null || response.getData().isEmpty()) {
            return;
        }

        try {
            User user = (User) session.getAttribute("user");
            if (user == null) {
                return;
            }

            Map<String, String> projectNamesById = new HashMap<>();
            List<ProjectDropdownDTO> projects = materialReceiptService.getProjectsListForQualityInspection(requestFor(user));
            if (projects != null) {
                for (ProjectDropdownDTO p : projects) {
                    projectNamesById.put(p.getProjectIdFk(), p.getProjectName());
                }
            }

            for (TestObligationDTO dto : response.getData()) {
                dto.setProjectName(projectNamesById.getOrDefault(dto.getProjectId(), dto.getProjectId()));
                dto.setContractName(contractNamesById.getOrDefault(dto.getContractId(), dto.getContractId()));
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    private void assertCanAccess(Long obligationId, HttpSession session) {
        String contractId = qualityTestRegisterService.getById(obligationId).getContractId();
        if (!visibleContracts(session).containsKey(contractId)) {
            throw new org.springframework.web.server.ResponseStatusException(
                    HttpStatus.FORBIDDEN, "You do not have access to this test obligation.");
        }
    }


    @GetMapping("/contracts")
    public ResponseEntity<List<Map<String, String>>> contracts(
            @RequestParam(required = false) String projectId, HttpSession session) {

        Map<String, String> names = visibleContracts(session);

        List<Map<String, String>> result = new java.util.ArrayList<>();
        for (String id : qualityTestRegisterService.distinctContractIds(projectId)) {
            if (!names.containsKey(id)) continue; // only the user's own contracts in the dropdown
            Map<String, String> row = new HashMap<>();
            row.put("id", id);
            row.put("name", names.getOrDefault(id, id));
            result.add(row);
        }
        return ResponseEntity.ok(result);
    }

    @GetMapping("/materials")
    public ResponseEntity<Map<String, String>> materialsForContract(@RequestParam String contractId) {
        return ResponseEntity.ok(qualityTestRegisterService.distinctMaterialsForContract(contractId));
    }

    @GetMapping("/pending")
    public ResponseEntity<List<TestObligationDTO>> myPending(@RequestParam String contractId, HttpSession session) {
        if (!visibleContracts(session).containsKey(contractId)) {
            return ResponseEntity.ok(List.of());
        }
        return ResponseEntity.ok(qualityTestRegisterService.myPendingObligations(contractId));
    }

    @GetMapping("/{id}")
    public ResponseEntity<TestObligation> getById(@PathVariable Long id, HttpSession session) {
        assertCanAccess(id, session);
        return ResponseEntity.ok(qualityTestRegisterService.getById(id));
    }

    @GetMapping("/{id}/detail")
    public ResponseEntity<TestObligationDetailDTO> getDetail(@PathVariable Long id, HttpSession session) {
        assertCanAccess(id, session);
        TestObligationDetailDTO dto = qualityTestRegisterService.getDetailById(id);
        User user = (User) session.getAttribute("user");
        List<Assignment> assigned = loadAssignments(List.of(id)).getOrDefault(id, List.of());
        dto.setAssignedContractors(namesOf(assigned, "CONTRACTOR"));
        dto.setAssignedEngineers(namesOf(assigned, "ENGINEER"));
        dto.setCanEdit(user != null && canEdit(user, assigned));
        return ResponseEntity.ok(dto);
    }

    @PostMapping
    public ResponseEntity<TestObligation> createManual(
            @Valid @RequestPart("payload") ManualTestObligationRequest request,
            @RequestPart(value = "files", required = false) List<MultipartFile> files) throws IOException {

        TestObligation created = qualityTestRegisterService.createManualObligation(request);

        if (files != null) {
            for (MultipartFile file : files) {
                if (file == null || file.isEmpty()) continue;
                saveAttachment(created.getId(), created.getObligationCode(), file, request.getCreatedBy());
            }
        }

        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}/submit")
    public ResponseEntity<TestObligation> submitResult(@PathVariable Long id,
                                                         @Valid @RequestBody ContractorResultSubmissionRequest request,
                                                         HttpSession session) {
        assertCanEdit(id, session);
        return ResponseEntity.ok(qualityTestRegisterService.submitResult(id, request));
    }

    @PutMapping("/{id}/stages/{stageId}")
    public ResponseEntity<TestObligationDetailDTO> saveStage(@PathVariable Long id,
                                                             @PathVariable Long stageId,
                                                             @RequestBody StageResultRequest request,
                                                             HttpSession session) {
        assertCanEdit(id, session);
        return ResponseEntity.ok(qualityTestRegisterService.saveStage(id, stageId, request));
    }
    @PutMapping(value = "/{id}/review", consumes = {"multipart/form-data"})
    public ResponseEntity<TestObligation> reviewResult(
            @PathVariable Long id,
            @Valid @RequestPart("payload") EngineerReviewRequest request,
            @RequestPart(value = "file", required = false) MultipartFile file,
            HttpSession session) throws IOException {

        assertCanEdit(id, session);
        TestObligation result = qualityTestRegisterService.reviewResult(id, request);

        if (file != null && !file.isEmpty() && result.getNcrObservationId() != null) {
            com.er.erbackend.entity.NcrObservation ncr = ncrObservationService.getById(result.getNcrObservationId());
            saveNcrAttachment(ncr.getId(), ncr.getNcrCode(), file, request.getReviewedBy());
        }

        return ResponseEntity.ok(result);
    }

    private void saveNcrAttachment(Long ncrId, String ncrCode, MultipartFile file, String uploadedBy) throws IOException {
        Path ncrFolder = Path.of(uploadDir, ncrCode);
        Files.createDirectories(ncrFolder);

        String storedName = System.currentTimeMillis() + "_" + file.getOriginalFilename();
        Path target = ncrFolder.resolve(storedName);
        Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);

        String webPath = "/quality/" + ncrCode + "/" + storedName;

        ncrObservationService.attachFile(ncrId, "ISSUE", file.getOriginalFilename(), webPath, file.getSize() / 1024, uploadedBy);
    }

    @PostMapping("/{id}/attachments")
    public ResponseEntity<TestObligationDetailDTO.AttachmentDTO> uploadAttachment(
            @PathVariable Long id,
            @RequestParam("file") MultipartFile file,
            @RequestParam String uploadedBy,
            HttpSession session) throws IOException {

        assertCanEdit(id, session);
        String obligationCode = qualityTestRegisterService.getById(id).getObligationCode();
        TestObligationDetailDTO.AttachmentDTO saved = saveAttachment(id, obligationCode, file, uploadedBy);

        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @DeleteMapping("/{id}/attachments/{attachmentId}")
    public ResponseEntity<Void> deleteAttachment(@PathVariable Long id, @PathVariable Long attachmentId,
                                                 HttpSession session) {
        assertCanEdit(id, session);
        String webPath = qualityTestRegisterService.deleteAttachment(id, attachmentId);

        try {
            String relative = webPath.replaceFirst("^/quality/", "");
            Files.deleteIfExists(Path.of(uploadDir, relative));
        } catch (Exception e) {
            e.printStackTrace();
        }

        return ResponseEntity.noContent().build();
    }


    private TestObligationDetailDTO.AttachmentDTO saveAttachment(Long obligationId, String obligationCode,
                                                                   MultipartFile file, String uploadedBy) throws IOException {
        Path obligationFolder = Path.of(uploadDir, obligationCode);
        Files.createDirectories(obligationFolder);

        String storedName = System.currentTimeMillis() + "_" + file.getOriginalFilename();
        Path target = obligationFolder.resolve(storedName);
        Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);

        String webPath = "/quality/" + obligationCode + "/" + storedName;

        com.er.erbackend.entity.TestObligationAttachment saved = qualityTestRegisterService.attachFile(
                obligationId, file.getOriginalFilename(), webPath, file.getSize() / 1024, uploadedBy);

        return TestObligationDetailDTO.AttachmentDTO.builder()
                        .id(saved.getId())
                        .fileName(file.getOriginalFilename())
                        .filePath(webPath)
                        .fileSizeKb(file.getSize() / 1024)
                        .build();
    }
    private static final String ASSIGNABLE_USERS_SQL =
            "SELECT DISTINCT u.user_id::text AS id, u.user_name AS name "
          + "FROM \"user\" u "
          + "JOIN contract_executive ce ON ce.executive_user_id_fk = u.user_id "
          + "LEFT JOIN user_permissions up ON up.user_id = u.user_id "
          + "     AND UPPER(TRIM(up.module_name)) = 'RFI' "
          + "WHERE ce.contract_id_fk = ? "
          + "  AND ( (? = 'CONTRACTOR' AND UPPER(TRIM(u.user_role_name_fk)) = 'CONTRACTOR') "
          + "     OR (? = 'ENGINEER' AND up.can_validate = TRUE) ) "
          + "ORDER BY u.user_name";
    
    private static final String CAN_ASSIGN_SQL =
            "SELECT 1 FROM user_permissions up "
          + "JOIN contract_executive ce ON ce.executive_user_id_fk = up.user_id "
          + "WHERE UPPER(TRIM(up.module_name)) = 'RFI' "
          + "  AND ce.contract_id_fk = ? "
          + "  AND up.user_id = ? "
          + "  AND (CASE WHEN ? = 'CONTRACTOR' THEN up.can_create ELSE up.can_validate END) = TRUE "
          + "LIMIT 1";  

    private static String normalizeType(String type) {
        String t = type == null ? "" : type.trim().toUpperCase();
        if (!t.equals("CONTRACTOR") && !t.equals("ENGINEER")) {
            throw new org.springframework.web.server.ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "type must be CONTRACTOR or ENGINEER");
        }
        return t;
    }

    private List<Map<String, Object>> assignableUsers(String contractId, String type) {
        return jdbcTemplate.queryForList(ASSIGNABLE_USERS_SQL, contractId, type, type);
    }

    private boolean isItAdmin(User user) {
        return user.getUserRoleNameFk() != null && user.getUserRoleNameFk().trim().equalsIgnoreCase("IT Admin");
    }

    private boolean canAssign(User user, String contractId, String type) {
        if (isItAdmin(user)) return true;
        return !jdbcTemplate.queryForList(
                CAN_ASSIGN_SQL, contractId, String.valueOf(user.getUserId()), type).isEmpty();
    }

    private User sessionUser(HttpSession session) {
        User user = (User) session.getAttribute("user");
        if (user == null) {
            throw new org.springframework.web.server.ResponseStatusException(HttpStatus.UNAUTHORIZED, "Not logged in");
        }
        return user;
    }

    @GetMapping("/{id}/assignable-users")
    public ResponseEntity<List<Map<String, Object>>> getAssignableUsers(
            @PathVariable Long id, @RequestParam String type, HttpSession session) {
        assertCanAccess(id, session);
        String contractId = qualityTestRegisterService.getById(id).getContractId();
        return ResponseEntity.ok(assignableUsers(contractId, normalizeType(type)));
    }

    @GetMapping("/{id}/assignments")
    public ResponseEntity<Map<String, List<String>>> getAssignments(@PathVariable Long id, HttpSession session) {
        assertCanAccess(id, session);
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                "SELECT user_id::text AS user_id, assign_type FROM quality_test_assignment WHERE obligation_id = ?", id);
        List<String> contractorIds = new java.util.ArrayList<>();
        List<String> engineerIds = new java.util.ArrayList<>();
        for (Map<String, Object> r : rows) {
            String uid = String.valueOf(r.get("user_id"));
            if ("CONTRACTOR".equals(r.get("assign_type"))) contractorIds.add(uid);
            else engineerIds.add(uid);
        }
        Map<String, List<String>> body = new HashMap<>();
        body.put("contractorIds", contractorIds);
        body.put("engineerIds", engineerIds);
        return ResponseEntity.ok(body);
    }

    @PutMapping("/{id}/assignments")
    @org.springframework.transaction.annotation.Transactional
    public ResponseEntity<Void> saveAssignments(@PathVariable Long id,
                                                @RequestBody Map<String, Object> body,
                                                HttpSession session) {
        assertCanAccess(id, session);
        User user = sessionUser(session);
        String type = normalizeType((String) body.get("type"));
        String contractId = qualityTestRegisterService.getById(id).getContractId();

        if (!canAssign(user, contractId, type)) {
            throw new org.springframework.web.server.ResponseStatusException(
                    HttpStatus.FORBIDDEN, "You cannot assign " + type.toLowerCase() + "s for this test.");
        }

        List<String> userIds = new java.util.ArrayList<>();
        Object raw = body.get("userIds");
        if (raw instanceof List<?> list) {
            for (Object o : list) {
                if (o != null && !o.toString().isBlank()) userIds.add(o.toString().trim());
            }
        }

        java.util.Set<String> allowed = assignableUsers(contractId, type).stream()
                .map(r -> String.valueOf(r.get("id")))
                .collect(java.util.stream.Collectors.toSet());
        for (String uid : userIds) {
            if (!allowed.contains(uid)) {
                throw new org.springframework.web.server.ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "User " + uid + " cannot be assigned to this test.");
            }
        }

        String assignedBy = String.valueOf(user.getUserId());
        jdbcTemplate.update(
                "DELETE FROM quality_test_assignment WHERE obligation_id = ? AND assign_type = ?", id, type);
        for (String uid : new java.util.LinkedHashSet<>(userIds)) {
            jdbcTemplate.update(
                    "INSERT INTO quality_test_assignment (obligation_id, user_id, assign_type, assigned_by, assigned_on) "
                  + "VALUES (?, ?, ?, ?, now())",
                    id, uid, type, assignedBy);
        }
        return ResponseEntity.noContent().build();
    }

    private record Assignment(String type, String userId, String userName) {}

    private Map<Long, List<Assignment>> loadAssignments(List<Long> obligationIds) {
        Map<Long, List<Assignment>> result = new HashMap<>();
        if (obligationIds == null || obligationIds.isEmpty()) return result;
        String placeholders = String.join(",", java.util.Collections.nCopies(obligationIds.size(), "?"));
        jdbcTemplate.query(
                "SELECT a.obligation_id, a.assign_type, a.user_id::text AS user_id, "
              + "       COALESCE(u.user_name, a.user_id::text) AS user_name "
              + "FROM quality_test_assignment a "
              + "LEFT JOIN \"user\" u ON u.user_id::text = a.user_id::text "
              + "WHERE a.obligation_id IN (" + placeholders + ") "
              + "ORDER BY user_name",
                (org.springframework.jdbc.core.RowCallbackHandler) rs -> {
                    result.computeIfAbsent(rs.getLong("obligation_id"), k -> new java.util.ArrayList<>())
                          .add(new Assignment(rs.getString("assign_type"), rs.getString("user_id"), rs.getString("user_name")));
                },
                obligationIds.toArray());
        return result;
    }

    private static List<String> namesOf(List<Assignment> assigned, String type) {
        return assigned.stream().filter(a -> type.equals(a.type())).map(Assignment::userName).toList();
    }

    private static boolean isContractorUser(User user) {
        return user.getUserRoleNameFk() != null && user.getUserRoleNameFk().trim().equalsIgnoreCase("Contractor");
    }
    private boolean canEdit(User user, List<Assignment> assigned) {
        if (isItAdmin(user)) return true;
        String side = isContractorUser(user) ? "CONTRACTOR" : "ENGINEER";
        List<Assignment> sideAssigned = assigned.stream().filter(a -> side.equals(a.type())).toList();
        if (sideAssigned.isEmpty()) return true;
        String me = String.valueOf(user.getUserId());
        return sideAssigned.stream().anyMatch(a -> me.equals(a.userId()));
    }

    private void assertCanEdit(Long obligationId, HttpSession session) {
        assertCanAccess(obligationId, session);
        User user = sessionUser(session);
        List<Assignment> assigned = loadAssignments(List.of(obligationId)).getOrDefault(obligationId, List.of());
        if (!canEdit(user, assigned)) {
            throw new org.springframework.web.server.ResponseStatusException(
                    HttpStatus.FORBIDDEN, "This test is assigned to another user.");
        }
    }

    private void enrichWithAssignments(PagedResponse<TestObligationDTO> response, HttpSession session) {
        if (response == null || response.getData() == null || response.getData().isEmpty()) return;
        User user = (User) session.getAttribute("user");
        if (user == null) return;
        try {
            Map<Long, List<Assignment>> byId = loadAssignments(
                    response.getData().stream().map(TestObligationDTO::getId).toList());
            Map<String, Boolean> canAssignContractor = new HashMap<>();
            Map<String, Boolean> canAssignEngineer = new HashMap<>();

            for (TestObligationDTO dto : response.getData()) {
                List<Assignment> assigned = byId.getOrDefault(dto.getId(), List.of());
                dto.setAssignedContractors(namesOf(assigned, "CONTRACTOR"));
                dto.setAssignedEngineers(namesOf(assigned, "ENGINEER"));
                dto.setCanEdit(canEdit(user, assigned));
                String c = dto.getContractId();
                dto.setCanAssignContractor(canAssignContractor.computeIfAbsent(c, k -> canAssign(user, k, "CONTRACTOR")));
                dto.setCanAssignEngineer(canAssignEngineer.computeIfAbsent(c, k -> canAssign(user, k, "ENGINEER")));
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
    }
}