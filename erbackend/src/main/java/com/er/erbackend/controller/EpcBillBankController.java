
package com.er.erbackend.controller;

import java.time.LocalDateTime;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import com.er.erbackend.DTO.EpcBillBankUpdateDTO;
import com.er.erbackend.entity.EpcBillBank;
import com.er.erbackend.repo.EpcBillBankRepository;
import com.er.erbackend.repo.IContractorRepository;
import com.er.erbackend.service.EpcBillBankImportService;

import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/epc-bill-bank")
@RequiredArgsConstructor
public class EpcBillBankController {

	private final EpcBillBankImportService importService;
	private final EpcBillBankRepository repository;
	private final IContractorRepository contractorRepository;

	// Import Excel
	@PostMapping("/import")
	public ResponseEntity<?> importExcel(@RequestParam("projectId") String projectId,
			@RequestParam("contractId") String contractId, @RequestParam("contractShortName") String contractShortName,
			@RequestParam("file") MultipartFile file, HttpSession session) throws Exception {

		if (file == null || file.isEmpty()) {
			return ResponseEntity.badRequest().body(Map.of("message", "Please upload Excel file"));
		}

		String userId = (String) session.getAttribute("userId");
		 requireEditAccess(userId);

		Map<String, Object> result = importService.importExcel(file, projectId, contractId, contractShortName, userId);

		return ResponseEntity.ok(result);
	}

	// Get bills
	// Get bills - all records or filtered by project/contract
	@GetMapping
	public ResponseEntity<?> getBills(@RequestParam(required = false) String projectId,
			@RequestParam(required = false) String contractId) {

		boolean hasProject = projectId != null && !projectId.trim().isEmpty();

		boolean hasContract = contractId != null && !contractId.trim().isEmpty();

		if (hasProject && hasContract) {
			return ResponseEntity.ok(repository.findByProjectIdAndContractIdOrderByBillDateDesc(projectId, contractId));
		}

		if (hasProject) {
			return ResponseEntity.ok(repository.findByProjectIdOrderByBillDateDesc(projectId));
		}

		if (hasContract) {
			return ResponseEntity.ok(repository.findByContractIdOrderByBillDateDesc(contractId));
		}

		// Initially: return all EPC Bill Bank records
		return ResponseEntity.ok(repository.findAllByOrderByBillDateDesc());
	}

	// Update bill
	@PutMapping("/{id}")
	public ResponseEntity<?> updateBill(
	        @PathVariable Long id,
	        @RequestBody EpcBillBankUpdateDTO dto,
	        HttpSession session) {

	    String userId = (String) session.getAttribute("userId");
	    requireEditAccess(userId);

	    EpcBillBank bill = repository.findById(id)
	            .orElseThrow(() -> new RuntimeException("Bill record not found"));

	    bill.setCo6Number(dto.getCo6Number());
	    bill.setCo6Date(dto.getCo6Date());
	    bill.setPaidAmount(dto.getPaidAmount());
	    bill.setPaidDate(dto.getPaidDate());
	    bill.setReturnReason(dto.getReturnReason());
	    bill.setReturnDate(dto.getReturnDate());

	    bill.setUpdatedBy(userId);
	    bill.setUpdatedAt(LocalDateTime.now());

	    repository.save(bill);

	    return ResponseEntity.ok(bill);
	}
	
	private boolean canEditEpcBillBank(String userId) {
	    return contractorRepository.canEditEpcBillBank(userId);
	}
	
	

	
	private void requireEditAccess(String userId) {

	    if (!canEditEpcBillBank(userId)) {
	        throw new ResponseStatusException(
	            HttpStatus.FORBIDDEN,
	            "You are not authorized to upload or edit EPC Bill Bank records."
	        );
	    }
	}
}
