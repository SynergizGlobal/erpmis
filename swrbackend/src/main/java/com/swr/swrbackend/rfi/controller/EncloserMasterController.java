package com.swr.swrbackend.rfi.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.swr.swrbackend.rfi.constants.RfiCategory;
import com.swr.swrbackend.rfi.dto.BulkChecklistDescriptionDto;
import com.swr.swrbackend.rfi.dto.BulkChecklistDescriptionResponse;
import com.swr.swrbackend.rfi.dto.CheckListDescriptionDto;
import com.swr.swrbackend.rfi.dto.CheckListResponse;
import com.swr.swrbackend.rfi.dto.ChecklistResponseDTO;
import com.swr.swrbackend.rfi.dto.EnclosureListDto;
import com.swr.swrbackend.rfi.dto.EnclosureNameDto;
import com.swr.swrbackend.rfi.dto.RfiEnclosureDTO;
import com.swr.swrbackend.rfi.entity.ChecklistDescription;
import com.swr.swrbackend.rfi.entity.RfiEnclosureMaster;
import com.swr.swrbackend.rfi.repository.ChecklistDescriptionRepository;
import com.swr.swrbackend.rfi.service.EncloserMasterService;
import com.swr.swrbackend.rfi.serviceImpl.ChecklistDescriptionServiceIMPL;

import jakarta.persistence.EntityNotFoundException;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/enclouser")
public class EncloserMasterController {

    private final EncloserMasterService service;
    private final ChecklistDescriptionServiceIMPL checklistDescriptionService;
    private final ChecklistDescriptionRepository descriptionRepository;

    @GetMapping("/by-action")
    public ResponseEntity<List<RfiEnclosureDTO>> getEnclosuresByAction(
            @RequestParam(defaultValue = "Open") String action) {

        List<RfiEnclosureDTO> enclosureList = service.getDistinctEncloserNamesByAction(action);

        return ResponseEntity.ok(enclosureList);
    }

    @PostMapping("/addChecklistDescriptions/{id}")
    public ResponseEntity<?> addChecklistDescriptions(
            @PathVariable Long id,
            @RequestBody BulkChecklistDescriptionDto dto) {

        try {

            BulkChecklistDescriptionResponse response =
                    checklistDescriptionService
                            .saveBulkChecklistDescriptions(
                                    id,
                                    dto
                            );

            return ResponseEntity.ok(response);

        } catch (IllegalArgumentException e) {

            return ResponseEntity.badRequest()
                    .body(
                            Map.of(
                                    "message",
                                    e.getMessage()
                            )
                    );

        } catch (EntityNotFoundException e) {

            return ResponseEntity.notFound().build();

        } catch (Exception e) {

            e.printStackTrace();

            return ResponseEntity.internalServerError()
                    .body(
                            Map.of(
                                    "message",
                                    "Error adding checklist descriptions."
                            )
                    );
        }
    }

    @PutMapping("/update-checklist-description/{id}")
    public ResponseEntity<List<ChecklistDescription>> updateCheckListDescription(@PathVariable Long id, @RequestBody CheckListDescriptionDto dto) {
        return ResponseEntity.ok(checklistDescriptionService.update(id, dto));
    }

    @DeleteMapping("/delete/{id}")
    public ResponseEntity<List<ChecklistDescription>> deleteCheckListDescription(@PathVariable Long id) {
        return ResponseEntity.ok(checklistDescriptionService.deleteById(id));
    }

    @GetMapping("/get/{id}")
    public ResponseEntity<List<ChecklistDescription>> findAllByEncloserMaster(@PathVariable Long id) {
        return ResponseEntity.ok(checklistDescriptionService.findAllByEn(id));
    }

    @GetMapping("/description")
    public List<CheckListResponse> getAllChecklistsDescriptionByEnclosure(@RequestParam String enclosername) {
        return checklistDescriptionService.getChecklistDesciptionDetails(enclosername);
    }

    @GetMapping("/checklist-items")
    public ChecklistResponseDTO getAllChecklistsDescriptionByEnclosureAndRfi(
            @RequestParam("enclosureName") String enclosername,
            @RequestParam("rfiDescription") String rfiDescription,
            @RequestParam Long rfiId,
            HttpSession session) {

        String deptFk =
                (String) session.getAttribute("departmentFk");

        return checklistDescriptionService.getChecklistDesciptionDetails(
                enclosername,
                rfiDescription,
                rfiId,
                deptFk);
    }

    
    @GetMapping("/names")
    public ResponseEntity<List<EnclosureNameDto>> getEnclosureNames(
            @RequestParam(required = false) RfiCategory rfiCategory) {

        if (rfiCategory != null) {
            return ResponseEntity.ok(
                service.getEnclosureNamesByCategory(rfiCategory)
            );
        }

        return ResponseEntity.ok(
            service.getEnclosureNamesByAction()
        );
    }
    

    @PostMapping("/submit")
    public ResponseEntity<RfiEnclosureMaster> addEnclosure(@RequestBody EnclosureNameDto dto) {

        RfiEnclosureMaster entity;

        if (dto.getId() != null) {
            entity = service.findById(dto.getId())
                    .orElseThrow(() ->
                            new EntityNotFoundException("No enclosure found with ID: " + dto.getId()));

            entity.setEncloserName(dto.getEncloserName());
            entity.setAction(dto.getAction());
            entity.setRfiCategory(dto.getRfiCategory());

        } else {
            entity = new RfiEnclosureMaster();

            entity.setEncloserName(dto.getEncloserName());

            entity.setAction(dto.getAction() != null ? dto.getAction() : "OPEN");

            entity.setRfiCategory(dto.getRfiCategory());
        }

        RfiEnclosureMaster saved = service.saveEnclosure(entity);

        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }
    
   

    
    @GetMapping("/enclosure_list")
    public ResponseEntity<List<EnclosureListDto>> getAllEnclosures() {

        List<EnclosureListDto> enclosures =
                service.getAllEnclosures();

        return ResponseEntity.ok(enclosures);
    }
    
    

    @PutMapping("/updateEnclosureName/{id}")
    public ResponseEntity<RfiEnclosureMaster> updateEnclosure(@PathVariable Long id, @RequestBody EnclosureNameDto dto) {
        RfiEnclosureMaster existing = service.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("No enclosure found with ID: " + id));

        existing.setEncloserName(dto.getEncloserName());
        existing.setAction(dto.getAction());
        existing.setRfiCategory(dto.getRfiCategory());
        RfiEnclosureMaster updated = service.saveEnclosure(existing);

        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/deleteEncloserName/{id}")
    public ResponseEntity<Void> deleteEnclosure(@PathVariable Long id) {
        service.deleteById(id);
        return ResponseEntity.noContent().build();
    }


}
