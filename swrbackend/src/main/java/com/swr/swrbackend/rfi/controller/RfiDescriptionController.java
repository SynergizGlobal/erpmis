package com.swr.swrbackend.rfi.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.swr.swrbackend.rfi.dto.RfiDescriptionResponseDto;
import com.swr.swrbackend.rfi.entity.RfiDescription;
import com.swr.swrbackend.rfi.repository.RfiDescriptionRepository;
import com.swr.swrbackend.rfi.service.RfiDescriptionService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/rfi")
@CrossOrigin(origins = "https://localhost:3000") 
@RequiredArgsConstructor
public class RfiDescriptionController {
	
	

    private final RfiDescriptionRepository repository;
    
    private final RfiDescriptionService service;


    
    @GetMapping("/get-descriptions")
    public ResponseEntity<List<RfiDescriptionResponseDto>>
            getReferenceFormData() {

        return ResponseEntity.ok(
                service.getReferenceFormData()
        );
    }

    @PostMapping("/description-save")
    public RfiDescription create(@RequestBody RfiDescription rfi) {
        return repository.save(rfi);
    }

    @PutMapping("/description-update/{id}")
    public RfiDescription update(@PathVariable int id, @RequestBody RfiDescription rfiDetails) {
        return repository.findById(id).map(rfi -> {
            rfi.setActivity(rfiDetails.getActivity());
            rfi.setMaterial(rfiDetails.getMaterial()); 
            rfi.setRfiDescription(rfiDetails.getRfiDescription());
            rfi.setEnclosures(rfiDetails.getEnclosures());
            return repository.save(rfi);
        }).orElseThrow(() -> new RuntimeException("RFI not found with id " + id));
    }
    
    @DeleteMapping("/delete-rfi-description/{id}")
    public ResponseEntity<?> deleteRfiDescription(@PathVariable Integer id) {

        try {
            service.deleteRfiDescription(id);

            return ResponseEntity.ok(
                Map.of(
                    "success", true,
                    "message", "RFI Description deleted successfully"
                )
            );

        } catch (RuntimeException e) {

            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(
                Map.of(
                    "success", false,
                    "message", e.getMessage()
                )
            );
        }
    }
    
    

}

