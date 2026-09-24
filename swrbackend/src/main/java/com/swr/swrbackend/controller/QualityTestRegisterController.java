package com.swr.swrbackend.controller;

import com.swr.swrbackend.DTO.*;
import com.swr.swrbackend.dms.dto.ContractDTO;
import com.swr.swrbackend.entity.TestObligation;
import com.swr.swrbackend.entity.User;
import com.swr.swrbackend.DTO.TestObligationDTO;
import com.swr.swrbackend.service.IMaterialReceiptService;
import com.swr.swrbackend.service.IUserService;
import com.swr.swrbackend.service.QualityTestRegisterService;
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
    private final com.swr.swrbackend.service.NcrObservationService ncrObservationService;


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

        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        PagedResponse<TestObligationDTO> response = qualityTestRegisterService.search(
                projectId, sectionId, contractId, materialCode, testStatus, q, dateFrom, dateTo, pageable);

        enrichWithProjectAndContractNames(response, session);

        return ResponseEntity.ok(response);
    }

    private void enrichWithProjectAndContractNames(PagedResponse<TestObligationDTO> response, HttpSession session) {
        if (response == null || response.getData() == null || response.getData().isEmpty()) {
            return;
        }

        try {
            User user = (User) session.getAttribute("user");
            if (user == null) {
                return;
            }

            QualityInspectionRequestDTO requestDTO = new QualityInspectionRequestDTO();
            requestDTO.setUserId(user.getUserId());
            requestDTO.setUserType(user.getUserTypeFk());
            requestDTO.setUserRoleCode(userService.getRoleCode(user.getUserRoleNameFk()));

            Map<String, String> projectNamesById = new HashMap<>();
            List<ProjectDropdownDTO> projects = materialReceiptService.getProjectsListForQualityInspection(requestDTO);
            if (projects != null) {
                for (ProjectDropdownDTO p : projects) {
                    projectNamesById.put(p.getProjectIdFk(), p.getProjectName());
                }
            }

            Map<String, String> contractNamesById = new HashMap<>();
            List<ContractDTO> contracts = materialReceiptService.getContractsListForQualityInspection(requestDTO);
            if (contracts != null) {
                for (ContractDTO c : contracts) {
                    contractNamesById.put(c.getId(), c.getName());
                }
            }

            for (TestObligationDTO dto : response.getData()) {
                // Fall back to the raw code (rather than leaving it null/"—")
                // when the id isn't in the current user's visible scope.
                dto.setProjectName(projectNamesById.getOrDefault(dto.getProjectId(), dto.getProjectId()));
                dto.setContractName(contractNamesById.getOrDefault(dto.getContractId(), dto.getContractId()));
            }
        } catch (Exception e) {
            // Enrichment is best-effort — never let a name-lookup failure break the register grid itself.
            e.printStackTrace();
        }
    }

    /** Feeds the "Material / Test Type" filter dropdown. */
    @GetMapping("/materials")
    public ResponseEntity<Map<String, String>> materialsForContract(@RequestParam String contractId) {
        return ResponseEntity.ok(qualityTestRegisterService.distinctMaterialsForContract(contractId));
    }

    /** Contractor's "Quality Obligations (Required Tests)" list. */
    @GetMapping("/pending")
    public ResponseEntity<List<TestObligationDTO>> myPending(@RequestParam String contractId) {
        return ResponseEntity.ok(qualityTestRegisterService.myPendingObligations(contractId));
    }

    @GetMapping("/{id}")
    public ResponseEntity<TestObligation> getById(@PathVariable Long id) {
        return ResponseEntity.ok(qualityTestRegisterService.getById(id));
    }

    /** Full detail payload for the View/Update screen and Engineer Review modal. */
    @GetMapping("/{id}/detail")
    public ResponseEntity<TestObligationDetailDTO> getDetail(@PathVariable Long id) {
        return ResponseEntity.ok(qualityTestRegisterService.getDetailById(id));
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
                                                         @Valid @RequestBody ContractorResultSubmissionRequest request) {
        return ResponseEntity.ok(qualityTestRegisterService.submitResult(id, request));
    }

    @PutMapping(value = "/{id}/review", consumes = {"multipart/form-data"})
    public ResponseEntity<TestObligation> reviewResult(
            @PathVariable Long id,
            @Valid @RequestPart("payload") EngineerReviewRequest request,
            @RequestPart(value = "file", required = false) MultipartFile file) throws IOException {

        TestObligation result = qualityTestRegisterService.reviewResult(id, request);

        if (file != null && !file.isEmpty() && result.getNcrObservationId() != null) {
            // NCR attachments are filed under the same /quality/<code>/ folder
            // convention as Test Obligation attachments, just keyed by the
            // NCR's own code rather than the obligation's.
            com.swr.swrbackend.entity.NcrObservation ncr = ncrObservationService.getById(result.getNcrObservationId());
            saveNcrAttachment(ncr.getId(), ncr.getNcrCode(), file, request.getReviewedBy());
        }

        return ResponseEntity.ok(result);
    }

    /** Same folder/naming convention as saveAttachment(), but files the result under NcrAttachment instead. */
    private void saveNcrAttachment(Long ncrId, String ncrCode, MultipartFile file, String uploadedBy) throws IOException {
        Path ncrFolder = Path.of(uploadDir, ncrCode);
        Files.createDirectories(ncrFolder);

        String storedName = System.currentTimeMillis() + "_" + file.getOriginalFilename();
        Path target = ncrFolder.resolve(storedName);
        Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);

        String webPath = "/quality/" + ncrCode + "/" + storedName;

        ncrObservationService.attachFile(ncrId, "ISSUE", file.getOriginalFilename(), webPath, file.getSize() / 1024, uploadedBy);
    }

    /** Uploads a single required-attachment file (report PDF, sample photo, etc.) ahead of submit. */
    @PostMapping("/{id}/attachments")
    public ResponseEntity<TestObligationDetailDTO.AttachmentDTO> uploadAttachment(
            @PathVariable Long id,
            @RequestParam("file") MultipartFile file,
            @RequestParam String uploadedBy) throws IOException {

        String obligationCode = qualityTestRegisterService.getById(id).getObligationCode();
        TestObligationDetailDTO.AttachmentDTO saved = saveAttachment(id, obligationCode, file, uploadedBy);

        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @DeleteMapping("/{id}/attachments/{attachmentId}")
    public ResponseEntity<Void> deleteAttachment(@PathVariable Long id, @PathVariable Long attachmentId) {
        String webPath = qualityTestRegisterService.deleteAttachment(id, attachmentId);

        // Best-effort physical-file cleanup — an orphaned file on disk is far
        // less harmful than a failed delete, so this never blocks the response.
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

        com.swr.swrbackend.entity.TestObligationAttachment saved = qualityTestRegisterService.attachFile(
                obligationId, file.getOriginalFilename(), webPath, file.getSize() / 1024, uploadedBy);

        return TestObligationDetailDTO.AttachmentDTO.builder()
                        .id(saved.getId())
                        .fileName(file.getOriginalFilename())
                        .filePath(webPath)
                        .fileSizeKb(file.getSize() / 1024)
                        .build();
    }
}