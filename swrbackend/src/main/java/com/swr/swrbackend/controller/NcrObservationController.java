package com.swr.swrbackend.controller;

import com.swr.swrbackend.DTO.*;
import com.swr.swrbackend.entity.NcrAttachment;
import com.swr.swrbackend.entity.NcrObservation;
import com.swr.swrbackend.DTO.NcrObservationDTO;
import com.swr.swrbackend.service.NcrObservationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.List;

/**
 * Backs the NCR / Observations register: raise (manual), corrective action,
 * verification/closure.
 */
@RestController
@RequestMapping("/api/quality/ncr-observations")
@RequiredArgsConstructor
public class NcrObservationController {

    private final NcrObservationService ncrObservationService;

    /** Same property as QualityTestRegisterController — files land under the frontend's public folder either way. */
    @Value("${quality.attachments.upload-dir}")
    private String uploadDir;

    /** Register grid: filter by Project / Contract / Type / Severity / Status. */
    @GetMapping
    public ResponseEntity<List<NcrObservationDTO>> search(
            @RequestParam(required = false) String projectId,
            @RequestParam(required = false) String contractId,
            @RequestParam(required = false) String ncrType,
            @RequestParam(required = false) String severity,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        return ResponseEntity.ok(ncrObservationService.search(projectId, contractId, ncrType, severity, status, pageable));
    }

    /**
     * Every NCR/Observation raised against a specific Test Obligation (usually 0 or
     * 1).
     */
    @GetMapping("/by-test-obligation/{testObligationId}")
    public ResponseEntity<List<NcrObservation>> getByTestObligation(@PathVariable Long testObligationId) {
        return ResponseEntity.ok(ncrObservationService.getByTestObligation(testObligationId));
    }

    @GetMapping("/{id}")
    public ResponseEntity<NcrObservation> getById(@PathVariable Long id) {
        return ResponseEntity.ok(ncrObservationService.getById(id));
    }

    /**
     * Uploads a single file against an NCR/Observation ahead of a
     * corrective-action submission — mirrors the Test Obligation attachment
     * pattern: upload first, get a path back, then pass that path into
     * submitCorrectiveAction's evidencePath field. attachmentStage should
     * be "CORRECTIVE_ACTION" for this flow (the "ISSUE" stage is used
     * internally when a file accompanies Raise NCR from the Engineer
     * Review modal).
     */
    @PostMapping("/{id}/attachments")
    public ResponseEntity<NcrAttachment> uploadAttachment(
            @PathVariable Long id,
            @RequestParam("file") MultipartFile file,
            @RequestParam(defaultValue = "CORRECTIVE_ACTION") String attachmentStage,
            @RequestParam String uploadedBy) throws IOException {

        String ncrCode = ncrObservationService.getById(id).getNcrCode();
        Path ncrFolder = Path.of(uploadDir, ncrCode);
        Files.createDirectories(ncrFolder);

        String storedName = System.currentTimeMillis() + "_" + file.getOriginalFilename();
        Path target = ncrFolder.resolve(storedName);
        Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);

        String webPath = "/quality/" + ncrCode + "/" + storedName;

        NcrAttachment saved = ncrObservationService.attachFile(
                id, attachmentStage, file.getOriginalFilename(), webPath, file.getSize() / 1024, uploadedBy);

        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    /**
     * Manual NCR/Observation — Inspection/Site Observation or fully manual, no
     * originating transaction.
     */
    @PostMapping
    public ResponseEntity<NcrObservation> createManual(@Valid @RequestBody ManualNcrRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ncrObservationService.createManual(request));
    }

    /**
     * Contractor: submits corrective action + evidence. Status -> Action Submitted.
     */
    @PutMapping("/{id}/corrective-action")
    public ResponseEntity<NcrObservation> submitCorrectiveAction(@PathVariable Long id,
            @Valid @RequestBody CorrectiveActionRequest request) {
        return ResponseEntity.ok(ncrObservationService.submitCorrectiveAction(
                id, request.getCorrectiveAction(), request.getEvidencePath(), request.getSubmittedBy()));
    }

    /**
     * Engineer: verify -> Close, or Return for Further Action (spawns a linked
     * retest Test Obligation).
     */
    @PutMapping("/{id}/verify")
    public ResponseEntity<NcrObservation> verify(@PathVariable Long id,
            @Valid @RequestBody NcrVerificationRequest request) {
        return ResponseEntity.ok(ncrObservationService.verifyCorrectiveAction(
                id, request.getApproved(), request.getVerificationRemarks(), request.getVerifiedBy()));
    }
}