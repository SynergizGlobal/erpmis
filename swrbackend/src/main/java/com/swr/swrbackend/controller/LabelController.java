package com.swr.swrbackend.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;

import com.swr.swrbackend.DTO.CreateLabelRequest;
import com.swr.swrbackend.DTO.LabelResponse;
import com.swr.swrbackend.DTO.MailLabelRequest;
import com.swr.swrbackend.service.LabelService;
import com.swr.swrbackend.service.MailService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/labels")
@RequiredArgsConstructor
public class LabelController {

    @Autowired
    private MailService mailService;

    @Autowired
    private LabelService labelService;

    // =========================================================
    // GET ALL LABELS
    // =========================================================

    @GetMapping
    public ResponseEntity<List<LabelResponse>> getAllLabels() {

        return ResponseEntity.ok(
            labelService.getAllLabels()
        );
    }

    // =========================================================
    // CREATE LABEL
    // =========================================================

    @PostMapping
    public ResponseEntity<LabelResponse> createLabel(
        @RequestBody CreateLabelRequest request
    ) {

        return ResponseEntity.ok(
            labelService.createLabel(request)
        );
    }

    // =========================================================
    // UPDATE LABEL
    // =========================================================

    @PutMapping("/{id}")
    public ResponseEntity<LabelResponse> updateLabel(
        @PathVariable Long id,
        @RequestBody CreateLabelRequest request
    ) {

        return ResponseEntity.ok(
            labelService.updateLabel(
                id,
                request
            )
        );
    }

    // =========================================================
    // DELETE LABEL
    // =========================================================

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteLabel(
        @PathVariable Long id
    ) {

        labelService.deleteLabel(id);

        return ResponseEntity.noContent().build();
    }

    // =========================================================
    // ADD LABEL TO MAIL
    // =========================================================

    @PostMapping("/mail")
    public ResponseEntity<Void> addLabelToMail(
        @RequestBody MailLabelRequest request
    ) {

        labelService.addLabelToMail(request);

        return ResponseEntity.ok().build();
    }

    // =========================================================
    // GET LABELS FOR MAIL
    // =========================================================

    @GetMapping("/mail/{mailId}")
    public ResponseEntity<List<LabelResponse>> getLabelsForMail(
        @PathVariable Long mailId
    ) {

        return ResponseEntity.ok(
            labelService.getLabelsForMail(mailId)
        );
    }

    // =========================================================
    // REMOVE LABEL FROM MAIL
    // =========================================================

    @DeleteMapping("/mail/{mailId}/{labelId}")
    public ResponseEntity<Void> removeLabelFromMail(
        @PathVariable Long mailId,
        @PathVariable Long labelId
    ) {

        labelService.removeLabelFromMail(
            mailId,
            labelId
        );

        return ResponseEntity.noContent().build();
    }

    @GetMapping("/label/{labelName}")
    public ResponseEntity<?> getMailsByLabel(
            @PathVariable String labelName) {

        try {

            return ResponseEntity.ok(
                labelService.getMailsByLabel(labelName)
            );

        } catch (Exception e) {

            e.printStackTrace();

            return ResponseEntity
                .status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(
                    "Failed to get mails for label: "
                    + e.getMessage()
                );
        }
    }
}